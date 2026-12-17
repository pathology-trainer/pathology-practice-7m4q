(() => {
  const base = '#micro-rk4/cases';
  const storagePrefix = 'medzachet.microbiology.s05.rk04.cases.v1.';
  const modes = {
    lab: 'Разбор', compare: 'Сравнение', atlas: 'Атлас связей',
    exam: 'Экзамен', repeat: 'Повторение'
  };
  const ratings = { yes: 'Воспроизвёл', partial: 'Частично', no: 'Пропустил или ошибся' };
  const deadlines = {
    department_unverified: 'Срок выдачи по кафедральной методике не подтверждён.',
    source_based_estimate: 'Ориентировочный срок по источникам. Кафедральный срок требует сверки.'
  };
  const visualTitles = {
    yeast: 'Морфология клеток', blood_culture: 'Результат гемокультуры',
    paired_sera: 'Первичный титр', direct: 'Прямое обнаружение',
    titer: 'Шкала разведений', spiral: 'Спиральная морфология',
    screen: 'Результат скрининга', complement_fixation: 'Индикатор РСК',
    negative: 'Результат микроскопии', rif: 'Периферическое свечение'
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
  const href = (mode, item, other) => [base, mode, item?.number, other?.number].filter(Boolean).join('/');
  const raw = item => `<section class="rk4-case-original"><h3>Исходный бланк</h3><p>${escape(item.raw)}</p></section>`;
  const statusLabels = {
    weak: 'На повторение', recalled: 'Все критерии воспроизведены', started: 'Начата', new: 'Не начата'
  };

  function read(item) {
    try {
      const value = JSON.parse(localStorage.getItem(storagePrefix + item.case_id));
      return value && typeof value === 'object' ? value : {};
    } catch { return {}; }
  }

  function write(item, patch) {
    try { localStorage.setItem(storagePrefix + item.case_id, JSON.stringify({ ...read(item), ...patch })); } catch {}
  }

  function studyStatus(progress, fields) {
    if (progress.quizNeedsReview || fields.some(key => ['no', 'partial'].includes(progress.ratings?.[key]))) return 'weak';
    if (fields.every(key => progress.ratings?.[key] === 'yes')) return 'recalled';
    return progress.visited || progress.exam ? 'started' : 'new';
  }

  function needsReview(state, fields) {
    return studyStatus(state, fields) === 'weak' || state.nextReview <= Date.now();
  }

  function record(item, mode, data, other) {
    const fields = Object.keys(data.rubric);
    write(item, { visited: true });
    const resumeMode = mode === 'repeat' && !needsReview(read(item), fields) ? 'lab' : mode;
    learningActivity.record({
      disciplineId: 'microbiology', sectionId: 's05-rk04-cases', materialId: item.case_id,
      discipline: 'Микробиология', section: `Клинические задачи РК-4 · № ${item.number}`,
      type: modes[resumeMode], icon: 'clinical', href: href(resumeMode, item, other), action: 'Продолжить',
      progress: {
        label: 'Воспроизведены все критерии',
        value: data.cases.filter(entry => studyStatus(read(entry), fields) === 'recalled').length,
        total: data.cases.length
      }
    });
  }

  function answer(item, data) {
    return `<section class="rk4-case-panel rk4-case-answer" data-case-answer>
      <h3>Полный ответ</h3>
      <p class="rk4-case-muted">Учебный разбор. Статус — на проверке.</p>
      <dl>${Object.entries(data.rubric).map(([key, label]) => `<div>
        <dt>${escape(label)}</dt><dd>${escape(item.answer[key])}
        ${key === 'diagnostic_criteria' && data.media ? window.cultureMedia.criteria(data.media, item.case_id) : ''}
        ${key === 'turnaround' && deadlines[item.review.turnaround_status]
          ? `<small>${deadlines[item.review.turnaround_status]}</small>` : ''}</dd>
      </div>`).join('')}</dl>
      <div class="rk4-case-notes">
        <section><h4>Запись с занятия</h4><p>${escape(item.class_note || 'В предоставленной записи ответа нет.')}</p></section>
        <section><h4>Клиническое уточнение</h4><p>${escape(item.clinical_note)}</p></section>
        ${item.review.flags.length ? `<section class="rk4-case-flag"><h4>Требует сверки</h4>
          <ul>${item.review.flags.map(flag => `<li>${escape(flag)}</li>`).join('')}</ul></section>` : ''}
      </div>
      <details><summary>Источники и связанная теория</summary>
        <ul>${item.source_refs.map(id => {
          const source = data.sources[id];
          const label = escape(source.title);
          const pages = id === item.source.id ? ` · с. ${item.source.pages.join(', ')}` : '';
          return `<li>${source.url && /^https:\/\//.test(source.url)
            ? `<a href="${escape(source.url)}">${label}</a>` : label}${pages}</li>`;
        }).join('')}</ul>
        <div class="rk4-case-links">${item.theory_question_numbers.map(number =>
          `<a href="#micro-rk4/theory/${number}">Теория · вопрос № ${number}</a>`).join('')}</div>
      </details>
    </section>`;
  }

  // The drawings encode the stated finding or the named indicator, never a simulated specimen.
  const drawings = {
    yeast: '<ellipse cx="48" cy="37" rx="13" ry="19" transform="rotate(29 48 37)"/><ellipse cx="64" cy="23" rx="7" ry="9"/><ellipse cx="91" cy="55" rx="11" ry="20" transform="rotate(-36 91 55)"/><circle cx="74" cy="45" r="7"/>',
    blood_culture: '<path d="M57 18h26v11l12 12v29H45V41l12-12zM57 25h26M45 52h50"/><path d="M55 61h30"/>',
    direct: '<path d="M38 39h64v23H38zM55 29v44m30-44v44"/><path d="m64 48 5 5 9-11"/>',
    spiral: '<path d="M29 55q10-27 20 0t20 0 20 0 20 0"/>',
    screen: '<circle cx="70" cy="46" r="25"/><path d="M59 46h22M70 35v22"/>',
    negative: '<circle cx="70" cy="46" r="25"/><path d="M59 46h22"/>',
    rif: '<ellipse cx="50" cy="39" rx="8" ry="19" transform="rotate(38 50 39)"/><ellipse cx="88" cy="56" rx="7" ry="18" transform="rotate(-32 88 56)"/>'
  };

  function visual(item) {
    const { kind, result, titer, indicator } = item.visual;
    let diagram;
    if (titer) {
      const threshold = titer.threshold_denominator;
      const values = kind === 'titer' ? [50, 100, 200, 400, 800] : [titer.denominator];
      const example = titer.example_is_hypothetical && titer.example_followup_denominator;
      diagram = `<div class="rk4-case-tubes">${values.map(value => {
        const observed = value === titer.denominator;
        const note = observed ? 'Титр в бланке' : value === threshold ? 'Учебный порог' : 'Деление шкалы';
        return `<button type="button" class="rk4-case-tube" data-inspect="${value}" aria-pressed="${observed}">
          <svg viewBox="0 0 32 74" aria-hidden="true"><path d="M5 8h22v49a11 11 0 0 1-22 0zM3 8V3h26v5zM5 33h22"/>
          ${observed ? '<circle cx="16" cy="56" r="4"/>' : ''}</svg>
          <b>1:${value}</b><small>${note}</small></button>`;
      }).join('')}</div>
      <p data-case-inspection role="status">${threshold ? `Учебный порог из материала занятия — 1:${threshold}.`
        : 'В бланке приведён только первичный титр.'}</p>
      ${example ? `<details><summary>Условный пример динамики</summary><p>1:${titer.denominator} → 1:${example}.
        Второе значение приведено для обучения. Результат повторного исследования в условии отсутствует.</p></details>` : ''}`;
    } else if (indicator) {
      diagram = `<div class="rk4-case-indicators">
        ${[['positive', 'Положительная РСК (в задаче)'], ['negative', 'Отрицательная РСК (для сравнения)']].map(([key, label]) =>
          `<div><svg viewBox="0 0 32 74" aria-hidden="true"><path d="M5 8h22v49a11 11 0 0 1-22 0zM5 33h22"/>
            ${key === 'positive' ? '<path class="rk4-case-sediment" d="M11 62h10"/>' : '<path d="M8 43h16m-16 6h16m-16 6h16"/>'}</svg>
            <b>${label}</b><small>${escape(indicator[key])}</small></div>`).join('')}
      </div>`;
    } else {
      diagram = `<svg class="rk4-case-drawing" viewBox="0 0 140 92" aria-hidden="true">${drawings[kind] || ''}</svg>`;
    }
    return `<section class="rk4-case-visual" aria-label="Учебная визуализация">
      <div class="rk4-case-visual-head"><h3>${visualTitles[kind]}</h3><span class="tag">Учебная схема</span></div>
      <div class="rk4-case-visual-body"><p class="rk4-case-result">${escape(result)}</p>${diagram}</div>
      ${['yeast','spiral','rif','negative'].includes(kind)
        ? `<details class="scope-note"><summary>Разобрать признак</summary><p>${escape(item.visual.key_clue)}</p></details>` : ''}
    </section>`;
  }

  function shuffledOptions(options) {
    const entries = Array.from(options.entries());
    for (let i = entries.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [entries[i], entries[j]] = [entries[j], entries[i]];
    }
    return entries;
  }

  function quiz(item, retry = false) {
    const progress = read(item);
    const selected = retry || progress.nextReview <= Date.now() ? undefined : progress.lastQuizChoice;
    return `<section class="rk4-case-panel rk4-case-quiz" data-case-quiz>
      <h3>Интерпретация</h3><p>${escape(item.quiz.question)}</p>
      <details class="recall-options" ${selected !== undefined || (!retry && !progress.nextReview) ? 'open' : ''}>
      <summary>Варианты ответа</summary>
      <fieldset><legend class="mint-sr">Варианты ответа</legend>
        ${shuffledOptions(item.quiz.options).map(([index, option]) => `<label class="rk4-case-option">
          <input type="radio" name="case-quiz-option" value="${index}" ${selected === index ? 'checked' : ''}>
          <span>${escape(option)}</span></label>`).join('')}
      </fieldset></details>
      <button class="btn" type="button" data-quiz-check>Проверить заключение</button>
      <p role="status" data-quiz-feedback>${selected === undefined ? '' : quizFeedback(item, selected)}</p>
      <details><summary>Ключевой признак</summary><p>${escape(item.visual.key_clue)}</p></details>
      <details><summary>Что запомнить</summary><ul>${item.recall_cues.map(cue => `<li>${escape(cue)}</li>`).join('')}</ul></details>
    </section>`;
  }

  function quizFeedback(item, selected) {
    return `${selected === item.quiz.correct_index ? 'Верно.' : 'Есть ошибка.'} ${escape(item.quiz.explanation)}`;
  }

  function bank(item, data) {
    return `<details ${window.matchMedia('(min-width: 1101px)').matches ? 'open' : ''} class="rk4-case-panel rk4-case-bank">
      <summary>Задачи по темам</summary>
      <nav aria-label="Задачи по группам">${data.groups.map(group => `<section>
        <h3>${escape(group.name)}</h3>
        ${data.cases.filter(entry => entry.group === group.id).map(entry => `<a href="${href('lab', entry)}"
          ${entry === item ? 'aria-current="page"' : ''}><b>${entry.number}</b><span>${escape(entry.label)}
          <small>${escape(entry.visual.method)}</small>
          <small class="bank-review" ${needsReview(read(entry), Object.keys(data.rubric)) ? '' : 'hidden'}>Повторить</small></span></a>`).join('')}
      </section>`).join('')}</nav>
    </details>`;
  }

  function lab(item, data) {
    const [other] = item.compare_with.map(id => data.cases.find(entry => entry.case_id === id));
    return `<div class="rk4-case-layout">
      ${bank(item, data)}
      <div class="rk4-case-panel rk4-case-workbench">
        <div class="rk4-case-row"><h2>№ ${item.number}. ${escape(item.name)}</h2>
        </div>
        ${raw(item)}
        <h3>Исследование</h3>
        <dl class="rk4-case-meta"><div><dt>Материал</dt><dd>${escape(item.visual.sample)}</dd></div>
          <div><dt>Метод</dt><dd>${escape(item.visual.method)}</dd></div></dl>
        ${visual(item)}
        <div class="rk4-case-row rk4-case-compare-link"><span>Сравнение с задачей № ${other.number}</span>
          <a class="btn secondary" href="${href('compare', item, other)}">Сравнить</a></div>
      </div>
      ${quiz(item)}
      ${answer(item, data)}
    </div>`;
  }

  function compare(item, other, data) {
    // Compare the reporting row (including qualifiers such as “первично”) consistently.
    const normalize = value => value.trim().toLocaleLowerCase('ru');
    const rows = [
      ['Материал', item.visual.sample, other.visual.sample],
      ['Метод', item.visual.method, other.visual.method],
      ['Результат', item.visual.result, other.visual.result],
      ...Object.entries(data.rubric).map(([key, label]) => [label, item.answer[key], other.answer[key]]),
      ['Клиническое уточнение', item.clinical_note, other.clinical_note]
    ];
    const cell = (entry, value) => `<div><b>№ ${entry.number}</b><p>${escape(value)}</p></div>`;
    return `<section class="rk4-case-panel">
      <h2>Задачи № ${item.number} и № ${other.number}</h2>
      <div class="rk4-case-links" aria-label="Доступные пары">
        ${item.compare_with.map(id => {
          const target = data.cases.find(entry => entry.case_id === id);
          return `<a class="btn secondary" href="${href('compare', item, target)}"
            ${target === other ? 'aria-current="page"' : ''}>С № ${target.number}</a>`;
        }).join('')}
      </div>
      <label class="diff-filter"><input type="checkbox"> Только различия</label>
      <dl class="rk4-case-diff">${rows.map(([label, left, right]) => {
        const same = normalize(left) === normalize(right);
        return `<div class="rk4-case-diff-row ${same ? 'is-same' : ''}">
          <dt>${escape(label)} <span class="tag">${same ? 'Совпадает' : 'Различается'}</span></dt>
          <dd>${cell(item, left)}${cell(other, right)}</dd>
        </div>`;
      }).join('')}</dl>
      ${[item, other].filter(entry => entry.review.flags.length).map(entry =>
        `<section class="rk4-case-notes"><section class="rk4-case-flag"><h3>№ ${entry.number} · Требует сверки</h3>
          <ul>${entry.review.flags.map(flag => `<li>${escape(flag)}</li>`).join('')}</ul></section></section>`).join('')}
      <div class="rk4-case-links"><a href="${href('lab', item)}">К задаче № ${item.number}</a>
        <a href="${href('lab', other)}">К задаче № ${other.number}</a></div>
    </section>`;
  }

  function atlas(data) {
    const methods = Map.groupBy(data.cases, item => item.visual.method);
    const links = entries => `<div class="rk4-case-links">${entries.map(item =>
      `<a href="${href('lab', item)}">№ ${item.number} · ${escape(item.label)}</a>`).join('')}</div>`;
    return `<h2>Группы задач</h2><div class="rk4-case-atlas">${data.groups.map(group => `<section class="rk4-case-panel">
      <h3>${escape(group.name)}</h3><p>${escape(group.method)}</p><p class="rk4-case-muted">${escape(group.focus)}</p>
      ${links(data.cases.filter(item => item.group === group.id))}
    </section>`).join('')}</div>
    <section class="rk4-case-panel"><h2>Методы исследования</h2><dl>${[...methods].map(([method, entries]) =>
      `<div><dt>${escape(method)}</dt><dd>${links(entries)}</dd></div>`).join('')}</dl></section>`;
  }

  function written(item, data, mode, keys) {
    const progress = read(item);
    const draft = progress[mode] || {};
    const revealed = Boolean(draft.revealed);
    return `<div class="rk4-case-written">
      <section class="rk4-case-panel"><h2>Задача № ${item.number}</h2>${raw(item)}</section>
      <section class="rk4-case-panel"><h3>${mode === 'exam' ? 'Ваш ответ' : 'Вспомните слабые критерии'}</h3>
        <div class="rk4-case-fields">${keys.map(key => `<label>${escape(data.rubric[key])}
          <textarea rows="3" data-case-text="${key}" ${revealed ? 'readonly' : ''}>
${escape(draft.text?.[key])}</textarea>
        </label>`).join('')}</div>
        ${revealed ? '' : '<button type="button" class="btn" data-case-reveal>Завершить и открыть полный ответ</button>'}
      </section>
      ${revealed ? `${answer(item, data)}
      <form class="rk4-case-panel" data-case-assessment><h3>Самооценка</h3><p>Сверьте свой ответ с разбором по каждому пункту.</p>
        <div class="rk4-case-fields">${keys.map(key => `<label>${escape(data.rubric[key])}
          <select name="${key}" required><option value="">Выберите оценку</option>
            ${Object.entries(ratings).map(([value, label]) => `<option value="${value}"
              ${draft.marks?.[key] === value ? 'selected' : ''}>${label}</option>`).join('')}
          </select></label>`).join('')}</div>
        <div class="rk4-case-links"><button class="btn" type="submit">Сохранить самооценку</button>
        <button class="btn secondary" type="button" data-case-restart>Начать заново</button></div>
        <p role="status" data-assessment-status></p>
      </form>` : ''}
    </div>`;
  }

  function render(main, route, trail, data, focus) {
    const [segment, number, pair] = route;
    const mode = segment === 'media' ? 'atlas' : Object.hasOwn(modes, segment) ? segment : 'lab';
    const fields = Object.keys(data.rubric);
    const completed = data.cases.filter(entry => studyStatus(read(entry), fields) === 'recalled').length;
    const queue = data.cases.filter(entry => needsReview(read(entry), fields));
    const bankEntries = mode === 'repeat' ? queue : data.cases;
    const item = bankEntries.find(entry => String(entry.number) === number) || bankEntries[0];
    const progress = item ? read(item) : {};
    let keys = fields;
    let comparison;
    let content;
    if (mode === 'atlas') {
      content = (segment === 'media'
        ? '' : atlas(data)) + (data.media ? window.cultureMedia.atlas(data.media, segment === 'media') :
        (data.media === null ? '<p role="status">Справочник сред временно недоступен.</p>' : ''));
    } else if (!item) {
      content = `<section class="rk4-case-panel"><h2>Нет задач на повторение</h2>
        <p>Здесь появятся плановые повторения, ошибки самопроверки и критерии, которые удалось воспроизвести лишь частично.</p>
        <a class="btn secondary" href="${href('lab', data.cases[0])}">К разбору</a></section>`;
    } else if (mode === 'lab') {
      content = lab(item, data);
    } else if (mode === 'compare') {
      const candidates = item.compare_with.map(id => data.cases.find(entry => entry.case_id === id));
      comparison = candidates.find(entry => String(entry.number) === pair) || candidates[0];
      content = compare(item, comparison, data);
    } else if (mode === 'exam') {
      content = written(item, data, mode, keys);
    } else {
      keys = fields.filter(key => ['no', 'partial'].includes(progress.ratings?.[key]));
      content = `<div class="rk4-case-repeat">
        ${keys.length ? written(item, data, mode, keys) : `<section class="rk4-case-panel"><h2>Задача № ${item.number}</h2>${raw(item)}</section>`}
        ${progress.quizNeedsReview || progress.nextReview <= Date.now() ? quiz(item, true) : ''}
        <div class="rk4-case-links"><a class="btn secondary" href="${href('repeat')}">Обновить очередь повторения</a></div>
      </div>`;
    }

    const step = item ? bankEntries.indexOf(item) : -1;
    const numberNav = item && mode !== 'atlas' ? `<nav class="rk4-case-numbers" aria-label="Номера задач">
      ${bankEntries.map(entry => `<a href="${href(mode, entry)}" aria-label="Задача № ${entry.number}"
        ${entry === item ? 'aria-current="page"' : ''}>${entry.number}</a>`).join('')}</nav>` : '';
    const pager = item && mode !== 'atlas' ? `<nav class="rk4-case-row rk4-case-pager" aria-label="Переход между задачами">
      ${step > 0 ? `<a class="btn secondary" href="${href(mode, bankEntries[step - 1])}">← Предыдущая</a>` : ''}
      ${step < bankEntries.length - 1 ? `<a class="btn secondary" href="${href(mode, bankEntries[step + 1])}">Следующая →</a>` : ''}
    </nav>` : '';

    main.innerHTML = trail + `<div class="rk4-cases">
      ${mode === 'atlas' ? (segment === 'media' && data.media ? '' : '<h1>Справочные материалы</h1>') : `
      <header class="intro rk4-case-heading"><div class="lab-identity"><img src="assets/mint/rack.svg" width="80" height="72" alt="">
        <h1>Клинические задачи</h1></div>
        <label>Решено <b data-case-count>${completed} / ${data.cases.length}</b>
          <progress class="micro-rk-progress" data-case-progress value="${completed}" max="${data.cases.length}"></progress></label>
      </header>
      <nav class="rk4-case-modes" aria-label="Режим задачи">${['lab','compare','exam'].map(key =>
        `<a href="${href(key, item)}"
          ${key === mode ? 'aria-current="page"' : ''}>${modes[key]}</a>`).join('')}</nav>`}
      ${numberNav ? `<div class="case-tools"><details class="case-picker"><summary>Номера задач</summary>${numberNav}</details>` : ''}
      ${segment === 'atlas' && data.media ? '<a class="btn secondary media-jump" href="#micro-rk4/cases/media">Питательные среды и упражнения →</a>' : ''}
      ${item && mode !== 'atlas' ? `<p class="rk4-case-muted" data-case-state>Задача № ${item.number} ·
        ${statusLabels[studyStatus(progress, fields)]}</p></div>` : ''}
      ${item && mode !== 'atlas' ? `<div class="case-shortcuts">
        <a href="#micro-rk4/cases/bank">Все задачи</a>
        <a data-reference href="#micro-rk4/cases/media">Справочник сред</a>
      </div>` : ''}
      ${content}${pager}
      ${mode === 'repeat' && data.media ? window.cultureMedia.exercises(data.media, true) : ''}
    </div>`;
    const root = main.querySelector('.rk4-cases');
    const activeTab = root.querySelector('.rk4-case-modes [aria-current]');
    if (activeTab?.parentElement) {
      const bar = activeTab.parentElement;
      bar.scrollLeft = activeTab.offsetLeft - (bar.clientWidth - activeTab.offsetWidth) / 2;
    }
    if (data.media && ['atlas', 'repeat'].includes(mode)) window.cultureMedia.bind(root, data.media);
    if (focus) {
      const target = root.querySelector(focus);
      if (target) {
        target.tabIndex = -1;
        target.focus();
      }
    }
    if (!item || mode === 'atlas') return;
    record(item, mode, data, comparison);
    root.querySelector('[data-case-state]').textContent = `Задача № ${item.number} · ${statusLabels[studyStatus(read(item), fields)]}`;

    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-inspect')) {
        const { denominator, threshold_denominator: threshold } = item.visual.titer;
        const value = Number(button.dataset.inspect);
        root.querySelectorAll('[data-inspect]').forEach(control => control.setAttribute('aria-pressed', String(control === button)));
        const detail = value === denominator ? 'Титр в бланке.' : value === threshold ? 'Учебный порог.' : 'Деление учебной шкалы.';
        const relation = !threshold || value === threshold ? ''
          : ` ${value < threshold ? 'Ниже' : 'Выше'} учебного порога 1:${threshold}.`;
        root.querySelector('[data-case-inspection]').textContent = `1:${value}. ${detail}${relation}`;
      } else if (button.hasAttribute('data-quiz-check')) {
        const choice = root.querySelector('[name="case-quiz-option"]:checked');
        const feedback = root.querySelector('[data-quiz-feedback]');
        if (!choice) {
          const options = button.closest?.('[data-case-quiz]')?.querySelector('.recall-options');
          if (options) options.open = true;
          feedback.textContent = 'Выберите вариант ответа.';
          return;
        }
        const selected = Number(choice.value);
        const correct = selected === item.quiz.correct_index;
        const previous = read(item);
        const due = !previous.nextReview || previous.nextReview <= Date.now();
        const days = correct ? (due ? Math.min(30, (previous.intervalDays || 0) * 2 || 1) : previous.intervalDays) : 0;
        write(item, {
          lastQuizChoice: selected, quizNeedsReview: !correct,
          intervalDays: days, nextReview: correct ? (due ? Date.now() + days * 86400000 : previous.nextReview) : undefined
        });
        feedback.innerHTML = quizFeedback(item, selected) + (correct
          ? ' Повторение ' + new Date(read(item).nextReview || Date.now() + days * 86400000).toLocaleDateString('ru-RU') + '.'
          : ' Попробуйте решить эту задачу ещё раз.');
        refreshStatus();
      } else if (button.hasAttribute('data-case-reveal')) {
        const draft = read(item)[mode] || {};
        write(item, { [mode]: { ...draft, revealed: true } });
        render(main, route, trail, data, '[data-case-answer] h3');
      } else if (button.hasAttribute('data-case-restart')) {
        write(item, { [mode]: {} });
        render(main, route, trail, data, '.rk4-case-written h2');
      }
    });

    root.addEventListener('input', event => {
      const { target } = event;
      const draft = read(item)[mode] || {};
      if (target.hasAttribute('data-case-text')) {
        write(item, { [mode]: { ...draft, text: { ...draft.text, [target.dataset.caseText]: target.value } } });
      } else if (target.matches('[data-case-assessment] select')) {
        write(item, { [mode]: { ...draft, marks: { ...draft.marks, [target.name]: target.value } } });
      }
    });

    root.addEventListener('submit', event => {
      if (!event.target.matches('[data-case-assessment]')) return;
      event.preventDefault();
      const marks = Object.fromEntries(new FormData(event.target));
      if (!keys.every(key => Object.hasOwn(ratings, marks[key]))) return;
      const saved = read(item);
      write(item, { ratings: { ...saved.ratings, ...marks }, [mode]: mode === 'repeat' ? {} : { ...saved[mode], marks } });
      root.querySelector('[data-assessment-status]').textContent = 'Самооценка сохранена.';
      refreshStatus();
    });

    function refreshStatus() {
      const count = data.cases.filter(entry => studyStatus(read(entry), fields) === 'recalled').length;
      const marker = root.querySelector('.rk4-case-bank [aria-current] .bank-review');
      if (marker) marker.hidden = !needsReview(read(item), fields);
      root.querySelector('[data-case-progress]').value = count;
      root.querySelector('[data-case-count]').textContent = `${count} / ${data.cases.length}`;
      root.querySelector('[data-case-state]').textContent = `Задача № ${item.number} · ${statusLabels[studyStatus(read(item), fields)]}`;
      record(item, mode, data, comparison);
    }
  }

  render.summary = data => {
    const fields = Object.keys(data.rubric);
    const states = data.cases.map(read);
    return {
      total: states.length,
      completed: states.filter(entry => studyStatus(entry, fields) === 'recalled').length,
      review: states.filter(entry => needsReview(entry, fields)).length
    };
  };
  window.renderMicrobiologyRk4Cases = render;
})();
