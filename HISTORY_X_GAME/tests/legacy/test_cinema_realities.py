#!/usr/bin/env python3
"""Кино-компьютер, 14 реальностей, развилки, сдвиги и «Обливион» за Джека."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
from browser_utils import static_server  # noqa: E402

ARTIFACTS = ROOT / 'tests' / 'artifacts'
results = []


def ck(name, cond, detail=''):
    results.append(bool(cond))
    print(('OK  ' if cond else 'FAIL'), name, detail if not cond else '')


def restart(page):
    page.evaluate('restartLife()')
    page.wait_for_timeout(120)


with static_server() as base, sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errors = []
    page.on('pageerror', lambda e: errors.append('PAGE: ' + str(e)))
    page.on('console', lambda m: errors.append('CON: ' + m.text) if m.type == 'error' else None)

    # 1. Компьютер находится в основной кампании, а не заменяет её.
    page.goto(base + 'index.html?debug=1')
    page.wait_for_timeout(750)
    main = page.evaluate("""() => {
      startLevel(0); G.mode = 'play';
      Player.x = 912; Player.y = Level.groundTopAt(912);
      const near = Math.abs(Player.x - (Level.computers[0].x + 12)) < 42;
      Level.tryInteract();
      return {levels: LEVELS.length, level: Level.def.id, computer: LEVELS[0].computer,
        computers: Level.computers.length, near, mode: G.mode,
        films: SX.CINEMA.mainFilmIds.length, entries: Cinema.entries().length,
        opened: save.branches.cinema};
    }""")
    ck('main campaign keeps 13 levels and gains a working computer',
       main['levels'] == 13 and main['level'] == 'main-01' and main['computer']['x'] == 900 and
       main['computers'] == 1 and main['near'] and main['mode'] == 'cinema' and
       main['films'] == 14 and main['entries'] == 15 and main['opened'] == 'opened',
       json.dumps(main, ensure_ascii=False))

    # 2. Ветку можно выбрать у компьютера; выбор сохраняется при переходе в HTML плёнки.
    page.evaluate("""() => {
      Cinema.sel = SX.CINEMA.index('matrix');
    }""")
    page.keyboard.press('ArrowRight')
    page.wait_for_timeout(150)
    branch = page.evaluate("""() => {
      const id = SX.CINEMA.films[Cinema.sel].id;
      return {id, branch: save.vr.branches[id],
        name: SX.CINEMA.branchName(id, save.vr.branches[id])};
    }""")
    ck('keyboard right changes and saves the selected film branch',
       branch['id'] == 'matrix' and branch['branch'] == 1 and branch['name'] == 'СБОЙ ПРОРОЧЕСТВА', json.dumps(branch, ensure_ascii=False))
    page.keyboard.press('Enter')
    page.wait_for_url('**/episodes/cinema/index.html*', timeout=10000)
    page.wait_for_function("typeof Level !== 'undefined' && Level.def && Level.def.id === 'film-matrix'", timeout=10000)
    page.wait_for_timeout(400)
    entered = page.evaluate("({mode:G.mode, level:Level.def.id, branch:G.realityBranch, auto:save.vr.autoplay})")
    ck('computer launches the selected film in the cinema HTML',
       entered['level'] == 'film-matrix' and entered['branch'] == 1 and entered['auto'] == '',
       json.dumps(entered, ensure_ascii=False))

    # 3. Три смерти в Матрице переносят в «Начало» на другой ветке.
    deaths = []
    for _ in range(3):
        deaths.append(page.evaluate("""() => {
          G.mode = 'play'; Player.dead = false; killPlayer(false);
          return {count: save.vr.deaths.matrix, shift: G.realityShift && G.realityShift.to};
        }"""))
        if _ < 2:
            restart(page)
    banner = page.evaluate("""() => {
      const log = [];
      const original = Font.draw;
      Font.draw = function(s, x, y, color, o) {
        o = o || {};
        const sc = o.scale || 1, w = Font.width(String(s), sc);
        let xx = x;
        if (o.align === 'center') xx -= Math.floor(w / 2);
        else if (o.align === 'right') xx -= w;
        log.push({s: String(s), x: xx, y, w, h: 7 * sc, W, vh: G.viewH});
        return original.call(this, s, x, y, color, o);
      };
      G.mode = 'rebirth'; SCENES.rebirthT = 2;
      rebirthScene(0.016);
      Font.draw = original;
      return log.filter(v => v.s === 'СДВИГ РЕАЛЬНОСТИ' || v.s.indexOf('НАЧАЛО') === 0);
    }""")
    ck('rebirth banner shows the target branch inside a low landscape screen',
       len(banner) == 2 and all(v['x'] >= 0 and v['x'] + v['w'] <= v['W'] and
                                v['y'] >= 0 and v['y'] + v['h'] <= v['vh'] for v in banner),
       json.dumps(banner, ensure_ascii=False))
    page.evaluate('restartLife()')
    page.wait_for_timeout(250)
    shifted = page.evaluate("""() => ({
      level: Level.def.id, film: RealityFX.currentFilm(), branch: G.realityBranch,
      sourceBranch: save.vr.branches.matrix, targetBranch: save.vr.branches.inception,
      deaths: save.vr.deaths, pending: save.vr.pending,
      history: save.vr.history[save.vr.history.length - 1],
      notice: G.shiftNotice,
    })""")
    ck('death counter advances only on real film deaths',
       [d['count'] for d in deaths] == [1, 2, 0] and deaths[2]['shift'] == 'inception',
       json.dumps(deaths, ensure_ascii=False))
    ck('third death wakes in Inception on a different branch',
       shifted['level'] == 'film-inception' and shifted['film'] == 'inception' and
       shifted['branch'] == 1 and shifted['targetBranch'] == 1 and shifted['sourceBranch'] == 2 and
       shifted['deaths'].get('matrix', 0) == 0 and shifted['deaths'].get('inception', 0) == 0 and
       shifted['pending'] is None and shifted['history']['from'] == 'matrix' and
       shifted['history']['to'] == 'inception' and 'ПРОБУЖДЕНИЕМ' in shifted['notice']['reason'],
       json.dumps(shifted, ensure_ascii=False))

    # 4. Завершение плёнки предлагает особые швы, а не только линейный каталог.
    transition = page.evaluate("""() => {
      startLevel(realityFilmIndex('matrix'));
      advanceAfterLevel();
      return {mode: G.mode, film: RealityComplete.film,
        choices: RealityComplete.choices(),
        thirteenth: SX.CINEMA.transition('thirteenth-floor'),
        completed: save.vr.completed.matrix};
    }""")
    ck('film completion opens the reality-complete scene',
       transition['mode'] == 'realityComplete' and transition['film'] == 'matrix' and transition['completed'] is True,
       json.dumps(transition, ensure_ascii=False))
    ck('Matrix and 13th Floor expose explicit dimensional exits',
       transition['choices'][0]['target'] == 'inception' and
       'ПРОСНУТЬСЯ' in transition['choices'][0]['label'] and
       transition['thirteenth']['to'] == 'vanilla-sky' and
       'ПРЕДЕЛЫ МОДЕЛИ' in transition['thirteenth']['label'],
       json.dumps(transition, ensure_ascii=False))

    # 5. Сдвиг из «Мира дикого запада» пересекает HTML и делает героем Джека.
    page.evaluate("Cinema.launch('westworld')")
    page.wait_for_timeout(250)
    for i in range(3):
        page.evaluate("G.mode='play'; Player.dead=false; killPlayer(false);")
        if i < 2:
            restart(page)
        else:
            page.evaluate('restartLife()')
    page.wait_for_url('**/episodes/oblivion/index.html*', timeout=10000)
    page.wait_for_function("typeof Level !== 'undefined' && Level.def && Level.def.id === 'oblivion-01'", timeout=10000)
    page.wait_for_timeout(450)
    jack = page.evaluate("""() => ({
      level: Level.def.id, hero: G.hero, name: heroName(G.hero), pal: heroPalKey('normal'),
      sprite: !!Sprites.hero[heroPalKey('normal') + ':' + Player.weapon],
      branch: G.realityBranch, notice: G.shiftNotice, current: save.vr.current,
    })""")
    ck('Westworld death shift crosses HTML into a separate Jack level',
       jack['level'] == 'oblivion-01' and jack['hero'] == 'jack' and jack['name'] == 'ДЖЕК' and
       jack['pal'] == 'J' and jack['sprite'] and jack['branch'] == 1 and
       jack['notice']['to'] == 'oblivion' and jack['current'] == 'oblivion',
       json.dumps(jack, ensure_ascii=False))

    # 6. В «Обливионе» частые смерти меняют ветку, но не отнимают Джека.
    for i in range(3):
        page.evaluate("G.mode='play'; Player.dead=false; killPlayer(false);")
        if i < 2:
            restart(page)
        else:
            page.evaluate('restartLife()')
            page.wait_for_timeout(250)
    oblivion = page.evaluate("""() => ({
      url: location.pathname, level: Level.def.id, hero: G.hero,
      branch: G.realityBranch, savedBranch: save.vr.branches.oblivion,
      deaths: save.vr.deaths.oblivion,
      history: save.vr.history[save.vr.history.length - 1],
    })""")
    ck('Oblivion keeps Jack and cycles its own patrol branch',
       oblivion['url'].endswith('/episodes/oblivion/index.html') and oblivion['level'] == 'oblivion-01' and
       oblivion['hero'] == 'jack' and oblivion['branch'] == 2 and
       oblivion['savedBranch'] == 2 and oblivion['deaths'] == 0 and
       oblivion['history']['from'] == 'oblivion' and oblivion['history']['to'] == 'oblivion',
       json.dumps(oblivion, ensure_ascii=False))

    page.evaluate("G.mode='title'; G.titleSel=0; SCENES.titleT=0;")
    page.keyboard.press('Enter')
    page.wait_for_timeout(400)
    fixed_hero = page.evaluate("""() => ({
      mode: G.mode, hero: G.hero, level: Level.def.id, name: heroName(G.hero),
      pal: heroPalKey('normal'),
    })""")
    ck('Oblivion title starts directly as Jack without changing the saved hero',
       fixed_hero['mode'] == 'brief' and fixed_hero['hero'] == 'jack' and
       fixed_hero['level'] == 'oblivion-01' and fixed_hero['name'] == 'ДЖЕК' and
       fixed_hero['pal'] == 'J', json.dumps(fixed_hero, ensure_ascii=False))

    # 7. Все 14 плёнок реально загружаются и рисуются без ошибок.
    page.goto(base + 'episodes/cinema/index.html')
    page.wait_for_timeout(700)
    film_states = []
    for film_id in page.evaluate('SX.CINEMA.mainFilmIds'):
        state = page.evaluate("""id => {
          const idx = realityFilmIndex(id);
          startLevel(idx); G.mode = 'play';
          return {id, level: Level.def.id, reality: Level.def.realityId,
            branch: G.realityBranch, boss: Level.bossDef.name, w: Level.def.width};
        }""", film_id)
        page.wait_for_timeout(70)
        state['frameErrors'] = page.evaluate('_errCount')
        film_states.append(state)
    ck('all fourteen requested films are separate playable realities',
       len(film_states) == 14 and all(s['id'] == s['reality'] and s['level'] == 'film-' + s['id'] and
                                      s['boss'] and s['w'] >= 640 and s['frameErrors'] == 0 for s in film_states),
       json.dumps(film_states, ensure_ascii=False)[:2000])

    # 8. Старое/повреждённое сохранение получает новые поля аддитивно.
    migrated = page.evaluate("""() => {
      localStorage.setItem(SX.SAVE_KEY, JSON.stringify({
        schema: 1, best: 777,
        vr: {deaths: {matrix: '2'}, branches: {matrix: 7}, completed: [],
          pending: {to: 'not-a-film'}, notice: {to: 'not-a-film'},
          autoplay: 'not-a-film',
          history: [{from: 'not-a-film', to: 'matrix'}, {from: 'matrix', to: 'inception', branch: 1}]},
        cinema: [],
      }));
      return null;
    }""")
    page.reload()
    page.wait_for_timeout(750)
    migrated = page.evaluate("""() => {
      writeSave();
      const stored = JSON.parse(localStorage.getItem(SX.SAVE_KEY));
      return {schema: save.schema, best: save.best, vr: save.vr, cinema: save.cinema,
        stored: {schema: stored.schema, branch: stored.vr.branches.matrix,
          deaths: stored.vr.deaths.matrix, pending: stored.vr.pending}};
    }""")
    ck('schema migration adds cinema/VR state without losing old progress',
       migrated['schema'] >= 2 and migrated['best'] == 777 and
       migrated['vr']['deaths']['matrix'] == 2 and migrated['vr']['branches']['matrix'] == 1 and
       isinstance(migrated['vr']['completed'], dict) and isinstance(migrated['cinema'], dict) and
       migrated['stored']['schema'] >= 2 and migrated['stored']['branch'] == 1 and
       migrated['stored']['deaths'] == 2 and migrated['stored']['pending'] is None and
       migrated['vr']['pending'] is None and migrated['vr']['notice'] is None and
       migrated['vr']['autoplay'] == '' and len(migrated['vr']['history']) == 1 and
       migrated['vr']['history'][0]['from'] == 'matrix',
       json.dumps(migrated, ensure_ascii=False))

    # 9. Телефон: компьютер открывается касанием, ветки и меню помещаются.
    touch = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True,
                             is_mobile=True, device_scale_factor=2)
    touch_errors = []
    touch.on('pageerror', lambda e: touch_errors.append(str(e)))
    touch.goto(base + 'index.html?debug=1')
    touch.wait_for_timeout(800)
    touch.evaluate("startLevel(0); G.mode='play'; Player.x=912; Player.y=Level.groundTopAt(912);")
    touch.wait_for_timeout(100)
    dpad = touch.locator('#dpad').bounding_box()
    touch.touchscreen.tap(dpad['x'] + dpad['width'] / 2, dpad['y'] + dpad['height'] * 0.16)
    touch.wait_for_timeout(400)
    mobile = touch.evaluate("""() => ({
      mode: G.mode, touch: document.body.classList.contains('touch'),
      rows: Cinema.visibleRows(), reserve: touchBottomReserve(),
      entries: Cinema.entries().length,
    })""")
    ck('touch opens the cinema computer from the main level',
       mobile['mode'] == 'cinema' and mobile['touch'] and mobile['entries'] == 15 and mobile['rows'] >= 5,
       json.dumps(mobile, ensure_ascii=False))
    touch.evaluate("Cinema.sel = SX.CINEMA.index('matrix')")
    before = touch.evaluate("save.vr.branches.matrix || 0")
    touch.touchscreen.tap(dpad['x'] + dpad['width'] * 0.16, dpad['y'] + dpad['height'] / 2)
    touch.wait_for_timeout(250)
    after = touch.evaluate("save.vr.branches.matrix || 0")
    ck('touch left/right changes the film branch', after == (before + 2) % 3, f'{before} -> {after}')
    touch.evaluate('onBackButton()')
    touch.wait_for_timeout(150)
    back_mode = touch.evaluate('G.mode')
    ck('Telegram BackButton closes the cinema computer without leaving the level',
       back_mode == 'play', back_mode)
    touch.evaluate('Cinema.open()')
    touch.wait_for_timeout(200)

    overflow = []
    for width, height in ((390, 844), (320, 568), (844, 390)):
        touch.set_viewport_size({'width': width, 'height': height})
        touch.wait_for_timeout(250)
        touch.evaluate("""() => {
          window.__cinemaOverflow = [];
          const original = Font.draw;
          Font.draw = function(s, x, y, color, o) {
            o = o || {};
            const sc = o.scale || 1, w = Font.width(s, sc);
            let xx = x;
            if (o.align === 'center') xx -= Math.floor(w / 2);
            else if (o.align === 'right') xx -= w;
            if (xx < 0 || xx + w > W || y < 0 || y + 7 * sc > G.viewH + 0.5) {
              window.__cinemaOverflow.push({s: String(s), x: xx, y, w, h: 7 * sc, W, vh: G.viewH});
            }
            return original.call(this, s, x, y, color, o);
          };
        }""")
        touch.wait_for_timeout(250)
        bad = touch.evaluate('window.__cinemaOverflow')
        if bad:
            overflow.append({'viewport': [width, height], 'items': bad[:5]})
        touch.screenshot(path=str(ARTIFACTS / f'cinema_{width}x{height}.png'))
    ck('cinema menu text fits portrait and landscape touch screens',
       not overflow, json.dumps(overflow, ensure_ascii=False)[:2000])
    ck('no JavaScript errors in touch cinema run', not touch_errors, json.dumps(touch_errors, ensure_ascii=False)[:1200])
    touch.close()

    # Титульный пункт кино не должен залезать под сенсорную панель.
    title_page = browser.new_page(viewport={'width': 320, 'height': 568}, has_touch=True,
                                  is_mobile=True, device_scale_factor=2)
    title_page.goto(base + 'index.html')
    title_page.wait_for_timeout(900)
    title_layouts = []
    for width, height in ((320, 568), (390, 844), (844, 390), (960, 540)):
        title_page.set_viewport_size({'width': width, 'height': height})
        title_page.wait_for_timeout(350)
        title_page.evaluate("""() => {
          window.__titleLayout = [];
          const original = Font.draw;
          Font.draw = function(s, x, y, color, o) {
            const text = String(s);
            if (text === 'КИНО // РЕАЛЬНОСТИ' || text.startsWith('РЕКОРД')) {
              window.__titleLayout.push({s: text, y, h: 7 * ((o && o.scale) || 1),
                reserve: touchBottomReserve(), vh: G.viewH});
            }
            return original.call(this, s, x, y, color, o);
          };
        }""")
        title_page.wait_for_timeout(250)
        values = title_page.evaluate('window.__titleLayout')
        # Одинаковые кадры повторяются — достаточно одной записи каждого вида.
        uniq = {v['s']: v for v in values}
        title_layouts.append({'viewport': [width, height],
                              'cinema': uniq.get('КИНО // РЕАЛЬНОСТИ'),
                              'record': next((v for k, v in uniq.items() if k.startswith('РЕКОРД')), None)})
    bad_title = [v for v in title_layouts if not v['cinema'] or not v['record'] or
                 v['cinema']['y'] + v['cinema']['h'] + 5 > v['record']['y'] or
                 v['record']['y'] + 7 > v['record']['vh'] - v['record']['reserve'] + 30]
    ck('cinema title item and record stay above touch controls at all tested sizes',
       not bad_title, json.dumps(bad_title or title_layouts, ensure_ascii=False)[:1800])
    title_page.close()

    ck('no JavaScript errors in cinema/branch/Jack run', not errors, json.dumps(errors, ensure_ascii=False)[:1600])
    browser.close()

print('\nИТОГ:', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)