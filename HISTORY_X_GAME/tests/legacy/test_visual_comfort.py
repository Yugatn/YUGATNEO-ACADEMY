from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
URL = (ROOT / 'index.html').resolve().as_uri() + '?debug=1'
ARTIFACTS = ROOT / 'tests' / 'artifacts'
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

    palettes = page.evaluate("""() => {
      const need=['top','bottom','horizon','far','edge','line','ground','groundTop','platform','platformTop'];
      const out={};
      for (const [name,p] of Object.entries(VISUAL_THEMES)) {
        out[name]=need.every(k=>typeof p[k]==='string' && /^#[0-9a-f]{6}$/i.test(p[k]));
      }
      return out;
    }""")
    ck('all level themes use the unified comfort palette',
       all(palettes.values()) and all(k in palettes for k in ['city', 'construct', 'fold', 'hotel', 'limbo', 'quiet', 'dream', 'rail', 'moscow', 'dawn', 'threshold']),
       json.dumps(palettes))

    star = page.evaluate("""() => ({
      alpha:VISUAL_COMFORT.starAlpha,
      transparent:Sprites.star.getContext('2d').getImageData(0,0,1,1).data[3]===0,
      rainDiv:VISUAL_COMFORT.matrixRainDivisor,
      rainCount:Rain.n,
      expected:Math.ceil(W/VISUAL_COMFORT.matrixRainDivisor)+2,
      cityRain:VISUAL_COMFORT.cityRainCount,
    })""")
    ck('stars are a sparse transparent layer',
       star['transparent'] and star['alpha'] <= 0.6, json.dumps(star))
    ck('digital and city rain are less dense',
       star['rainCount'] == star['expected'] and star['rainDiv'] >= 8 and star['cityRain'] >= 9, json.dumps(star))

    contrast = page.evaluate("""() => {
      const lum=hex=>{const a=hexRgb(hex).map(v=>v/255).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4));return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2];};
      const ratio=(a,b)=>{let x=lum(a),y=lum(b);if(x<y)[x,y]=[y,x];return (x+0.05)/(y+0.05);};
      const out={};
      for (const name of ['city','construct','fold','hotel','limbo','quiet','dream','rail','moscow','dawn','threshold']) {
        const p=visualPalette(name);
        out[name]={ground:ratio(p.groundTop,p.bottom),platform:ratio(p.platformTop,p.bottom),far:ratio(p.far,p.bottom),window:ratio(p.window,p.far)};
      }
      return out;
    }""")
    ck('ground edges are readable without harsh contrast',
       all(1.6 <= v['ground'] <= 3.2 and 2.0 <= v['platform'] <= 4.2 for v in contrast.values()),
       json.dumps(contrast))
    ck('distant scenery stays quiet behind gameplay',
       all(v['far'] < 1.25 and 1.25 <= v['window'] <= 2.8 for v in contrast.values()),
       json.dumps(contrast))

    backgrounds = page.evaluate("""() => {
      const paint=(theme,m)=>{
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
        bgFill(theme);
        ctx.save();ctx.translate(-G.camX,-G.camY);bgSky(theme,m,G.camX,G.camY);ctx.restore();
        const d=ctx.getImageData(0,0,W,Math.min(140,G.viewH)).data;
        let l=0,max=0,sat=0,white=0;
        for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];const y=.299*r+.587*g+.114*b;l+=y;max=Math.max(max,y);sat+=Math.max(r,g,b)-Math.min(r,g,b);if(y>235)white++;}
        const out={avg:l/(d.length/4),max,sat:sat/(d.length/4),white};
        ctx.restore();
        return out;
      };
      const out=[];
      for(let i=0;i<LEVELS.length;i++){
        startLevel(i);G.mode='play';G.tick=0;G.time=0;G.camX=0;G.camY=0;G.flash=0;G.wipeR=0;
        const normal=paint(Level.theme(),false);
        const matrix=paint(Level.theme(),true);
        out.push({i,theme:Level.theme(),normal,matrix});
      }
      return out;
    }""")
    normal_ok = all(6 < b['normal']['avg'] < 80 and b['normal']['max'] < 240 and b['normal']['white'] == 0 for b in backgrounds)
    ck('all normal level backgrounds are soft and free of white flashes', normal_ok, json.dumps(backgrounds, ensure_ascii=False)[:2000])
    matrix_ok = all(6 < b['matrix']['avg'] < 95 and b['matrix']['max'] < 240 and b['matrix']['white'] == 0 and b['matrix']['sat'] < 110 for b in backgrounds)
    ck('all Matrix backgrounds keep the same calm hierarchy', matrix_ok, json.dumps(backgrounds, ensure_ascii=False)[:2000])

    rendered = page.evaluate("""() => {
      const out=[];
      for(let i=0;i<LEVELS.length;i++){
        for(const m of [false,true]){
          startLevel(i);G.mode='play';G.matrix=m;G.tick=0;G.time=0;G.flash=0;G.wipeR=0;G.shakeX=G.shakeY=0;
          Enemies.reset();bullets.length=0;ebullets.length=0;particles.length=0;
          render();out.push({i,m,theme:Level.theme(),ok:true});
        }
      }
      return out;
    }""")
    ck('every campaign level renders in normal and Matrix styles',
       len(rendered) == 26 and all(x['ok'] for x in rendered), json.dumps(rendered))

    for idx in (0, 3, 7, 10, 11):
        page.evaluate(f"startLevel({idx});G.mode='play';G.matrix=false;G.tick=0;G.time=0;")
        page.wait_for_timeout(100)
        page.screenshot(path=str(ARTIFACTS / f'visual_comfort_{idx:02}.png'))
    page.evaluate("startLevel(0);G.mode='play';G.matrix=true;G.tick=0;G.time=0;")
    page.wait_for_timeout(100)
    page.screenshot(path=str(ARTIFACTS / 'visual_comfort_matrix.png'))

    viewports = []
    for width, height in [(390, 844), (844, 390), (640, 360), (1280, 720), (1920, 1080)]:
        vp = browser.new_page(viewport={'width': width, 'height': height})
        vp_errors = []
        vp.on('pageerror', lambda e: vp_errors.append('PAGE: ' + str(e)))
        vp.on('console', lambda m: vp_errors.append('CON: ' + m.text) if m.type == 'error' else None)
        vp.goto(URL)
        vp.wait_for_timeout(450)
        samples = vp.evaluate("""() => {
          const out=[];
          for (const i of [0, 4, 7, 10, 11, 12]) {
            startLevel(i);G.mode='play';G.matrix=i%2===1;G.tick=0;G.time=0;G.flash=0;G.wipeR=0;G.shakeX=G.shakeY=0;
            render();
            const cw=DC.canvas.width,ch=DC.canvas.height;
            const d=ctx.getImageData(0,0,cw,ch).data;
            let colored=0,white=0,bad=0;
            for (let p=0;p<d.length;p+=4) {
              const l=.299*d[p]+.587*d[p+1]+.114*d[p+2];
              if(l>4) colored++;
              if(l>235) white++; // HUD/интерактивные подписи учитываются отдельно
              if(d[p+3]===0) bad++;
            }
            const theme=Level.theme(), matrix=G.matrix;
            ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
            bgFill(theme);ctx.save();ctx.translate(-G.camX,-G.camY);bgSky(theme,matrix,G.camX,G.camY);ctx.restore();
            const bg=ctx.getImageData(0,0,cw,ch).data;
            let bgNearBlack=0,bgWhite=0;
            for (let p=0;p<bg.length;p+=4) {
              const l=.299*bg[p]+.587*bg[p+1]+.114*bg[p+2];
              if(l<2) bgNearBlack++;
              if(l>235) bgWhite++;
            }
            ctx.restore();
            const pal=visualPalette(theme);
            out.push({i,cw,ch,viewH:G.viewH,colored,bgNearBlack,total:cw*ch,white,bgWhite,bad,
              bottom:Array.from(ctx.getImageData(0,Math.max(0,ch-8),cw,8).data).filter((_,k)=>k%4===0).slice(0,8).join(','),
              groundDeep:pal.groundDeep});
          }
          return out;
        }""")
        ok = all(x['viewH'] > 0 and x['colored'] > x['total'] * 0.94 and x['bgNearBlack'] < x['total'] * 0.03 and x['bgWhite'] == 0 and x['bad'] == 0 for x in samples)
        ck(f'full-canvas comfort at {width}x{height}', ok and not vp_errors, json.dumps({'samples':samples,'errors':vp_errors},ensure_ascii=False)[:1400])
        viewports.extend(vp_errors)
        vp.close()

    ck('no JavaScript errors in visual pass', not errors and not viewports, json.dumps(errors + viewports, ensure_ascii=False)[:1500])
    ck('no caught frame errors in visual pass', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nTOTAL', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)