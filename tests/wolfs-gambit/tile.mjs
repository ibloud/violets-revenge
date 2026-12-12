import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';

const [workspace, outputFile] = process.argv.slice(2);
assert(workspace && outputFile, 'Usage: node tile.mjs <DASL workspace> <output.tile>');
const require = createRequire(resolve(workspace, 'package.json'));
const { default: TileWriter } = await import(require.resolve('@dasl/tile-writer'));
const { default: CarTileReader } = await import(require.resolve('@dasl/tile-car-reader'));
const { masl } = await import(require.resolve('@dasl/tile-lexicon'));
const { name, description, sizing, resources } = JSON.parse(
  await readFile(new URL('./manifest.json', import.meta.url)),
);
const lexicon = masl.defs.masl.properties;

for (const [key, value] of Object.entries({ name, description })) {
  assert(typeof value === 'string' && value.trim() && value.length <= lexicon[key].maxLength, key);
  assert([...new Intl.Segmenter().segment(value)].length <= lexicon[key].maxGraphemes, key);
}
assert(sizing.minWidth <= sizing.width);
for (const [key, value] of Object.entries(sizing)) {
  assert(Number.isInteger(value) && value >= lexicon.sizing.properties[key].minimum, key);
}

const route = path => new URL(path, import.meta.url);
const source = new Map([
  ['/', route('../../review/wolfs-gambit/game.html')],
  ['/game.mjs', route('../../review/wolfs-gambit/game.mjs')],
  ['/encounter.mjs', route('../../review/wolfs-gambit/encounter.mjs')],
  ['/vendor/game-client.js', route('../../review/wolfs-gambit/vendor/game-client.js')],
  ['/assets/css/style.css', route('../../assets/css/style.css')],
]);
assert.deepEqual(Object.keys(resources).sort(), [...source.keys()].sort());
const entrypoint = await readFile(source.get('/'), 'utf8');
for (const [, ref] of entrypoint.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (ref.startsWith('data:')) continue;
  const url = new URL(ref, 'https://tile.invalid/');
  assert.equal(url.origin, 'https://tile.invalid');
  assert(source.has(url.pathname), `Missing asset ${ref}`);
}
for (const [path, file] of source) {
  if (!/\.(?:m?js|css)$/.test(path)) continue;
  const code = await readFile(file, 'utf8');
  for (const [, ref] of code.matchAll(/(?:from\s*|@import\s*|url\(\s*)['"]([^'"]+)['"]/g)) {
    const url = new URL(ref, `https://tile.invalid${path}`);
    assert.equal(url.origin, 'https://tile.invalid');
    assert(source.has(url.pathname), `Missing dependency ${ref}`);
  }
}

const writer = new TileWriter({ name, description, sizing });
for (const [path, file] of source) {
  writer.addResource(path, resources[path], { path: fileURLToPath(file) });
}
await writer.write(outputFile);
const reader = new CarTileReader(outputFile);
await reader.open();
try {
  assert.deepEqual({ ...reader.meta.sizing }, sizing);
  assert.equal(reader.meta.name, name);
  assert.equal(reader.meta.description, description);
  assert.deepEqual(Object.keys(reader.meta.resources).sort(), [...source.keys()].sort());
  for (const [path, file] of source) {
    const result = reader.resolvePath(path);
    assert.equal(result.status, 200);
    assert.equal(result.headers['content-type'], resources[path]['content-type']);
    assert.deepEqual(await buffer(result.createReadStream()), await readFile(file));
  }
  assert.equal(reader.resolvePath('/unlisted').status, 404);
} finally {
  await reader.close();
}
console.log('MASL metadata and dependencies verified. CAR reopened and all five resources matched byte for byte.');
