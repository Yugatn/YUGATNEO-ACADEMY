// ---------------------- КИНО, ВЕТКИ И ПЕРЕРОЖДЕНИЯ ----------------------
// Компьютер в cinema-00 открывает каталог SX.CINEMA. Смерть в плёнке
// считается отдельно; третья смерть подряд переносит в другую реальность
// и на следующую ветку. Основная кампания использует прежний restartLife().
const DEATH_SHIFT_LIMIT = 3;

function realityInt(value, fallback = 0) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}
function realityObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
function normalizeRealitySave(s) {
  if (!s || typeof s !== 'object') return s;
  s.deaths = realityInt(s.deaths, 0);
  const vr = s.vr = realityObject(s.vr);
  vr.deaths = realityObject(vr.deaths);
  vr.branches = realityObject(vr.branches);
  vr.completed = realityObject(vr.completed);
  for (const key of Object.keys(vr.deaths)) vr.deaths[key] = realityInt(vr.deaths[key], 0);
  for (const key of Object.keys(vr.branches)) vr.branches[key] = realityInt(vr.branches[key], 0) % 3;
  vr.current = typeof vr.current === 'string' ? vr.current : '';
  vr.shifts = realityInt(vr.shifts, 0);
  vr.loops = realityInt(vr.loops, 0);
  vr.autoplay = typeof vr.autoplay === 'string' ? vr.autoplay : '';
  vr.history = Array.isArray(vr.history) ? vr.history.slice(-12) : [];
  const knownFilm = id => !(window.SX && SX.CINEMA) || !!SX.CINEMA.get(id);
  vr.history = vr.history.filter(h => h && typeof h === 'object' && knownFilm(h.from) && knownFilm(h.to)).slice(-12);
  if (!vr.pending || typeof vr.pending !== 'object' || Array.isArray(vr.pending) || !vr.pending.to || !knownFilm(vr.pending.to)) vr.pending = null;
  if (!vr.notice || typeof vr.notice !== 'object' || Array.isArray(vr.notice) || !vr.notice.to || !knownFilm(vr.notice.to)) vr.notice = null;
  if (vr.autoplay && vr.autoplay !== 'cinema' && !knownFilm(vr.autoplay)) vr.autoplay = '';
  const cinema = s.cinema = realityObject(s.cinema);
  cinema.completed = realityObject(cinema.completed);
  cinema.lastFilm = typeof cinema.lastFilm === 'string' ? cinema.lastFilm : '';
  cinema.visits = realityInt(cinema.visits, 0);
  return s;
}

const RealityFX = {
  clock: 0,
  truth: 0,
  era: -1,
  trail: [],
  trailT: 0,
  currentFilm() {
    const def = Level.def || {};
    if (def.realityId && def.realityId !== 'cinema') return def.realityId;
    const ep = SX.currentEpisode();
    return ep && ep.id === 'oblivion' ? 'oblivion' : '';
  },
  onLevelStart() {
    const film = this.currentFilm();
    this.clock = 0; this.truth = 0; this.era = -1; this.trail.length = 0; this.trailT = 0;
    G.realityFilm = film || '';
    G.realityTheme = null;
    G.realityBranch = film ? realityInt(save.vr.branches[film], 0) % 3 : 0;
    G.shiftNotice = null;
    if (!film) return;
    const data = SX.CINEMA.get(film);
    const branch = G.realityBranch;
    // Ветка меняет не только подпись: на B/C появляется дополнительный
    // противник и новая реплика, но базовая геометрия остаётся честной.
    if (branch > 0 && Level.spawnStates.length) {
      const extra = {
        x: Math.floor(Level.def.width * (branch === 1 ? 0.44 : 0.68)),
        t: branch === 1 ? 'runner' : 'agent',
      };
      if (Level.groundTopAt(extra.x) > 0) Level.spawnStates.push({ ...extra, done: false });
      if (branch > 1) {
        const second = { x: Math.floor(Level.def.width * 0.32), t: 'drone' };
        if (Level.groundTopAt(second.x) > 0) Level.spawnStates.push({ ...second, done: false });
      }
    }
    const line = (Level.def.branchLines && Level.def.branchLines[branch]) ||
      (data && data.branches && data.branches[branch]) || '';
    if (line) {
      Level.beatStates.unshift({
        x: 55, who: 'ВЕТКА ' + String.fromCharCode(65 + branch) + ' · ' + (data ? data.title : 'ПЛЁНКА'),
        color: data ? data.color : '#a9c8ff', text: line, done: false,
      });
    }
    if (film === 'cloud-atlas') G.realityTheme = 'city';
  },
  update(dt) {
    const film = this.currentFilm();
    if (!film || G.mode !== 'play') return;
    this.clock += dt;
    this.truth = Math.max(0, this.truth - dt);
    if (film === 'ubik' && this.clock >= 24) {
      this.clock -= 24;
      const heal = G.realityBranch === 1 ? 2 : 1;
      Player.hp = Math.min(Player.maxHp, Player.hp + heal);
      toast('ДОЗА УБИКА · ЯВЬ ВОССТАНОВЛЕНА +' + heal, 2.4, '#a9c8ff');
      spawnRing(Player.x, Player.y - 12, true);
      Sound.sfx.heal();
    } else if (film === 'cloud-atlas') {
      const eras = [
        ['city', 'ТИХИЙ ОКЕАН · ПЛАВАНИЕ'],
        ['dawn', 'НЕОВО СЕУЛ · СОНМИ'],
        ['rail', 'КУЗНИЦА · СЛЕД'],
        ['construct', 'АРХИВ · ПИСЬМО'],
        ['limbo', 'ОРБИТА · ВЫБОР'],
        ['quiet', 'ПОСЛЕ ПАДЕНИЯ · ОСТРОВ'],
      ];
      const era = clamp(Math.floor(Player.x / 560), 0, eras.length - 1);
      if (era !== this.era) {
        this.era = era;
        G.realityTheme = eras[era][0];
        toast('АТЛАС: ' + eras[era][1], 2.2, '#ffd84a');
      }
    } else if (film === 'they-live') {
      if (this.clock >= 14) {
        this.clock -= 14;
        this.truth = 5;
        toast('ОЧКИ: ПРИКАЗ СТАНОВИТСЯ ВИДИМЫМ', 2.2, '#f0f2f8');
        Sound.sfx.power();
      }
    } else if (film === 'westworld') {
      if (this.clock >= 36) {
        this.clock -= 36;
        save.vr.loops = realityInt(save.vr.loops, 0) + 1;
        writeSave();
        toast('ПЕТЛЯ ПАРКА · СЦЕНА ПОВТОРЯЕТСЯ, ПАМЯТЬ ОСТАЁТСЯ', 2.8, '#ffbf80');
        G.wave = 100;
      }
    } else if (film === 'tron') {
      this.trailT -= dt;
      if (this.trailT <= 0) {
        this.trailT = 0.12;
        this.trail.push({ x: Player.x, y: Player.y, t: 0 });
        if (this.trail.length > 34) this.trail.shift();
      }
    }
    for (const p of this.trail) p.t += dt;
  },
  drawOverlay() {
    const film = this.currentFilm();
    if (!film) return;
    const data = SX.CINEMA.get(film);
    const branch = G.realityBranch || 0;
    const deaths = realityInt(save.vr.deaths[film], 0);
    const label = (data ? data.title : film) + ' · ВЕТКА ' + String.fromCharCode(65 + branch);
    Font.draw(label, W / 2, 44, data ? data.color : '#a9c8ff', { align: 'center', scale: 1, shadow: '#000' });
    if (deaths > 0 && film !== 'oblivion') {
      Font.draw('СМЕРТЕЙ ' + Math.min(deaths, DEATH_SHIFT_LIMIT) + '/' + DEATH_SHIFT_LIMIT, W - 6, 44, '#8a8aa8', { align: 'right', scale: 1, shadow: '#000' });
    }
    if (G.realityTheme && film === 'cloud-atlas') {
      Font.draw('ЭПОХА ' + (this.era + 1) + '/6', 6, 44, '#ffd84a', { scale: 1, shadow: '#000' });
    }
    if (film === 'they-live' && this.truth > 0) {
      DC.globalAlpha = 0.16;
      rr(0, 52, W, 12, '#f0f2f8');
      DC.globalAlpha = 1;
      Font.draw('ПОВИНУЙСЯ · НЕ ВИДЬ · ПОТРЕБЛЯЙ', W / 2, 54, '#f0f2f8', { align: 'center', scale: 1 });
    }
    if (film === 'tron' && this.trail.length > 1) {
      DC.save();
      DC.globalAlpha = 0.32;
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1], b = this.trail[i];
        const x1 = a.x - G.camX, x2 = b.x - G.camX;
        const y1 = a.y - G.camY - 4, y2 = b.y - G.camY - 4;
        if (x2 < -20 || x1 > W + 20) continue;
        DC.strokeStyle = '#7ae8ff'; DC.lineWidth = 2;
        DC.beginPath(); DC.moveTo(x1, y1); DC.lineTo(x2, y2); DC.stroke();
      }
      DC.restore();
    }
  },
};

function showRealityShift(notice) {
  if (!notice || !notice.to) return;
  const data = SX.CINEMA.get(notice.to);
  G.shiftNotice = {
    from: notice.from,
    to: notice.to,
    branch: realityInt(notice.branch, 0) % 3,
    reason: notice.reason || '',
  };
  toast('СДВИГ: ' + (data ? data.title : notice.to) + ' · ВЕТКА ' + String.fromCharCode(65 + G.shiftNotice.branch),
    4.2, data ? data.color : '#a9c8ff');
  say('ПРОЕКТОР', notice.reason || 'ЧАСТЫЕ СМЕРТИ ИЗМЕНИЛИ КАТУШКУ. ЭТО НЕ НАКАЗАНИЕ: ТЕПЕРЬ У РЕАЛЬНОСТИ ДРУГАЯ ВЕТКА.',
    '#a9c8ff', 5.5, 2);
}

const Cinema = {
  t: 0,
  sel: 0,
  scroll: 0,
  open() {
    normalizeRealitySave(save);
    save.cinema.visits = realityInt(save.cinema.visits, 0) + 1;
    if (!save.branches || typeof save.branches !== 'object') save.branches = {};
    save.branches.cinema = 'opened';
    writeSave();
    this.sel = Math.max(0, SX.CINEMA.index(save.cinema.lastFilm || 'ubik'));
    this.scroll = Math.max(0, this.sel - 3);
    this.t = 0;
    G._menuLatch = 0;
    G.mode = 'cinema';
    Sound.sfx.confirm();
    if (typeof Tele !== 'undefined') Tele.backButton(true);
  },
  close() {
    G.mode = 'play';
    Input.reset();
    Sound.sfx.select();
  },
  changeBranch(delta) {
    const film = this.entries()[this.sel];
    if (!film) return false;
    normalizeRealitySave(save);
    const branch = (realityInt(save.vr.branches[film.id], 0) + delta + 3) % 3;
    save.vr.branches[film.id] = branch;
    save.vr.current = film.id;
    writeSave();
    Sound.sfx.select();
    Haptic.impact('light');
    return true;
  },
  entries() {
    return SX.CINEMA.films;
  },
  launch(id, options) {
    const film = SX.CINEMA.get(id);
    if (!film) return false;
    normalizeRealitySave(save);
    save.cinema.lastFilm = id;
    save.vr.current = id;
    if (save.vr.branches[id] === undefined) save.vr.branches[id] = 0;
    if (!options || !options.shift) save.vr.notice = null;
    writeSave();
    const targetEpisode = film.episode || 'cinema';
    if (targetEpisode !== SX.currentEpisode().id) {
      SX.persist(s => {
        if (!s.vr || typeof s.vr !== 'object') s.vr = {};
        s.vr.autoplay = id;
        s.vr.current = id;
      });
      SX.goToEpisode(targetEpisode);
      return true;
    }
    const index = LEVELS.findIndex(l => l.id === film.level);
    if (index < 0) return false;
    startLevel(index);
    if (options && options.shift) {
      showRealityShift({
        from: options.from,
        to: id,
        branch: options.branch !== undefined ? options.branch : (save.vr.branches[id] || 0),
        reason: options.reason,
      });
    }
    return true;
  },
  goHub() {
    normalizeRealitySave(save);
    save.vr.autoplay = 'cinema';
    writeSave();
    SX.goToEpisode('cinema');
  },
  openHubLevel() {
    if (SX.currentEpisode().id !== 'cinema') { this.goHub(); return; }
    startLevel(0);
    this.open();
  },
  update(dt) {
    Input.pollGamepad();
    G.tick += dt;
    this.t += dt;
    const entries = this.entries();
    const rows = this.visibleRows();
    if (Input.pressed.left) this.changeBranch(-1);
    if (Input.pressed.right) this.changeBranch(1);
    if (menuHeld('up') && !G._menuLatch) {
      this.sel = (this.sel + entries.length - 1) % entries.length;
      Sound.sfx.select(); G._menuLatch = 1;
    } else if (menuHeld('down') && !G._menuLatch) {
      this.sel = (this.sel + 1) % entries.length;
      Sound.sfx.select(); G._menuLatch = 1;
    }
    if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + rows) this.scroll = this.sel - rows + 1;
    this.scroll = clamp(this.scroll, 0, Math.max(0, entries.length - rows));
    if (Input.startPressed || Input.pressed.jump || Input.pressed.fire || Input.screenPressed) {
      const film = entries[this.sel];
      if (film) { Sound.sfx.confirm(); this.launch(film.id); }
    } else if (Input.pausePressed || Input.pressed.x || Input.pressed.pause) {
      this.close();
    }
    Input.clearPressed();
    if (typeof Coop !== 'undefined') Coop.clearPressed();
  },
  visibleRows() {
    if (W >= 360) {
      const reserve = touchBottomReserve() || 0;
      if (reserve > 20) return clamp(Math.floor((G.viewH - reserve - 44) / 16), 3, 7);
      return G.viewH < 280 ? 7 : 9;
    }
    const bottom = (touchBottomReserve() || 18) + 34 + 130;
    return clamp(Math.floor((G.viewH - bottom) / 16), 5, 12);
  },
  draw() {
    const vh = G.viewH;
    bgFill('quiet', false);
    DC.globalAlpha = 0.25; Rain.draw(DC, this.t * 8, false); DC.globalAlpha = 1;
    rr(0, 0, W, vh, 'rgba(4,6,14,0.62)');
    Font.draw('КИНО // КОМПЬЮТЕР РЕАЛЬНОСТЕЙ', W / 2, 10, '#a9c8ff', { align: 'center', scale: 1 });
    Font.draw('14 ПЛЁНОК + ОТДЕЛЬНЫЙ «ОБЛИВИОН»', W / 2, 21, '#5a5a78', { align: 'center', scale: 1 });
    const entries = this.entries();
    const rows = this.visibleRows();
    const wide = W >= 360;
    const listW = wide ? Math.floor(W * 0.46) : W - 16;
    const top = 34, rowH = 16;
    for (let i = 0; i < rows; i++) {
      const idx = this.scroll + i;
      if (idx >= entries.length) break;
      const film = entries[idx];
      const y = top + i * rowH;
      const sel = idx === this.sel;
      const done = !!(save.vr.completed[film.id] || save.cinema.completed[film.id]);
      if (sel) rr(6, y - 2, listW, rowH - 1, 'rgba(169,200,255,0.13)');
      Font.draw((sel ? '▶ ' : '  ') + String(idx + 1).padStart(2, '0') + ' ' + film.title, 10, y, sel ? '#fff' : film.color, { scale: 1 });
      Font.draw(done ? '✓' : (film.episode === 'oblivion' ? 'ДЖЕК' : 'ПЛЁНКА'), 8 + listW - 4, y, done ? '#7dff8e' : '#5a5a78', { align: 'right', scale: 1 });
    }
    if (entries.length > rows) {
      const trackY = top, trackH = rows * rowH - 2;
      rr(W - 5, trackY, 2, trackH, '#1d1d2c');
      const thumbH = Math.max(8, Math.round(trackH * rows / entries.length));
      const thumbY = trackY + Math.round((trackH - thumbH) * this.scroll / Math.max(1, entries.length - rows));
      rr(W - 5, thumbY, 2, thumbH, '#a9c8ff');
    }
    const film = entries[this.sel];
    if (film) {
      const branch = save.vr.branches[film.id] || 0;
      const deaths = realityInt(save.vr.deaths[film.id], 0);
      const dx = wide ? Math.floor(W * 0.5) : 12;
      const dw = wide ? Math.floor(W * 0.47) : W - 24;
      let dy = wide ? top : top + rows * rowH + 5;
      if (wide) {
        rr(dx - 7, dy - 4, 1, rows * rowH, '#2a2a40');
      } else {
        rr(10, dy - 4, W - 20, 1, '#2a2a40');
      }
      Font.draw(film.title, dx, dy, film.color, { scale: 1 });
      dy += 11;
      for (const line of Font.wrap(film.subtitle, dw, 1)) { Font.draw(line, dx, dy, '#c9c9e0', { scale: 1 }); dy += 9; }
      dy += 2;
      Font.draw('ВЕТКА ' + String.fromCharCode(65 + branch) + ' · ' + SX.CINEMA.branchName(film.id, branch), dx, dy, '#7dff8e', { scale: 1 });
      dy += 10;
      Font.draw('← → СМЕНИТЬ ВЕТКУ', dx, dy, '#5a7a68', { scale: 1 });
      dy += 10;
      Font.draw('СМЕРТЕЙ В ПЛЁНКЕ: ' + deaths + '/' + DEATH_SHIFT_LIMIT, dx, dy, deaths >= 2 ? '#ff8b7a' : '#8a8aa8', { scale: 1 });
      dy += 12;
      const detailBottom = vh - (touchBottomReserve() || 24) - 26;
      for (const line of Font.wrap(film.rule, dw, 1)) {
        if (dy > detailBottom) break;
        Font.draw(line, dx, dy, '#9a9ab0', { scale: 1 }); dy += 9;
      }
      if (film.episode === 'oblivion' && dy <= detailBottom) {
        Font.draw('ГЕРОЙ: ДЖЕК ХАРПЕР', dx, dy + 2, '#a9c8ff', { scale: 1 });
      }
    }
    const hint = Input.touchUsed
      ? '↑↓ ПЛЁНКА · ←→ ВЕТКА · A ВКЛЮЧИТЬ · СТАРТ НАЗАД'
      : '↑↓ ПЛЁНКА · ←→ ВЕТКА · ENTER ВКЛЮЧИТЬ · ESC НАЗАД';
    const hintLines = Font.wrap(hint, W - 12, 1);
    const hintBottom = vh - (touchBottomReserve() || 7);
    let hy = hintBottom - (hintLines.length - 1) * 9;
    for (const line of hintLines) {
      Font.draw(line, W / 2, hy, '#a9c8ff', { align: 'center', scale: 1 });
      hy += 9;
    }
  },
};

const RealityComplete = {
  t: 0, sel: 0, film: null,
  open(film) {
    this.t = 0; this.sel = 0; this.film = film;
    G.mode = 'realityComplete';
    Sound.stop(); Sound.play('clear');
    if (typeof Tele !== 'undefined') Tele.backButton(true);
  },
  choices() {
    const transition = SX.CINEMA.transition(this.film);
    return [
      { id: 'next', target: transition.to, label: transition.label },
      { id: 'again', target: this.film, label: 'ЕЩЁ РАЗ · ВЕТКА ' + String.fromCharCode(65 + (save.vr.branches[this.film] || 0)) },
      { id: 'hub', target: 'cinema', label: 'К КОМПЬЮТЕРУ' },
    ];
  },
  update(dt) {
    Input.pollGamepad();
    G.tick += dt; this.t += dt;
    const choices = this.choices();
    if (menuHeld('up') && !G._menuLatch) { this.sel = (this.sel + choices.length - 1) % choices.length; Sound.sfx.select(); G._menuLatch = 1; }
    else if (menuHeld('down') && !G._menuLatch) { this.sel = (this.sel + 1) % choices.length; Sound.sfx.select(); G._menuLatch = 1; }
    if (!menuHeld('up') && !menuHeld('down')) G._menuLatch = 0;
    if (this.t > 0.25 && (Input.startPressed || Input.pressed.jump || Input.pressed.fire)) {
      const c = choices[this.sel];
      Sound.sfx.confirm();
      if (c.id === 'hub') Cinema.openHubLevel();
      else if (c.id === 'again') Cinema.launch(this.film);
      else Cinema.launch(c.target || SX.CINEMA.nextId(this.film));
    }
    Input.clearPressed();
    if (typeof Coop !== 'undefined') Coop.clearPressed();
  },
  draw() {
    const vh = G.viewH;
    rr(0, 0, W, vh, '#02030a');
    DC.globalAlpha = 0.3; Rain.draw(DC, this.t * 10, false); DC.globalAlpha = 1;
    const film = SX.CINEMA.get(this.film);
    Font.draw('ПЛЁНКА ПРОЙДЕНА', W / 2, Math.max(20, vh * 0.16), '#7dff8e', { align: 'center', scale: 2 });
    Font.draw(film ? film.title : this.film, W / 2, Math.max(40, vh * 0.16 + 23), film ? film.color : '#a9c8ff', { align: 'center', scale: 1 });
    Font.draw('СМЕРТИ В ЭТОЙ ПЛЁНКЕ СБРОШЕНЫ · ВЕТКА СОХРАНЕНА', W / 2, Math.max(54, vh * 0.16 + 37), '#8a8aa8', { align: 'center', scale: 1 });
    const choices = this.choices();
    let yy = Math.max(82, vh * 0.42);
    for (let i = 0; i < choices.length; i++) {
      const sel = i === this.sel;
      if (sel) {
        rr(W / 2 - 110, yy - 3, 220, 15, 'rgba(125,255,142,0.12)');
        Font.draw('▶', W / 2 - 102, yy, '#7dff8e', { scale: 1 });
      }
      Font.draw(choices[i].label, W / 2, yy, sel ? '#fff' : '#7a7a98', { align: 'center', scale: 1 });
      yy += 18;
    }
    Font.draw('ВЫБЕРИ ШОВ · A / ENTER', W / 2, vh - (touchBottomReserve() || 10), '#a9c8ff', { align: 'center', scale: 1 });
  },
};

function realityFilmIndex(id) {
  return LEVELS.findIndex(l => l.id === (SX.CINEMA.get(id) || {}).level);
}
function realityShiftReason(from, to) {
  if (from === 'oblivion') {
    return 'БАШНЯ ПОВТОРЯЕТ МАРШРУТ, НО ДЖЕК СОХРАНЯЕТ ПАМЯТЬ. ЭТО СНОВА «ОБЛИВИОН», ДРУГАЯ ВЕТКА ПАТРУЛЯ.';
  }
  if (from === 'matrix' && to === 'inception') {
    return 'СМЕРТЬ В МАТРИЦЕ СТАЛА ПРОБУЖДЕНИЕМ В «НАЧАЛЕ». ГЕРОЙ ОЧНУЛСЯ В ДРУГОМ СЛОЕ СНА.';
  }
  if (from === 'thirteenth-floor' && to === 'vanilla-sky') {
    return 'СИГНАЛ ВЫВЕЛ ЗА ПРЕДЕЛЫ МОДЕЛИ. ТЕПЕРЬ ЭТО «ВАНИЛЬНОЕ НЕБО», ГДЕ МОЖНО ПРОСНУТЬСЯ ДОБРОВОЛЬНО.';
  }
  if (to === 'oblivion') {
    return 'ПЕТЛЯ ПАРКА ОТКРЫЛА ПЯТНАДЦАТУЮ ПЛЁНКУ. ТЕПЕРЬ ТЫ — ДЖЕК, И ПАМЯТЬ ВАЖНЕЕ ПРИКАЗА.';
  }
  return 'ЧАСТЫЕ СМЕРТИ ИЗМЕНИЛИ КАТУШКУ. ЭТО НЕ НАКАЗАНИЕ: ТЕПЕРЬ У РЕАЛЬНОСТИ ДРУГАЯ ВЕТКА.';
}

function planRealityShift(from) {
  normalizeRealitySave(save);
  save.vr.shifts = realityInt(save.vr.shifts, 0) + 1;

  // «Обливион» — отдельная история Джека. Три смерти меняют ветку патруля,
  // но не выбрасывают героя в чужую плёнку и не меняют управление/спрайт.
  if (from === 'oblivion') {
    const branch = (realityInt(save.vr.branches.oblivion, 0) + 1) % 3;
    save.vr.branches.oblivion = branch;
    save.vr.deaths.oblivion = 0;
    const pending = {
      from,
      to: 'oblivion',
      branch,
      reason: realityShiftReason(from, 'oblivion'),
      at: Date.now(),
    };
    save.vr.pending = pending;
    save.vr.notice = pending;
    save.vr.current = 'oblivion';
    save.vr.history.push({ from, to: 'oblivion', branch, at: pending.at });
    save.vr.history = save.vr.history.slice(-12);
    return pending;
  }

  const target = SX.CINEMA.shiftTarget(from, save.vr.branches[from] || 0);
  const targetFilm = SX.CINEMA.get(target) || SX.CINEMA.get('ubik');
  const targetId = targetFilm.id;
  // Меняем ветку и источника, и назначения. Даже если плёнка назначения
  // ещё не пройдена, герой приходит на другую ветку, а не повторяет A.
  save.vr.branches[from] = (realityInt(save.vr.branches[from], 0) + 1) % 3;
  const branch = (realityInt(save.vr.branches[targetId], 0) + 1) % 3;
  save.vr.branches[targetId] = branch;
  save.vr.deaths[from] = 0;
  save.vr.deaths[targetId] = 0;
  const pending = {
    from,
    to: targetId,
    branch,
    reason: realityShiftReason(from, targetId),
    at: Date.now(),
  };
  save.vr.pending = pending;
  save.vr.notice = pending;
  save.vr.current = targetId;
  save.vr.history.push({ from, to: targetId, branch, at: pending.at });
  save.vr.history = save.vr.history.slice(-12);
  return pending;
}

const _killPlayerReality = killPlayer;
killPlayer = function (pit) {
  if (!Player.dead && G.mode !== 'dying' && G.mode !== 'rebirth') {
    const film = RealityFX.currentFilm();
    if (film) {
      normalizeRealitySave(save);
      save.deaths = realityInt(save.deaths, 0) + 1;
      save.vr.deaths[film] = realityInt(save.vr.deaths[film], 0) + 1;
      save.vr.current = film;
      const count = save.vr.deaths[film];
      if (count >= DEATH_SHIFT_LIMIT) {
        G.realityShift = planRealityShift(film);
        const target = SX.CINEMA.get(G.realityShift.to);
        G.rebirthReason = G.realityShift.reason || ('ЧАСТЫЕ СМЕРТИ: ' + (SX.CINEMA.get(film) || {}).title +
          ' → ' + (target ? target.title : G.realityShift.to) +
          ' · ВЕТКА ' + String.fromCharCode(65 + G.realityShift.branch));
      } else {
        G.realityShift = null;
        save.vr.pending = null;
        G.rebirthReason = 'СМЕРТЕЙ В ПЛЁНКЕ: ' + count + '/' + DEATH_SHIFT_LIMIT +
          '. НА ТРЕТЬЕЙ ПРОЕКТОР ПЕРЕНЕСЁТ ТЕБЯ НА ДРУГУЮ ВЕТКУ.';
      }
      writeSave();
    }
  }
  return _killPlayerReality(pit);
};

const _restartLifeReality = restartLife;
restartLife = function () {
  normalizeRealitySave(save);
  const pending = G.realityShift || save.vr.pending;
  if (pending && pending.to) {
    G.realityShift = null;
    save.vr.pending = null;
    save.vr.current = pending.to;
    writeSave();
    const target = SX.CINEMA.get(pending.to);
    if (target && (target.episode || 'cinema') !== SX.currentEpisode().id) {
      SX.persist(s => { s.vr.autoplay = pending.to; s.vr.current = pending.to; });
      SX.goToEpisode(target.episode || 'cinema');
      return;
    }
    save.vr.notice = null;
    writeSave();
    Cinema.launch(pending.to, {
      shift: true,
      from: pending.from,
      branch: pending.branch,
      reason: pending.reason,
    });
    return;
  }
  _restartLifeReality();
};

const _startLevelReality = startLevel;
startLevel = function (i, fromCheckpoint) {
  _startLevelReality(i, fromCheckpoint);
  RealityFX.onLevelStart();
};

const _advanceAfterLevelReality = advanceAfterLevel;
advanceAfterLevel = function () {
  const ep = SX.currentEpisode();
  if (ep && ep.id === 'cinema') {
    const film = RealityFX.currentFilm();
    if (film) {
      normalizeRealitySave(save);
      save.vr.completed[film] = true;
      save.cinema.completed[film] = true;
      save.vr.deaths[film] = 0;
      save.vr.current = film;
      writeSave();
      SX.markEpisodeComplete('cinema', { ending: 'film:' + film, film, score: G.score });
      RealityComplete.open(film);
      return;
    }
    Cinema.open();
    return;
  }
  if (ep && ep.id === 'oblivion') {
    normalizeRealitySave(save);
    save.vr.completed.oblivion = true;
    save.cinema.completed.oblivion = true;
    save.vr.deaths.oblivion = 0;
    writeSave();
  }
  _advanceAfterLevelReality();
};

// Тема «Облачного Атласа» меняется без мерцания и вспышек.
const _themeReality = Level.theme;
Level.theme = function () {
  if (G.realityTheme && RealityFX.currentFilm() === 'cloud-atlas') return G.realityTheme;
  return _themeReality.call(this);
};

const _updateGameReality = updateGame;
updateGame = function (dt) {
  if (G.mode === 'cinema') { Cinema.update(dt); return; }
  if (G.mode === 'realityComplete') { RealityComplete.update(dt); return; }
  _updateGameReality(dt);
  if (G.mode === 'play') RealityFX.update(dt);
};

const _renderReality = render;
render = function () {
  if (G.mode === 'cinema') { RENDER_ONLY = true; Cinema.draw(); RENDER_ONLY = false; return; }
  if (G.mode === 'realityComplete') { RENDER_ONLY = true; RealityComplete.draw(); RENDER_ONLY = false; return; }
  _renderReality();
  if (G.mode === 'play' || G.mode === 'dying' || G.mode === 'clear' || G.mode === 'pause' || G.mode === 'phone') {
    RealityFX.drawOverlay();
  }
};

// Экран перерождения показывает конкретный шов, а не только общий счётчик.
const _rebirthSceneReality = rebirthScene;
rebirthScene = function (dt) {
  _rebirthSceneReality(dt);
  if (G.realityShift) {
    const target = SX.CINEMA.get(G.realityShift.to);
    const vh = G.viewH;
    // Компактный верхний баннер не спорит с цитатой и длинным объяснением
    // в низком landscape: цель сдвига видна до нажатия «родиться снова».
    const sy = Math.max(8, Math.min(60, Math.floor(vh * 0.12)));
    rr(W / 2 - 118, sy - 4, 236, 27, 'rgba(2,3,10,0.86)');
    Font.draw('СДВИГ РЕАЛЬНОСТИ', W / 2, sy, '#7dff8e', { align: 'center', scale: 1 });
    Font.draw((target ? target.title : G.realityShift.to) + ' · ВЕТКА ' + String.fromCharCode(65 + G.realityShift.branch),
      W / 2, sy + 11, target ? target.color : '#a9c8ff', { align: 'center', scale: 1 });
  }
};
