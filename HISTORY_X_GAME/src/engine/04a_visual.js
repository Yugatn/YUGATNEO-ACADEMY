// ---------------------- СПОКОЙНАЯ ВИЗУАЛЬНАЯ СИСТЕМА ----------------------
// Единая палитра для фонов, земли и платформ. Главный принцип: меньше
// мелкого контраста и неона, больше ясных крупных силуэтов. Герой, враги,
// опасности и интерактивные объекты остаются заметными, а фон не спорит с ними.
const VISUAL_COMFORT = {
  starAlpha: 0.55,
  rainAlpha: 0.18,
  cityRainCount: 10,       // один штрих на 10 px вместо плотной стены воды
  matrixRainDivisor: 8,
  matrixRainMaxLen: 16,
  fogAlpha: 0.08,
  inactivePlatformAlpha: 0.20,
};

const VISUAL_THEMES = {
  base: {
    top: '#0b0f17', bottom: '#121923', horizon: '#18222e',
    far: '#111821', far2: '#17212c', edge: '#293542', line: '#1d2834',
    window: '#334151', accent: '#718096', detail: '#2b3948',
    ground: '#151d27', groundTop: '#455465', groundDeep: '#101720', groundLine: '#24313e',
    platform: '#19242f', platformTop: '#536578', platformLine: '#2a3948',
    water: '#0d1723', waterLine: '#293e52', fog: '#9aa7b8', sun: '#d8b39a',
  },
  city: {
    top: '#0b1120', bottom: '#121b2c', horizon: '#182438',
    far: '#131d2d', far2: '#19263a', edge: '#2a3b52', line: '#1d2c40',
    window: '#354861', accent: '#7186a2', detail: '#30455b',
    ground: '#182536', groundTop: '#4a5f78', groundDeep: '#101a28', groundLine: '#26384d',
    platform: '#1a2a3c', platformTop: '#60758f', platformLine: '#2b3e53',
    water: '#0d1829', waterLine: '#2d4563', fog: '#96a8bf',
  },
  construct: {
    top: '#0d0b1c', bottom: '#151128', horizon: '#1d1634',
    far: '#17112c', far2: '#20183a', edge: '#352750', line: '#21193b',
    window: '#3d2c5c', accent: '#7d68a0', detail: '#35254e',
    ground: '#171127', groundTop: '#4d3d68', groundDeep: '#100b1d', groundLine: '#291d3f',
    platform: '#1d1531', platformTop: '#6b578b', platformLine: '#302146',
    water: '#100d22', waterLine: '#32244e', fog: '#9c8dbb',
  },
  fold: {
    top: '#120d20', bottom: '#1b122c', horizon: '#251738',
    far: '#1b112d', far2: '#25173a', edge: '#49315f', line: '#2e1c43',
    window: '#4c3364', accent: '#9875ae', detail: '#422c59',
    ground: '#1c122c', groundTop: '#5a416f', groundDeep: '#130c20', groundLine: '#311e45',
    platform: '#211431', platformTop: '#73578c', platformLine: '#3a2450',
    water: '#150d25', waterLine: '#3b2552', fog: '#b39ac4',
  },
  hotel: {
    top: '#160f18', bottom: '#20141d', horizon: '#2a1924',
    far: '#211520', far2: '#2b1a26', edge: '#563345', line: '#3b222f',
    window: '#6a4151', accent: '#a06c7c', detail: '#4e2e3e',
    ground: '#21151e', groundTop: '#684454', groundDeep: '#180f17', groundLine: '#3c2431',
    platform: '#281823', platformTop: '#7c5666', platformLine: '#462937',
    water: '#190f19', waterLine: '#4a2a3b', fog: '#bd929f',
  },
  limbo: {
    top: '#0d1016', bottom: '#141820', horizon: '#1b2029',
    far: '#161b23', far2: '#1d232d', edge: '#353e4a', line: '#262e38',
    window: '#3b4552', accent: '#778393', detail: '#313b47',
    ground: '#181e27', groundTop: '#4c5765', groundDeep: '#11161d', groundLine: '#29323d',
    platform: '#1b222c', platformTop: '#5d6978', platformLine: '#303a46',
    water: '#10161d', waterLine: '#303d4b', fog: '#a6b0bd',
  },
  quiet: {
    top: '#09121d', bottom: '#0f1926', horizon: '#142233',
    far: '#101b29', far2: '#152335', edge: '#2a3d52', line: '#1c2c3f',
    window: '#2e435a', accent: '#607b95', detail: '#293f55',
    ground: '#111c29', groundTop: '#3e546c', groundDeep: '#0c1520', groundLine: '#213246',
    platform: '#142233', platformTop: '#4d657e', platformLine: '#263c51',
    water: '#0b1622', waterLine: '#263e55', fog: '#8fa9bd',
  },
  dream: {
    top: '#100b20', bottom: '#19102d', horizon: '#211538',
    far: '#180f2d', far2: '#20143a', edge: '#493265', line: '#2d1c49',
    window: '#583b78', accent: '#9c82bd', detail: '#402a5c',
    ground: '#19102e', groundTop: '#5a4377', groundDeep: '#110a21', groundLine: '#311e4a',
    platform: '#1e1334', platformTop: '#70588f', platformLine: '#392451',
    water: '#120b25', waterLine: '#392351', fog: '#b3a0cb',
  },
  rail: {
    top: '#140e18', bottom: '#1e1320', horizon: '#281826',
    far: '#1e1421', far2: '#281928', edge: '#523044', line: '#392032',
    window: '#634052', accent: '#9e637a', detail: '#4a2a3c',
    ground: '#20141e', groundTop: '#643d50', groundDeep: '#170e17', groundLine: '#3b2131',
    platform: '#261623', platformTop: '#784a60', platformLine: '#452537',
    water: '#180e19', waterLine: '#432337', fog: '#b88a9e',
  },
  moscow: {
    top: '#12121f', bottom: '#1c1828', horizon: '#262033',
    far: '#1c1828', far2: '#241e31', edge: '#4a3951', line: '#342a3f',
    window: '#6c5169', accent: '#a87f93', detail: '#493548',
    ground: '#211b2a', groundTop: '#655064', groundDeep: '#181320', groundLine: '#3a2c3f',
    platform: '#261e2f', platformTop: '#766073', platformLine: '#443244',
    water: '#171323', waterLine: '#3d3049', fog: '#bca0b3', sun: '#e0b69c',
  },
  dawn: {
    top: '#11101c', bottom: '#1b1626', horizon: '#262033',
    far: '#1d1929', far2: '#252036', edge: '#4c3c55', line: '#362b41',
    window: '#5d465d', accent: '#ad8892', detail: '#4a364c',
    ground: '#211a28', groundTop: '#68505f', groundDeep: '#181220', groundLine: '#3b2c41',
    platform: '#261d2e', platformTop: '#785c6c', platformLine: '#443143',
    water: '#171222', waterLine: '#3d2e49', fog: '#c6a8ae', sun: '#dfb89d',
  },
  threshold: {
    top: '#0b0e14', bottom: '#121720', horizon: '#18202a',
    far: '#11161e', far2: '#161e28', edge: '#28333f', line: '#1c252f',
    window: '#2d3947', accent: '#657487', detail: '#293643',
    ground: '#141b24', groundTop: '#43505f', groundDeep: '#0e141b', groundLine: '#242f3a',
    platform: '#18212b', platformTop: '#526171', platformLine: '#2b3844',
    water: '#0e151e', waterLine: '#28394a', fog: '#96a3b1',
  },
};

function visualPalette(theme) {
  return VISUAL_THEMES[theme] || VISUAL_THEMES.threshold;
}

// Матрица остаётся зелёной, но перестаёт быть набором неоновых линий.
// Яркость фона растёт медленнее, чем у спрайтов, поэтому герой читается первым.
function toComfortMatrix(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return hex;
  const [r, g, b] = hexRgb(hex);
  const l = Math.sqrt((0.299 * r + 0.587 * g + 0.114 * b) / 255);
  const gg = Math.round(18 + 170 * l);
  const rr2 = Math.round(gg * 0.24 * l * l);
  const bb = Math.round(gg * (0.38 + 0.20 * l));
  return 'rgb(' + rr2 + ',' + gg + ',' + bb + ')';
}

function vc(theme, key, matrix) {
  const p = visualPalette(theme);
  const value = p[key] !== undefined ? p[key] : VISUAL_THEMES.base[key];
  return matrix ? toComfortMatrix(value) : value;
}