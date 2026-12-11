const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('app identity keeps the existing relative start URL and scope', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.id, undefined);
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.short_name, 'МедЗачёт');
  assert.equal(manifest.name, manifest.short_name);
  const worker = read('sw.js');
  for (const purpose of ['any', 'maskable']) {
    for (const size of [192, 512]) {
      const icon = manifest.icons.find(item => item.purpose === purpose && item.sizes === size + 'x' + size);
      assert.ok(icon);
      const file = fs.readFileSync(path.join(root, icon.src));
      assert.equal(file.readUInt32BE(16), size);
      assert.equal(file.readUInt32BE(20), size);
      assert.ok(worker.includes('"./' + icon.src + '"'));
    }
  }
});

test('all live HTML entry points have both logo themes and branded metadata', () => {
  for (const name of ['index.html', 'rk1.html', 'rk2.html', 'rk3.html']) {
    const html = read(name);
    assert.match(html, /<title>МедЗачёт/);
    assert.doesNotMatch(html, /Pathology Trainer|icons\/icon-192\.png/);
    for (const file of ['logo-light.svg', 'logo-dark.svg', 'mark-light.svg', 'mark-dark.svg', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) {
      assert.ok(html.includes('assets/mint/brand/' + file), name + ': ' + file);
      assert.ok(read('sw.js').includes('"./assets/mint/brand/' + file + '"'));
    }
  }
});

test('activation removes previous trainer caches and preserves other caches', async () => {
  const events = {};
  const deleted = [];
  const current = read('sw.js').match(/const CACHE_NAME = "([^"]+)"/)[1];
  const previous = ['pathology-trainer-catalog-v10-mint-3', 'pathology-trainer-catalog-v11-medzachet-1'];
  const keys = ['letters-cache', ...previous, current];
  vm.runInNewContext(read('sw.js'), {
    self: { addEventListener: (name, handler) => { events[name] = handler; }, clients: { claim() {} } },
    caches: { keys: async () => keys, delete: async name => deleted.push(name) }
  });
  let activated;
  events.activate({ waitUntil: promise => { activated = promise; } });
  await activated;
  assert.deepEqual(deleted, previous);
});
