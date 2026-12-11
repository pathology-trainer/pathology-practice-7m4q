const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = name => fs.readFileSync(path.join(__dirname, '..', 'js', name), 'utf8');

test('recent learning restores independent activity across a reload and deduplicates by material', () => {
  let time = 100;
  const storage = {};
  Object.defineProperties(storage, {
    getItem: { value: key => storage[key] ?? null },
    setItem: { value: (key, value) => { storage[key] = value; } },
    removeItem: { value: key => { delete storage[key]; } }
  });
  const question = number => ({
    number, id: 'q' + number, official_question: 'Test', understand: 'Explanation', recall: 'Recall',
    exam_answer: [], self_check: [], terms: [], typical_errors: []
  });
  function load() {
    const window = { microbiologyRk1: [question(1), question(2)] };
    const scope = vm.createContext({ localStorage: storage, Date: { now: () => ++time }, window });
    vm.runInContext(script('mint-progress.js') + '\n' + script('microbiology-rk1.js'), scope);
    return { window, activity: vm.runInContext('learningActivity', scope) };
  }
  const { activity, window } = load();
  assert.equal(activity.recent().length, 0);
  const controls = new Map();
  const main = { querySelector(id) {
    const control = { addEventListener(_event, click) { this.click = click; }, setAttribute() {} };
    controls.set(id, control);
    return control;
  } };
  window.renderMicrobiologyRk1(main, ['1', 'understand'], '<nav></nav>');
  storage.setItem('pathologyTrainerActiveSessionV1', JSON.stringify({
    mode: 'exam', ids: [30, 31], index: 1, startedAt: ++time, answers: {30: { selected: [0] }}
  }));
  assert.equal(activity.recent()[0].href, 'rk1.html?mode=resume');
  assert.equal(activity.recent()[0].questionId, 31);
  window.renderMicrobiologyRk1(main, ['2', 'recall'], '<nav></nav>');
  const restored = load().activity.recent();
  assert.equal(restored.length, 2);
  assert.equal(restored[0].href, '#micro-rk1/2/recall');
  assert.equal(restored[0].progress.value, 0);
  assert.equal(restored[1].progress.value, 1);
  controls.get('#micro-rk-reviewed').click();
  assert.equal(load().activity.recent()[0].progress.value, 1);

  const session = JSON.parse(storage.getItem('pathologyTrainerActiveSessionV1'));
  activity.record(activity.test(1, session, 1));
  storage.removeItem('pathologyTrainerActiveSessionV1');
  const completed = load().activity.recent()[0];
  assert.equal(completed.completed, true);
  assert.equal(completed.href, 'rk1.html?mode=exam');
});
