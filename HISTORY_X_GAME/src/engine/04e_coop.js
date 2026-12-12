// ---------------------- ЛОКАЛЬНЫЙ КООПЕРАТИВ ----------------------
// Два героя на одном экране. P1 сохраняет все сюжетные взаимодействия,
// P2 — полноценный второй игрок: движение, прыжки, стрельба, волна и время.
// Общие враги, пули, счёт, камера и прогресс кампании не раздваиваются.
const Coop = {
  active: false,
  p1Hero: 'yugatn', p2Hero: 'brotsky',
  player2: null,
  respawn: 0,
  input2: { held: {}, pressed: {} },
  keys2: {}, pad2: {}, padPrev: {}, padInfo: null,
  keyMap: {
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
    ShiftLeft: 'jump', ShiftRight: 'jump',
    KeyF: 'fire', KeyG: 'x', KeyH: 'time',
  },

  resetInput() {
    this.keys2 = {}; this.pad2 = {};
    for (const k in this.input2.held) this.input2.held[k] = 0;
    for (const k in this.input2.pressed) this.input2.pressed[k] = 0;
  },
  syncInput() {
    const keys = ['left', 'right', 'up', 'down', 'jump', 'fire', 'x', 'time', 'wprev', 'wnext'];
    for (const k of keys) {
      const now = !!(this.keys2[k] || this.pad2[k]);
      const old = !!this.input2.held[k];
      if (now && !old) this.input2.pressed[k] = 1;
      this.input2.held[k] = now ? 1 : 0;
    }
  },
  clearPressed() {
    for (const k in this.input2.pressed) this.input2.pressed[k] = 0;
  },
  handleKeyDown(e) {
    if (!this.active) return false;
    const k = this.keyMap[e.code];
    if (!k) return false;
    e.preventDefault(); Sound.init();
    if (!this.keys2[k]) this.input2.pressed[k] = 1;
    this.keys2[k] = 1;
    this.syncInput();
    return true;
  },
  handleKeyUp(e) {
    if (!this.active) return false;
    const k = this.keyMap[e.code];
    if (!k) return false;
    e.preventDefault();
    this.keys2[k] = 0;
    this.syncInput();
    return true;
  },

  start(p1, p2) {
    this.active = true;
    this.p1Hero = p1 === 'brotsky' ? 'brotsky' : 'yugatn';
    this.p2Hero = p2 === 'yugatn' ? 'yugatn' : 'brotsky';
    this.player2 = Object.create(Player);
    this.player2.hero = this.p2Hero;
    this.player2.coopTag = 'P2';
    this.padPrev = {}; this.padInfo = null;
    this.resetInput();
    this.levelStart(true);
  },
  stop() {
    this.active = false;
    this.player2 = null;
    this.respawn = 0;
    this.padPrev = {}; this.padInfo = null;
    this.resetInput();
  },
  resetP2(announce) {
    if (!this.active || !this.player2) return;
    const p = this.player2;
    p.hero = this.p2Hero;
    p.coopTag = 'P2';
    p.maxHp = Player.maxHp;
    p.reset(Math.max(20, Player.x - 28), Math.max(40, Player.y - 4));
    p.hp = p.maxHp;
    p.invuln = 2;
    p.dead = false;
    p.vx = 0; p.vy = 0;
    this.respawn = 0;
    if (announce) toast('КООП · P1 ' + heroName(this.p1Hero) + ' + P2 ' + heroName(this.p2Hero), 2.8, '#7ae8ff');
  },
  levelStart(announce) {
    if (!this.active) return;
    if (!this.player2) {
      this.player2 = Object.create(Player);
      this.player2.hero = this.p2Hero;
      this.player2.coopTag = 'P2';
    }
    this.resetInput();
    this.resetP2(announce !== false);
  },
  onP2Death() {
    const p = this.player2;
    if (!p || p.dead) return;
    p.dead = true; p.deadT = 0; p.hp = 0;
    p.vx = 0; p.vy = -110;
    this.respawn = 3;
    toast('P2 · ' + heroName(this.p2Hero) + ' ВЕРНЁТСЯ ЧЕРЕЗ 3 С', 2.4, '#7ae8ff');
    Sound.sfx.hurt(); Haptic.notify('error');
  },
  cameraFocus() {
    if (!this.active || !this.player2 || this.player2.dead) return Player.x;
    const lead = clamp(this.player2.x, Player.x - 80, Player.x + 140);
    return Player.x * 0.62 + lead * 0.38;
  },
  acting() {
    if (!this.active || !this.player2 || this.player2.dead) return false;
    const h = this.input2.held;
    return !!(h.left || h.right || h.up || h.down || h.jump || h.fire || h.x || h.time ||
      this.input2.pressed.jump || this.input2.pressed.fire || Math.abs(this.player2.vx) > 2 || !this.player2.onGround);
  },
  collectItems() {
    const p = this.player2;
    if (!p || p.dead) return;
    for (const it of items) {
      if (it.dead) continue;
      if (Math.abs(it.x - p.x) >= 11 || Math.abs((it.y - 6) - (p.y - p.h / 2)) >= p.h / 2 + 9) continue;
      it.dead = true;
      if (it.kind === 'w') p.collectWeapon(it.w);
      else if (it.kind === 'h') { p.hp = Math.min(p.maxHp, p.hp + 2); toast('P2 · +2 ЗДОРОВЬЯ', 1.2, '#7ae8ff'); Sound.sfx.heal(); }
      else if (it.kind === 'k') { addScore(750, it.x, it.y); G.wave = Math.min(100, G.wave + 45); toast('P2 · КЛЮЧ ИКС: +750', 1.2, '#ffd84a'); Sound.sfx.power(); }
      else if (it.kind === 'memory') collectMemory(it.mem);
      else if (it.kind === 'book') { collectBook(it.book); p.hp = Math.min(p.maxHp, p.hp + 1); }
      else if (it.kind === 'g') {
        toast('P2 · ГРАНАТА', 1, '#ff8b2b');
        for (const e of Enemies.list) if (!e.dead && Math.abs(e.x - G.camX - W / 2) < W / 2 + 20) killEnemy(e, 6, true);
        if (Boss.active && !Boss.dying) Boss.hit(15);
        Sound.sfx.boom(2); G.flash = 0.5;
      }
      Haptic.impact('light');
    }
  },
  update(dt) {
    if (!this.active || !this.player2 || G.mode !== 'play') return;
    const p = this.player2;
    if (p.dead) {
      p.update(dt);
      if (Player.dead) return;
      this.respawn -= dt;
      if (this.respawn <= 0) {
        this.resetP2(false);
        toast('P2 · ' + heroName(this.p2Hero) + ' СНОВА В ПОЛЕ', 1.8, '#7dff8e');
        Sound.sfx.power();
      }
      return;
    }
    p.update(dt);
    if (p.dead) return;
    // Общая камера не даёт одному игроку потеряться за экраном.
    const minX = G.camX + 8, maxX = G.camX + W - 8;
    if (p.x < G.camX - 160 || p.x > G.camX + W + 160) {
      p.x = Player.x - 24; p.y = Player.y - 8; p.vx = 0; p.vy = 0;
    }
    p.x = clamp(p.x, minX, maxX);
    if (p.y > H + 60) { this.onP2Death(); return; }
    // Контактный урон: P2 не проходит сквозь врагов, даже если ИИ ведёт P1.
    if (p.invuln <= 0) {
      for (const e of Enemies.list) {
        if (e.dead || e.freed || e.hacked) continue;
        if (Math.abs(e.x - p.x) < 12 && Math.abs((e.y - e.h / 2) - (p.y - p.h / 2)) < p.h / 2 + 8) {
          p.hurt(1, e.x); break;
        }
      }
      if (!p.dead && Boss.active && !Boss.dying &&
          Math.abs(Boss.x - p.x) < Boss.w / 2 + 8 && p.y > Boss.y - Boss.h && p.y < Boss.y + 8) {
        p.hurt(1, Boss.x);
      }
    }
    this.collectItems();
  },
  draw() {
    if (!this.active || !this.player2) return;
    const p = this.player2;
    if (p.dead) return;
    p.draw();
    const w = 22, x = Math.round(p.x - w / 2), y = Math.round(p.y - p.h - 11);
    rr(x, y, w, 3, '#101522');
    rr(x, y, Math.ceil(w * clamp(p.hp / Math.max(1, p.maxHp), 0, 1)), 3, '#7ae8ff');
    Font.draw('P2', Math.round(p.x), y - 7, '#7ae8ff', { align: 'center', scale: 1 });
  },
  pollGamepad() {
    if (!this.active || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let gp = null;
    try {
      for (const p of navigator.getGamepads()) {
        if (p && p.connected && (!Input.padInfo || p.index !== Input.padInfo.index)) { gp = p; break; }
      }
    } catch (e) { return; }
    if (!gp) {
      if (this.padInfo) { this.padInfo = null; this.pad2 = {}; this.padPrev = {}; this.syncInput(); }
      return;
    }
    this.padInfo = { id: String(gp.id || 'standard'), index: gp.index };
    const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.55));
    const ax = Number(gp.axes[0] || 0), ay = Number(gp.axes[1] || 0), ry = Number(gp.axes[3] || 0);
    this.pad2 = {
      left: b(14) || ax < -0.32, right: b(15) || ax > 0.32,
      up: b(12) || ay < -0.32 || ry < -0.48,
      down: b(13) || ay > 0.32 || ry > 0.48,
      jump: b(0), fire: b(1) || b(7), x: b(2), time: b(3),
      wprev: b(4), wnext: b(5),
    };
    const start = b(9), select = b(8);
    if (start && !this.padPrev.start) Input.startPressed = true;
    if (select && !this.padPrev.select) toggleMute();
    this.padPrev = { start, select };
    this.syncInput();
  },
};