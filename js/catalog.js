    const PHOTO = 'assets/c-diphtheriae-micrograph.jpg';
    const PHOTO_SOURCE = 'https://commons.wikimedia.org/wiki/File:Corynebacterium_diphtheriae_Gram_stain.jpg';
    const searchItems = [
      {label:'Патология', detail:'Контрольные работы · РК 1, РК 2 и РК 3 доступны', view:'pathology'},
      {label:'РК 1', detail:'Патология · 251 вопрос', view:'pathology', rk:1},
      {label:'РК 2', detail:'Патология · 188 вопросов', view:'pathology', rk:2},
      {label:'РК 3', detail:'Патология · 157 вопросов', view:'pathology', rk:3},
      {label:'Микробиология · РК 1', detail:'III семестр · первый коллоквиум · 20 вопросов', view:'micro-rk1'},
      {label:'Дифтерия · Corynebacterium diphtheriae', detail:'Морфология, вирулентность и лабораторная диагностика', view:'micro'},
      {label:'Внутренние болезни', detail:'Материалы скоро появятся', view:'internal'}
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
      ['micro-rk1', 'microbe', 'Микробиология', 'III семестр · РК 1', '20 вопросов']
    ];
    const views = ['home', 'catalog', 'progress', 'pathology', 'micro', 'micro-rk1', 'internal', 'profile', 'about'];
    const progressSummary = () => {
      const records = trainerData.progress();
      const attempts = records.reduce((sum, row) => sum + row.attempts, 0);
      const correct = records.reduce((sum, row) => sum + row.correct, 0);
      return { records, attempts, accuracy: attempts ? Math.round(correct * 100 / attempts) : null };
    };

    function subjectCards() {
      return `<div class="subjectgrid">${subjects.map(([view, icon, title, detail, meta]) => `
        <a class="subject" href="#${view}" data-view="${view}">
          <span class="art">${mintIcon(icon)}</span>
          <div><h3>${title}</h3><p>${detail}</p><p class="meta">${meta}</p></div>
          ${mintIcon('chevron-right')}
        </a>`).join('')}</div>`;
    }

    function overview() {
      const { accuracy } = progressSummary();
      const indicator = accuracy === null
        ? `<span class="mint-ring empty" aria-hidden="true">${mintIcon('progress')}</span>`
        : `<span class="mint-ring"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"></circle><circle cx="28" cy="28" r="25" pathLength="100" stroke-dasharray="${accuracy} 100"></circle></svg>${accuracy}%</span>`;
      return `<section class="overview">${indicator}<div><h2>Мой прогресс</h2><p>${accuracy === null ? 'Появится после первых ответов' : 'Точность ответов по патологии'}</p></div></section>`;
    }

    function resumeCard() {
      const active = trainerData.latest();
      if (!active) return `<section class="resume">
        <div class="resume-copy"><span class="tag active">${mintIcon('book')}Подготовка</span><h2>Выберите, с чего начать</h2><p>Выберите тест или учебный материал</p></div>
        <a class="btn" href="#catalog" data-view="catalog">Выбрать курс${mintIcon('arrow-right')}</a></section>`;

      const { number, session } = active;
      const total = session.ids.length;
      const index = Number.isInteger(session.index) ? Math.min(total - 1, Math.max(0, session.index)) : 0;
      const answered = Object.values(session.answers || {}).filter(answer => answer?.checked).length;
      const percent = Math.round(Math.min(total, answered) * 100 / total);
      const mode = { training: 'Тренировка', exam: 'Экзамен', mistakes: 'Работа над ошибками' }[session.mode] || 'Подготовка';
      return `<section class="resume">
        <div class="resume-copy"><span class="tag active">${mintIcon('bookmark')}Сохранённая попытка</span><h2>Патология · РК ${number}</h2><p>${mode} · вопрос ${index + 1} из ${total}</p>
          <div class="progressline"><progress class="mint-track" max="100" value="${percent}" aria-label="Доля проверенных ответов"></progress><span>${percent}%</span></div></div>
        <a class="btn" href="rk${number}.html?mode=resume">Продолжить${mintIcon('arrow-right')}</a></section>`;
    }

    function home() {
      main.innerHTML = `
        <header class="intro"><h1>Моя подготовка</h1><p>Тесты и материалы по дисциплинам</p></header>
        ${resumeCard()}
        <div class="rowhead"><h2>Дисциплины</h2><a class="textbtn" href="#catalog" data-view="catalog">Все курсы${mintIcon('arrow-right')}</a></div>
        ${subjectCards()}
        <div class="rowhead"><h2>Быстрый доступ</h2></div>
        <div class="quickgrid">
          <a class="quick" href="#pathology/training" data-view="pathology" data-mode="training">${mintIcon('play')}Тренировка</a>
          <a class="quick" href="#pathology/exam" data-view="pathology" data-mode="exam">${mintIcon('exam')}Экзамен</a>
          <a class="quick" href="#pathology/mistakes" data-view="pathology" data-mode="mistakes">${mintIcon('repeat')}Работа над ошибками</a>
          <a class="quick" href="#micro-rk1" data-view="micro-rk1">${mintIcon('book')}Учебные материалы</a>
        </div>`;
      rail.replaceChildren();
    }

    function catalog() {
      main.innerHTML = `
        <header class="intro"><h1>Курсы</h1><p>Выберите дисциплину, чтобы открыть рубежные контроли или теорию</p></header>
        ${subjectCards()}`;
      rail.replaceChildren();
    }

    function progressView() {
      const {records} = progressSummary();
      main.innerHTML = `
        <header class="intro"><h1>Прогресс</h1><p>Данные попыток, сохранённые в этом браузере</p></header>
        ${overview()}
        <div class="rowhead"><h2>Патология</h2></div>
        <div class="mint-progress-list">${records.map(row => `<section class="card">
          <h3>РК ${row.number}</h3>
          ${row.attempts ? `<p><strong class="mint-stat">${row.correct} из ${row.attempts}</strong> ответов верны · завершено попыток: ${row.sessions}</p>` : '<p>Ответов пока нет</p>'}
          ${row.results.length ? `<ul class="mint-history">${row.results.map(result =>
            `<li>${mintIcon('history')}<span>${result.mode} · ${result.total} заданий</span><strong class="mint-stat">${result.correct} / ${result.total}</strong></li>`
          ).join('')}</ul>` : ''}
          <a class="textbtn" href="rk${row.number}.html">К тренажёру${mintIcon('arrow-right')}</a>
        </section>`).join('')}</div>`;
      rail.replaceChildren();
    }

    function modeView(mode) {
      const name = { training: 'Тренировка', exam: 'Экзамен', mistakes: 'Работа над ошибками' }[mode];
      main.innerHTML = `<header class="intro"><h1>${name}</h1><p>Выберите рубежный контроль по патологии</p></header>
        <div class="list">${[1, 2, 3].map(number => `<a class="listrow" href="rk${number}.html?mode=${mode}">${mintIcon('document')}<span class="details">РК ${number}</span>${mintIcon('chevron-right')}</a>`).join('')}</div>`;
      rail.replaceChildren();
    }

    function pathology() {
      const banks = [251, 188, 157];
      main.innerHTML = `${crumb('Патология')}
        <header class="intro"><h1>Патология</h1><p>Рубежные контроли и работа над ошибками</p></header>
        <section class="list" aria-label="Рубежные контроли">
          ${banks.map((count, index) => `<a class="listrow" href="rk${index + 1}.html">
            <span class="mint-art">${mintIcon('document')}</span>
            <div class="details"><h2>РК ${index + 1}</h2><p>Заданий в банке: ${count}</p></div>
            ${mintIcon('chevron-right')}
          </a>`).join('')}
        </section>`;
      rail.replaceChildren();
    }
    function micro() {
      main.innerHTML = `<article class="mint-reading">${crumb('Микробиология')}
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
        <section class="article-section" id="diagnostics"><div class="eyebrow">03 / ЛАБОРАТОРНАЯ ДИАГНОСТИКА</div><h2>Как подтверждают диагноз</h2><div class="method-list"><div class="method-row"><div class="row-no">01</div><div><h3>Культуральный метод</h3><p>В ТЗ выделен как основной; токсигенность культуры требует отдельного подтверждения.</p></div><div class="method-type">Основной</div></div><div class="method-row"><div class="row-no">02</div><div><h3>ПЦР</h3><p>В исходном документе указано выявление гена <i>tox</i> в ДНК выделенной культуры.</p></div><div class="method-type">Вспомогательный</div></div><div class="method-row"><div class="row-no">03</div><div><h3>Серологические методы</h3><p>В ТЗ упомянуты РПГА и ИФА для оценки противодифтерийного иммунитета.</p></div><div class="method-type">По ТЗ</div></div></div></section>${end}</article>`;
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

    function render() {
      const activeTab = ['home', 'progress'].includes(state.view) ? state.view : ['profile', 'about'].includes(state.view) ? null : 'catalog';
      const legacy = state.view === 'micro';
      document.getElementById('main').classList.toggle('mint-legacy', legacy);
      rail.hidden = !legacy;
      if (state.mode) modeView(state.mode);
      else if (state.view === 'home') home();
      else if (state.view === 'progress') progressView();
      else if (state.view === 'pathology') pathology();
      else if (state.view === 'micro') micro();
      else if (state.view === 'micro-rk1') window.renderMicrobiologyRk1(main, state.segments);
      else if (state.view === 'internal') internal();
      else if (state.view === 'profile') profile();
      else if (state.view === 'about') about();
      else catalog();
      document.querySelectorAll('[data-primary], .subnav [data-view], .mint-profile-link[data-view]').forEach(item => {
        const selected = item.hasAttribute('data-primary') ? activeTab : state.view;
        if (item.dataset.view === selected) item.setAttribute('aria-current', 'page');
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
      readRoute();
      render();
      siteSearch.value = '';
      searchResults.hidden = true;
      document.getElementById('main').focus({preventScroll: true});
      window.scrollTo(0, 0);
    }

    const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/рк[- ]?(\d)/g, 'рк $1').trim();
    const searchStatus = document.getElementById('mint-search-status');
    function updateSearch() {
      const query = normalize(siteSearch.value);
      searchResults.hidden = !query;
      searchStatus.textContent = '';
      if (!query) return;
      const words = query.split(/\s+/);
      const matches = searchItems.filter(item => words.every(word => normalize(item.label + ' ' + item.detail).includes(word)));
      matches.sort((left, right) => Number(normalize(right.label).startsWith(query)) - Number(normalize(left.label).startsWith(query)));
      searchResults.innerHTML = matches.length ? matches.map(item => {
        const label = `<strong>${item.label}</strong><small>${item.detail}</small>`;
        return item.rk ? `<a href="rk${item.rk}.html">${label}</a>` : `<button type="button" data-view="${item.view}">${label}</button>`;
      }).join('') : '<p class="search-empty">Ничего не найдено</p>';
      searchStatus.textContent = matches.length ? 'Найдено: ' + matches.length : 'Ничего не найдено';
    }

    const searchForm = siteSearch.form;
    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!searchResults.hidden) searchResults.querySelector('a,button')?.click();
    });
    searchForm.addEventListener('focusout', event => { if (!searchForm.contains(event.relatedTarget)) searchResults.hidden = true; });
    siteSearch.addEventListener('focus', updateSearch);
    siteSearch.addEventListener('input', updateSearch);

    document.addEventListener('click', event => {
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
      if (event.key === 'Escape') { siteSearch.focus(); searchResults.hidden = true; }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      const targets = [siteSearch, ...searchResults.querySelectorAll('a,button')];
      const next = targets[targets.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1)];
      if (next) { event.preventDefault(); next.focus(); }
    });
    window.addEventListener('hashchange', () => { readRoute(); render(); window.scrollTo(0, 0); });
    window.addEventListener('pageshow', event => { if (event.persisted) render(); });
    window.addEventListener('storage', () => { if (['home', 'progress'].includes(state.view)) render(); });
    readRoute();
    render();
