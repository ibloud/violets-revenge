import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const redirect = html.match(/window\.location\.replace\(['"]([^'"]+)['"]\)/)?.[1];

assert.ok(redirect, 'index.html should declare a root redirect');

test('root redirect preserves the GitHub Pages project base and custom-domain root', () => {
  assert.equal(new URL(redirect, 'https://ibloud.github.io/violets-revenge/').href,
    'https://ibloud.github.io/violets-revenge/pitch/#money');
  assert.equal(new URL(redirect, 'https://violet.daddyslittlemortis.com/').href,
    'https://violet.daddyslittlemortis.com/pitch/#money');
});
