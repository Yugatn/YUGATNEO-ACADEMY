/* YUGATNEO-ACADEMY / PSY-TOOLS: Global Theme Switcher (Dark/Light),
 * Multi-Profile Local Vault ("Я", "Клиент 1", "Клиент 2", etc.),
 * Quick Session Reset, and PWA Offline Registration. Zero external network requests.
 */
(function (root) {
  "use strict";

  const THEME_KEY = "psy_theme_v1";
  const META_KEY = "psy_profiles_meta_v1";
  const VAULT_PREFIX = "psy_profile_vault_v1_";

  function getStore(customStore) {
    if (customStore) return customStore;
    if (typeof localStorage !== "undefined") return localStorage;
    return null;
  }

  function isReservedKey(k) {
    return (
      !k ||
      k === THEME_KEY ||
      k === META_KEY ||
      k.indexOf(VAULT_PREFIX) === 0
    );
  }

  function listStoreKeys(store) {
    const keys = [];
    if (!store) return keys;
    if (typeof store.length === "number" && typeof store.key === "function") {
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k !== null) keys.push(k);
      }
      return keys;
    }
    return Object.keys(store);
  }

  function defaultMeta() {
    const now = new Date().toISOString();
    return {
      activeId: "self",
      profiles: [
        { id: "self", name: "Мой профиль (Я)", createdAt: now, updatedAt: now }
      ]
    };
  }

  function loadMeta(customStore) {
    const store = getStore(customStore);
    if (!store) return defaultMeta();
    try {
      const raw = store.getItem(META_KEY);
      if (!raw) {
        const def = defaultMeta();
        store.setItem(META_KEY, JSON.stringify(def));
        return def;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.profiles) || !parsed.profiles.length) {
        const def = defaultMeta();
        store.setItem(META_KEY, JSON.stringify(def));
        return def;
      }
      if (!parsed.profiles.some(function (p) { return p && p.id === parsed.activeId; })) {
        parsed.activeId = parsed.profiles[0].id;
      }
      return parsed;
    } catch (e) {
      return defaultMeta();
    }
  }

  function saveMeta(meta, customStore) {
    const store = getStore(customStore);
    if (!store) return;
    try {
      store.setItem(META_KEY, JSON.stringify(meta));
    } catch (e) {}
  }

  function snapshotActiveKeys(customStore) {
    const store = getStore(customStore);
    const snap = {};
    if (!store) return snap;
    const keys = listStoreKeys(store);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (isReservedKey(k)) continue;
      try {
        const v = store.getItem(k);
        if (v !== null && v !== undefined) snap[k] = v;
      } catch (e) {}
    }
    return snap;
  }

  function clearActiveKeys(customStore) {
    const store = getStore(customStore);
    if (!store) return 0;
    const keys = listStoreKeys(store);
    let removed = 0;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (isReservedKey(k)) continue;
      try {
        store.removeItem(k);
        removed++;
      } catch (e) {}
    }
    return removed;
  }

  function restoreSnapshot(snap, customStore) {
    const store = getStore(customStore);
    if (!store || !snap || typeof snap !== "object") return 0;
    let restored = 0;
    const keys = Object.keys(snap);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (isReservedKey(k)) continue;
      try {
        store.setItem(k, String(snap[k]));
        restored++;
      } catch (e) {}
    }
    return restored;
  }

  function saveVaultFor(profileId, snap, customStore) {
    const store = getStore(customStore);
    if (!store) return;
    try {
      store.setItem(VAULT_PREFIX + profileId, JSON.stringify(snap || {}));
    } catch (e) {}
  }

  function loadVaultFor(profileId, customStore) {
    const store = getStore(customStore);
    if (!store) return {};
    try {
      const raw = store.getItem(VAULT_PREFIX + profileId);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function getActiveProfile(customStore) {
    const meta = loadMeta(customStore);
    return meta.profiles.find(function (p) { return p.id === meta.activeId; }) || meta.profiles[0];
  }

  function listProfiles(customStore) {
    return loadMeta(customStore).profiles.slice();
  }

  function switchProfile(targetId, customStore) {
    const meta = loadMeta(customStore);
    const target = meta.profiles.find(function (p) { return p.id === targetId; });
    if (!target) return { ok: false, reason: "not_found" };
    if (meta.activeId === targetId) return { ok: true, changed: false, profile: target };

    const currentSnap = snapshotActiveKeys(customStore);
    saveVaultFor(meta.activeId, currentSnap, customStore);
    const curProf = meta.profiles.find(function (p) { return p.id === meta.activeId; });
    if (curProf) curProf.updatedAt = new Date().toISOString();

    clearActiveKeys(customStore);
    const nextSnap = loadVaultFor(targetId, customStore);
    restoreSnapshot(nextSnap, customStore);

    meta.activeId = targetId;
    target.updatedAt = new Date().toISOString();
    saveMeta(meta, customStore);
    return { ok: true, changed: true, profile: target, restoredKeys: Object.keys(nextSnap).length };
  }

  function createProfile(name, customStore) {
    const clean = String(name || "").trim().slice(0, 48);
    if (!clean) return { ok: false, reason: "empty_name" };
    const meta = loadMeta(customStore);
    const id = "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    const now = new Date().toISOString();
    const prof = { id: id, name: clean, createdAt: now, updatedAt: now };
    meta.profiles.push(prof);
    saveMeta(meta, customStore);
    saveVaultFor(id, {}, customStore);
    return { ok: true, profile: prof };
  }

  function renameProfile(profileId, newName, customStore) {
    const clean = String(newName || "").trim().slice(0, 48);
    if (!clean) return { ok: false, reason: "empty_name" };
    const meta = loadMeta(customStore);
    const target = meta.profiles.find(function (p) { return p.id === profileId; });
    if (!target) return { ok: false, reason: "not_found" };
    target.name = clean;
    target.updatedAt = new Date().toISOString();
    saveMeta(meta, customStore);
    return { ok: true, profile: target };
  }

  function deleteProfile(profileId, customStore) {
    const store = getStore(customStore);
    const meta = loadMeta(customStore);
    if (meta.profiles.length <= 1) return { ok: false, reason: "last_profile" };
    const idx = meta.profiles.findIndex(function (p) { return p.id === profileId; });
    if (idx === -1) return { ok: false, reason: "not_found" };

    if (meta.activeId === profileId) {
      const next = meta.profiles[idx === 0 ? 1 : 0];
      switchProfile(next.id, customStore);
    }
    const freshMeta = loadMeta(customStore);
    freshMeta.profiles = freshMeta.profiles.filter(function (p) { return p.id !== profileId; });
    saveMeta(freshMeta, customStore);
    if (store) {
      try { store.removeItem(VAULT_PREFIX + profileId); } catch (e) {}
    }
    return { ok: true };
  }

  function resetActiveSession(customStore) {
    const meta = loadMeta(customStore);
    const removed = clearActiveKeys(customStore);
    saveVaultFor(meta.activeId, {}, customStore);
    const active = meta.profiles.find(function (p) { return p.id === meta.activeId; });
    if (active) active.updatedAt = new Date().toISOString();
    saveMeta(meta, customStore);
    return { ok: true, removedKeys: removed, profile: active };
  }

  function getTheme(customStore) {
    const store = getStore(customStore);
    if (!store) return "dark";
    try {
      const t = store.getItem(THEME_KEY);
      return t === "light" ? "light" : "dark";
    } catch (e) {
      return "dark";
    }
  }

  function applyThemeToDom(theme) {
    if (typeof document === "undefined") return;
    const isLight = theme === "light";
    document.documentElement.setAttribute("data-psy-theme", isLight ? "light" : "dark");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isLight ? "#f4f8f6" : "#081312");
  }

  function setTheme(theme, customStore) {
    const next = theme === "light" ? "light" : "dark";
    const store = getStore(customStore);
    if (store) {
      try { store.setItem(THEME_KEY, next); } catch (e) {}
    }
    applyThemeToDom(next);
    return next;
  }

  function toggleTheme(customStore) {
    return setTheme(getTheme(customStore) === "light" ? "dark" : "light", customStore);
  }

  function detectBaseUrl() {
    if (typeof document === "undefined") return "./";
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const raw = scripts[i].getAttribute("src") || "";
      if (raw.indexOf("assets/psy-shell.js") !== -1 || raw.indexOf("assets/psy-menu.js") !== -1) {
        try {
          const full = new URL(raw, location.href);
          return new URL("../", full).href;
        } catch (e) {}
      }
    }
    if (location.pathname.indexOf("/YUGATNEO-ACADEMY/") === 0) return location.origin + "/YUGATNEO-ACADEMY/";
    if (location.pathname.indexOf("/psy-tools/") === 0) return location.origin + "/psy-tools/";
    return location.origin + "/";
  }

  function injectLightThemeStyles() {
    if (typeof document === "undefined" || document.getElementById("psy-shell-styles")) return;
    const st = document.createElement("style");
    st.id = "psy-shell-styles";
    st.textContent = [
      'html[data-psy-theme="light"]{color-scheme:light;--bg:#f4f8f6;--panel:#ffffff;--panel2:#e9f3ee;--line:#bfd6ca;--text:#0f241d;--muted:#3d5c52;--accent:#0e7a57;--yug-bg:#f4f8f6;--yug-panel:#ffffff;--yug-line:#bfd6ca;--yug-text:#0f241d;--yug-muted:#3d5c52;--yug-accent:#0e7a57}',
      'html[data-psy-theme="light"] body{background:radial-gradient(ellipse at 80% 0,#d9efe6 0,transparent 45%),#f4f8f6!important;color:#0f241d!important}',
      'html[data-psy-theme="light"] header{background:rgba(244,248,246,.94)!important;border-color:#bfd6ca!important}',
      'html[data-psy-theme="light"] .card,html[data-psy-theme="light"] .tool,html[data-psy-theme="light"] .item,html[data-psy-theme="light"] .menu-bar,html[data-psy-theme="light"] .philosophy-spoiler,html[data-psy-theme="light"] .wheel-entry,html[data-psy-theme="light"] .hero-note,html[data-psy-theme="light"] .empty-box,html[data-psy-theme="light"] .box,html[data-psy-theme="light"] .panel{background:#ffffff!important;color:#0f241d!important;border-color:#bfd6ca!important}',
      'html[data-psy-theme="light"] .tool:hover,html[data-psy-theme="light"] .item:hover{background:#eef7f3!important;border-color:#0e7a57!important}',
      'html[data-psy-theme="light"] .tool small,html[data-psy-theme="light"] .item small,html[data-psy-theme="light"] p,html[data-psy-theme="light"] .count-line,html[data-psy-theme="light"] .muted,html[data-psy-theme="light"] footer{color:#3d5c52!important}',
      'html[data-psy-theme="light"] h1,html[data-psy-theme="light"] h2,html[data-psy-theme="light"] h3,html[data-psy-theme="light"] strong,html[data-psy-theme="light"] .tool strong,html[data-psy-theme="light"] .item strong{color:#0f241d!important}',
      'html[data-psy-theme="light"] input,html[data-psy-theme="light"] select,html[data-psy-theme="light"] textarea{background:#ffffff!important;color:#0f241d!important;border-color:#9fc2b1!important}',
      'html[data-psy-theme="light"] .chip,html[data-psy-theme="light"] .cat-chip,html[data-psy-theme="light"] .button,html[data-psy-theme="light"] .goal-btn,html[data-psy-theme="light"] .quick-tag,html[data-psy-theme="light"] .cat-qtag,html[data-psy-theme="light"] nav a{background:#e9f3ee!important;color:#12382b!important;border-color:#b2cfc0!important}',
      'html[data-psy-theme="light"] .chip[aria-pressed="true"],html[data-psy-theme="light"] .cat-chip[aria-pressed="true"],html[data-psy-theme="light"] .button.primary,html[data-psy-theme="light"] nav a[aria-current="page"]{background:#0e7a57!important;color:#ffffff!important;border-color:#0e7a57!important}',
      'html[data-psy-theme="light"] .tool-icon,html[data-psy-theme="light"] .symbol{background:#e1f2ea!important;color:#0e7a57!important;border-color:#b2cfc0!important}',
      'html[data-psy-theme="light"] .notice,html[data-psy-theme="light"] .example{background:#edf6f2!important;color:#183a2e!important;border-color:#0e7a57!important}',
      'html[data-psy-theme="light"] .philosophy-spoiler>summary{background:#e9f3ee!important;color:#0f241d!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-drawer{background:#ffffff!important;border-color:#9fc2b1!important;color:#0f241d!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-head,html[data-psy-theme="light"] #psyMethodMenu .pm-foot{background:#edf6f2!important;border-color:#bfd6ca!important;color:#284d40!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-title,html[data-psy-theme="light"] #psyMethodMenu .pm-sec-title{color:#0e7a57!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-link{color:#0f241d!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-link:hover{background:#e3f3eb!important;color:#08241a!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-link[aria-current="page"]{background:#0e7a57!important;color:#ffffff!important}',
      'html[data-psy-theme="light"] #psyMethodMenu .pm-toggle{background:#0e7a57!important;color:#ffffff!important;border-color:#074c36!important}',
      'html[data-psy-theme="light"] .psy-timer-hud{background:rgba(255,255,255,.95)!important;color:#0f241d!important;border-color:#0e7a57!important}',
      'html[data-psy-theme="light"] .psy-timer-btn{background:#e9f3ee!important;color:#0f241d!important;border-color:#9fc2b1!important}',
      '.psy-shell-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(131,233,165,.28)}',
      '.psy-shell-select{flex:1;min-width:130px;padding:5px 8px;border-radius:8px;border:1px solid #31583e;background:#080d0a;color:#eef6f1;font:inherit;font-size:12px}',
      '.psy-shell-btn{padding:5px 8px;border-radius:8px;border:1px solid #31583e;background:#18271e;color:#dcebe2;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}',
      '.psy-shell-btn:hover{border-color:#83e9a5;color:#fff}'
    ].join("\n");
    document.head.appendChild(st);
  }

  function registerPwa(baseHref) {
    if (typeof document === "undefined") return;
    if (!document.querySelector('link[rel="manifest"]')) {
      try {
        const link = document.createElement("link");
        link.rel = "manifest";
        link.href = new URL("manifest.webmanifest", baseHref).href;
        document.head.appendChild(link);
      } catch (e) {}
    }
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator && location.protocol === "https:") {
      try {
        navigator.serviceWorker.register(new URL("sw.js", baseHref).href).catch(function () {});
      } catch (e) {}
    }
  }

  function mountShellControlsIntoMenu() {
    if (typeof document === "undefined") return;
    const head = document.querySelector("#psyMethodMenu .pm-head") || document.querySelector("#psyWheelQuickNav .wn-head");
    if (!head || head.querySelector(".psy-shell-bar")) return;

    const bar = document.createElement("div");
    bar.className = "psy-shell-bar";
    bar.setAttribute("aria-label", "Профиль и тема оформления");

    const select = document.createElement("select");
    select.className = "psy-shell-select";
    select.setAttribute("aria-label", "Выбор локального профиля");

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "psy-shell-btn";
    addBtn.title = "Создать новый профиль (например, Клиент 1)";
    addBtn.textContent = "+ Профиль";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "psy-shell-btn";
    resetBtn.title = "Очистить все результаты только в текущем профиле";
    resetBtn.textContent = "↺ Сброс";

    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "psy-shell-btn";
    themeBtn.title = "Переключить светлую/тёмную тему";

    function syncUi() {
      const meta = loadMeta();
      select.replaceChildren();
      meta.profiles.forEach(function (p) {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = "👤 " + p.name;
        if (p.id === meta.activeId) opt.selected = true;
        select.appendChild(opt);
      });
      const isLight = getTheme() === "light";
      themeBtn.textContent = isLight ? "☾ Тёмная" : "☀ Светлая";
    }

    select.addEventListener("change", function () {
      const res = switchProfile(select.value);
      if (res.ok && res.changed) {
        location.reload();
      }
    });

    addBtn.addEventListener("click", function () {
      const name = typeof prompt === "function" ? prompt("Имя нового локального профиля (например: Клиент 1):", "") : "";
      if (!name || !name.trim()) return;
      const created = createProfile(name.trim());
      if (created.ok) {
        switchProfile(created.profile.id);
        location.reload();
      }
    });

    resetBtn.addEventListener("click", function () {
      const active = getActiveProfile();
      const ok = typeof confirm === "function"
        ? confirm("Очистить все сохранённые результаты и черновики в профиле «" + active.name + "»? Остальные профили не пострадают.")
        : false;
      if (!ok) return;
      resetActiveSession();
      location.reload();
    });

    themeBtn.addEventListener("click", function () {
      toggleTheme();
      syncUi();
    });

    syncUi();
    bar.appendChild(select);
    bar.appendChild(addBtn);
    bar.appendChild(resetBtn);
    bar.appendChild(themeBtn);
    head.appendChild(bar);
  }

  function init() {
    if (typeof document === "undefined") return;
    const baseHref = detectBaseUrl();
    injectLightThemeStyles();
    applyThemeToDom(getTheme());
    registerPwa(baseHref);
    mountShellControlsIntoMenu();
    if (typeof MutationObserver === "function" && document.body && !document.querySelector(".psy-shell-bar")) {
      const obs = new MutationObserver(function () {
        if (document.querySelector("#psyMethodMenu .pm-head") || document.querySelector("#psyWheelQuickNav .wn-head")) {
          mountShellControlsIntoMenu();
          obs.disconnect();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  const api = {
    getTheme: getTheme,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    listProfiles: listProfiles,
    getActiveProfile: getActiveProfile,
    createProfile: createProfile,
    renameProfile: renameProfile,
    deleteProfile: deleteProfile,
    switchProfile: switchProfile,
    resetActiveSession: resetActiveSession,
    mountShellControlsIntoMenu: mountShellControlsIntoMenu,
    init: init
  };

  root.PsyShell = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
      init();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
