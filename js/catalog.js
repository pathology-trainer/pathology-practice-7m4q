    const PHOTO = 'assets/c-diphtheriae-micrograph.jpg';
    const PHOTO_SOURCE = 'https://commons.wikimedia.org/wiki/File:Corynebacterium_diphtheriae_Gram_stain.jpg';
    const searchItems = [
      { label:'Разбор задач', detail:'Микробиология · РК 4', view:'micro-rk4', mode:'cases/bank' },
      { label:'Питательные среды', detail:'Справочник и упражнения', view:'micro-rk4', mode:'cases/media' },
      {label:'Патология', detail:'Контрольные работы · РК 1, РК 2 и РК 3 доступны', view:'pathology'},
      {label:'РК 1', detail:'Патология · 251 вопрос', view:'pathology', rk:1},
      {label:'РК 2', detail:'Патология · 188 вопросов', view:'pathology', rk:2},
      {label:'РК 3', detail:'Патология · 157 вопросов', view:'pathology', rk:3},
      {label:'Микробиология', detail:'Рубежные контроли', view:'microbiology'},
      {label:'Теоретические вопросы', detail:'Микробиология · рубежные контроли', view:'microbiology'},
      {label:'Учебные материалы', detail:'Микробиология · статьи', view:'microbiology', mode:'materials'},
      {label:'Микробиология · РК 1', detail:'III семестр · первый коллоквиум · 20 вопросов', view:'micro-rk1'},
      {label:'Микробиология · РК 4', detail:'V семестр · четвёртый коллоквиум · 20 вопросов', view:'micro-rk4'},
      {label:'Клинические задачи · РК 4', detail:'Ситуационные задачи · Микробиология · V семестр', view:'micro-rk4', mode:'cases/bank'},
      {label:'Вакцины · РК 4', detail:'Микробиология · препараты для специфической профилактики', view:'micro-rk4', mode:'prevention'},
      {label:'Препараты для лечения · РК 4', detail:'Микробиология · 7 учебных карточек', view:'micro-rk4', mode:'treatment'},
      {label:'Дифтерия · Corynebacterium diphtheriae', detail:'Морфология, вирулентность и лабораторная диагностика', view:'micro'},
      {label:'Внутренние болезни', detail:'Материалы скоро появятся', view:'internal'},
    ];
    const state = {view:'home'};
    const main = document.getElementById('main-inner');
    const rail = document.getElementById('rail-inner');
    const siteSearch = document.getElementById('site-search');
    const searchResults = document.getElementById('search-results');
    const end = '<div class="page-end">МедЗачёт · Учебные материалы</div>';
    const crumb = (subject) => `<div class="breadcrumb"><button type="button" data-view="catalog">Каталог</button><span>/</span>${subject}</div>`;
    const heading = (label, title, description) => `<header class="page-head"><div class="eyebrow">${label}</div><h1>${title}</h1><p>${description}</p></header>`;
    const toc = (items, noteTitle, note) => `<div class="rail-title">На этой странице</div>${items.map(x=>`<button class="rail-link" type="button" data-anchor="${x[0]}">${x[1]}</button>`).join('')}<div class="rail-rule"></div><div class="rail-note"><b>${noteTitle}</b>${note}</div>`;

    const mintIcon = name => `<svg class="ico" aria-hidden="true"><use href="assets/mint/icons.svg#${name}"></use></svg>`;
    const subjects = [
      ['pathology', 'microscope', 'Патология', 'РК 1 · РК 2 · РК 3', '596 заданий'],
      ['microbiology', 'microbe', 'Микробиология', 'РК-1 · РК-4', 'III и V семестры']
    ];
    const views = ['home', 'catalog', 'progress', 'pathology', 'microbiology', 'micro', 'micro-rk1', 'micro-rk4', 'internal', 'profile', 'about'];
    const progressSummary = () => {
      const records = trainerData.progress();
      const attempts = records.reduce((sum, row) => sum + row.attempts, 0);
      const correct = records.reduce((sum, row) => sum + row.correct, 0);
      return { records, attempts, accuracy: attempts ? Math.round(correct * 100 / attempts) : null };
    };

    function subjectCards() {
      return `<div class="subjectgrid">${subjects.map(([view, icon, title, detail, meta]) => `
        <a class="subject" href="#${view}" data-view="${view}">
          <span class="art"><img src="assets/mint/${icon}.svg" alt="" width="160" height="144"></span>
          <div><h3>${title}</h3><p>${detail}</p><p class="meta">${meta}</p></div>
          ${mintIcon('chevron-right')}
        </a>`).join('')}</div>`;
    }

    function overview() {
      const { accuracy } = progressSummary();
      const indicator = accuracy === null
        ? `<span class="mint-ring empty" aria-hidden="true">${mintIcon('progress')}</span>`
        : `<span class="mint-ring"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"></circle><circle cx="28" cy="28" r="25" pathLength="100" stroke-dasharray="${accuracy} 100"></circle></svg>${accuracy}%</span>`;
      return `<section class="overview">${indicator}<div><h2>Точность по патологии</h2><p>${accuracy === null ? 'Появится после первых ответов' : 'По всем ответам в трёх РК'}</p></div></section>`;
    }

    function resumeCard() {
      const recent = learningActivity.recent().filter(entry => !/^#micro-rk4\/cases\/(atlas|repeat)(\/|$)/.test(entry.href));
      if (!recent.length) return '';
      return `<section class="recent-learning" aria-labelledby="recent-learning-heading">
        <div class="rowhead"><h2 id="recent-learning-heading">Продолжить обучение</h2></div>
        <ul class="recent-learning-list">${recent.map(activity => {
          const { progress } = activity;
          return `<li class="card recent-learning-card">
            <span class="tag active">${mintIcon(activity.icon)}${escapeSearchText(activity.discipline)}</span>
            <h3>${escapeSearchText(activity.section)}${activity.href.match(/^#micro-rk(?:1|4\/(?:theory|prevention|treatment))\/(\d+)/) ? ' · № ' + activity.href.split('/').find(part => /^\d+$/.test(part)) : ''}</h3>
            <p>${escapeSearchText(activity.type)}</p>
            ${progress ? `<p>${escapeSearchText(progress.label)}: ${progress.value} из ${progress.total}</p>
              <progress class="micro-rk-progress" value="${progress.value}" max="${progress.total}" aria-label="${escapeSearchText(progress.label)}"></progress>` : ''}
            <a class="btn" href="${escapeSearchText(activity.href).replaceAll('"', '&quot;')}">${escapeSearchText(activity.action)}${mintIcon('arrow-right')}</a>
          </li>`;
        }).join('')}</ul></section>`;
    }

    function home() {
      main.innerHTML = `
        <header class="intro"><h1>Моя подготовка</h1></header>
        ${resumeCard()}
        <div class="rowhead"><h2>Предметы</h2></div>
        ${subjectCards()}
`;
      rail.replaceChildren();
    }

    function catalog() {
      main.innerHTML = `
        <header class="intro"><h1>Предметы</h1><p>Выберите дисциплину</p></header>
        ${subjectCards()}`;
      rail.replaceChildren();
    }

    async function studySummary(route, dataset, section) {
      let summary;
      if (!dataset) summary = window.renderMicrobiologyRk1.summary();
      else {
        rk4Data[dataset] ??= fetch('data/' + dataset + '.json').then(response => {
          if (!response.ok) throw new Error('Missing progress data');
          return response.json();
        }).catch(error => { delete rk4Data[dataset]; throw error; });
        const data = await rk4Data[dataset];
        summary = data.cases ? window.renderMicrobiologyRk4Cases.summary(data) :
          window.createMicrobiologyColloquium({
            view:route, questions:section ? data.sections[section].cards : data.questions,
            storagePrefix:'medzachet.microbiology.s05.rk04' + (section ? '.' + section : '')
          }).summary();
      }
      return summary;
    }

    async function microProgress(container) {
      if (!container) return;
      const sections = [
        ['РК 1 · Теория', 'micro-rk1', null],
        ['РК 4 · Теория', 'micro-rk4/theory', 'microbiology-rk4'],
        ['Вакцины', 'micro-rk4/prevention', 'microbiology-rk4-drugs', 'prevention'],
        ['Лечение', 'micro-rk4/treatment', 'microbiology-rk4-drugs', 'treatment'],
        ['Клинические задачи', 'micro-rk4/cases/bank', 'microbiology-rk4-cases']
      ];
      const rows = await Promise.all(sections.map(async ([title, route, dataset, section]) => {
        const link = `<a class="textbtn" href="#${route}">${title}${mintIcon('arrow-right')}</a>`;
        try {
          const summary = await studySummary(route, dataset, section);
            const cases = route.endsWith('/cases/bank');
            const reviewRoute = route + '/review';
            const picture = cases ? 'rack' : section === 'prevention' ? 'vial' : section === 'treatment' ? 'capsules' : 'pages';
            return `<div class="study-row">
              <img src="assets/mint/${picture}.svg" alt="" width="48" height="44">
              <div class="study-detail">${link}
                <span>${cases ? 'Все критерии' : 'Изучено'} · ${summary.completed} из ${summary.total}</span>
                <progress class="micro-rk-progress" aria-label="${title}" value="${summary.completed}" max="${summary.total}"></progress>
              </div>
              ${cases ? '' : summary.review ? `<a class="btn secondary due-link" href="#${reviewRoute}" aria-label="${title} · Повторить ${summary.review}">${mintIcon('repeat')}Повторить · ${summary.review}</a>`
                : `<span class="review-empty">${summary.completed === summary.total ? 'Пройдено' : 'На повторение · 0'}</span>`}
            </div>`;
        } catch { return `<div>${link}<span>Данные недоступны</span></div>`; }
      }));
      container.innerHTML = rows.join('');
    }

    function progressView() {
      const {records} = progressSummary();
      main.innerHTML = `
        <header class="intro mint-section-head"><img src="assets/mint/stats.svg" alt=""><h1>Прогресс</h1><p>Результаты сохранены в этом браузере</p></header>
          <nav class="progress-jumps" aria-label="К разделу прогресса">
            <button class="btn secondary" data-anchor="path-progress">${mintIcon('microscope')}Патология</button>
            <button class="btn secondary" data-anchor="micro-progress">${mintIcon('microbe')}Микробиология</button>
          </nav>
          <div class="rowhead progress-heading" id="path-progress"><h2>Патология</h2></div>
          ${overview()}
        <div class="mint-progress-list">${records.map(row => `<section class="card">
          <div class="progress-title"><h3>РК ${row.number}</h3>
              ${row.attempts ? `<strong>${Math.round(row.correct * 100 / row.attempts)}%</strong>` : ''}</div>
            ${row.attempts ? `<progress class="micro-rk-progress" aria-label="Верные ответы РК ${row.number}" value="${Number(row.correct)}" max="${Number(row.attempts)}"></progress>` : ''}
          ${row.attempts ? `<p><strong class="mint-stat">${row.correct} из ${row.attempts}</strong> ответов верны · завершено попыток: ${row.sessions}</p>` : '<p>Ответов пока нет</p>'}
          ${row.results.length ? `<ul class="mint-history">${row.results.map(result =>
            `<li>${mintIcon('history')}<span>${result.mode} · ${result.total} заданий</span><strong class="mint-stat">${result.correct} / ${result.total}</strong></li>`
          ).join('')}</ul>` : ''}
          <div class="progress-links"><a class="textbtn" href="rk${row.number}.html">К тренажёру${mintIcon('arrow-right')}</a>
            ${row.attempts ? `<a class="textbtn" href="rk${row.number}.html?mode=mistakes">${mintIcon('repeat')}Работа над ошибками</a>` : ''}</div>
        </section>`).join('')}</div>
        <div class="rowhead progress-heading" id="micro-progress"><h2>Микробиология</h2></div>
        <section class="study-progress" aria-live="polite">Загрузка прогресса…</section>
        <a class="textbtn" href="#micro-rk4">К РК-4${mintIcon('arrow-right')}</a>`;
      microProgress(main.querySelector?.('.study-progress'));
      rail.replaceChildren();
    }

    function modeView(mode) {
      const name = { training: 'Тренировка', exam: 'Экзамен', mistakes: 'Работа над ошибками' }[mode];
      main.innerHTML = `<header class="intro mint-section-head"><img src="assets/mint/study.svg" alt=""><h1>${name}</h1><p>Выберите рубежный контроль по патологии</p></header>
        <div class="list">${[1, 2, 3].map(number => `<a class="listrow" href="rk${number}.html?mode=${mode}">${mintIcon('document')}<span class="details">РК ${number}</span>${mintIcon('chevron-right')}</a>`).join('')}</div>`;
      rail.replaceChildren();
    }

    function pathology() {
      const banks = [251, 188, 157];
      main.innerHTML = `${crumb('Патология')}
        <header class="intro mint-section-head"><img src="assets/mint/microscope.svg" alt=""><h1>Патология</h1><p>Рубежные контроли и работа над ошибками</p></header>
        <section class="list" aria-label="Рубежные контроли">
          ${banks.map((count, index) => `<a class="listrow" href="rk${index + 1}.html">
            <span class="mint-art control-number">${String(index+1).padStart(2,'0')}</span>
            <div class="details"><h2>РК ${index + 1}</h2><p>Заданий в банке: ${count}</p></div>
            ${mintIcon('chevron-right')}
          </a>`).join('')}
        </section>`;
      rail.replaceChildren();
    }
    const microSemesters = [
      { id: 's03', title: 'III семестр', colloquia: [
        { view: 'micro-rk1', title: 'Первый коллоквиум', description: 'РК 1 · ' + window.microbiologyRk1.length + ' вопросов' }
      ] },
      { id: 's05', title: 'V семестр', colloquia: [
        { view: 'micro-rk4', title: 'РК-4', description: 'Четвёртый коллоквиум · 20 теоретических вопросов' }
      ] }
    ];

    function microCrumb(...parents) {
      const trail = [
        ['catalog', 'Предметы'],
        ['microbiology', 'Микробиология'],
        ...parents
      ];
      return `<nav class="breadcrumb micro-rk-nav" aria-label="Путь">${trail.map(([view, label, mode]) =>
        `<a href="#${view}${mode ? '/' + mode : ''}" data-view="${view}"${mode ? ' data-mode="' + mode + '"' : ''}>${label}</a>`
      ).join('<span aria-hidden="true">/</span>')}</nav>`;
    }

    function microRow({ icon, title, description, view, mode }) {
      return `<a class="listrow" href="#${view}${mode ? '/' + mode : ''}" data-view="${view}"${mode ? ' data-mode="' + mode + '"' : ''}>
        <span class="mint-art mint-picture"><img alt="" src="assets/mint/${({
          'cases/bank':'rack', 'cases/media':'microbe', clinical:'rack', cases:'rack', theory:'pages', materials:'pages', comparisons:'stats',
          prevention:'vial', treatment:'capsules'
        })[mode] || (icon === 'book' ? 'pages' : 'study')}.svg"></span>
        <div class="details"><h2>${title}</h2><p>${description}</p></div>${mintIcon('chevron-right')}
      </a>`;
    }

    function microDiscipline([direction, semesterId]) {
      const semester = microSemesters.find(item => item.id === semesterId);
      let title = 'Микробиология';
      let trail = '<nav class="breadcrumb micro-rk-nav" aria-label="Путь"><a href="#catalog" data-view="catalog">Предметы</a></nav>';
      let content;
      if (direction === 'theory') {
        title = semester?.title || 'Теоретические вопросы';
        trail = semester ? microCrumb(['microbiology', 'Теоретические вопросы', 'theory']) : microCrumb();
        content = semester
          ? semester.colloquia.map(item => microRow({ ...item, icon: 'document' })).join('')
          : microSemesters.map(item => microRow({ icon: 'semester', title: item.title, description: 'Выбор коллоквиума',
            view: 'microbiology', mode: 'theory/' + item.id })).join('');
      } else if (direction === 'materials') {
        title = 'Учебные материалы';
        trail = microCrumb();
        content = microRow({ icon: 'book', title: 'Дифтерия', description: 'Corynebacterium diphtheriae', view: 'micro' });
      } else if (direction === 'clinical') {
        title = 'Клинические задачи';
        trail = microCrumb();
        content = microRow({ icon: 'clinical', title: 'Ситуационные задачи РК-4',
          description: 'V семестр · 12 задач', view: 'micro-rk4', mode: 'cases' });
      } else {
        content = `<section class="course-block">
          <h2>Рубежные контроли</h2>
          ${microRow({icon:'book',title:'РК-1 · III семестр',description:'Теория · 20 вопросов',view:'micro-rk1'})}
          ${microRow({title:'РК-4 · V семестр',description:'Вопросы, задачи, препараты и вакцины',view:'micro-rk4'})}
          <a href="#micro" class="course-more">Статья «Дифтерия» ${mintIcon('arrow-right')}</a>
        </section>`;
      }
      main.innerHTML = `${trail}<header class="intro mint-section-head"><img src="assets/mint/microbe.svg" alt=""><h1>${title}</h1></header><section class="list micro-rk-list" aria-label="${title}">${content}</section>`;
      rail.replaceChildren();
    }

    const rk4Sections = {
      theory: { icon: 'document', title: 'Теоретические вопросы', count: 20, available: true },
      comparisons: { icon: 'book', title: 'Сравнительные таблицы', available: true },
      cases: { icon: 'clinical', title: 'Ситуационные задачи', count: 12, available: true },
      prevention: { icon: 'document', title: 'Препараты для специфической профилактики', count: 5, available: true, studyCards: true },
      treatment: { icon: 'document', title: 'Препараты для лечения', count: 7, available: true, studyCards: true }
    };
    const rk4Data = {};

    async function microbiologyRk4([section, ...route]) {
      const trail = microCrumb();
      const sectionTrail = trail.replace('</nav>', '<span aria-hidden="true">/</span><a href="#micro-rk4" data-view="micro-rk4">РК-4</a></nav>');
      if (!Object.hasOwn(rk4Sections, section)) {
        main.innerHTML = trail + `<header class="rk-overview">
          <img src="assets/mint/study.svg" alt=""><div><h1>РК-4</h1><p>Микробиология · V семестр</p></div>
          <strong hidden></strong><progress hidden class="micro-rk-progress" aria-label="Пройдено за РК-4"></progress>
          </header><section class="list micro-rk-list rk-modules" aria-label="Разделы РК-4">` +
          [
            ['theory', rk4Sections.theory.title, rk4Sections.theory.count + ' вопросов'],
            ['cases/bank', 'Клинические задачи', rk4Sections.cases.count + ' задач'],
            ['treatment', 'Препараты для лечения', rk4Sections.treatment.count + ' карточек'],
            ['prevention', 'Вакцины и профилактика', rk4Sections.prevention.count + ' карточек'],
            ['comparisons', 'Сравнительные таблицы', 'Сравнение по темам'],
            ['cases/media', 'Питательные среды', 'Справочник и сравнение']
          ].map(([mode, title, description], i) => (i === 4 ? '<h2>Справочные материалы</h2>' : '') + microRow({
            title, description, mode, view: 'micro-rk4'
          })).join('') + '</section>';
        const header = main.querySelector('.rk-overview');
        const modules = main.querySelector('.rk-modules');
        const results = await Promise.allSettled(['theory','cases','treatment','prevention'].map(async mode => {
          const drug = rk4Sections[mode].studyCards;
          const summary = await studySummary('micro-rk4/' + mode,
            'microbiology-rk4' + (drug ? '-drugs' : mode === 'cases' ? '-cases' : ''), drug ? mode : null);
          const row = modules.querySelector('[data-mode="' + (mode === 'cases' ? 'cases/bank' : mode) + '"]');
          row.querySelector('p').textContent = (mode === 'cases' ? 'Решено' : 'Изучено') + ' · ' + summary.completed + ' из ' + summary.total;
          return summary;
        }));
        if (results.every(r => r.status === 'fulfilled')) {
          const bar = header.querySelector('progress');
          bar.max = results.reduce((n,r) => n + r.value.total, 0);
          bar.value = results.reduce((n,r) => n + r.value.completed, 0);
          const label = header.querySelector('strong');
          label.textContent = Math.round(bar.value * 100 / bar.max) + '%';
          bar.hidden = label.hidden = false;
        }
        return;
      }
      const item = rk4Sections[section];
      if (!item.available) {
        main.innerHTML = sectionTrail + '<header class="intro"><h1>' + item.title +
          '</h1><p>Запланировано: ' + item.count + ' · Пока недоступно</p></header>';
        return;
      }
      const requestedHash = location.hash;
      const dataset = section === 'cases' ? 'microbiology-rk4-cases'
        : item.studyCards ? 'microbiology-rk4-drugs' : 'microbiology-rk4';
      if (!rk4Data[dataset]) {
        main.innerHTML = sectionTrail + '<p role="status">Загружаем материалы РК-4…</p>';
        rk4Data[dataset] = fetch('data/' + dataset + '.json').then(response => {
          if (!response.ok) throw new Error('RK-4 materials are unavailable');
          return response.json();
        });
      }
      try {
        const data = await rk4Data[dataset];
        if (location.hash !== requestedHash) return;
        if (section === 'cases') {
          const mediaDataset = 'microbiology-culture-media.v1';
          rk4Data[mediaDataset] ??= fetch('data/' + mediaDataset + '.json').then(response => {
            if (!response.ok) throw new Error('Culture media atlas is unavailable');
            return response.json();
          }).catch(() => {
            delete rk4Data[mediaDataset];
            return null;
          });
          const media = await rk4Data[mediaDataset];
          if (location.hash !== requestedHash) return;
          const casesTrail = microCrumb(['micro-rk4', 'РК-4']);
          if (route[0] === 'bank') {
            main.innerHTML = casesTrail + '<header class="intro"><h1>Клинические задачи</h1><p>РК-4 · V семестр</p></header>' +
              data.groups.map(group => `<section class="course-block"><h2>${escapeSearchText(group.name)}</h2>
                ${data.cases.filter(c => c.group === group.id).map(c => `<a class="case-index" href="#micro-rk4/cases/lab/${c.number}">
                  <b>№ ${c.number}</b><span>${escapeSearchText(c.label)}<small>${escapeSearchText(c.visual.method)}</small></span>${mintIcon('chevron-right')}
                </a>`).join('')}</section>`).join('');
            return;
          }
          window.renderMicrobiologyRk4Cases(main, route, casesTrail, { ...data, media });
          if (route[0] === 'media' && route[1]) {
            const row = Array.from(main.querySelectorAll('[data-medium-id]')).find(el => el.dataset.mediumId === route[1]);
            if (row) {
              row.querySelector('details').open = true;
              row.querySelector('summary').focus({preventScroll:true});
              row.querySelector('summary').scrollIntoView({block:'start'});
            }
          }
          return;
        }
        if (section === 'comparisons') {
          window.renderMicrobiologyComparisons(main, sectionTrail, data.supplements);
          openTable(route[0]);
          return;
        }
        const cards = item.studyCards && data.sections[section];
        if (cards && route[0] === 'tables') {
          const tableTrail = sectionTrail.replace('</nav>', '<span aria-hidden="true">/</span>' +
            '<a href="#micro-rk4/' + section + '" data-view="micro-rk4" data-mode="' + section + '">' +
            item.title + '</a></nav>');
          window.renderMicrobiologyComparisons(main, tableTrail, cards.supplements, 'Сводная таблица');
          openTable(route[1]);
          return;
        }
        const renderSection = window.createMicrobiologyColloquium({
          questions: cards ? cards.cards : data.questions, sourceGroups: data.source_groups,
          view: 'micro-rk4/' + section, title: item.title + ' РК-4',
          subtitle: 'Микробиология · V семестр',
          storagePrefix: 'medzachet.microbiology.s05.rk04' + (cards ? '.' + section : ''),
          studyCards: Boolean(cards)
        });
        renderSection(main, route, sectionTrail);
      } catch {
        delete rk4Data[dataset];
        if (location.hash === requestedHash) {
          main.innerHTML = sectionTrail + '<p role="status">Материалы РК-4 не загрузились. Откройте раздел ещё раз.</p>';
        }
      }
    }

    function openTable(number) {
      const table = main.querySelectorAll('.micro-rk-details')[Number(number) - 1];
      if (table) {
        table.open = true;
        table.querySelector('summary').scrollIntoView({block:'start'});
      }
    }

    function micro() {
      const activity = {
        disciplineId: 'microbiology', discipline: 'Микробиология', icon: 'microbe',
        sectionId: 'materials', section: 'Дифтерия', materialId: 'diphtheria',
        type: 'Учебная статья', mode: 'reading', questionId: null,
        progress: null, completed: false, href: '#micro', action: 'Открыть статью'
      };
      const completed = Boolean(learningActivity.get(activity)?.completed);
      function recordArticle(completed) {
        learningActivity.record({ ...activity, completed, action: completed ? 'Повторить' : activity.action });
      }
      recordArticle(completed);
      main.innerHTML = `<article class="mint-reading">${microCrumb(['microbiology', 'Учебные материалы', 'materials'])}
        ${heading('Микробиология · Бактериология', 'Corynebacterium diphtheriae', 'Дифтерия: строение, факторы патогенности и лабораторная диагностика.')}
        <details class="mint-article-toc"><summary>${mintIcon('book')} На этой странице</summary>
          <div>${[['image','Микрофотография'],['morphology','Морфологические признаки'],['virulence','Факторы вирулентности'],['diagnostics','Диагностика']].map(([target,title])=>`<button type="button" data-anchor="${target}">${title}</button>`).join('')}</div>
        </details>
        <figure class="photo-card" id="image">
          <a class="mint-photo-link" href="${PHOTO}" target="_blank" rel="noopener noreferrer" aria-label="Открыть микрофотографию в полном размере"><img src="${PHOTO}" alt="Микрофотография Corynebacterium diphtheriae после окраски метиленовым синим" loading="lazy"></a>
          <figcaption class="photo-info"><div class="eyebrow">РЕАЛЬНАЯ МИКРОФОТОГРАФИЯ · CDC / PHIL #7323</div><h2>Возбудитель в препарате</h2><p>Микрофотография Corynebacterium diphtheriae, окрашенной метиленовым синим.</p><a href="${PHOTO_SOURCE}" target="_blank" rel="noopener noreferrer">Открыть источник и атрибуцию ${mintIcon("external-link")}</a></figcaption>
        </figure>
        <div class="fact-grid"><div class="fact"><strong>Грам+</strong><span>Грамположительная полиморфная палочка</span></div><div class="fact"><strong>0,3–0,8 × 1,5–8,0</strong><span>Размеры, мкм · по ТЗ</span></div><div class="fact"><strong>Неподвижна</strong><span>Клетки могут располагаться под углом друг к другу</span></div></div>
        <section class="article-section" id="morphology"><div class="eyebrow">01 / СТРОЕНИЕ</div><h2>Морфологические признаки</h2><div class="split-cards"><div class="content-card"><div class="eyebrow">ФОРМА И ОКРАСКА</div><h3>Полиморфные палочки</h3><p>В ТЗ указаны грамположительная окраска, неподвижность и размеры <b>0,3–0,8 × 1,5–8,0 мкм</b>.</p></div><div class="content-card"><div class="eyebrow">РАСПОЛОЖЕНИЕ В МАЗКЕ</div><h3>V- и L-образные группы</h3><p>Клетки могут располагаться попарно под углом друг к другу.</p></div></div></section>
        <section class="article-section" id="virulence"><div class="eyebrow">02 / ПАТОГЕННОСТЬ</div><h2>Факторы вирулентности</h2><div class="factor-list"><div class="factor-row featured"><div class="row-no">01</div><div><h3>Дифтерийный экзотоксин</h3><p>В ТЗ токсигенность связана с геном <i>tox</i>; токсин нарушает синтез белка в клетках.</p></div></div><div class="factor-row"><div class="row-no">02</div><div><h3>Адгезия и инвазия</h3><p>В исходном материале перечислены пили, поверхностные белки и ферменты, участвующие в инвазии.</p></div></div><div class="factor-row"><div class="row-no">03</div><div><h3>Защита и персистенция</h3><p>Среди факторов в ТЗ названы капсула, кориномиколовые кислоты, каталаза, биоплёнки и сохранение возбудителя в макрофагах.</p></div></div></div></section>
        <section class="article-section" id="diagnostics"><div class="eyebrow">03 / ЛАБОРАТОРНАЯ ДИАГНОСТИКА</div><h2>Как подтверждают диагноз</h2><div class="method-list"><div class="method-row"><div class="row-no">01</div><div><h3>Культуральный метод</h3><p>В ТЗ выделен как основной; токсигенность культуры требует отдельного подтверждения.</p></div><div class="method-type">Основной</div></div><div class="method-row"><div class="row-no">02</div><div><h3>ПЦР</h3><p>В исходном документе указано выявление гена <i>tox</i> в ДНК выделенной культуры.</p></div><div class="method-type">Вспомогательный</div></div><div class="method-row"><div class="row-no">03</div><div><h3>Серологические методы</h3><p>В ТЗ упомянуты РПГА и ИФА для оценки противодифтерийного иммунитета.</p></div><div class="method-type">По ТЗ</div></div></div></section><button type="button" id="article-complete" class="btn secondary" aria-pressed="${completed}">${completed ? 'Прочитано' : 'Отметить прочитанной'}</button>${end}</article>`;
      const completeButton = main.querySelector('#article-complete');
      completeButton.addEventListener('click', () => {
        const next = completeButton.getAttribute('aria-pressed') !== 'true';
        recordArticle(next);
        completeButton.setAttribute('aria-pressed', String(next));
        completeButton.textContent = next ? 'Прочитано' : 'Отметить прочитанной';
      });
      rail.innerHTML = toc([['image','Микрофотография'],['morphology','Морфологические признаки'],['virulence','Факторы вирулентности'],['diagnostics','Диагностика']], 'Учебная статья', 'Микробиология · дифтерия');
    }
    function internal() {
      main.innerHTML = `<header class="intro"><h1>Материал пока недоступен</h1></header>
        <section class="card mint-empty">${mintIcon('lock')}<p>Выберите доступную дисциплину в каталоге.</p>
        <a class="btn" href="#catalog" data-view="catalog">К курсам</a></section>`;
      rail.replaceChildren();
    }

    function profile() {
      let name = '';
      try { name = localStorage.getItem('pathologyTrainerProfileNameV1') || ''; } catch {}
      main.innerHTML = `<div class="mint-profile">
        <header class="intro"><h1>Профиль</h1><p>Локальное учебное пространство</p></header>
        <section class="card mint-profile-name"><span class="mint-art">${mintIcon('user')}</span>
          <div><h2 id="mint-user-name"></h2><p>Имя на этом устройстве</p></div>
          <button class="btn secondary" id="mint-edit-name" type="button">${mintIcon('edit')}<span>Изменить</span></button>
          <form id="mint-name-form" hidden>
            <label for="mint-name">Имя или псевдоним</label><input id="mint-name" maxlength="60" autocomplete="nickname">
            <div class="mint-form-actions"><button type="button" id="mint-name-cancel" class="btn secondary">Отмена</button><button class="btn" type="submit">Сохранить</button></div>
          </form>
          <p id="mint-save-status" role="status"></p>
        </section>
        <div class="rowhead"><h2>Внешний вид</h2></div>
        <fieldset class="card mint-theme-options"><legend>Тема оформления</legend>
          ${[['light','sun','Светлая'],['dark','moon','Тёмная'],['system','monitor','Системная']].map(([value,icon,label])=>`<label><input type="radio" name="profile-theme" data-mint-theme value="${value}">${mintIcon(icon)}<span>${label}</span></label>`).join('')}
        </fieldset>
        <div class="rowhead"><h2>Учебное пространство</h2></div>
        <section class="card mint-profile-links">
          <a href="#progress" data-view="progress">${mintIcon('progress')}<span>Мой прогресс</span>${mintIcon('chevron-right')}</a>
          <a href="#about" data-view="about">${mintIcon('info')}<span>О проекте</span>${mintIcon('chevron-right')}</a>
          <details><summary>${mintIcon('shield')} Данные на устройстве</summary><p>Настройки, попытки и результаты хранятся в этом браузере. Прогресс конкретной РК можно сбросить в её настройках.</p></details>
          <button type="button" id="installButton">${mintIcon('download')} Установить приложение</button>
        </section></div>`;
      rail.replaceChildren();
      const label = document.getElementById('mint-user-name');
      const form = document.getElementById('mint-name-form');
      const input = document.getElementById('mint-name');
      const edit = document.getElementById('mint-edit-name');
      const status = document.getElementById('mint-save-status');
      const close = () => { form.hidden = true; edit.hidden = false; edit.focus(); };
      label.textContent = name || 'Студент';
      edit.addEventListener('click', () => { form.hidden = false; edit.hidden = true; status.textContent = ''; input.value = name; input.focus(); });
      document.getElementById('mint-name-cancel').addEventListener('click', close);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const value = input.value.trim();
        try {
          localStorage.setItem('pathologyTrainerProfileNameV1', value);
          name = value;
          label.textContent = name || 'Студент';
          status.textContent = 'Сохранено';
          close();
        } catch { status.textContent = 'Не удалось сохранить имя'; }
      });
      document.dispatchEvent(new Event('mint:controls'));
    }

    function about() {
      main.innerHTML = `<div class="mint-profile"><header class="intro"><h1>О проекте</h1><p>МедЗачёт</p></header>
        <section class="card"><h2>Влад и Платон</h2><p>Учебный проект для подготовки к рубежным контролям по патологии и изучения микробиологии.</p>
        <div class="mint-team"><img src="assets/coming-soon-coder-cartoon.png" alt="Персонаж с ноутбуком"><img src="assets/coming-soon-comic-cartoon.png" alt="Персонаж с комиксом"><img src="assets/coming-soon-textbooks-cartoon.png" alt="Персонаж с учебниками"></div>
        <a class="btn" href="#catalog" data-view="catalog">К курсам</a></section></div>`;
      rail.replaceChildren();
    }
    document.querySelector('.mint-skip').addEventListener('click', event => {
      event.preventDefault();
      document.getElementById('main').focus();
    });
    const drawer = document.getElementById('mint-drawer');
    const menu = document.getElementById('mint-open');
    const sidebar = document.getElementById('mint-sidebar');
    const drawerContents = [...sidebar.children].filter(child => child.tagName !== 'A');
    drawer.append(...drawerContents.map(child => child.cloneNode(true)));
    menu.addEventListener('click', () => drawer.showModal());
    document.getElementById('mint-close').addEventListener('click', () => drawer.close());
    drawer.addEventListener('click', event => {
      if (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right) drawer.close();
    });
    matchMedia('(max-width: 760px)').addEventListener('change', event => {
      if (!event.matches && drawer.open) drawer.close();
    });

    async function render() {
      const activeTab = ['home', 'progress'].includes(state.view) ? state.view : ['profile', 'about'].includes(state.view) ? null : 'catalog';
      const legacy = state.view === 'micro';
      document.getElementById('main').classList.toggle('mint-legacy', legacy);
      rail.hidden = !legacy;
      if (state.mode) modeView(state.mode);
      else if (state.view === 'home') home();
      else if (state.view === 'progress') progressView();
      else if (state.view === 'pathology') pathology();
      else if (state.view === 'microbiology') microDiscipline(state.segments);
      else if (state.view === 'micro') micro();
      else if (state.view === 'micro-rk4') await microbiologyRk4(state.segments);
      else if (state.view === 'micro-rk1') {
        window.renderMicrobiologyRk1(main, state.segments, microCrumb());
      }
      else if (state.view === 'internal') internal();
      else if (state.view === 'profile') profile();
      else if (state.view === 'about') about();
      else catalog();
      document.querySelectorAll('[data-primary], .subnav [data-view], .mint-profile-link[data-view]').forEach(item => {
        const selected = item.hasAttribute('data-primary') ? activeTab : state.view;
        const current = item.dataset.view === selected ||
          (item.dataset.view === 'microbiology' && selected === 'micro');
        if (current) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
    }

    function readRoute() {
      const [view, ...segments] = location.hash.slice(1).split('/');
      const [mode] = segments;
      state.segments = segments;
      state.view = views.includes(view) ? view : 'home';
      state.mode = state.view === 'pathology' && ['training', 'exam', 'mistakes'].includes(mode) ? mode : null;
    }

    function navigate(view, mode) {
      if (drawer.open) drawer.close();
      const next = '#' + view + (mode ? '/' + mode : '');
      if (location.hash !== next) history.pushState(null, '', next);
      showRoute();
    }

    const escapeSearchText = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const searchStatus = document.getElementById('mint-search-status');
    const searchForm = siteSearch.form;
    const searchFilter = document.getElementById('search-kind');
    const hits = document.getElementById('search-hits');
    const returnLink = document.getElementById('return-search');
    const baseIndex = [...searchItems.map(item => ({
      ...item, kind:item.view === 'micro' ? 'Статьи' : 'Разделы',
      href:item.rk ? 'rk' + item.rk + '.html' : '#' + item.view + (item.mode ? '/' + item.mode : '')
    })), ...materialSearch.questions(window.microbiologyRk1, 1)].map(materialSearch.indexed);
    let index = baseIndex;
    let loading;
    let partial = false;

    function loadIndex() {
      if (!loading) {
        loading = materialSearch.build().then(result => {
          index = baseIndex.concat(result.items.map(materialSearch.indexed));
          partial = result.partial;
          if (!searchResults.hidden) updateSearch();
        });
      }
      return loading;
    }

    function updateSearch() {
      const query = siteSearch.value.trim();
      searchResults.hidden = !query;
      searchStatus.textContent = '';
      if (!query) return;
      if (index === baseIndex) {
        hits.textContent = 'Загружаем материалы…';
        loadIndex();
        return;
      }
      const matches = materialSearch.find(index, query, searchFilter.value);
      hits.innerHTML = matches.length ? matches.map(item =>
        `<a href="${item.href}"><small>${escapeSearchText(item.detail)}</small><strong>${escapeSearchText(item.label)}</strong></a>`
      ).join('') : '<p class="search-empty">Ничего не найдено. Попробуйте другой запрос или фильтр.</p>';
      if (partial) hits.insertAdjacentHTML('beforeend','<p>Часть материалов не загрузилась.</p>');
      searchStatus.textContent = 'Найдено: ' + matches.length;
      searchResults.scrollTop = 0;
    }

    function openSearch() {
      if (partial) {
        loading = null;
        partial = false;
      }
      loadIndex();
      updateSearch();
    }

    function saveSearch() {
      const saved = {
        query:siteSearch.value, kind:searchFilter.value, top:searchResults.scrollTop,
        scroll:window.scrollY, medium:main.querySelector('[data-media-search]')?.value,
        type:main.querySelector('[data-media-type]')?.value
      };
      history.replaceState({...history.state, savedSearch:saved}, '');
    }

    function restoreSearch() {
      const saved = history.state?.savedSearch;
      returnLink.hidden = !(history.state?.fromSearch || history.state?.fromCase);
      returnLink.textContent = history.state?.fromCase ? '← К задаче № ' + history.state.fromCase : '← К результатам поиска';
      searchResults.hidden = true;
      siteSearch.value = saved?.query || '';
      searchFilter.value = saved?.kind || '';
      const card = main.querySelector('[data-medium-id] details[open]');
      if (card && history.state?.fromSearch) {
        const back = returnLink.cloneNode(true);
        back.removeAttribute('id');
        back.classList.add('card-back');
        back.addEventListener('click', () => history.back());
        card.before(back);
        back.scrollIntoView({block:'start'});
      }
      if (!saved) return;
      const medium = main.querySelector('[data-media-search]');
      if (medium && saved.medium !== undefined) {
        medium.value = saved.medium;
        main.querySelector('[data-media-type]').value = saved.type;
        medium.dispatchEvent(new Event('input'));
      }
      window.scrollTo(0, saved.scroll);
      updateSearch();
      loadIndex().then(() => {
        if (!searchResults.hidden && siteSearch.value === saved.query) searchResults.scrollTop = saved.top;
      });
    }

    function dismissSearch() {
      searchResults.hidden = true;
      if (history.state?.savedSearch) history.replaceState({...history.state, savedSearch:null}, '');
    }

    hits.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      saveSearch();
      if (!link.hash) return;
      event.preventDefault();
      if (link.hash === location.hash) {
        dismissSearch();
        return;
      }
      history.pushState({fromSearch:true}, '', link.hash);
      showRoute();
    });
    returnLink.addEventListener('click', () => history.back());
    searchForm.addEventListener('submit', async event => {
      event.preventDefault();
      await loadIndex();
      if (!searchResults.hidden) hits.querySelector('a')?.click();
    });
    siteSearch.addEventListener('focus', openSearch);
    siteSearch.addEventListener('input', updateSearch);
    searchFilter.addEventListener('change', updateSearch);
    document.addEventListener('pointerdown', event => {
      if (!searchForm.contains(event.target)) dismissSearch();
    });
    searchForm.addEventListener('focusout', event => {
      if (event.relatedTarget && !searchForm.contains(event.relatedTarget)) searchResults.hidden = true;
    });

    async function showRoute() {
      const hash = location.hash;
      readRoute();
      searchStatus.textContent = '';
      siteSearch.value = '';
      searchResults.hidden = true;
      searchFilter.value = '';
      returnLink.hidden = !history.state?.fromSearch;
      document.getElementById('main').focus({preventScroll:true});
      window.scrollTo(0, 0);
      await render();
      if (location.hash === hash) restoreSearch();
    }

    document.addEventListener('click', event => {
      const reference = event.target.closest('[data-reference]');
      if (reference && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        history.pushState({fromCase:main.querySelector('[data-case-state]').textContent.match(/\d+/)?.[0] || '1'}, '', reference.hash);
        showRoute();
        return;
      }
      const view = event.target.closest('[data-view]');
      if (view) {
        if (view.tagName === 'A' && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
        event.preventDefault();
        navigate(view.dataset.view, view.dataset.mode);
        return;
      }
      const anchor = event.target.closest('[data-anchor]');
      if (anchor) {
        const target = document.getElementById(anchor.dataset.anchor);
        if (!target) return;
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      }
    });
    document.addEventListener('keydown', event => {
      if (!drawer.open && ((event.key === '/' && !event.target.matches('input, textarea, select, [contenteditable]')) || (event.key?.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)))) {
        event.preventDefault();
        siteSearch.focus();
      }
      if (searchResults.hidden || !searchForm.contains(event.target)) return;
      if (event.key === 'Escape') { siteSearch.focus(); dismissSearch(); }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      if (event.target === searchFilter) return;
      const targets = [siteSearch, ...hits.querySelectorAll('a')];
      const next = targets[targets.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1)];
      if (next) { event.preventDefault(); next.focus(); }
    });
    window.addEventListener('hashchange', showRoute);
    window.addEventListener('pageshow', event => { if (event.persisted) showRoute(); });
    window.addEventListener('storage', () => { if (['home', 'progress'].includes(state.view)) render(); });
    showRoute();
