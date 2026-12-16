const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const data = require('../data/microbiology-culture-media.v1.json');
const base = require('../data/microbiology-rk4-cases.json');
const script = readFileSync(path.join(__dirname, '../js/microbiology-culture-media.js'), 'utf8');

test('media links, references, and exercises resolve against stable IDs', () => {
  const ids = new Set(data.media.map(medium => medium.id));
  assert.equal(ids.size, 10);
  assert.deepEqual(Object.keys(data.case_overlays).sort(), base.cases.map(item => item.case_id).sort());
  assert.equal(new Set(data.exercises.map(item => item.id)).size, 8);
  for (const entry of [...data.media, ...Object.values(data.case_overlays)]) {
    assert.ok(entry.source_refs.every(id => Object.hasOwn(data.sources, id)));
    assert.ok(entry.media?.every(ref => ids.has(ref.medium_id) && Object.hasOwn(data.roles, ref.role)) ?? true);
  }
  assert.ok(data.exercises.every(item => item.options.includes(item.correct_id) &&
    item.options.every(id => ids.has(id)) && (!item.case_id || Object.hasOwn(data.case_overlays, item.case_id))));
});

test('atlas, case overlays, filtering and rehearsal use the separate resource', () => {
  const window = {};
  const stored = new Map();
  vm.runInNewContext(script, {
    window,
    localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    FormData: class { get() { return answer; } }
  });
  const app = window.cultureMedia;
  assert.equal((app.atlas(data).match(/data-medium-id=/g) ?? []).length, 10);
  assert.match(app.atlas(data), /α —.*β —.*γ —/s);
  const caseId = number => base.cases[number - 1].case_id;
  assert.match(app.criteria(data, caseId(1)), /Дополнительное исследование/);
  const criteria = app.criteria(data, caseId(2));
  assert.match(criteria, /Первичная система.*Сабуро.*Справочно/s);
  assert.match(criteria, /popovertarget="([^"]+-sabouraud)">Среда Сабуро.*id="\1" popover/s);
  assert.match(criteria, /Нажмите на название среды/);
  assert.doesNotMatch(criteria, /<details|<h3>/);
  assert.doesNotMatch(app.criteria(data, caseId(4)), /<details|<svg|popovertarget/);
  for (const number of [3, 5, 6, 7, 8, 9, 12]) assert.equal(app.criteria(data, caseId(number)), '');
  for (const number of [10, 11]) assert.match(app.criteria(data, caseId(number)), /Дополнительное исследование/);

  const listeners = {};
  const search = { value: 'мпа', addEventListener: (type, callback) => { listeners[type] = callback; } };
  const type = { value: '', addEventListener: (name, callback) => { listeners[name] = callback; } };
  const cards = data.media.map(medium => ({ id: medium.id }));
  const feedback = {};
  let answer = 'endo-agar';
  const form = {
    dataset: { mediaExercise: 'q-media-01' },
    addEventListener: (name, callback) => { listeners[name] = callback; },
    querySelector: () => feedback
  };
  app.bind({
    querySelector: selector => ({ '[data-media-search]': search, '[data-media-type]': type }[selector] ?? {}),
    querySelectorAll: selector => selector === '[data-medium-id]' ? cards : [form]
  }, data);
  for (const [query, id] of [['мпа', 'meat-peptone-agar'], ['мпб', 'meat-peptone-broth'],
    ['жса', 'egg-yolk-salt-agar'], ['эндо', 'endo-agar']]) {
    search.value = query;
    listeners.input();
    assert.deepEqual(cards.filter(card => !card.hidden).map(card => card.id), [id]);
  }
  const submit = () => listeners.submit({ preventDefault() {} });
  submit();
  assert.match(feedback.textContent, /^Неверно/);
  assert.match(app.exercises(data, true), /data-media-exercise="q-media-01"/);
  answer = 'sabouraud';
  submit();
  assert.match(feedback.textContent, /^Верно/);
  assert.match(app.exercises(data, true), /Нет ошибок/);
  assert.deepEqual([...stored.keys()], ['medzachet.microbiology.media.v1.q-media-01']);
});
