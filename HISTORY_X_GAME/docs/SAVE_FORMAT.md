# Формат сохранения

- Ключ: `syuzhet_x_v1`
- Текущая схема: `2`
- Хранилища: `localStorage` и Telegram CloudStorage
- Область: все HTML одного origin/домена

## Поля схемы 2

```js
{
  schema: 2,
  best: 0,
  rebirths: 0,
  cycle: 1,
  stage: 0,
  introVersion: 3,
  wins: 0,
  memories: {},
  weapons: {},
  freed: 0,
  hacks: 0,
  muted: false,
  settings: { shake: true, flash: true },
  trueEnding: false,
  episodes: {
    "echo-a": { completed: true, at: 1730000000000, cycle: 1, ending: "resonance", score: 12000 }
  },
  lawInstalled: true,
  matrixCured: true,
  warsEnded: true,
  law: "ambivalent-development",
  cures: 1,
  branches: {
    echoA: "opened",
    bridge: "linked",
    merged: "linked",
    trainCall: "done",
    trainTrotsky: "rescued",
    moscowRally: "present",
    podvalny: "supported",
    law: "installed",
    matrix: "cured",
    wars: "ended"
  },
  lastEpisode: "echo-a",
  hero: "yugatn",
  heroChosen: true,
  coopHero: "brotsky",
  lastEnding: "peace",
  deaths: 0,
  vr: {
    deaths: { "matrix": 2, "oblivion": 1 },
    branches: { "matrix": 1, "inception": 1, "oblivion": 0 },
    completed: { "matrix": true },
    current: "inception",
    shifts: 1,
    loops: 0,
    autoplay: "",
    history: [
      { from: "matrix", to: "inception", branch: 1, at: 1730000000000 }
    ],
    pending: null,
    notice: null
  },
  cinema: {
    completed: { "matrix": true },
    lastFilm: "inception",
    visits: 3
  }
}
```

В объекте также могут быть старые поля (`portal`, `peace`, `liberated` и др.) — они сохраняются и используются движком.

## Миграция

Схема 1 — сохранение эпохи одного HTML. При загрузке:

1. `Object.assign` переносит все старые значения;
2. отсутствующие `episodes`, `branches`, `lastEpisode` создаются;
3. `schema` поднимается до 2;
4. `best`, `memories`, `weapons`, `freed`, `hacks` не обнуляются;
5. `normalizeHeroState()` приводит `hero` и `coopHero` к `yugatn`/`brotsky`, а `heroChosen` — к boolean; старый save без выбора получает Югатна и БРОцкого для P2;
6. `normalizeSettings()` создаёт `settings: { shake, flash }`; отсутствующее поле означает `true`, отключает опцию только явный `false`;
7. `normalizeCureState()` / `SX.isCuredSave()` восстанавливают причинную цепочку:
   внедрённый Закон означает исцелённую Матрицу и оконченные войны, а
   повреждённые независимые флаги не могут показать мир без лекарства;
8. старое мирное сохранение (`peace`, `trueEnding` или `liberated` без новых
   полей) мигрирует в исцелённую Матрицу. Движок сохраняет это при загрузке,
   а хаб использует ту же проверку и показывает конец войн;
9. `normalizeRealitySave()` создаёт `vr` и `cinema` для старых сохранений,
   приводит `deaths` к неотрицательным числам, ветки — к диапазону 0/1/2,
   повреждённые `completed`/массивы — к объектам, а `history` ограничивает
   12 последними сдвигами. Рекорд и старые ветви при этом не удаляются.

Неизвестная более новая схема не понижается: `save.schema = max(2, incoming)`.

## API

```js
SX.readSave();                       // хаб: прочитать снимок без движка
SX.savedState();                     // save движка или readSave()
SX.persist(s => { s.stage = 3; });   // изменить и записать
SX.markEpisodeComplete('echo-a', { ending: 'resonance' });
SX.isEpisodeComplete('echo-a');
SX.setBranch('echoA', 'opened');
SX.getBranch('echoA', 'closed');
SX.conditionMet({ key: 'echoA', value: 'opened' });
SX.isEpisodeAvailable('echo-b');
```

`persist` работает только в игровых HTML, где объявлены `save` и `writeSave()`. Хаб использует read-only `readSave()`.

## Правила совместимости

- Не удаляйте старые ключи при добавлении новой ветки.
- `hero` не меняет канон: при любом выборе лекарство остаётся лекарством Югатна, но визуальный главный герой и его силуэт выбираются игроком.
- `coopHero` — только выбор героя для P2 в локальном кооперативе. Поле не влияет на сюжет, одиночный режим или сетевые подключения.
- `settings.shake` и `settings.flash` — настройки доступности. Они не связаны с сюжетными ветвями и не должны влиять на сложность.
- `vr.deaths[film]` — смерти текущей попытки, а не исторический счёт. Завершение плёнки или сдвиг обнуляют счётчик; история сдвигов хранится отдельно.
- `vr.branches[film]` — ветка 0/1/2. Смерти сдвигают ветку назначения, поэтому новая жизнь не обязана повторять ветку A.
- `vr.pending`/`vr.autoplay` — только транспорт состояния между смертью и новым HTML; после запуска очищаются. `vr.notice` сохраняет объяснение сдвига.
- `hero: 'jack'` не записывается в `save.hero`: в «Обливионе» герой фиксирован, но выбор Югатна/БРОцкого для других уровней остаётся прежним.
- Используйте простые JSON-значения: строки, числа, boolean, массивы и объекты.
- Не кладите в `branches` временные боевые данные.
- Не выставляйте `matrixCured` или `warsEnded` отдельно от `lawInstalled`:
  исцеление без Закона развития Амбивалентного Солипсизма — не канон.
- При переименовании episode id добавьте миграцию старого ключа в `loadSave()`.
- Проверяйте миграцию через E2E: seeded schema 1 → reload → сохранение рекорда и новых полей.

## Сброс для разработки

В консоли на любом HTTP-URL того же сайта:

```js
localStorage.removeItem('syuzhet_x_v1');
location.reload();
```

В Telegram CloudStorage может вернуть облачную копию; для полного сброса очистите данные Mini App/бота или добавьте отдельную подтверждённую debug-команду.
