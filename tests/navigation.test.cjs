const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const search = vm.runInNewContext(read('js/material-search.js') + ';materialSearch', {
  fetch: async file => ({ok:true, text:async()=>read(file), json:async()=>JSON.parse(read(file))})
});
const index = search.build().then(({items, partial}) => {
  assert.equal(partial, false);
  return items.map(search.indexed);
});
test('RK4 number and abbreviated query select question 7', async () => {
  for (const query of ['микра РК‑4 вопрос 7','микра РК4 7']) {
    const hits = search.find(await index, query);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].href, '#micro-rk4/theory/7');
  }
});
test('medium title resolves to card and respects type', async () => {
  const query = 'кровяной агар';
  const hit = search.find(await index, query, 'Среды')[0];
  assert.equal(hit.title, query);
  assert.match(hit.href, /^#micro-rk4\/cases\/media\/.+/);
  assert.equal(search.find(await index, query, 'Задачи').length, 0);
});
test('case 6 opens directly', async () => {
  assert.equal(search.find(await index, 'микра задача 6')[0].href, '#micro-rk4/cases/lab/6');
});
test('microbiology opens the RK4 overview before its sections', () => {
  const catalog = read('js/catalog.js');
  const subject = catalog.slice(catalog.indexOf('content = `<section class="course-block">'), catalog.indexOf('const rk4Sections'));
  assert.match(subject, /title:'РК-4 · V семестр'.*view:'micro-rk4'\}/);
  assert.doesNotMatch(subject, /#micro-rk4\/|mode:'cases/);
  for (const page of ['index.html','rk1.html','rk2.html','rk3.html']) {
    const html = read(page);
    assert.match(html, /#micro-rk4"/);
    assert.doesNotMatch(html, /#microbiology\/(clinical|theory)/);
  }
});
