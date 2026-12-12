// КИНО // 14 плёнок-реальностей и отдельный эпизод «Обливион».
// Каталог не загружает движок: его читают компьютер, хаб, сохранения и тесты.
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};

  // branch — три состояния одной плёнки. Переход между ветками не стирает
  // пройденное, а меняет точку входа, реплики и давление реальности.
  const FILMS = [
    {
      id: 'ubik', level: 'film-ubik', title: 'УБИК', subtitle: 'ПОЛУРАСПАД · СПРЕЙ ВОЗВРАЩАЕТ ЯВЬ',
      color: '#a9c8ff', branches: ['ПОЛУЖИЗНЬ', 'ДОЗА УБИКА', 'ГОЛОС ИЗ ЗАВТРА'],
      shiftTo: 'thirteenth-floor',
      rule: 'Реальность регрессирует каждые 24 секунды: поле напоминает о дозе Убика и возвращает 1 здоровье.',
    },
    {
      id: 'inception', level: 'film-inception', title: 'НАЧАЛО', subtitle: 'СЛОИ СНА · КИК ВВЕРХ',
      color: '#c9b8ff', branches: ['ОТЕЛЬ', 'КРЕПОСТЬ СНА', 'БЕЗ ТОТЕМА'],
      shiftTo: 'thirteenth-floor',
      rule: '↑ у шва меняет слой; кик подбрасывает выше. На глубокой ветке врагов больше, но тотемы держат мост.',
    },
    {
      id: 'matrix', level: 'film-matrix', title: 'МАТРИЦА', subtitle: 'КОД · АГЕНТЫ · ПРОБУЖДЕНИЕ',
      color: '#7dff8e', branches: ['ЗЕЛЁНЫЙ РАССВЕТ', 'СБОЙ ПРОРОЧЕСТВА', 'ЗА ГРАНЬЮ КОДА'],
      shiftTo: 'inception',
      rule: 'Уровень начинается в коде. После трёх смертей сознание просыпается не в Матрице, а в слое «Начала».',
      wakeTo: 'inception', wakeLabel: 'ПРОСНУТЬСЯ В «НАЧАЛЕ»',
    },
    {
      id: 'cloud-atlas', level: 'film-cloud-atlas', title: 'ОБЛАЧНЫЙ АТЛАС', subtitle: 'ШЕСТЬ ИСТОРИЙ · ОДНА ДУША',
      color: '#ffd84a', branches: ['ТИХООКЕАН', 'НЕОВО СЕУЛ', 'ПОСЛЕ ПАДЕНИЯ'],
      shiftTo: 'time-patrol',
      rule: 'Каждые 700 px меняется эпоха и тема: корабль, неон, кузница, архив, орбита, остров. Сюжет остаётся непрерывным.',
    },
    {
      id: 'thirteenth-floor', level: 'film-thirteenth-floor', title: '13 ЭТАЖ', subtitle: 'СИМУЛЯЦИЯ ВНУТРИ СИМУЛЯЦИИ',
      color: '#a9c8ff', branches: ['ВЕРХНИЙ ГОРОД', 'НИЖНИЙ ГОРОД', 'ВНЕ МОДЕЛИ'],
      shiftTo: 'vanilla-sky',
      rule: 'Два слоя ведут к выходу за пределы модели. Финальный переход можно направить в «Ванильное небо».',
      exitTo: 'vanilla-sky', exitLabel: 'ЗА ПРЕДЕЛЫ МОДЕЛИ',
    },
    {
      id: 'vanilla-sky', level: 'film-vanilla-sky', title: 'ВАНИЛЬНОЕ НЕБО', subtitle: 'ЛЮЦИДНЫЙ СОН · ПРАВО ПРОСНУТЬСЯ',
      color: '#ff9ad8', branches: ['СВЕТЛЫЙ СОН', 'ТРЕЩИНА МАСКИ', 'ДОБРОВОЛЬНЫЙ КИК'],
      shiftTo: 'ubik',
      rule: 'Маска сна меняет слой по ↑. Пробуждение здесь — не смерть, а добровольный выбор на шве.',
    },
    {
      id: 'androids', level: 'film-androids', title: 'ЭЛЕКТРООВЦЫ', subtitle: 'ЭМПАТИЯ · АНДРОИДЫ · ЖИВОЕ',
      color: '#d8a8ff', branches: ['ПУСТЫННАЯ КВАРТИРА', 'ОВОЩЕВОД', 'ОВЦА НАСТОЯЩАЯ'],
      shiftTo: 'equilibrium',
      rule: 'Не каждый силуэт — враг. Тихие освобождения U/H/B и резонанс V повышают эмпатию и открывают короткий путь.',
    },
    {
      id: 'equilibrium', level: 'film-equilibrium', title: 'ЭКВИЛИБРИУМ', subtitle: 'ЗАПРЕТ ЧУВСТВ · КАТА · СЕРДЦЕ',
      color: '#c9c9e0', branches: ['СЕРАЯ ДОЗА', 'КОМНАТА ЧУВСТВ', 'ПОСЛЕДНИЙ КАТА'],
      shiftTo: 'they-live',
      rule: 'В тени шаги тише, но после тревоги чувства возвращаются. Победа без выстрелов даёт больше резонанса.',
    },
    {
      id: 'they-live', level: 'film-they-live', title: 'ЧУЖИЕ СРЕДИ НАС', subtitle: 'ОЧКИ · ПРИКАЗЫ · СКРЫТЫЙ СЛОЙ',
      color: '#f0f2f8', branches: ['БЕЗ ОЧКОВ', 'ПРАВДА В ВИТРИНЕ', 'ПЕРЕДАТЧИК СПИТ'],
      shiftTo: 'time-patrol',
      rule: 'Импульс истины каждые 14 секунд обнажает скрытые приказы. В коде чужие не маскируются.',
    },
    {
      id: 'time-patrol', level: 'film-time-patrol', title: 'ПАТРУЛЬ ВРЕМЕНИ', subtitle: 'ПРИЧИНА · ТОТЕМ · ЗАПРЕТ НА ВМЕШАТЕЛЬСТВО',
      color: '#7ae8ff', branches: ['ДО ПРЕСТУПЛЕНИЯ', 'ПЕТЛЯ АЛИБИ', 'ПОСЛЕДНИЙ АГЕНТ'],
      shiftTo: 'mr-nobody',
      rule: 'Время движется от действий героя. Тотем ↑ ставит локальную паузу; спешка возвращает причинность.',
    },
    {
      id: 'mr-nobody', level: 'film-mr-nobody', title: 'ГОСПОДИН НИКТО', subtitle: 'НЕСКОЛЬКО ЖИЗНЕЙ · ВЫБОР БЕЗ ЕДИНСТВЕННОСТИ',
      color: '#c9c9e0', branches: ['ЖИЗНЬ С ЭЛИЗ', 'ЖИЗНЬ С ДЖИН', 'ЖИЗНЬ, ГДЕ Я ВЫБРАЛ'],
      shiftTo: 'donnie-darko',
      rule: 'Ветка определяет, какая жизнь станет главной. Остальные не стираются — они дают разные реплики и пути.',
    },
    {
      id: 'donnie-darko', level: 'film-donnie-darko', title: 'ДОННИ ДАРКО', subtitle: 'КАСАТЕЛЬНАЯ · АРТЕФАКТ · 28 ДНЕЙ',
      color: '#8fb8ff', branches: ['ОБЫЧНАЯ ШКОЛА', 'ТАНГЕНЦИАЛЬНАЯ ВСЕЛЕННАЯ', 'ВОЗВРАТ АРТЕФАКТА'],
      shiftTo: 'tron',
      rule: 'Артефактная линия ведёт за пределы привычного маршрута. Чем глубже ветка, тем больше сбоев времени.',
    },
    {
      id: 'tron', level: 'film-tron', title: 'ТРОН', subtitle: 'СЕТКА · ДИСК · СВЕТОВОЙ СЛЕД',
      color: '#7ae8ff', branches: ['ИГРОВАЯ СЕТКА', 'МОРЕ СИМУЛЯЦИИ', 'ПОЛЬЗОВАТЕЛЬ РЯДОМ'],
      shiftTo: 'westworld',
      rule: 'В коде открывается световой след. Диск возвращается после взлома; сетка не требует ускорения экрана.',
    },
    {
      id: 'westworld', level: 'film-westworld', title: 'МИР ДИКОГО ЗАПАДА', subtitle: 'ПЕТЛЯ ПАРКА · ПИАНОЛА · ПРОБУЖДЕНИЕ ХОЗЯЕВ',
      color: '#ffbf80', branches: ['ПЕТЛЯ ДОЛОЛОРАЙН', 'ЛАБИРИНТ', 'БИККАМЕРАЛЬНЫЙ РАЗУМ'],
      shiftTo: 'oblivion',
      rule: 'Парк перезапускает сцену каждые 36 секунд. На третьей ветке хозяева помнят петлю и получают собственный голос.',
    },
    {
      id: 'oblivion', level: 'oblivion-01', episode: 'oblivion', title: 'ОБЛИВИОН', subtitle: 'ДЖЕК · РУИНЫ ЗЕМЛИ · СИГНАЛ ИЗ БАШНИ',
      color: '#a9c8ff', branches: ['ПАТРУЛЬ 49', 'ПАМЯТЬ ДО ВОЙНЫ', 'ДОМ У ОЗЕРА'],
      shiftTo: 'cinema',
      rule: 'Отдельный уровень за Джека: дрон-патруль, руины Земли и башня Тет. Память Джека важнее приказа.',
    },
  ];

  const byId = {};
  for (const film of FILMS) byId[film.id] = film;

  SX.CINEMA = {
    version: 1,
    hubLevel: 'cinema-00',
    films: FILMS,
    byId,
    filmIds: FILMS.map(f => f.id),
    // 14 фильмов в кино-компьютере + отдельный «Обливион».
    mainFilmIds: FILMS.filter(f => f.id !== 'oblivion').map(f => f.id),
    get(id) { return byId[id] || null; },
    index(id) { return FILMS.findIndex(f => f.id === id); },
    nextId(id) {
      const i = FILMS.findIndex(f => f.id === id);
      return FILMS[(i + 1 + FILMS.length) % FILMS.length].id;
    },
    branchName(id, branch) {
      const film = byId[id];
      if (!film) return 'ВЕТКА ' + (branch || 0);
      return film.branches[Math.abs(branch | 0) % film.branches.length];
    },
    // Особый шов плёнки: пробуждение в «Начале», выход за пределы модели
    // или обычный переход к следующей катушке проектора.
    transition(id) {
      const film = byId[id];
      if (!film) return { to: this.nextId(id), label: 'СЛЕДУЮЩАЯ ПЛЁНКА' };
      if (film.wakeTo) return { to: film.wakeTo, label: film.wakeLabel || 'ПРОСНУТЬСЯ' };
      if (film.exitTo) return { to: film.exitTo, label: film.exitLabel || 'ЗА ПРЕДЕЛЫ МОДЕЛИ' };
      const next = this.nextId(id);
      const nextFilm = byId[next];
      return {
        to: next,
        label: next === 'oblivion' ? 'ПЯТНАДЦАТАЯ ПЛЁНКА · ДЖЕК' : 'СЛЕДУЮЩАЯ ПЛЁНКА · ' + (nextFilm ? nextFilm.title : next),
      };
    },
    // Явные кинематографичные швы. Остальные реальности образуют кольцо,
    // поэтому частые смерти всегда ведут в другую ветку, а не в тупик.
    shiftTarget(id, branch) {
      const film = byId[id];
      if (film && film.id === 'oblivion') return 'oblivion';
      if (film && film.shiftTo === 'cinema') return 'ubik';
      return (film && film.shiftTo) || this.nextId(id);
    },
  };
})(window);
