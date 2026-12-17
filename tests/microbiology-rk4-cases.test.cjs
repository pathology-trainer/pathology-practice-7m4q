const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const data = require('../data/microbiology-rk4-cases.json');
const theory = require('../data/microbiology-rk4.json');

const fields = Object.keys(data.rubric);
const script = readFileSync(path.join(__dirname, '../js/microbiology-rk4-cases.js'), 'utf8');

test('all 12 original cases retain IDs, exact statements, complete answers and valid links', () => {
  assert.equal(data.schema_version, '1.0.0');
  assert.equal(data.cases.length, 12);
  assert.equal(fields.length, 5);
  const ids = new Set(data.cases.map(item => item.case_id));
  assert.equal(ids.size, 12);
  const content = JSON.stringify(data.cases.map(item => [item.case_id, item.raw]));
  assert.equal(createHash('sha256').update(content).digest('hex'),
    'c9b4323094739565bb693c4240d35d1eb5a80717c29faa0d96619dd4fd17109e');

  for (const [index, item] of data.cases.entries()) {
    assert.equal(item.number, index + 1);
    assert.deepEqual(Object.keys(item.answer).sort(), [...fields].sort());
    assert.ok(fields.every(field => item.answer[field].trim()));
    assert.ok(data.groups.some(group => group.id === item.group));
    assert.ok(item.compare_with.length > 0 && item.compare_with.every(id => ids.has(id) && id !== item.case_id));
    assert.ok(item.theory_question_numbers.every(number => theory.questions.some(question => question.number === number)));
    assert.ok(item.source_refs.every(id => Object.hasOwn(data.sources, id)));
    assert.ok(Number.isInteger(item.quiz.correct_index) && item.quiz.options[item.quiz.correct_index]?.trim());
    assert.equal(item.visual.schematic, true);
  }
  assert.equal(data.cases[4].review.class_note_status, 'missing');
  assert.ok(!data.cases[4].class_note);
  for (const number of [8, 10, 12]) assert.ok(data.cases[number - 1].review.flags.length > 0);
});

function harness(initial = []) {
  const saved = new Map(initial);
  const activity = [];
  const window = { matchMedia: () => ({ matches: true }) };
  const localStorage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value)
  };
  vm.runInNewContext(script, {
    localStorage, learningActivity: { record: entry => activity.push(entry) }, window,
    FormData: class { constructor(form) { return Object.entries(form.values); } }
  });

  const listeners = {};
  const elements = new Map();
  const root = {
    addEventListener: (type, callback) => { listeners[type] = callback; },
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, { focus() {} });
      return elements.get(selector);
    }
  };
  const main = { querySelector: () => root };
  return {
    saved, activity,
    render(...route) {
      window.renderMicrobiologyRk4Cases(main, route, '', data);
      return main.innerHTML;
    },
    click(action) {
      listeners.click({ target: { closest: () => ({ hasAttribute: attribute => attribute === action }) } });
      return main.innerHTML;
    },
    input(key, value) {
      listeners.input({ target: {
        dataset: { caseText: key }, value, hasAttribute: attribute => attribute === 'data-case-text'
      } });
    },
    submit(marks) {
      listeners.submit({ preventDefault() {}, target: { matches: () => true, values: marks } });
    }
  };
}

test('every lab uses its source statement, rubric and quiz, and every new exam hides the teaching material', () => {
  const ui = harness();
  for (const item of data.cases) {
    const lab = ui.render('lab', String(item.number));
    assert.ok(lab.includes(item.raw));
    assert.match(lab, /Учебная схема/);
    assert.match(lab, /data-case-quiz/);
    for (const field of fields) assert.ok(lab.includes(data.rubric[field]));
    const exam = ui.render('exam', String(item.number));
    assert.ok(exam.includes(item.raw));
    assert.equal((exam.match(/<textarea /g) || []).length, 5);
    assert.doesNotMatch(exam, /data-case-answer|data-case-quiz|rk4-case-visual|rk4-case-bank/);
  }
});

test('a draft survives reload, reveal precedes self-assessment, only weak criteria enter written review', () => {
  const legacy = 'pathologyTrainerProgressV1';
  const ui = harness([[legacy, '{"totalAttempts":123}']]);
  ui.render('exam', '6');
  ui.input(fields[0], '<черновик>');
  const reloaded = harness(ui.saved);
  assert.match(reloaded.render('exam', '6'), /&lt;черновик&gt;/);
  assert.match(reloaded.click('data-case-reveal'), /Полный ответ/);
  const marks = Object.fromEntries(fields.map(key => [key, key === fields[0] ? 'partial' : 'yes']));
  reloaded.submit(marks);
  const repeat = reloaded.render('repeat', '6');
  assert.match(repeat, /На повторение/);
  assert.equal((repeat.match(/<textarea /g) || []).length, 1);
  reloaded.click('data-case-reveal');
  reloaded.submit({ [fields[0]]: 'yes' });
  assert.match(reloaded.render('repeat'), /Нет задач на повторение/);
  assert.equal(reloaded.activity.at(-1).href, '#micro-rk4/cases/lab/6');
  assert.equal(reloaded.activity.at(-1).progress.value, 1);
  assert.equal(reloaded.saved.get(legacy), '{"totalAttempts":123}');
});

test('comparison shows shared and differing findings, and atlas links all cases', () => {
  const ui = harness();
  const comparison = ui.render('compare', '6', '7');
  assert.match(comparison, /Задачи № 6 и № 7/);
  assert.match(comparison, /Совпадает/);
  assert.match(comparison, /Различается/);
  assert.equal(ui.activity.at(-1).href, '#micro-rk4/cases/compare/6/7');
  const atlas = ui.render('atlas');
  for (const item of data.cases) assert.ok(atlas.includes('href="#micro-rk4/cases/lab/' + item.number + '"'));
});

test('scheduled recall is hidden until due and does not reveal a saved answer', () => {
  const item = data.cases[5];
  const key = 'medzachet.microbiology.s05.rk04.cases.v1.' + item.case_id;
  const saved = { lastQuizChoice: item.quiz.correct_index, intervalDays: 1 };
  const future = harness([[key, JSON.stringify({ ...saved, nextReview: Date.now() + 86400000 })]]);
  assert.match(future.render('repeat'), /Нет задач на повторение/);
  const due = harness([[key, JSON.stringify({ ...saved, nextReview: Date.now() - 100 })]]);
  const html = due.render('repeat', '6');
  assert.match(html, /data-case-quiz/);
  assert.doesNotMatch(html, / checked|recall-options" open/);
  assert.equal(due.activity.at(-1).href, '#micro-rk4/cases/repeat/6');
  for (const [index, option] of item.quiz.options.entries()) {
    const label = html.split('name="case-quiz-option" value="' + index + '"')[1].split('</label>')[0];
    assert.ok(label.includes(option));
  }
});

test('case tabs keep the active number and omit legacy modes', () => {
  const ui = harness();
  for (const mode of ['lab', 'compare', 'exam']) {
    const html = ui.render(mode, '6');
    const nav = html.match(/<nav class="rk4-case-modes"[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.deepEqual([...nav.matchAll(/href="#micro-rk4\/cases\/([^"]+)"/g)].map(m => m[1]),
      ['lab/6','compare/6','exam/6']);
    assert.doesNotMatch(html, /cases\/(atlas|repeat)/);
  }
});
