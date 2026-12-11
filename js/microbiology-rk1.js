(() => {
  const questions = window.microbiologyRk1;
  const modes = { understand: 'Понять', exam: 'Выучить', recall: 'Повторить' };
  const key = 'medzachet.microbiology.s03.rk01.reviewed.v1';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const inline = value => escape(value)
    .replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g,
      (_, bold, italic) => bold ? '<strong>' + bold + '</strong>' : '<em>' + italic + '</em>');
  const prose = value => value.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    for (const [tag, prefix] of [['ol', /^\d+\.\s+/], ['ul', /^-\s+/]]) {
      if (lines.every(line => prefix.test(line))) {
        return '<' + tag + '>' + lines.map(line => '<li>' + inline(line.replace(prefix, '')) + '</li>').join('') + '</' + tag + '>';
      }
    }
    return '<p>' + inline(block) + '</p>';
  }).join('');

  function reviewed() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return new Set(Array.isArray(saved) ? saved.filter(id => questions.some(q => q.id === id)) : []);
    } catch { return new Set(); }
  }

  function link(url, label, cls = '', selected = false) {
    return '<a class="' + cls + '" href="#micro-rk1' + (url ? '/' + url : '') +
      '" data-view="micro-rk1"' + (url ? ' data-mode="' + url + '"' : '') +
      (selected ? ' aria-current="page"' : '') + '>' + label + '</a>';
  }

  function comparison(table) {
    if (!table) return '';
    return '<div class="micro-rk-table" tabindex="0" role="region" aria-label="Сравнительная таблица"><table><thead><tr>' +
      table.headers.map(label => '<th scope="col">' + inline(label) + '</th>').join('') +
      '</tr></thead><tbody>' + table.rows.map(row => '<tr>' + row.map((cell, i) =>
        (i ? '<td>' : '<th scope="row">') + inline(cell) + (i ? '</td>' : '</th>')
      ).join('') + '</tr>').join('') + '</tbody></table></div>';
  }

  function render(main, route) {
    const [number, requestedMode] = route;
    const q = questions.find(question => String(question.number) === number);
    const mode = Object.hasOwn(modes, requestedMode) ? requestedMode : 'understand';
    const seen = reviewed();
    const breadcrumb = '<nav class="breadcrumb micro-rk-nav" aria-label="Путь"><a href="#catalog" data-view="catalog">Курсы</a><span>/</span>' +
      (q ? link('', 'Микробиология · РК 1') : '<span>Микробиология</span>') + '</nav>';

    if (!q) {
      main.innerHTML = breadcrumb + '<header class="intro"><h1>Первый коллоквиум</h1><p>Микробиология · III семестр · 20 вопросов</p></header>' +
        '<p class="micro-rk-count">Отмечено изученными: ' + seen.size + ' из ' + questions.length + '</p>' +
        '<section class="list micro-rk-list" aria-label="Вопросы коллоквиума">' + questions.map(question =>
          link(question.number, '<span>' + question.number + '</span><span class="details">' +
            escape(question.official_question) + (seen.has(question.id) ? '<small>Изучено</small>' : '') + '</span>', 'listrow')
        ).join('') + '</section>';
      return;
    }

    const answer = mode === 'exam'
      ? q.exam_answer.map(block => '<h2>' + inline(block.title) + '</h2>' + prose(block.text)).join('') + comparison(q.comparison)
      : prose(q[mode]);
    main.innerHTML = '<article class="mint-reading micro-rk">' + breadcrumb +
      '<header class="intro"><p>Вопрос ' + q.number + ' из ' + questions.length + '</p><h1>' + escape(q.official_question) + '</h1></header>' +
      '<nav class="micro-rk-nav" aria-label="Режим изучения">' + Object.entries(modes).map(([id, label]) =>
        link(q.number + '/' + id, label, 'btn secondary', id === mode)).join('') + '</nav>' +
      '<div class="article-section micro-rk-answer">' + answer + '</div>' +
      '<details class="card micro-rk-details"><summary>Термины</summary><dl>' + q.terms.map(term =>
        '<dt><strong>' + inline(term.term) + '</strong></dt><dd>' + inline(term.definition) + '</dd>').join('') + '</dl></details>' +
      '<section class="article-section"><h2>Самопроверка</h2>' + q.self_check.map(check =>
        '<details class="card micro-rk-details"><summary>' + inline(check.question) + '</summary>' + prose(check.answer) + '</details>').join('') + '</section>' +
      '<details class="card micro-rk-details"><summary>Типичные ошибки</summary><ul>' + q.typical_errors.map(error => '<li>' + inline(error) + '</li>').join('') + '</ul></details>' +
      '<button id="micro-rk-reviewed" type="button" class="btn secondary" aria-pressed="' + seen.has(q.id) + '">Изучено</button>' +
      '<p id="micro-rk-status" role="status"></p>' +
      '<nav class="micro-rk-nav" aria-label="Соседние вопросы">' +
        (q.number > 1 ? link((q.number - 1) + '/' + mode, '← Предыдущий', 'btn secondary') : '') +
        (q.number < questions.length ? link((q.number + 1) + '/' + mode, 'Следующий →', 'btn') : '') +
      '</nav></article>';

    const button = main.querySelector('#micro-rk-reviewed');
    const status = main.querySelector('#micro-rk-status');
    button.addEventListener('click', () => {
      const next = reviewed();
      const marked = !next.has(q.id);
      if (marked) next.add(q.id);
      else next.delete(q.id);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
        button.setAttribute('aria-pressed', String(marked));
        status.textContent = marked ? 'Отмечено как изученное' : 'Отметка снята';
      } catch { status.textContent = 'Не удалось сохранить отметку в этом браузере'; }
    });
  }
  window.renderMicrobiologyRk1 = render;
})();
