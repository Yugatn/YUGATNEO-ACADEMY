import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
function context() {
  const ctx = { console, URL, location: { href: 'https://test.invalid/', search: '' }, localStorage: null };
  ctx.window = ctx; ctx.globalThis = ctx;
  return vm.createContext(ctx);
}
function loadRegistry() {
  const ctx = context();
  vm.runInContext(read('src/runtime/sx.js'), ctx);
  vm.runInContext(read('src/content/heroes.js'), ctx);
  for (const group of ['main', 'rifts', 'cinema']) {
    const dir = path.join(ROOT, 'src/content/levels', group);
    for (const name of fs.readdirSync(dir).sort()) vm.runInContext(read('src/content/levels/' + group + '/' + name), ctx);
  }
  for (const name of fs.readdirSync(path.join(ROOT, 'src/content/episodes')).sort()) {
    vm.runInContext(read('src/content/episodes/' + name), ctx);
  }
  vm.runInContext(read('src/content/campaign.js'), ctx);
  return ctx;
}

test('main campaign keeps the original modules and adds the armored train', () => {
  const ctx = loadRegistry();
  ctx.SX_EPISODE_ID = 'main';
  const levels = ctx.SX.resolveLevels();
  assert.ok(levels.length >= 12, 'нельзя удалять исходную кампанию и Бронепоезд');
  assert.equal(levels.slice(0, 11).filter(x => x.boss && x.boss.hp > 0).length, 11);
  assert.deepEqual(Array.from(levels, x => x.id).join(','), ctx.SX.currentEpisode().levels.join(','));
});

test('armored train contains the complete Zelenin/books/phone/Trotsky path', () => {
  const ctx = loadRegistry();
  const train = ctx.SX.levels.get('main-12');
  assert.equal(train.identity, 'zelenin');
  assert.equal(train.phone, true);
  assert.ok(train.train.speed > 0);
  assert.ok(train.ladders.length >= 8);
  assert.ok(train.books.length >= 5);
  assert.equal(train.rescue.name, 'ТРОЦКИЙ');
  assert.equal(train.boss.style, 'commissar');
  const main = ctx.SX.getEpisode('main');
  assert.equal(main.levels[main.levels.length - 3], 'main-12');
  assert.equal(main.levels[main.levels.length - 2], 'main-13');
  assert.equal(main.levels[main.levels.length - 1], 'main-11');
});

test('Moscow level is a playable trip and ends in crowd presence', () => {
  const ctx = loadRegistry();
  const level = ctx.SX.levels.get('main-13');
  assert.equal(level.theme, 'moscow');
  assert.ok(level.travel.speed > 0);
  assert.equal(level.rally.name, 'ПЛОЩАДЬ ПОДВАЛЬНОГО');
  assert.equal(level.boss.style, 'herald');
  assert.ok(level.grounds.length >= 8);
  assert.ok(level.beats.some(b => b.who.startsWith('ПОДВАЛЬНЫЙ')));
});

test('hero selection has the required silhouettes and is included in every page', () => {
  const ctx = loadRegistry();
  assert.deepEqual(Array.from(ctx.SX.HERO_ORDER), ['yugatn', 'brotsky']);
  assert.match(ctx.SX.HEROES.yugatn.look, /БОРОДА/);
  assert.match(ctx.SX.HEROES.brotsky.look, /БЕЗ БОРОДЫ/);
  for (const id of ctx.SX.episodeIds()) {
    const html = read(ctx.SX.getEpisode(id).url);
    assert.ok(html.includes('src/content/heroes.js'), id + ': нет выбора героя');
    assert.ok(html.includes('src/engine/04d_moscow.js') || id !== 'main', id + ': нет механики Москвы');
  }
});

test('local co-op keeps two heroes, separate input and shared campaign', () => {
  const coop = read('src/engine/04e_coop.js');
  assert.match(coop, /KeyA: 'left'/);
  assert.match(coop, /KeyW: 'up'/);
  assert.match(coop, /KeyF: 'fire'/);
  assert.match(coop, /this\.respawn = 3/);
  assert.match(coop, /cameraFocus\(\)/);
  const scenes = read('src/engine/07_scenes.js');
  assert.match(scenes, /2 ИГРОКА · КООП/);
  assert.match(scenes, /SCENES\.coopPending/);
  const save = read('docs/SAVE_FORMAT.md');
  assert.match(save, /coopHero/);
  const main = read('index.html');
  assert.ok(main.includes('src/engine/04e_coop.js'), 'coop engine must be loaded');
});

test('visual comfort uses a shared palette across every generated page', () => {
  const visual = read('src/engine/04a_visual.js');
  for (const theme of ['city', 'construct', 'fold', 'hotel', 'limbo', 'quiet', 'dream', 'rail', 'moscow', 'dawn']) {
    assert.ok(visual.includes(theme + ': {'), theme + ': нет спокойной палитры');
  }
  assert.match(visual, /starAlpha: 0\.55/);
  assert.match(visual, /matrixRainDivisor: 8/);
  const main = read('index.html');
  assert.ok(main.includes('src/engine/04a_visual.js'), 'visual system must be loaded');
  assert.ok(main.indexOf('04a_visual.js') < main.indexOf('04b_infiltration.js'), 'visual system loads before level mechanics');
});

test('opening regression remains fixed in content', () => {
  const ctx = loadRegistry();
  const first = ctx.SX.levels.get('main-01');
  assert.equal(first.grounds[1][0] - first.grounds[0][1], 12);
  assert.equal(first.spawns[0].holdUntil, 760);
});

test('cinema computer has fourteen film realities plus a separate Jack episode', () => {
  const ctx = context();
  vm.runInContext(read('src/runtime/sx.js'), ctx);
  vm.runInContext(read('src/content/cinema.js'), ctx);
  for (const group of ['main', 'cinema']) {
    for (const name of fs.readdirSync(path.join(ROOT, 'src/content/levels', group)).sort()) {
      vm.runInContext(read('src/content/levels/' + group + '/' + name), ctx);
    }
  }
  vm.runInContext(read('src/content/episodes/cinema.js'), ctx);
  vm.runInContext(read('src/content/episodes/oblivion.js'), ctx);
  assert.equal(ctx.SX.CINEMA.mainFilmIds.length, 14);
  assert.equal(ctx.SX.CINEMA.films.length, 15);
  const cinema = ctx.SX.getEpisode('cinema');
  assert.equal(cinema.levels[0], 'cinema-00');
  assert.equal(cinema.levels.length, 15);
  assert.deepEqual(Array.from(ctx.SX.CINEMA.mainFilmIds), [
    'ubik', 'inception', 'matrix', 'cloud-atlas', 'thirteenth-floor', 'vanilla-sky',
    'androids', 'equilibrium', 'they-live', 'time-patrol', 'mr-nobody',
    'donnie-darko', 'tron', 'westworld',
  ]);
  for (const id of ctx.SX.CINEMA.filmIds) {
    const film = ctx.SX.CINEMA.get(id);
    assert.ok(ctx.SX.levels.has(film.level), film.id + ': нет уровня');
    assert.equal(ctx.SX.levels.get(film.level).realityId, id);
    assert.equal(film.branches.length, 3);
  }
  assert.equal(ctx.SX.levels.get('cinema-00').computer.x > 0, true);
  assert.equal(ctx.SX.levels.get('main-01').computer.x > 0, true);
  assert.equal(ctx.SX.levels.get('oblivion-01').hero, 'jack');
  assert.equal(ctx.SX.getEpisode('oblivion').levels[0], 'oblivion-01');
  assert.deepEqual(
    { to: ctx.SX.CINEMA.transition('matrix').to, label: ctx.SX.CINEMA.transition('matrix').label },
    { to: 'inception', label: 'ПРОСНУТЬСЯ В «НАЧАЛЕ»' },
  );
  assert.equal(ctx.SX.CINEMA.transition('thirteenth-floor').to, 'vanilla-sky');
  assert.equal(ctx.SX.CINEMA.shiftTarget('oblivion'), 'oblivion');
});

test('graph has real forks, a merge and a return to main', () => {
  const ctx = loadRegistry();
  const campaign = ctx.SX.campaign();
  assert.equal(campaign.episodes.length, 6);
  assert.deepEqual(Array.from(campaign.episodes), ['main', 'echo-a', 'echo-b', 'echo-bridge', 'cinema', 'oblivion']);
  const kinds = new Set(campaign.edges.map(e => e.kind));
  for (const kind of ['fork', 'parallel', 'merge', 'return']) assert.ok(kinds.has(kind), kind);
  for (const edge of campaign.edges) {
    assert.ok(ctx.SX.getEpisode(edge.from), edge.from);
    assert.ok(ctx.SX.getEpisode(edge.to), edge.to);
  }
});

test('branch gates and completion unlocks are deterministic', () => {
  const ctx = loadRegistry();
  ctx.localStorage = { getItem: () => JSON.stringify({ schema: 2, branches: { echoA: 'opened' }, episodes: {} }) };
  assert.equal(ctx.SX.isEpisodeAvailable('main'), true);
  assert.equal(ctx.SX.isEpisodeAvailable('echo-a'), true);
  assert.equal(ctx.SX.isEpisodeAvailable('echo-b'), true);
  assert.equal(ctx.SX.isEpisodeAvailable('echo-bridge'), false);
  ctx.localStorage = { getItem: () => JSON.stringify({ branches: { bridge: 'linked' }, episodes: {} }) };
  assert.equal(ctx.SX.isEpisodeAvailable('echo-bridge'), true);
});

test('episode URLs are unique relative HTML paths', () => {
  const ctx = loadRegistry();
  const urls = ctx.SX.episodeIds().map(id => ctx.SX.getEpisode(id).url);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    assert.match(url, /^(?:index\.html|episodes\/[a-z0-9-]+\/index\.html)$/);
    assert.ok(fs.existsSync(path.join(ROOT, url)), url);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'episodes/index.html')));
});

test('generated pages reference only existing local assets', () => {
  const pages = ['index.html', 'episodes/index.html', ...ctxUrls()];
  function ctxUrls() {
    const ctx = loadRegistry();
    return ctx.SX.episodeIds().filter(id => id !== 'main').map(id => ctx.SX.getEpisode(id).url);
  }
  for (const page of pages) {
    const html = read(page);
    assert.ok(!html.includes('<!--__'), page + ': незаполненный placeholder');
    for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = match[1];
      if (/^(?:https?:|data:|#|javascript:)/.test(url)) continue;
      const clean = url.split(/[?#]/)[0];
      const target = path.resolve(ROOT, path.dirname(page), clean);
      assert.ok(fs.existsSync(target), page + ': битая ссылка ' + url);
    }
  }
});

test('every episode HTML loads shared runtime and its own level modules', () => {
  const ctx = loadRegistry();
  for (const id of ctx.SX.episodeIds()) {
    const ep = ctx.SX.getEpisode(id);
    const html = read(ep.url);
    assert.match(html, /window\.SX_EPISODE_ID="[^"]+"/);
    assert.ok(html.includes('src/runtime/sx.js'), ep.id + ': нет runtime');
    assert.ok(html.includes('src/engine/08_main.js'), ep.id + ': нет engine');
    for (const level of ep.levels) {
      const group = level.startsWith('main-') ? 'main' : (level.startsWith('film-') || level.startsWith('oblivion-') || level.startsWith('cinema-') ? 'cinema' : 'rifts');
      const dir = path.join(ROOT, 'src/content/levels', group);
      const source = fs.readdirSync(dir).find(name => {
        const text = read('src/content/levels/' + group + '/' + name);
        return text.includes("SX.levels.register('" + level + "'") ||
          (level.startsWith('film-') && text.includes("film('" + level.slice(5) + "'"));
      });
      assert.ok(source, ep.id + ': уровень не зарегистрирован ' + level);
      assert.ok(html.includes(source), ep.id + ': не подключён ' + source);
    }
  }
});
