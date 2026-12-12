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

    defaults = page.evaluate("({settings:save.settings, items:pauseItems()})")
    ck('new saves enable shake and flash by default',
       defaults['settings'] == {'shake': True, 'flash': True}, json.dumps(defaults))
    ck('pause menu exposes both accessibility toggles',
       'ТРЯСКА: ВКЛ' in defaults['items'] and 'ВСПЫШКИ: ВКЛ' in defaults['items'],
       json.dumps(defaults['items'], ensure_ascii=False))

    normalized = page.evaluate("""() => {
      const a = normalizeSettings({settings:null});
      const b = normalizeSettings({settings:{shake:false,flash:false}});
      const c = normalizeSettings({settings:{shake:0,flash:'no'}});
      return {a:a.settings,b:b.settings,c:c.settings};
    }""")
    ck('settings migration repairs broken data',
       normalized['a'] == {'shake': True, 'flash': True}, json.dumps(normalized))
    ck('only literal false disables an accessibility option',
       normalized['b'] == {'shake': False, 'flash': False} and
       normalized['c'] == {'shake': True, 'flash': True}, json.dumps(normalized))

    toggled = page.evaluate("""() => {
      doPauseItem(6); doPauseItem(7);
      return {settings:save.settings, items:pauseItems()};
    }""")
    # localStorage проверяется отдельно, чтобы не завязываться на ключ в сборке.
    stored = page.evaluate("""() => {
      for (let i=0;i<localStorage.length;i++) {
        const k=localStorage.key(i);
        try { const v=JSON.parse(localStorage.getItem(k)); if (v && v.settings) return v.settings; } catch(e) {}
      }
      return null;
    }""")
    ck('pause actions turn shake and flash off',
       toggled['settings'] == {'shake': False, 'flash': False}, json.dumps(toggled))
    ck('accessibility choices are written to persistent save',
       stored == {'shake': False, 'flash': False}, json.dumps(stored))
    ck('pause labels update after toggling',
       'ТРЯСКА: ВЫКЛ' in toggled['items'] and 'ВСПЫШКИ: ВЫКЛ' in toggled['items'],
       json.dumps(toggled['items'], ensure_ascii=False))

    # Детерминированная тряска: Math.random=1 даёт максимальное смещение.
    shake_off = page.evaluate("""() => {
      const random=Math.random;Math.random=()=>1;
      startLevel(0);G.mode='pause';G.shake=5;updateGame(1/60);
      const out={x:G.shakeX,y:G.shakeY};Math.random=random;return out;
    }""")
    shake_on = page.evaluate("""() => {
      const random=Math.random;Math.random=()=>1;
      save.settings.shake=true;G.shake=5;updateGame(1/60);
      const out={x:G.shakeX,y:G.shakeY};Math.random=random;return out;
    }""")
    ck('shake toggle removes camera offset', shake_off == {'x': 0, 'y': 0}, json.dumps(shake_off))
    ck('shake remains available when enabled',
       abs(shake_on['x']) > 1 and abs(shake_on['y']) > 1, json.dumps(shake_on))
    page.evaluate("save.settings.shake=false")

    # Полноэкранная белая вспышка не должна рисоваться при выключенной опции.
    flash = page.evaluate("""() => {
      startLevel(0);G.mode='play';G.tick=0;G.time=0;G.camX=0;G.camY=-(G.viewH-224)/2;
      G.flash=0;render();
      const a=ctx.getImageData(0,0,W,G.viewH).data;
      save.settings.flash=false;G.flash=1;render();
      const b=ctx.getImageData(0,0,W,G.viewH).data;
      let off=0;for(let i=0;i<a.length;i+=4)if(a[i]!=b[i]||a[i+1]!=b[i+1]||a[i+2]!=b[i+2])off++;
      save.settings.flash=true;G.flash=1;render();
      const c=ctx.getImageData(0,0,W,G.viewH).data;
      let on=0;for(let i=0;i<a.length;i+=4)if(a[i]!=c[i]||a[i+1]!=c[i+1]||a[i+2]!=c[i+2])on++;
      save.settings.flash=false;
      return {off,on};
    }""")
    ck('flash toggle suppresses full-screen white frame', flash['off'] == 0, json.dumps(flash))
    ck('flash effect still renders when enabled', flash['on'] > 1000, json.dumps(flash))

    # Пауза должна помещаться на коротком landscape-экране.
    menu = page.evaluate("""() => {
      save.settings.shake=false;save.settings.flash=false;
      startLevel(0);G.mode='pause';G.pauseSel=8;
      const old=Font.draw, seen=[];
      Font.draw=function(s,x,y){seen.push({s:String(s),x,y});return old.apply(this,arguments)};
      render();Font.draw=old;
      const names=['ТРЯСКА: ВЫКЛ','ВСПЫШКИ: ВЫКЛ','НА ГЛАВНУЮ'].map(n=>seen.find(e=>e.s===n));
      return {vh:G.viewH,names,all:seen.length};
    }""")
    ck('all pause options render', all(x is not None for x in menu['names']), json.dumps(menu, ensure_ascii=False))
    ck('pause options stay above the short landscape footer',
       all(x['y'] < menu['vh'] - 25 for x in menu['names']), json.dumps(menu))

    # --- Стандартный gamepad: кнопки и оси идут через общий Input. ---
    page.evaluate("""() => {
      window.__pad = {
        connected:true, id:'Test Standard Gamepad', index:0, mapping:'standard',
        axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0})),
      };
      Object.defineProperty(navigator,'getGamepads',{
        configurable:true, value:() => [window.__pad],
      });
      startLevel(0);G.mode='play';
    }""")

    def pad_button(i, on):
        page.evaluate("([i,on])=>{window.__pad.buttons[i].pressed=on;window.__pad.buttons[i].value=on?1:0;}", [i, on])
        page.wait_for_timeout(100)

    pad_button(0, True)
    a_state = page.evaluate("({jump:Input.held.jump,info:Input.padInfo})")
    ck('gamepad A drives jump through the common input layer',
       a_state['jump'] == 1 and a_state['info']['id'] == 'Test Standard Gamepad', json.dumps(a_state))
    pad_button(0, False)
    ck('gamepad release does not leave a stuck jump', page.evaluate('Input.held.jump') == 0)

    page.evaluate("window.__pad.axes[0]=-1")
    page.wait_for_timeout(100)
    ck('left stick moves left', page.evaluate('Input.held.left') == 1)
    page.evaluate("window.__pad.axes[0]=0")
    page.wait_for_timeout(100)
    ck('left stick returns to neutral', page.evaluate('Input.held.left') == 0)

    page.evaluate("window.__pad.axes[3]=-1")
    page.wait_for_timeout(100)
    ck('right stick gives upward aim', page.evaluate('Input.held.up') == 1)
    page.evaluate("window.__pad.axes[3]=0")
    page.wait_for_timeout(100)

    pad_button(1, True)
    ck('gamepad B drives fire', page.evaluate('Input.held.fire') == 1)
    pad_button(1, False)
    ck('fire button releases cleanly', page.evaluate('Input.held.fire') == 0)

    page.evaluate("unlockWeapon('S',30,false);Player.selectWeapon('N')")
    pad_button(4, True)
    ck('LB cycles to previous weapon', page.evaluate('Player.weapon') == 'S', page.evaluate('Player.weapon'))
    pad_button(4, False)
    pad_button(5, True)
    ck('RB cycles to next weapon', page.evaluate('Player.weapon') == 'N', page.evaluate('Player.weapon'))
    pad_button(5, False)

    # Start: press-release-press. Reset в resume не должен вызывать повторный
    # keydown, пока кнопка всё ещё удерживается.
    pad_button(9, True)
    page.wait_for_timeout(150)
    ck('Start opens pause', page.evaluate('G.mode') == 'pause', page.evaluate('G.mode'))
    page.wait_for_timeout(250)
    ck('held Start does not repeatedly pause after resume',
       page.evaluate('G.mode') == 'pause', page.evaluate('G.mode'))
    pad_button(9, False)
    pad_button(9, True)
    page.wait_for_timeout(150)
    ck('second Start press resumes the game', page.evaluate('G.mode') == 'play', page.evaluate('G.mode'))
    pad_button(9, False)

    muted_before = page.evaluate('save.muted')
    pad_button(8, True)
    ck('Select toggles sound', page.evaluate('save.muted') != muted_before,
       json.dumps({'before': muted_before, 'after': page.evaluate('save.muted')}))
    pad_button(8, False)

    page.evaluate("window.__pad.axes[0]=1")
    page.wait_for_timeout(100)
    ck('movement is active before disconnect', page.evaluate('Input.held.right') == 1)
    page.evaluate("window.__pad.connected=false")
    page.wait_for_timeout(120)
    disconnected = page.evaluate("({right:Input.held.right,info:Input.padInfo})")
    ck('disconnect releases held gamepad controls',
       disconnected == {'right': 0, 'info': None}, json.dumps(disconnected))

    page.evaluate("save.settings.shake=false;save.settings.flash=false;writeSave()")
    page.reload()
    page.wait_for_timeout(700)
    restored = page.evaluate('save.settings')
    ck('accessibility settings survive reload',
       restored == {'shake': False, 'flash': False}, json.dumps(restored))
    ck('no JavaScript errors in gamepad/accessibility run', not errors,
       json.dumps(errors, ensure_ascii=False)[:1500])
    ck('no caught frame errors in gamepad/accessibility run',
       page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nTOTAL', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)