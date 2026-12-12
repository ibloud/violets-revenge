// Game Host Kit: the host's side (PROTOCOL.md, version 1). No packages; works in any modern browser and in Node.
//
//   import { attachToFrame } from "./game-host.js";
//   const host = attachToFrame(iframe, { tile, player, character, save, openRecord, openProfile });
//   ...when your sign-in changes:  host.playerChanged();
//   ...when you load the frame again (a new src, a reload):  host.reset();
//   ...when the frame goes away:   host.detach();
//
// You supply what only your page can know (who's signed in, where to find a character, how to save and ask the
// player, where links go). The kit does the messages, the checks and the bookkeeping. Leave out a function and the
// host simply doesn't offer that part; games then hide it.
//
// MIT licence (LICENSE). https://tangled.org/colorado.atprotocol.space/game-host-kit

export const VERSION = 1;
export const UP = "tiles-protocol-up-data-payload";
export const DOWN = "tiles-protocol-down-data-payload";
export const READY = "tiles-protocol-up-data-ready";
export const SAVE_ERRORS = Object.freeze(["declined", "not-allowed", "invalid", "failed"]);
export const DEFAULT_LIMITS = Object.freeze({ savesPerLoad: 20, charactersPerLoad: 6, idChars: 64, uriChars: 2048, recordChars: 64 * 1024, recordDepth: 32 });

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isDid = (s) => typeof s === "string" && s.length <= 2048 && /^did:[a-z]+:[A-Za-z0-9._:%-]+$/.test(s);
const whole = (n) => Number.isInteger(n) && n > 0 && n <= 16384;
// How deeply objects and lists nest (walked without recursion, so a very deep one can't overflow the stack).
function depthOver(value, max) {
  const stack = [[value, 1]];
  while (stack.length) {
    const [v, d] = stack.pop();
    if (!v || typeof v !== "object") continue;
    if (d > max) return true;
    for (const k of Object.keys(v)) stack.push([v[k], d + 1]);
  }
  return false;
}

/**
 * createGameHost(options) → the host's side of one game, without any wiring (attachToFrame does the wiring).
 *
 * options:
 *   send(payload)                 required: deliver a payload to the game
 *   tile() → { uri, cid } | null  the tile you actually loaded: its at:// address and its record's CID (rule 3).
 *                                 Needed for saving.
 *   player() → { did, handle } | null
 *                                 who's signed in, or null (no one, or they chose not to be known to games).
 *                                 Offers "player".
 *   character(player) → Promise<{ image, frameWidth, frameHeight, sheetWidth, sheetHeight, from?, entry? } | null>
 *                                 the player's character (image: a PNG Blob or data: URL), or null when they have none.
 *                                 Throw when it can't be read. Offers "character".
 *   onCharacterButton({ player }) optional: the player pressed the game's character button. Do your own thing (open
 *                                 your sign-in, say); the game is told "cancelled", and you call playerChanged() after.
 *                                 Without it, the kit hands the character over again (or "cancelled" when signed out).
 *   save: {
 *     collections(tile) → string[]   the collections this tile may save into (only its own game's). Empty: no saving.
 *     write({ id, collection, record, game, status }) → Promise<{ ok: true, uri, handle } | { ok: false, error }>
 *                                    check the record against the game's lexicon, add $type, createdAt and game
 *                                    (given to you: { uri, cid } of the tile you loaded), ask the player (call
 *                                    status("asking") while you do, status("saving") once they agree), and write it.
 *   }                                Offers "save" and "open-record".
 *   openRecord(uri)               show a record (only ever called for records this host saved for this game, this load)
 *   openProfile(did)              show this person wherever you think best (still check with the player before
 *                                 leaving the page). Offers "open-profile".
 *   limits                        override DEFAULT_LIMITS
 */
export function createGameHost(options) {
  const o = options || {};
  if (typeof o.send !== "function") throw new Error("createGameHost needs send(payload)");
  const limits = { ...DEFAULT_LIMITS, ...(o.limits || {}) };
  const save = isObj(o.save) && typeof o.save.write === "function" && typeof o.save.collections === "function" ? o.save : null;

  const offers = [];
  if (typeof o.player === "function") offers.push("player");
  if (typeof o.character === "function") offers.push("character");
  if (save) offers.push("save", "open-record");
  if (typeof o.openProfile === "function") offers.push("open-profile");

  // This load of the game: its allowances (characters, saves), the save in progress, the records saved for it, and
  // what it was last told. Made at its first hello; a hello again within the same load is answered again but keeps all
  // of this (so a game can't reset its allowances by saying hello). reset() starts a new load: call it when you load
  // the frame again.
  let load = null;
  let disposed = false;

  const send = (payload) => { if (!disposed) { try { o.send(payload); } catch { /* the game has gone */ } } };
  const currentPlayer = () => {
    if (typeof o.player !== "function") return null;
    let p = null;
    try { p = o.player(); } catch { p = null; }
    return isObj(p) && isDid(p.did) ? { did: p.did, handle: typeof p.handle === "string" ? p.handle : null } : null;
  };
  const currentTile = () => {
    if (typeof o.tile !== "function") return null;
    let t = null;
    try { t = o.tile(); } catch { t = null; }
    return isObj(t) && typeof t.uri === "string" && t.uri.startsWith("at://") && typeof t.cid === "string" && t.cid ? { uri: t.uri, cid: t.cid } : null;
  };
  const collections = () => {
    if (!save) return [];
    const t = currentTile();
    if (!t) return [];
    let list = [];
    try { list = save.collections(t); } catch { list = []; }
    return Array.isArray(list) ? list.filter((c) => typeof c === "string" && c) : [];
  };

  function sendPlayer(force) {
    if (!offers.includes("player")) return;
    const p = currentPlayer();
    const key = p ? `${p.did} ${p.handle || ""}` : "none";
    if (!force && load.playerKey === key) return;
    load.playerKey = key;
    send(p ? { kind: "player", v: VERSION, did: p.did, handle: p.handle } : { kind: "player", v: VERSION, did: null });
  }

  async function feedCharacter(force) {
    if (!offers.includes("character")) return;
    const here = load;
    const p = currentPlayer();
    const key = p ? p.did : "none";
    if (!force && here.characterKey === key) return;
    here.characterKey = key;
    if (!p) { send({ kind: "sprite-status", state: "ready" }); return; }
    if (here.characters >= limits.charactersPerLoad) return;
    here.characters += 1;
    const still = () => !disposed && load === here && here.characterKey === key;
    send({ kind: "sprite-status", state: "loading" });
    let c = null;
    try { c = await o.character(p); } catch { if (still()) send({ kind: "sprite-status", state: "error" }); return; }
    if (!still()) return;
    if (!c) { send({ kind: "sprite-status", state: "no-sprite" }); return; }
    if (!c.image || !whole(c.frameWidth) || !whole(c.frameHeight) || !whole(c.sheetWidth) || !whole(c.sheetHeight)) {
      send({ kind: "sprite-status", state: "error" });
      return;
    }
    const payload = { kind: "sprite", v: VERSION, image: c.image, frameWidth: c.frameWidth, frameHeight: c.frameHeight,
      sheetWidth: c.sheetWidth, sheetHeight: c.sheetHeight, did: p.did };
    if (p.handle) payload.handle = p.handle;
    if (c.from === "compendium" || c.from === "record") payload.from = c.from;
    if (isObj(c.entry)) payload.entry = c.entry;
    send(payload);
  }

  function hello() {
    if (!load) load = { playerKey: undefined, characterKey: undefined, characters: 0, saves: 0, busy: null, written: new Set() };
    send({ kind: "host", v: VERSION, offers: offers.slice() });
    sendPlayer(true);
    feedCharacter(true);
    if (save) {
      const list = collections();
      if (list.length) send({ kind: "can-save", collections: list });
    }
  }

  function characterButton() {
    if (!offers.includes("character")) return;
    if (typeof o.onCharacterButton === "function") {
      send({ kind: "sprite-status", state: "cancelled" });
      try { o.onCharacterButton({ player: currentPlayer() }); } catch { /* the host's own business */ }
      return;
    }
    if (!currentPlayer()) { send({ kind: "sprite-status", state: "cancelled" }); return; }
    feedCharacter(true);
  }

  async function writeRecord(p) {
    const id = typeof p.id === "string" && p.id.length > 0 && p.id.length <= limits.idChars ? p.id : null;
    if (!id) return;                                         // nothing to answer to
    const result = (r) => send(r.ok ? { kind: "write-record-result", id, ok: true, uri: r.uri, handle: r.handle || null }
      : { kind: "write-record-result", id, ok: false, error: r.error });
    if (!save) { result({ ok: false, error: "not-allowed" }); return; }
    const tile = currentTile();
    if (!tile || typeof p.collection !== "string" || !collections().includes(p.collection)) { result({ ok: false, error: "not-allowed" }); return; }
    if (p.action !== "create" || !isObj(p.record)) { result({ ok: false, error: "invalid" }); return; }
    // The host's own copy, checked before anyone is asked: not too deep, not too big, plain data.
    let record = null;
    try {
      if (depthOver(p.record, limits.recordDepth)) throw new Error("too deep");
      record = structuredClone(p.record);
      if (!(JSON.stringify(record).length <= limits.recordChars)) throw new Error("too big");
    } catch { result({ ok: false, error: "invalid" }); return; }
    const here = load;
    if (here.busy !== null || here.saves >= limits.savesPerLoad) { result({ ok: false, error: "failed" }); return; }
    here.saves += 1;
    here.busy = id;
    const alive = () => !disposed && load === here;
    const status = (state) => { if (alive() && (state === "asking" || state === "saving")) send({ kind: "write-record-status", id, state }); };
    let r = null;
    try {
      r = await save.write({ id, collection: p.collection, record, game: { ...tile }, status });
    } catch { r = { ok: false, error: "failed" }; }
    if (load === here) here.busy = null;
    if (!alive()) return;
    if (isObj(r) && r.ok === true && typeof r.uri === "string" && r.uri.startsWith("at://")) {
      here.written.add(r.uri);
      result({ ok: true, uri: r.uri, handle: typeof r.handle === "string" ? r.handle : null });
      return;
    }
    result({ ok: false, error: isObj(r) && SAVE_ERRORS.includes(r.error) ? r.error : "failed" });
  }

  /** A payload from the game. Unknown ones are ignored. */
  function handle(p) {
    if (disposed || !isObj(p) || typeof p.kind !== "string") return;
    if (p.kind === "hello") { hello(); return; }
    if (!load) return;                                       // nothing before the hello
    if (p.kind === "sprite-request") { characterButton(); return; }
    if (p.kind === "write-record") { writeRecord(p); return; }
    if (p.kind === "open-record") {
      if (save && typeof o.openRecord === "function" && typeof p.uri === "string" && p.uri.length <= limits.uriChars && load.written.has(p.uri)) {
        try { o.openRecord(p.uri); } catch { /* the host's own business */ }
      }
      return;
    }
    if (p.kind === "open-profile") {
      if (typeof o.openProfile === "function" && isDid(p.did)) { try { o.openProfile(p.did); } catch { /* the host's own business */ } }
    }
  }

  return {
    handle,
    /** Call when who's signed in (or whether they show themselves to games) has changed. */
    playerChanged() { if (!disposed && load) { sendPlayer(false); feedCharacter(false); } },
    /** Call when you load the frame again (a new src, a reload): the next hello starts afresh. */
    reset() { load = null; },
    dispose() { disposed = true; load = null; },
    get offers() { return offers.slice(); },
    get said() { return !!load; },
  };
}

/**
 * attachToFrame(frame, options, { win, watch }) → createGameHost(...) wired to an <iframe> holding the tile: it listens
 * for the tile's messages (from the tile loader, or a plain iframe for testing) and answers the same way they came.
 * watch(direction, payload), optional: sees every payload, "in" (game → host) and "out" (host → game), for a log.
 * Returns the host, plus detach().
 */
export function attachToFrame(frame, options, { win = globalThis.window, watch = null } = {}) {
  let envelope = true;                                       // through the tile loader; false: a plain iframe
  const target = () => frame && frame.contentWindow;
  const host = createGameHost({
    ...options,
    send: (payload) => {
      if (watch) { try { watch("out", payload); } catch { /* only a log */ } }
      const w = target();
      if (w) w.postMessage(envelope ? { action: DOWN, payload } : payload, "*");
    },
  });
  const onMessage = (e) => {
    if (!e || e.source !== target()) return;
    const d = e.data;
    if (!isObj(d)) return;
    const seen = (p) => { if (watch) { try { watch("in", p); } catch { /* only a log */ } } };
    if (d.action === UP) { envelope = true; seen(d.payload); host.handle(d.payload); return; }
    if (typeof d.action === "string" && d.action.startsWith("tiles-protocol-")) return;   // the loader's others (data-ready…)
    if (typeof d.kind === "string") { envelope = false; seen(d); host.handle(d); }
  };
  win.addEventListener("message", onMessage);
  return Object.assign(host, {
    detach() { win.removeEventListener("message", onMessage); host.dispose(); },
  });
}
