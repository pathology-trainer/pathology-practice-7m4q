(() => {
  const prefix = 'medzachet.microbiology.media.v1.';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const roles = {
    primary_system: 'Первичная система (тип)',
    additional: 'Дополнительное исследование',
    reference: 'Справочно'
  };
  const name = medium => medium.name + (medium.abbreviation ? ' (' + medium.abbreviation + ')' : '');
  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();

  function highlight(text, terms) {
    if (!terms.length) return escape(text);
    const pattern = [...terms].sort((left, right) => right.length - left.length)
      .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return text.split(new RegExp('(' + pattern + ')', 'giu')).map((part, index) =>
      index % 2 ? `<strong>${escape(part)}</strong>` : escape(part)
    ).join('');
  }

  const plate = '<circle cx="24" cy="24" r="22"/><circle cx="24" cy="24" r="20" fill="var(--brand-soft)"/><path d="M9 17Q12 10 19 8" stroke-width="1.6"/>';
  const colony = '<circle cx="24" cy="24" r="3" fill="currentColor"/>';
  const halo = '<circle cx="24" cy="24" r="11"/>';
  const bottle = '<path d="M17 5h14v8l5 7v20H12V20l5-7z"/>';
  const liquid = '<path d="M12 28q6-4 12 0t12 0"/>';
  const diagrams = {
    hemolysis: [
      ['α — изменение вокруг колонии', plate + colony + '<circle cx="24" cy="24" r="11" stroke-dasharray="2 3"/>'],
      ['β — прозрачная зона', plate + colony + halo],
      ['γ — зона отсутствует', plate + colony]
    ],
    lactose: [
      ['Окрашенная колония', plate + colony],
      ['Бледная колония', plate + '<circle cx="24" cy="24" r="3"/>']
    ],
    lecithinase: [['Условная опалесценция', plate + colony + halo + '<circle cx="24" cy="24" r="14" stroke-dasharray="2 3"/>']],
    'generic-plate': [['Плотная среда в чашке', plate + '<path d="M10 29h28"/>']],
    'generic-broth': [['Жидкая среда', bottle + liquid]],
    'blood-culture-bottle': [['Жидкая среда для гемокультуры, точный состав не указан', bottle + liquid]],
    'yeast-plate': [['Условные дрожжеподобные колонии', plate + '<circle cx="17" cy="20" r="4"/><circle cx="29" cy="19" r="3"/><circle cx="25" cy="31" r="5"/>']]
  };

  function diagram(medium, compact = false) {
    const entries = diagrams[medium.visual.kind] ?? [['Плотная среда в чашке', plate]];
    return `<div class="plate-study"><p class="rk4-case-muted">Учебная схема · не результат задачи</p>
      <div class="rk4-media-diagrams">${entries.map(([label, drawing]) => `
        <label class="plate-view"><input type="checkbox" class="mint-sr" aria-label="Увеличить схему · ${escape(label)}">
          <svg width="88" height="88" viewBox="0 0 48 48" fill="none" stroke="currentColor"
            aria-hidden="true">${drawing}</svg><span>${escape(label)}</span>
          <small aria-hidden="true"></small></label>`).join('')}</div>
      ${compact ? `<p>${escape(medium.readout)}</p>` :
        `<details><summary>Как читать схему</summary><p>${escape(medium.readout)}</p></details>`}</div>`;
  }

  function comparison(data) {
    return `<details class="media-pair"><summary>Сравнить две среды</summary>
      <div class="media-columns">${[0, 1].map(index => `<section>
        <label>Среда ${index + 1}<select data-pair>${data.media.map((medium, i) =>
          `<option value="${i}" ${i === index ? 'selected' : ''}>${escape(name(medium))}</option>`).join('')}</select></label>
        <div aria-live="polite"></div></section>`).join('')}</div></details>`;
  }

  function card(data, medium) {
    const refs = medium.source_refs.map(id => data.sources[id]);
    return `<details class="rk4-media-card"><summary>${escape(name(medium))}</summary>
      <div class="rk4-media-details"><p class="rk4-case-muted">${escape(medium.form)} · ${escape(medium.types.join(', '))}</p>
      ${diagram(medium)}
      <dl>${[
        ['Назначение', medium.purpose], ['Как запомнить', medium.association],
        ['Ограничение', medium.limitations]
      ].map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
      <p class="rk4-case-muted">Источники</p><ul>${refs.map(ref => `<li>${escape(ref.title)}</li>`).join('')}</ul></div>
    </details>`;
  }

  function criteria(data, caseId) {
    const entry = data.case_overlays[caseId];
    if (!entry || entry.status === 'not_applicable') return '';
    return `<div class="rk4-media-criteria">
      <p>${highlight(entry.summary, entry.highlight_terms)}</p>
      ${entry.media.length ? '<p class="rk4-case-muted">Нажмите на название среды, чтобы открыть краткую справку.</p>' : ''}
      ${entry.media.map(ref => {
        const medium = data.media.find(item => item.id === ref.medium_id);
        const id = escape(caseId + '-' + medium.id);
        return `<p><button type="button" class="rk4-media-reference" popovertarget="${id}">${escape(medium.name)}</button>
          <span class="rk4-case-muted">· ${escape(roles[ref.role])}</span></p>
          <section id="${id}" popover class="rk4-media-popover" aria-labelledby="${id}-title">
            <header class="rk4-case-row"><h4 id="${id}-title">${escape(medium.name)}</h4>
              <button type="button" class="btn secondary" popovertarget="${id}" popovertargetaction="hide">Закрыть</button></header>
            <p>${escape(medium.purpose)}</p>
            ${diagram(medium, true)}
            <p>${escape(medium.limitations)}</p>
          </section>`;
      }).join('')}
    </div>`;
  }

  function needsReview(id) {
    try { return localStorage.getItem(prefix + id) === 'wrong'; } catch { return false; }
  }

  function shuffle(ids) {
    const result = [...ids];
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }

  function exercises(data, repeat) {
    const items = repeat ? data.exercises.filter(item => needsReview(item.id)) : data.exercises;
    return `<section class="rk4-case-panel rk4-media" aria-label="Самопроверка по питательным средам">
      <h2>${repeat ? 'Повторение по питательным средам' : 'Самопроверка по питательным средам'}</h2>
      ${items.length ? items.map(item => `<form class="rk4-media-card" data-media-exercise="${escape(item.id)}">
        <fieldset><legend>${escape(item.question)}</legend>
          ${shuffle(item.options).map(id => `<label><input type="radio" name="medium" value="${escape(id)}" required>
            ${escape(name(data.media.find(medium => medium.id === id)))}</label>`).join('')}
        </fieldset><button type="submit" class="btn secondary">Проверить</button><p role="status"></p>
      </form>`).join('') : '<p>Нет ошибок для повторения.</p>'}</section>`;
  }

  function atlas(data, standalone = false) {
    const heading = standalone ? 'h1' : 'h2';
    const types = [...new Set(data.media.flatMap(medium => medium.types))].sort((a, b) => a.localeCompare(b, 'ru'));
    return `<section class="rk4-case-panel rk4-media" data-media-atlas><${heading}>Питательные среды</${heading}>
      <p class="rk4-case-muted">Учебный справочник. Материалы на проверке.</p>
      ${comparison(data)}
      <div class="rk4-media-controls">
        <label>Название или сокращение<input type="search" data-media-search></label>
        <label>Тип и назначение<select data-media-type><option value="">Все</option>
          ${types.map(type => `<option>${escape(type)}</option>`).join('')}</select></label>
      </div><p role="status" data-media-empty hidden>Подходящих сред нет.</p>
      <div class="rk4-case-atlas">${data.media.map(medium =>
        `<div data-medium-id="${escape(medium.id)}">${card(data, medium)}</div>`).join('')}</div></section>
      ${exercises(data, false)}`;
  }

  function bind(root, data) {
    const search = root.querySelector('[data-media-search]');
    const type = root.querySelector('[data-media-type]');
    const cards = [...root.querySelectorAll('[data-medium-id]')];
    root.querySelectorAll('[data-pair]').forEach(select => {
      if (!select.matches?.('[data-pair]')) return;
      const update = () => {
        const medium = data.media[select.selectedIndex];
        select.parentElement.nextElementSibling.innerHTML = diagram(medium) +
          `<p>${escape(medium.purpose)}</p><p><strong>Ограничение</strong> · ${escape(medium.limitations)}</p>`;
      };
      select.addEventListener('change', update);
      update();
    });
    const filter = () => {
      const query = normalize(search.value);
      cards.forEach((element, index) => {
        const medium = data.media[index];
        const terms = [name(medium), ...medium.aliases].map(normalize);
        element.hidden = !terms.some(term => term.includes(query)) ||
          Boolean(type.value && !medium.types.includes(type.value));
      });
      root.querySelector('[data-media-empty]').hidden = cards.some(element => !element.hidden);
    };
    search?.addEventListener('input', filter);
    type?.addEventListener('change', filter);
    root.querySelectorAll('[data-media-exercise]').forEach(form => {
      const item = data.exercises.find(entry => entry.id === form.dataset.mediaExercise);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const correct = new FormData(form).get('medium') === item.correct_id;
        form.querySelector('[role="status"]').textContent =
          (correct ? 'Верно. ' : 'Неверно. ') + item.explanation;
        try { localStorage.setItem(prefix + item.id, correct ? 'correct' : 'wrong'); } catch { /* Storage may be disabled. */ }
      });
    });
  }

  window.cultureMedia = { criteria, atlas, exercises, bind };
})();
