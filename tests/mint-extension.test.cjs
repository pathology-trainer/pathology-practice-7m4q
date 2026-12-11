
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./helpers/trainer.cjs');

test('all 596 bank IDs stay unique within their own RK', () => {
  const sizes = [251, 188, 157];
  const files = ['questions.js', 'rk2-questions.js', 'rk3-questions.js'];
  for (const [index, file] of files.entries()) {
    const trainer = app({ file: 'data/' + file });
    assert.equal(trainer.questions.length, sizes[index]);
    assert.equal(new Set(trainer.questions.map(question => question.id)).size, sizes[index]);
  }
});

test('direct question-bank entry keeps the real rubric and search controls', () => {
  const trainer = app({ search: '?mode=bank' });
  assert.match(trainer.html(), /id="bankSearch"/);
  assert.equal([...trainer.html().matchAll(/data-bank-id=/g)].length, 157);
});

test('a selecting action reports pressed state while an exam hides the verdict', () => {
  const trainer = app();
  trainer.start('exam', false, 20);
  const question = trainer.questions[0];
  trainer.option(question.correct[0]);
  assert.match(trainer.html(), /data-option="\d+" aria-pressed="true"/);
  assert.doesNotMatch(trainer.html(), /Верный вариант|Неверный вариант/);
  assert.match(trainer.html(), /aria-current="step"/);
});
