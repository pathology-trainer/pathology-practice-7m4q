const trainerData = (() => {
  const keys = [1, 2, 3].map(number => {
    const suffix = number === 1 ? "V1" : "RK" + number + "V1";
    return { number, progress: "pathologyTrainerProgress" + suffix, session: "pathologyTrainerActiveSession" + suffix };
  });

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  function progress() {
    return keys.map(({ number, progress }) => {
      const record = read(progress);
      return {
        number,
        attempts: record?.totalAttempts || 0,
        correct: record?.correctAttempts || 0,
        sessions: record?.sessions || 0,
        results: Object.entries(record?.lastResults || {}).flatMap(([key, result]) => {
          const mode = {training: "Тренировка", exam: "Экзамен", mistakes: "Работа над ошибками"}[key.split(":")[0]];
          if (!mode || !result || !Number.isInteger(result.correct) || !Number.isInteger(result.total)) return [];
          if (result.total < 1 || result.correct < 0 || result.correct > result.total) return [];
          return [{ mode, correct: result.correct, total: result.total }];
        })
      };
    });
  }

  return { progress };
})();

const learningActivity = (() => {
  const prefix = "medzachet.activity.v1.";
  const testModes = {training: "Тренировочный тест", exam: "Экзаменационный тест", mistakes: "Работа над ошибками"};

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  const identity = activity => JSON.stringify([activity.disciplineId, activity.sectionId, activity.materialId]);

  function record(activity) {
    const id = identity(activity);
    try { localStorage.setItem(prefix + id, JSON.stringify({ ...activity, id, updatedAt: Date.now() })); } catch {}
  }

  function test(number, session, result = null) {
    const { mode, ids, answers, index } = session;
    const modeLabel = testModes[mode];
    if (!modeLabel || !ids?.length) return null;
    const completed = result !== null;
    const expired = !completed && session.endsAt && Date.now() >= session.endsAt;
    const answered = ids.filter(id => answers?.[id]?.selected?.some(value => Array.isArray(value) ? value.length : true)).length;
    return {
      disciplineId: "pathology", discipline: "Патология", icon: "microscope",
      sectionId: "rk" + number, section: "РК " + number, materialId: mode,
      type: modeLabel, mode, questionId: ids[index ?? 0],
      progress: { value: completed ? result : answered, total: ids.length, label: completed ? "Верно" : "Отвечено" },
      completed, href: "rk" + number + ".html?mode=" + (completed ? mode : "resume"),
      action: completed ? "Повторить" : expired ? "Посмотреть результат" : "Продолжить",
      updatedAt: session.updatedAt || session.startedAt || 0
    };
  }

  function clearSection(disciplineId, sectionId) {
    try {
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(prefix)) continue;
        const activity = read(key);
        if (activity?.disciplineId === disciplineId && activity.sectionId === sectionId) localStorage.removeItem(key);
      }
    } catch {}
  }

  function recent() {
    const entries = new Map();
    const add = activity => {
      if (activity) entries.set(identity(activity), activity);
    };
    try {
      Object.keys(localStorage).filter(key => key.startsWith(prefix)).forEach(key => add(read(key)));
    } catch {}
    for (const number of [1, 2, 3]) {
      const suffix = number === 1 ? "V1" : "RK" + number + "V1";
      const session = read("pathologyTrainerActiveSession" + suffix);
      if (session && !session.finished) add(test(number, session));
    }
    return [...entries.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  }

  return { record, recent, test, clearSection, get: activity => read(prefix + identity(activity)) };
})();
