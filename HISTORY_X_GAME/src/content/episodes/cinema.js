// Кино-эпизод: короткий зал с компьютером и 14 плёнок-реальностей.
// Компьютер позволяет выбрать фильм сразу; последовательное прохождение
// тоже работает — advanceAfterLevel возвращает к проектору после каждой плёнки.
SX.registerEpisode({
  id: 'cinema',
  title: 'КИНО // КОМПЬЮТЕР РЕАЛЬНОСТЕЙ',
  shortTitle: 'КИНО',
  reality: 'R-CINEMA · 14 ПЛЁНОК + ОБЛИВИОН',
  summary: 'Доберись до компьютера в маленьком кинозале и включи кино. Каждая плёнка — отдельная реальность; после частых смертей проектор переносит героя на другую ветку.',
  url: 'episodes/cinema/index.html',
  intro: false,
  levels: [
    'cinema-00',
    'film-ubik', 'film-inception', 'film-matrix', 'film-cloud-atlas',
    'film-thirteenth-floor', 'film-vanilla-sky', 'film-androids',
    'film-equilibrium', 'film-they-live', 'film-time-patrol',
    'film-mr-nobody', 'film-donnie-darko', 'film-tron', 'film-westworld',
  ],
  memories: false,
  hackStory: [{
    who: 'ПРОЕКЦИОНИСТ', color: '#a9c8ff',
    prompt: 'Плёнка — не приговор. Оставь зрителю право выйти из зала и вернуться в другую жизнь.',
    done: 'Я не застрял в одном описании мира. Между кадрами появился выбор.',
  }],
  complete: {
    title: 'ПРОЕКТОР СВОБОДЕН',
    text: 'Все плёнки остаются доступны. Кино не заменяет основную линию: оно показывает, сколько реальностей может выдержать один выбор.',
    choices: [
      { label: 'К КОМПЬЮТЕРУ · ВЫБРАТЬ ПЛЁНКУ', episode: 'cinema' },
      { label: 'ВЕРНУТЬСЯ В ОСНОВНУЮ ЛИНИЮ', episode: 'main' },
      { label: 'К КАРТЕ РЕАЛЬНОСТЕЙ', hub: true },
    ],
  },
});
