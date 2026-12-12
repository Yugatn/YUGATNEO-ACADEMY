// Граф кампании: узлы — самостоятельные HTML-эпизоды, рёбра — швы реальностей.
// unlock/when проверяются по save.branches; сами HTML остаются доступны для
// deep link и отладки, а хаб показывает, какие переходы открыты сюжетно.
SX.registerCampaign({
  id: 'syuzhet-x',
  title: 'СЮЖЕТ ИКС · ГРАФ РЕАЛЬНОСТЕЙ',
  start: 'main',
  episodes: ['main', 'echo-a', 'echo-b', 'echo-bridge', 'cinema', 'oblivion'],
  edges: [
    { from: 'main', to: 'echo-a', label: 'Шов после финала · жизнь без ответа', kind: 'fork' },
    { from: 'main', to: 'echo-b', label: 'Соседний контур · жизнь с пультом', kind: 'parallel', when: { key: 'echoA', value: 'opened' } },
    { from: 'echo-a', to: 'echo-b', label: 'Услышать, а не заполнить тишину', kind: 'fork', when: { key: 'echoA', value: 'opened' } },
    { from: 'echo-b', to: 'echo-bridge', label: 'Согласие соединяет разные небеса', kind: 'merge', when: { key: 'bridge', value: 'linked' } },
    { from: 'echo-bridge', to: 'main', label: 'Память связи возвращается в кампанию', kind: 'return', when: { key: 'merged', value: 'linked' } },
    { from: 'main', to: 'cinema', label: 'Компьютер включает кино · 14 плёнок', kind: 'fork' },
    { from: 'cinema', to: 'main', label: 'Возврат из зала в текущий цикл', kind: 'return' },
    { from: 'cinema', to: 'oblivion', label: 'Пятнадцатая плёнка · игра за Джека', kind: 'fork' },
    { from: 'oblivion', to: 'cinema', label: 'Сигнал возвращает к проектору', kind: 'return' },
  ],
});
