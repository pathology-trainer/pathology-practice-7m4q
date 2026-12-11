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

  function latest() {
    return keys
      .map(({number, session}) => ({ number, session: read(session) }))
      .filter(({session}) => session && !session.finished && Array.isArray(session.ids) && session.ids.length)
      .sort((a, b) => (b.session.startedAt || 0) - (a.session.startedAt || 0))[0];
  }

  return { progress, latest };
})();
