from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
URL = (ROOT / 'index.html').resolve().as_uri() + '?debug=1'
results = []


def ck(name, cond, detail=''):
    results.append(bool(cond))
    print(('OK  ' if cond else 'FAIL'), name, detail)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errors = []
    page.on('pageerror', lambda e: errors.append('PAGE: ' + str(e)))
    page.on('console', lambda m: errors.append('CON: ' + m.text) if m.type == 'error' else None)
    page.goto(URL)
    page.wait_for_timeout(700)
    page.evaluate("save.introVersion=3;save.intro=true;save.coopHero='brotsky';")

    # Пункт кооператива доступен на титуле.
    page.evaluate("G.mode='title';SCENES.titleT=0;")
    title_text = page.evaluate("""() => {
      const old=Font.draw;let text=[];
      Font.draw=function(s){text.push(String(s));return old.apply(this,arguments)};
      render();Font.draw=old;return text.join(' | ');
    }""")
    ck('title offers local two-player mode', '2 ИГРОКА · КООП' in title_text, title_text[-500:])

    # Выбор P1, затем отдельный выбор P2.
    page.evaluate("G.titleSel=1")
    page.keyboard.press('Enter')
    page.wait_for_timeout(350)
    ck('co-op starts with player one hero selection',
       page.evaluate("G.mode==='heroSelect' && SCENES.heroPurpose==='coop1'"),
       page.evaluate("({mode:G.mode,purpose:SCENES.heroPurpose})"))
    page.keyboard.press('Enter')
    page.wait_for_timeout(400)
    ck('player two selection follows player one',
       page.evaluate("SCENES.heroPurpose==='coop2' && SCENES.coopP1==='yugatn'"),
       page.evaluate("({purpose:SCENES.heroPurpose,p1:SCENES.coopP1})") )
    page.keyboard.press('Enter')
    page.wait_for_timeout(600)
    started = page.evaluate("""() => ({
      mode:G.mode, active:Coop.active, p1:Coop.p1Hero, p2:Coop.p2Hero,
      hero:G.hero, saveHero:save.hero, saveP2:save.coopHero,
      x:Coop.player2 && Coop.player2.x,
      key:Coop.player2 && Coop.player2.palKey('normal'),
      frame:!!(Coop.player2 && Sprites.heroFrame(Coop.player2.palKey('normal'),'0')),
    })""")
    ck('co-op starts with both selected heroes',
       started['active'] and started['p1'] == 'yugatn' and started['p2'] == 'brotsky' and
       started['hero'] == 'yugatn' and started['saveP2'] == 'brotsky', json.dumps(started))
    ck('second hero has a real gameplay sprite',
       started['key'] == 'R' and started['frame'], json.dumps(started))

    page.evaluate("G.mode='play';")
    # P2 keyboard is independent from P1 arrows.
    p1_before = page.evaluate('Player.x')
    page.keyboard.down('KeyD')
    page.wait_for_timeout(280)
    page.keyboard.up('KeyD')
    page.wait_for_timeout(100)
    moved = page.evaluate("({p1:Player.x,p2:Coop.player2.x,right:Coop.input2.held.right})")
    ck('player two moves with WASD without moving player one',
       moved['p2'] > 25 and abs(moved['p1'] - p1_before) < 1, json.dumps(moved))
    p2_before = page.evaluate('Coop.player2.x')
    page.keyboard.down('ArrowRight')
    page.wait_for_timeout(250)
    page.keyboard.up('ArrowRight')
    page.wait_for_timeout(100)
    moved = page.evaluate("({p1:Player.x,p2:Coop.player2.x})")
    ck('player one arrows do not move player two',
       moved['p1'] > p1_before + 3 and abs(moved['p2'] - p2_before) < 1, json.dumps(moved))

    # P2 uses the shared bullet list and damages shared enemies.
    setup = page.evaluate("""() => {
      startLevel(0);G.mode='play';
      const p=Coop.player2;p.x=180;p.y=176;p.vx=0;p.vy=0;p.onGround=true;p.facing=1;
      Enemies.reset();Enemies.spawn({x:p.x+80,t:'soldier'});
      const e=Enemies.list[Enemies.list.length-1];e.y=p.y-12;
      return {hp:e.hp,bullets:bullets.length};
    }""")
    page.keyboard.down('KeyF')
    page.wait_for_timeout(500)
    page.keyboard.up('KeyF')
    page.wait_for_timeout(100)
    shot = page.evaluate("""() => ({
      bullets:bullets.length,
      hp:Enemies.list.length ? Enemies.list[0].hp : 0,
      dead:Enemies.list.length ? Enemies.list[0].dead : true,
    })""")
    ck('player two fire creates real bullets',
       shot['bullets'] > 0 or shot['dead'], json.dumps({'setup': setup, 'shot': shot}))
    ck('player two bullets damage the shared enemy',
       shot['dead'] or shot['hp'] < setup['hp'], json.dumps({'setup': setup, 'shot': shot}))

    # Матричные способности второго игрока.
    page.evaluate("""() => {
      startLevel(0);G.mode='play';G.matrix=true;G.wave=100;G.timeCd=0;
      Enemies.reset();Enemies.spawn({x:Coop.player2.x+60,t:'soldier'});
    }""")
    page.keyboard.down('KeyG')
    page.wait_for_timeout(100)
    page.keyboard.up('KeyG')
    ck('player two wave uses the shared matrix power',
       page.evaluate('G.wave') < 100, page.evaluate('G.wave'))
    page.evaluate("G.timeCd=0;G.slow=0")
    page.keyboard.down('KeyH')
    page.wait_for_timeout(100)
    page.keyboard.up('KeyH')
    ck('player two time ability works',
       page.evaluate('G.slow') > 0 and page.evaluate('G.timeCd') > 0,
       json.dumps(page.evaluate("({slow:G.slow,cd:G.timeCd})")))

    # Вражеские пули и контакт могут ранить P2.
    bullet_hit = page.evaluate("""() => {
      startLevel(0);G.mode='play';
      const p=Coop.player2;p.invuln=0;p.dead=false;p.hp=p.maxHp;
      ebullets.length=0;ebullets.push({x:p.x,y:p.y-12,vx:0,vy:0,r:2,dmg:1,life:1,dead:false});
      const before=p.hp;updateBullets(1/60);
      return {before,after:p.hp,dead:p.dead};
    }""")
    ck('enemy bullets can hit player two',
       bullet_hit['after'] < bullet_hit['before'] or bullet_hit['dead'], json.dumps(bullet_hit))
    death = page.evaluate("""() => {
      const p=Coop.player2;p.invuln=0;p.dead=false;p.hp=2;
      p.hurt(99,p.x+10);
      return {dead:p.dead,respawn:Coop.respawn,mode:G.mode};
    }""")
    ck('player two death does not stop the shared run',
       death['dead'] and death['respawn'] > 0 and death['mode'] == 'play', json.dumps(death))
    page.wait_for_timeout(3300)
    respawn = page.evaluate("({dead:Coop.player2.dead,hp:Coop.player2.hp,max:Coop.player2.maxHp})")
    ck('player two returns after a short respawn',
       not respawn['dead'] and respawn['hp'] == respawn['max'], json.dumps(respawn))

    # Подбор предметов вторым игроком.
    item = page.evaluate("""() => {
      const p=Coop.player2;p.hp=Math.max(1,p.maxHp-2);
      items.length=0;items.push({kind:'h',x:p.x,y:p.y-6,dead:false,t:0});
      const before=p.hp;Coop.collectItems();
      return {before,after:p.hp,dead:items[0].dead};
    }""")
    ck('player two can collect health pickups',
       item['after'] == item['before'] + 2 and item['dead'], json.dumps(item))

    focus = page.evaluate("""() => {
      const p=Coop.player2;p.dead=false;p.x=Player.x+100;
      return {focus:Coop.cameraFocus(),p1:Player.x,p2:p.x};
    }""")
    ck('shared camera follows both heroes',
       focus['p1'] < focus['focus'] < focus['p2'], json.dumps(focus))

    # Второй геймпад — второму игроку, первый остаётся у P1.
    gamepad = page.evaluate("""() => {
      const mk=()=>({connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
      const a=mk(),b=mk();a.id='Pad One';a.index=0;b.id='Pad Two';b.index=1;
      window.__pads=[a,b];
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__pads});
      Input.padInfo=null;Input.padPrev={};Coop.padInfo=null;Coop.padPrev={};
      Input.pollGamepad();Coop.pollGamepad();
      b.buttons[0].pressed=true;b.buttons[0].value=1;
      Input.pollGamepad();Coop.pollGamepad();
      return {p1:Input.padInfo,p2:Coop.padInfo,jump:Coop.input2.held.jump,p1jump:Input.held.jump};
    }""")
    ck('second gamepad is assigned to player two',
       gamepad['p1']['id'] == 'Pad One' and gamepad['p2']['id'] == 'Pad Two' and
       gamepad['jump'] == 1 and gamepad['p1jump'] == 0, json.dumps(gamepad))

    # Сохранение второго героя и выход в соло.
    page.evaluate("save.coopHero='yugatn';writeSave();")
    page.reload()
    page.wait_for_timeout(700)
    ck('second hero choice persists', page.evaluate('save.coopHero') == 'yugatn', page.evaluate('save.coopHero'))
    solo = page.evaluate("""() => {
      save.introVersion=3;__SX.startNewGame();
      return {active:Coop.active,player2:Coop.player2,mode:G.mode};
    }""")
    ck('starting a normal game turns co-op off',
       not solo['active'] and solo['player2'] is None, json.dumps(solo))
    ck('no JavaScript errors in co-op run', not errors, json.dumps(errors, ensure_ascii=False)[:1500])
    ck('no caught frame errors in co-op run', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nTOTAL', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)