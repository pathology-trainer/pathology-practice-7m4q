(() => {
  const modes = { understand: 'Понять', exam: 'Выучить', recall: 'Повторить' };
  const statuses = {
    new: { label: 'Не начат', icon: 'unanswered' },
    started: { label: 'В процессе', icon: 'clock' },
    studied: { label: 'Изучен', icon: 'check' },
    review: { label: 'Требует повторения', icon: 'repeat' }
  };
  const filters = {
    all: ['Все', () => true],
    'not-studied': ['Не изученные', status => status !== 'studied'],
    studied: ['Изученные', status => status === 'studied'],
    review: ['На повторение', status => status === 'review']
  };
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const inline = value => escape(value)
    .replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\x60([^\x60\n]+)\x60/g,
      (_, bold, italic, code) => bold ? '<strong>' + bold + '</strong>' :
        italic ? '<em>' + italic + '</em>' : '<code>' + code + '</code>');
  const prose = value => value.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    for (const [tag, prefix] of [['ol', /^\d+\.\s+/], ['ul', /^-\s+/]]) {
      if (lines.every(line => prefix.test(line))) {
        return '<' + tag + '>' + lines.map(line => '<li>' + inline(line.replace(prefix, '')) + '</li>').join('') + '</' + tag + '>';
      }
    }
    return '<p>' + inline(block) + '</p>';
  }).join('');

  function icon(name) {
    return '<svg class="ico" aria-hidden="true"><use href="assets/mint/icons.svg#' + name + '"></use></svg>';
  }

  function comparison(table) {
    if (!table) return '';
    return '<div class="micro-rk-table" tabindex="0" role="region" aria-label="Сравнительная таблица"><table><thead><tr>' +
      table.headers.map(label => '<th scope="col">' + inline(label) + '</th>').join('') +
      '</tr></thead><tbody>' + table.rows.map(row => '<tr>' + row.map((cell, i) =>
        (i ? '<td>' : '<th scope="row">') + inline(cell) + (i ? '</td>' : '</th>')
      ).join('') + '</tr>').join('') + '</tbody></table></div>';
  }

  function markdown(value) {
    const blocks = [];
    const prefixes = [/^#{4,5} /, /^\|/, /^- /, /^\d+\. /, /^---$/];
    let previous = null;
    for (const raw of value.split('\n')) {
      const line = raw.trim();
      if (!line) {
        previous = null;
        continue;
      }
      const kind = prefixes.findIndex(pattern => pattern.test(line));
      if (kind === previous && kind !== 0 && kind !== 4) blocks.at(-1).lines.push(line);
      else blocks.push({ kind, lines: [line] });
      previous = kind;
    }
    return blocks.map(({ kind, lines }) => {
      if (kind === 0) {
        const [, hashes, title] = /^(#+) (.+)$/.exec(lines[0]);
        const level = hashes.length - 2;
        return '<h' + level + '>' + inline(title) + '</h' + level + '>';
      }
      if (kind === 1) {
        const [headers, , ...rows] = lines.map(line => line.slice(1, -1).split('|').map(cell => cell.trim()));
        return comparison({ headers, rows });
      }
      if (kind === 4) return '<hr>';
      return prose(lines.join('\n'));
    }).join('');
  }

  function bibliography(sources) {
    if (!sources?.length) return '';
    return '<details class="card micro-rk-details"><summary>Источники пакета</summary><ul>' +
      sources.map(({ code, label, url }) => {
        const citation = inline('[' + code + '] ' + (label || url));
        const link = url?.startsWith('https://')
          ? '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + citation + '</a>'
          : citation;
        return '<li>' + link + '</li>';
      }).join('') + '</ul></details>';
  }

  function sourceNote(value) {
    const parts = value.split(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g);
    const text = parts.map((part, index) => {
      if (index % 3 === 2) return '';
      if (index % 3 === 0) return inline(part);
      return '<a href="' + escape(parts[index + 1]) + '" target="_blank" rel="noopener noreferrer">' +
        inline(part) + '</a>';
    }).join('');
    return '<details class="card micro-rk-details"><summary>Источники</summary><p>' + text + '</p></details>';
  }

  function createColloquium({ questions, view, title, subtitle, storagePrefix, legacyReviewedKey, sourceGroups, studyCards = false }) {
    const illustration = view.endsWith('/treatment') ? 'capsules' : view.endsWith('/prevention') ? 'vial' : 'pages';
    const cover = '<img alt="" src="assets/mint/' + illustration + '.svg">';
    const key = storagePrefix + '.status.v1';
    function read(key) {
      try { return JSON.parse(localStorage.getItem(key)); }
      catch { return null; }
    }
    function load() {
      const legacy = legacyReviewedKey ? read(legacyReviewedKey) : null;
      const saved = read(key);
      return new Map(questions.map(({ id }) => {
        const current = saved?.[id];
        return [id, Object.hasOwn(statuses, current)
          ? current : Array.isArray(legacy) && legacy.includes(id) ? 'studied' : 'new'];
      }));
    }
    function save(id, status) {
      const saved = read(key);
      const entries = Object.fromEntries(questions.flatMap(question =>
        Object.hasOwn(statuses, saved?.[question.id]) ? [[question.id, saved[question.id]]] : []));
      entries[id] = status;
      localStorage.setItem(key, JSON.stringify(entries));
    }
    function link(url, label, cls = '', selected = false) {
      return '<a class="' + cls + '" href="#' + view + (url ? '/' + url : '') +
        '" data-view="' + view + '"' + (url ? ' data-mode="' + url + '"' : '') +
        (selected ? ' aria-current="page"' : '') + '>' + label + '</a>';
    }
    function badge(status) {
      const { label, icon } = statuses[status];
      return '<span class="micro-rk-state" data-status="' + status + '" title="' + label +
        '"><svg class="ico" aria-hidden="true"><use href="assets/mint/icons.svg#' + icon +
        '"></use></svg><span class="mint-sr">' + label + '</span></span>';
    }
    function render(main, route, trail) {
      const [number, requestedMode] = route;
      const q = questions.find(question => String(question.number) === number);
      const mode = Object.hasOwn(modes, requestedMode) ? requestedMode : 'understand';
      const progress = load();
      let current = q ? progress.get(q.id) : null;
      let message = '';
      if (current === 'new') {
        try { save(q.id, 'started'); current = 'started'; }
        catch { message = 'Не удалось сохранить статус в этом браузере'; }
      }
      const breadcrumb = q ? trail.replace('</nav>', '<span aria-hidden="true">/</span>' +
        link('', escape(title)) + '</nav>') : trail;

      if (!q) {
        const filter = Object.hasOwn(filters, number) ? number : 'all';
        const studied = [...progress.values()].filter(status => status === 'studied').length;
        const percent = questions.length ? Math.round(studied * 100 / questions.length) : 0;
        const visible = questions.filter(question => filters[filter][1](progress.get(question.id)));
        main.innerHTML = breadcrumb + '<header class="intro mint-section-head">' + cover + '<h1>' + escape(title) +
          '</h1><p>' + escape(subtitle) + ' · ' + questions.length + (studyCards ? ' карточек' : ' вопросов') + '</p></header>' +
          '<div class="micro-rk-count"><span>Изучено: ' + studied + ' из ' + questions.length +
          '</span><strong>' + percent + '%</strong><progress class="micro-rk-progress" aria-label="Завершение коллоквиума" max="100" value="' + percent + '"></progress></div>' +
          '<nav class="micro-rk-nav micro-rk-filters" aria-label="' + (studyCards ? 'Фильтры карточек' : 'Фильтры вопросов') + '">' +
          Object.entries(filters).map(([id, [label, matches]]) => {
            const count = [...progress.values()].filter(matches).length;
            return link(id === 'all' ? '' : id, label + ' <span class="filter-count">' + count + '</span>', 'btn secondary', id === filter);
          }).join('') +
          (studyCards ? link('tables', 'Сводная таблица', 'btn secondary') : '') +
          '</nav><input class="rk-find" type="search" enterkeyhint="go" aria-label="Номер или тема в этом списке" placeholder="Номер или тема в этом списке"><p role="status" class="rk-empty" hidden>Совпадений нет. Проверьте номер или фильтр.</p><section class="list micro-rk-list" aria-label="' + (studyCards ? 'Карточки препаратов' : 'Вопросы коллоквиума') + '">' + (visible.length
            ? visible.map(question => link(question.number, '<span>' + question.number + '</span><span class="details">' +
              escape(question.official_question) + '</span>' + badge(progress.get(question.id)), 'listrow')).join('')
            : '<p class="card">В этой категории пока нет ' + (studyCards ? 'карточек' : 'вопросов') + '.</p>') + '</section>';
        const field = main.querySelector('.rk-find');
        if (field && visible.length) {
          const rows = [...main.querySelectorAll('.micro-rk-list .listrow')];
          const clean = text => text.toLowerCase().replaceAll('ё', 'е').trim();
          function narrow() {
            const term = clean(field.value).replace(/^№\s*/, '');
            rows.forEach((row, i) => {
              row.hidden = /^\d+$/.test(term) ? visible[i].number !== Number(term)
                : !clean(visible[i].official_question).includes(term);
            });
            main.querySelector('.rk-empty').hidden = rows.some(row => !row.hidden);
          }
          field.value = history.state?.listQuery || '';
          narrow();
          field.addEventListener('input', () => {
            history.replaceState({...history.state, listQuery:field.value}, '');
            narrow();
          });
          field.addEventListener('keydown', event => {
            if (event.key === 'Enter') rows.find(row => !row.hidden)?.click();
          });
        } else if (field) field.hidden = true;
        return;
      }

      function recordActivity() {
        if (typeof learningActivity === "undefined") return;
        const studied = [...load().values()].filter(status => status === 'studied').length;
        const completed = studied === questions.length;
        learningActivity.record({
          disciplineId: 'microbiology', discipline: 'Микробиология', icon: 'microbe',
          sectionId: view, section: title, materialId: studyCards ? 'drugs' : 'theory',
          type: (studyCards ? 'Карточки · ' : 'Теория · ') + modes[mode], mode, questionId: q.id,
          progress: { value: studied, total: questions.length, label: 'Изучено' },
          completed, href: '#' + view + '/' + q.number + '/' + mode,
          action: completed ? 'Повторить' : 'Продолжить'
        });
      }
      recordActivity();

      const answer = q.markdown_modes ? markdown(q.markdown_modes[mode])
        : mode === 'exam' ? q.exam_answer.map(block => '<h2>' + inline(block.title) + '</h2>' + prose(block.text)).join('') + comparison(q.comparison)
          : prose(q[mode]);
      const extras = q.markdown_modes
        ? q.source_note ? sourceNote(q.source_note) : bibliography(sourceGroups[q.source_group].references)
        : '<details class="card micro-rk-details"><summary>Термины</summary><dl>' + q.terms.map(term =>
          '<dt><strong>' + inline(term.term) + '</strong></dt><dd>' + inline(term.definition) + '</dd>').join('') + '</dl></details>' +
          '<section class="article-section"><h2>Самопроверка</h2>' + q.self_check.map(check =>
          '<details class="card micro-rk-details"><summary>' + inline(check.question) + '</summary>' + prose(check.answer) + '</details>').join('') + '</section>' +
          '<details class="card micro-rk-details"><summary>Типичные ошибки</summary><ul>' + q.typical_errors.map(error => '<li>' + inline(error) + '</li>').join('') + '</ul></details>';
      main.innerHTML = '<article class="mint-reading micro-rk">' + breadcrumb +
        '<header class="intro' + (studyCards ? ' mint-section-head' : '') + '">' + (studyCards ? cover : '') + '<p>' + (studyCards ? 'Карточка ' : 'Вопрос ') + q.number + ' из ' + questions.length + '</p><h1>' + escape(q.official_question) + '</h1></header>' +
        '<nav class="micro-rk-nav" aria-label="Режим изучения">' + Object.entries(modes).map(([id, label]) =>
          link(q.number + '/' + id, label, 'btn secondary', id === mode)).join('') + '</nav>' +
        '<div class="article-section micro-rk-answer">' + answer + '</div>' + extras +
        '<div class="micro-rk-nav micro-rk-actions" role="group" aria-label="Статус изучения">' +
        '<button id="micro-rk-reviewed" type="button" class="btn secondary" aria-pressed="' + (current === 'studied') + '">' + icon(statuses.studied.icon) + 'Изучено</button>' +
        '<button id="micro-rk-repeat" type="button" class="btn secondary" aria-pressed="' + (current === 'review') + '">' + icon(statuses.review.icon) + 'На повторение</button></div>' +
        '<p id="micro-rk-status" role="status">' + message + '</p>' +
        '<nav class="micro-rk-nav micro-rk-neighbors" aria-label="' + (studyCards ? 'Соседние карточки' : 'Соседние вопросы') + '">' +
          (q.number > 1 ? link((q.number - 1) + '/' + mode, icon('arrow-left') + 'Предыдущий', 'btn secondary') : '') +
          (q.number < questions.length ? link((q.number + 1) + '/' + mode, 'Следующий' + icon('arrow-right'), 'btn micro-rk-next') : '') +
        '</nav></article>';

      const article = main.querySelector('.micro-rk-answer');
      const headings = Array.from(article?.querySelectorAll?.('h2,h3') || []);
      if (headings.length > 1) {
        const toc = document.createElement('details');
        toc.className = 'reading-contents';
        toc.innerHTML = '<summary>Разделы ответа</summary>';
        for (const heading of headings) {
          const jump = document.createElement('button');
          jump.type = 'button';
          jump.textContent = heading.textContent;
          jump.addEventListener('click', () => {
            toc.open = false;
            heading.tabIndex = -1;
            heading.focus({preventScroll:true});
            heading.scrollIntoView();
          });
          toc.append(jump);
        }
        article.before(toc);
      }
      const study = main.querySelector('#micro-rk-reviewed');
      const repeat = main.querySelector('#micro-rk-repeat');
      const status = main.querySelector('#micro-rk-status');
      function toggle(target) {
        const next = load().get(q.id) === target ? 'started' : target;
        try {
          save(q.id, next);
          study.setAttribute('aria-pressed', String(next === 'studied'));
          repeat.setAttribute('aria-pressed', String(next === 'review'));
          status.textContent = statuses[next].label;
          recordActivity();
        } catch { status.textContent = 'Не удалось сохранить статус в этом браузере'; }
      }
      study.addEventListener('click', () => toggle('studied'));
      repeat.addEventListener('click', () => toggle('review'));
    }
    render.summary = () => {
      const states = [...load().values()];
      return {
        total: states.length,
        completed: states.filter(status => status === 'studied').length,
        review: states.filter(status => status === 'review').length
      };
    };
    return render;
  }
  window.createMicrobiologyColloquium = createColloquium;
  window.renderMicrobiologyComparisons = (main, trail, supplements, title = 'Сравнительные таблицы') => {
    main.innerHTML = '<article class="mint-reading micro-rk">' + trail +
      '<header class="intro"><h1>' + escape(title) + '</h1></header>' +
      supplements.map(({ title, markdown: body }) =>
        '<details class="card micro-rk-details"><summary>' + escape(title) +
        '</summary><div class="micro-rk-answer">' + markdown(body) + '</div></details>').join('') +
      '</article>';
  };
  window.renderMicrobiologyRk1 = createColloquium({
    questions: window.microbiologyRk1,
    view: 'micro-rk1',
    title: 'Первый коллоквиум',
    subtitle: 'Микробиология · III семестр',
    storagePrefix: 'medzachet.microbiology.s03.rk01',
    legacyReviewedKey: 'medzachet.microbiology.s03.rk01.reviewed.v1'
  });
})();
