/* Search public question titles and identifiers without loading a trainer session. */
const materialSearch = (() => {
  function normalize(value) {
    return String(value).toLowerCase().replaceAll('ё', 'е')
      .replace(/[^a-zа-я0-9]+/g, ' ')
      .replace(/([а-я])(\d)/g, '$1 $2').trim().split(/\s+/)
      .map(word => ({микроба:'микробиология', микра:'микробиология', микру:'микробиология', микре:'микробиология',
        патола:'патология', задания:'вопрос', задание:'вопрос', вопросы:'вопрос',
        кейс:'задача', вопроса:'вопрос', задачи:'задача', задачу:'задача', клиническая:'задача', ситуационная:'задача'})[word] || word)
      .join(' ');
  }

  function indexed(entry) {
    const title = normalize(entry.label);
    const meta = normalize([entry.detail, entry.terms].join(' '));
    return {...entry, title, meta, text: title + ' ' + meta};
  }

  function find(items, value, kind = '') {
    const query = normalize(value).replace(/рк (\d+) (\d+)$/, 'рк $1 вопрос $2');
    if (!query) return [];
    const words = query.split(' ');
    const rk = query.match(/(?:^| )рк (\d+)(?: |$)/)?.[1];
    const number = query.match(/(?:^| )(?:вопрос|задача|карточка|id) (\d+)(?: |$)/)?.[1];
    const hits = [];
    for (const item of items) {
      if (kind && item.kind !== kind) continue;
      const exact = item.title === query || item.aliases?.some(alias => normalize(alias) === query);
      if (!exact) {
        if (rk && !(' ' + item.meta + ' ' + item.title + ' ').includes(' рк ' + rk + ' ')) continue;
        if (number && String(item.number) !== number) continue;
        if (!words.every(word => /^\d+$/.test(word)
          ? (' ' + item.text + ' ').includes(' ' + word + ' ') : item.text.includes(word))) continue;
      }
      const score = exact ? 100 : number ? 80 : item.title.startsWith(query) ? 50 :
        item.title.includes(query) ? 40 : item.number && words.includes(String(item.number)) ? 25 : 0;
      hits.push({item, score});
    }
    return hits.sort((a,b) => b.score - a.score).map(hit => hit.item);
  }

  function questions(items, rk) {
    return items.map(q => ({
      label:q.official_question, number:q.number, kind:'Вопросы',
      detail:'Микробиология · РК ' + rk + ' · вопрос ' + q.number,
      href:rk === 1 ? '#micro-rk1/' + q.number : '#micro-rk4/theory/' + q.number
    }));
  }

  function tables(items, path) {
    return items.map((item, index) => ({
      label:item.title, detail:'Микробиология · РК 4 · таблица', kind:'Таблицы',
      href:'#micro-rk4/' + path + '/' + (index + 1)
    }));
  }

  async function load(file) {
    const response = await fetch('data/' + file);
    if (!response.ok) throw new Error(file);
    if (file.endsWith('.json')) return response.json();
    // The existing bank files wrap JSON in an assignment. Never evaluate the script.
    const source = await response.text();
    const match = source.match(/window\.PATHOLOGY_QUESTIONS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/);
    if (!match) throw new Error(file);
    return JSON.parse(match[1]);
  }

  async function build() {
    const sources = [
      load('microbiology-rk4.json').then(data => [
        ...questions(data.questions, 4), ...tables(data.supplements, 'comparisons')
      ]),
      load('microbiology-rk4-cases.json').then(data => data.cases.map(item => ({
        label:item.name + ' · ' + item.label, kind:'Задачи', number:item.number,
        detail:'Микробиология · РК 4 · задача ' + item.number,
        terms:item.visual.method + ' ' + item.visual.sample,
        href:'#micro-rk4/cases/lab/' + item.number
      }))),
      load('microbiology-rk4-drugs.json').then(data =>
        Object.entries(data.sections).flatMap(([key, section]) => [
          ...section.cards.map(card => ({
            label:card.official_question, number:card.number, kind:'Препараты',
            detail:'Микробиология · РК 4 · ' + (key === 'prevention' ? 'вакцины' : 'лечение') + ' · карточка ' + card.number,
            href:'#micro-rk4/' + key + '/' + card.number
          })),
          ...tables(section.supplements || [], key + '/tables')
        ])),
      load('microbiology-culture-media.v1.json').then(data => data.media.map(item => ({
        label:item.name, detail:'Микробиология · РК 4 · питательные среды', kind:'Среды',
        aliases:item.aliases, terms:[item.abbreviation, ...item.aliases].join(' '), href:'#micro-rk4/cases/media/' + item.id
      }))),
      ...['questions.js','rk2-questions.js','rk3-questions.js'].map((file, i) =>
        load(file).then(bank => bank.map(q => ({
          label:q.question, number:q.id, kind:'Вопросы',
          detail:'Патология · РК ' + (i+1) + ' · вопрос ' + q.id,
          terms:'ID ' + q.id, href:'rk' + (i+1) + '.html?mode=bank&question=' + q.id
        }))))
    ];
    const results = await Promise.allSettled(sources);
    return {
      items:results.flatMap(result => result.status === 'fulfilled' ? result.value : []),
      partial:results.some(result => result.status === 'rejected')
    };
  }
  return {indexed, find, questions, build};
})();
