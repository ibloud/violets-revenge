import { connectToHost, createGameClient } from './vendor/game-client.js';
import { accounts, collection, makeEncounter } from './encounter.mjs';

const encounter = makeEncounter();
const get = id => document.getElementById(id);
const status = get('status');
const save = get('save');
const complete = get('complete');
const reset = get('reset');
const who = get('who');
const character = get('character');
const refresh = get('refresh-character');
let pending = false;
let host = createGameClient();

function testPlayer() {
  return Object.values(accounts).find(account => account.did === host.player?.did);
}

function render() {
  const player = testPlayer();
  const label = player ? `Test player: ${player.handle}` : 'Guest play';
  if (who.textContent !== label) who.textContent = label;
  refresh.hidden = !(player && host.offers('character'));
  save.hidden = !(player && encounter.completed && host.canSave(collection));
  save.disabled = pending;
  complete.disabled = pending || encounter.completed;
  reset.disabled = pending || !encounter.completed;
}

const saveMessages = {
  declined: 'Save declined. You can request it again.',
  'not-allowed': 'This host cannot save this encounter.',
  invalid: 'Save rejected. This encounter may already be saved for this test player.',
  failed: 'Save failed. Request the test save again to retry.',
};

complete.addEventListener('click', () => {
  const activity = document.querySelector('input[name="activity"]:checked').value;
  encounter.complete();
  status.textContent = `${activity === 'chess' ? 'Chess' : 'Darts'} test encounter complete. Saving is optional.`;
  render();
  status.focus();
});
reset.addEventListener('click', () => {
  encounter.reset();
  status.textContent = 'Ready to play as a guest or test player.';
  render();
  complete.focus();
});
save.addEventListener('click', async () => {
  if (pending || save.hidden) return;
  pending = true;
  render();
  status.textContent = 'Waiting for host approval.';
  try {
    const answer = await host.save({ collection, record: encounter.record() });
    status.textContent = answer.ok ? 'Test save accepted in page memory.' : saveMessages[answer.error];
  } catch {
    status.textContent = saveMessages.failed;
  } finally {
    pending = false;
    render();
    (save.hidden ? status : save).focus({ preventScroll: true });
  }
});
refresh.addEventListener('click', () => host.requestCharacter());

render();
status.textContent = 'Ready to play as a guest or test player.';
if (window.parent !== window) {
  const inReviewFrame = new URLSearchParams(location.search).has('review-host');
  host = await connectToHost({
    name: 'violet-review',
    timeoutMs: 30000,
    // The trusted preview iframe uses the kit’s plain postMessage fallback.
    dataUrl: inReviewFrame ? '' : undefined,
  });
}
host.on('offers', render);
host.on('player', () => {
  character.textContent = '';
  render();
});
host.on('character-status', state => {
  if (!testPlayer()) return;
  character.textContent = {
    loading: 'Loading test character.',
    'no-sprite': 'This test player has no character.',
    error: 'Could not load the test character. Use Refresh test character to retry.',
    ready: '',
  }[state] ?? '';
});
host.on('character', data => {
  if (data.did === testPlayer()?.did && data.entry?.name === 'Tavern Scout') {
    character.textContent = 'Test character: Tavern Scout.';
  }
});
render();
