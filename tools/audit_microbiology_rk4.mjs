import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const [sourceDir, ...browserFingerprints] = process.argv.slice(2);
assert.ok(sourceDir, 'Usage: node audit_microbiology_rk4.mjs SOURCE_DIR [BROWSER_FINGERPRINT ...]');
const labels = { 'Понять': 'understand', 'Выучить': 'exam', 'Повторить': 'recall' };
const questions = [];
const supplemental = new Map();
const files = (await readdir(sourceDir)).filter(name => /^Microbiology_RK4_Questions_.*\.md$/.test(name)).sort();
assert.equal(files.length, 5);
for (const file of files) {
  const markdown = (await readFile(join(sourceDir, file), 'utf8')).replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const parts = markdown.split(/^## (.+)\n/m);
  const references = [...markdown.slice(0, markdown.indexOf('## Вопрос №')).matchAll(
    /^(?:- )?(?:\*\*)?\[([ДК]\d+)\](?:\*\*)? (.+)$/gm
  )].map(([, code, label]) => [code, label.match(/https:\/\/\S+/)?.[0] ?? null]);
  for (let index = 1; index < parts.length; index += 2) {
    const body = parts[index + 1].trim().replace(/\n\n---$/, '');
    const question = /^Вопрос № (\d+)\. (.+)$/.exec(parts[index]);
    if (!question) {
      supplemental.set(parts[index], body);
      continue;
    }
    const modes = body.split(/^### (.+)\n/m);
    assert.equal(modes.length, 7);
    questions.push({ number: Number(question[1]), title: question[2], references,
      modes: Object.fromEntries([1, 3, 5].map(i => [labels[modes[i]], modes[i + 1].trim()])) });
  }
}
assert.deepEqual(questions.map(q => q.number), Array.from({ length: 20 }, (_, i) => i + 1));
assert.equal(new Set(questions.map(q => q.title)).size, 20);

const normalize = value => value.replace(/\s+/g, ' ').trim();
function plain(markdown) {
  return normalize(markdown.split('\n').filter(line => !/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(line))
    .map(line => line.replace(/^#{4,5} |^- |^\d+\. /, '').replaceAll('|', ' ')
      .replace(/\*\*([^*]+)\*\*|\*([^*]+)\*|\x60([^\x60]+)\x60/g,
        (_, bold, italic, code) => bold ?? italic ?? code)).join(' '));
}

function fingerprint(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return (hash >>> 0).toString(16);
}

const rows = [];
const uniqueAnswers = new Set();
for (const question of questions) {
  for (const [mode, markdown] of Object.entries(question.modes)) {
    const text = plain(markdown);
    assert.ok(text.length > 0, 'Empty mode for question ' + question.number);
    assert.ok(!uniqueAnswers.has(text), 'Duplicate mode for question ' + question.number);
    uniqueAnswers.add(text);
    const tables = (markdown.match(/^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/gm) ?? []).length;
    const headings = (markdown.match(/^#{4,5} /gm) ?? []).length;
    const links = question.references.filter(([, url]) => url).length;
    rows.push([question.number, mode, fingerprint(text), text.length, tables, headings, links]);
  }
}
assert.equal(rows.length, 60);
const expected = fingerprint(rows.map(row => row.join(',')).join('\n'));
for (const actual of browserFingerprints) {
  assert.equal(actual, expected, 'The browser rendering and original Markdown differ');
}

console.log('number,mode,text fingerprint,char count,tables,headings,source links');
for (const row of rows) console.log(row.join(','));
console.log('Browser audit fingerprint:', expected);
console.log('Matching browser runs:', browserFingerprints.length);
console.log('Tables in 60 modes:', rows.reduce((total, row) => total + row[4], 0));
console.log('Headings in 60 modes:', rows.reduce((total, row) => total + row[5], 0));
for (const number of [1, 5, 9, 14, 18]) {
  const urls = questions[number - 1].references.flatMap(([, url]) => url ? [url] : []);
  console.log('Source URLs for question', number, urls.length, fingerprint(urls.join('\n')));
}
for (const name of [
  'Сравнительная таблица возбудителей ИППП',
  'Итоговая сравнительная таблица всех зоонозных инфекций',
  'Все пять вакцин РК-4 — учебная сводка'
]) {
  console.log(name, fingerprint(plain(supplemental.get(name))));
}
