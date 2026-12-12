#!/usr/bin/env python3
"""Сюжетная связность: текущий финал, память решений и вёрстка диалогов."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
URL = (ROOT / 'index.html').resolve().as_uri() + '?debug=1'

results = []


def ck(name, cond, detail=''):
    results.append(bool(cond))
    print(('OK  ' if cond else 'FAIL'), name, detail if not cond else '')


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errors = []
    page.on('pageerror', lambda e: errors.append('PAGE: ' + str(e)))
    page.on('console', lambda m: errors.append('CON: ' + m.text) if m.type == 'error' else None)
    page.goto(URL)
    page.wait_for_timeout(650)

    state = page.evaluate("""() => {
      Object.assign(save, {lastEnding:'', trueEnding:false, liberated:false,
        peace:false, lawInstalled:false, matrixCured:false, warsEnded:false,
        law:null, branches:{}, cycle:1, wins:0, cures:0});
      writeSave();
      showEnding('true');
      const previous = {ending:SX.currentEnding(save), cured:SX.isCuredSave(save),
        law:save.lawInstalled, matrix:save.matrixCured, wars:save.warsEnded};
      showEnding('power');
      const stored = JSON.parse(localStorage.getItem(SX.SAVE_KEY));
      return {previous,
        current:{ending:SX.currentEnding(save), cured:SX.isCuredSave(save),
          law:save.lawInstalled, matrix:save.matrixCured, wars:save.warsEnded,
          peace:save.peace, lawId:save.law, branches:{...save.branches},
          historical:save.trueEnding},
        stored:{ending:SX.currentEnding(stored), cured:SX.isCuredSave(stored),
          law:stored.lawInstalled, matrix:stored.matrixCured, wars:stored.warsEnded}};
    }""")
    ck('previous cure does not leak into a new power ending',
       state['previous']['cured'] and state['current']['ending'] == 'power' and
       not state['current']['cured'] and not state['current']['law'] and
       not state['current']['matrix'] and not state['current']['wars'] and
       not state['current']['peace'], json.dumps(state, ensure_ascii=False))
    ck('power ending clears current law branches but keeps achievements',
       not any(k in state['current']['branches'] for k in ('law', 'matrix', 'wars')) and
       state['current']['lawId'] is None and state['current']['historical'],
       json.dumps(state['current'], ensure_ascii=False))
    ck('current ending is normalized in stored save',
       state['stored']['ending'] == 'power' and not state['stored']['cured'] and
       not state['stored']['law'] and not state['stored']['matrix'] and not state['stored']['wars'],
       json.dumps(state['stored'], ensure_ascii=False))

    page.reload()
    page.wait_for_timeout(650)
    persisted = page.evaluate("({ending:SX.currentEnding(save),cured:SX.isCuredSave(save),law:save.lawInstalled,matrix:save.matrixCured,wars:save.warsEnded,peace:save.peace})")
    ck('power state survives reload without stale cure',
       persisted == {'ending': 'power', 'cured': False, 'law': False, 'matrix': False, 'wars': False, 'peace': False},
       json.dumps(persisted, ensure_ascii=False))
    recovered = page.evaluate("showEnding('peace'); ({ending:SX.currentEnding(save),cured:SX.isCuredSave(save),law:save.lawInstalled,matrix:save.matrixCured,wars:save.warsEnded,peace:save.peace})")
    ck('later cure restores current world state',
       recovered == {'ending': 'peace', 'cured': True, 'law': True, 'matrix': True, 'wars': True, 'peace': True},
       json.dumps(recovered, ensure_ascii=False))

    page.evaluate("""
      SX.setBranch('trainTrotsky', 'rescued');
      SX.setBranch('moscowRally', 'present');
      SX.setBranch('merged', 'linked');
      window.__storyText = [];
      const original = Font.draw;
      Font.draw = function(s) { window.__storyText.push(String(s)); return original.apply(this, arguments); };
      showEnding('peace');
      SCENES.endT = 2;
    """)
    page.wait_for_timeout(180)
    echo = page.evaluate("window.__storyText.join(' | ')")
    ck('epilogue remembers train, Moscow and reality bridge',
       all(part in echo for part in ('ПАМЯТЬ ПОЛЯ', '1918: ТРОЦКИЙ СВОБОДЕН', 'МОСКВА: ПЛОЩАДЬ НЕ ПУСТА', 'МОСТ: ДВА НЕБА')),
       echo[:1200])

    page.evaluate("""() => {
      window.__ov = [];
      const original = Font.draw;
      Font.draw = function(s, x, y, color, o) {
        o = o || {};
        const sc = o.scale || 1, w = Font.width(s, sc);
        let xx = x;
        if (o.align === 'center') xx -= Math.floor(w / 2);
        else if (o.align === 'right') xx -= w;
        if (xx < 0 || xx + w > W || y < 0 || y + 7 * sc > G.viewH + 0.5) {
          window.__ov.push({s:String(s), x:xx, y, w, h:7 * sc});
        }
        return original.call(this, s, x, y, color, o);
      };
    }""")
    for width, height in ((320, 568), (390, 844)):
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_timeout(180)
        overflow = []
        stages = page.evaluate("Object.keys(INTERLUDES).map(Number)")
        for stage in stages:
            pages = page.evaluate("s => INTERLUDES[s].pages.length", stage)
            for pi in range(pages):
                page.evaluate("""({stage, pi}) => {
                  window.__ov = [];
                  SCENES.interludeStage = stage;
                  SCENES.interludePage = pi;
                  SCENES.interludeT = 1;
                  G.mode = 'interlude';
                }""", {'stage': stage, 'pi': pi})
                page.wait_for_timeout(45)
                ov = page.evaluate('window.__ov')
                if ov:
                    overflow.append({'stage': stage, 'page': pi, 'ov': ov[:3]})
        ck(f'all interlude titles and lines fit at {width}x{height}',
           not overflow, json.dumps(overflow, ensure_ascii=False)[:1800])

    for width, height in ((320, 568), (390, 844), (844, 390), (960, 540)):
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_timeout(160)
        bad = []
        for kind in ('peace', 'true', 'liberate', 'power'):
            page.evaluate("""kind => {
              window.__ov = [];
              showEnding(kind);
              SCENES.endT = 2;
            }""", kind)
            page.wait_for_timeout(100)
            ov = page.evaluate('window.__ov')
            if ov:
                bad.append({'kind': kind, 'ov': ov[:4]})
        ck(f'all epilogues with memory echoes fit at {width}x{height}',
           not bad, json.dumps(bad, ensure_ascii=False)[:1600])

    ck('no JavaScript errors in story continuity run',
       not errors, json.dumps(errors, ensure_ascii=False)[:1600])
    browser.close()

print('\nИТОГ:', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)
