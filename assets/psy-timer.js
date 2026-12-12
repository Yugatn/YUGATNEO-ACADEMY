(function (root) {
  "use strict";

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatClock(ms) {
    var totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (h > 0) return h + ":" + pad2(m) + ":" + pad2(s);
    return pad2(m) + ":" + pad2(s);
  }

  function formatHuman(ms) {
    var totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    var parts = [];
    if (h > 0) parts.push(h + " ч");
    if (m > 0) parts.push(m + " мин");
    parts.push(s + " сек");
    return parts.join(" ");
  }

  function formatPace(ms, itemCount) {
    var count = Number(itemCount) || 0;
    if (count <= 0) return "";
    var secPerItem = Math.max(0, (Number(ms) || 0) / 1000) / count;
    if (secPerItem >= 60) {
      return "~" + formatHuman(secPerItem * 1000) + " / задание";
    }
    return "~" + secPerItem.toFixed(1) + " сек / вопрос";
  }

  function create(opts) {
    var cfg = opts || {};
    var onTick = typeof cfg.onTick === "function" ? cfg.onTick : null;
    var nowFn = typeof cfg.now === "function" ? cfg.now : function () { return Date.now(); };
    var accumulated = Math.max(0, Number(cfg.initialMs) || 0);
    var startedAt = null;
    var running = false;
    var paused = false;
    var finished = false;
    var intervalId = null;

    function getElapsedMs() {
      if (running && startedAt !== null) {
        return accumulated + Math.max(0, nowFn() - startedAt);
      }
      return accumulated;
    }

    function emit() {
      if (onTick) {
        var ms = getElapsedMs();
        onTick({
          ms: ms,
          clock: formatClock(ms),
          human: formatHuman(ms),
          running: running,
          paused: paused,
          finished: finished
        });
      }
    }

    function clearLoop() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function startLoop() {
      clearLoop();
      if (typeof setInterval === "function") {
        intervalId = setInterval(emit, 250);
      }
    }

    function start(preserveAccumulated) {
      if (!preserveAccumulated) {
        accumulated = 0;
      }
      finished = false;
      paused = false;
      running = true;
      startedAt = nowFn();
      startLoop();
      emit();
      return getElapsedMs();
    }

    function pause() {
      if (!running) return getElapsedMs();
      accumulated = getElapsedMs();
      startedAt = null;
      running = false;
      paused = true;
      clearLoop();
      emit();
      return accumulated;
    }

    function resume() {
      if (running || finished) return getElapsedMs();
      running = true;
      paused = false;
      startedAt = nowFn();
      startLoop();
      emit();
      return getElapsedMs();
    }

    function toggle() {
      if (finished) return getElapsedMs();
      if (running) return pause();
      if (paused || accumulated > 0) return resume();
      return start(true);
    }

    function stop() {
      if (running && startedAt !== null) {
        accumulated = getElapsedMs();
      }
      startedAt = null;
      running = false;
      paused = false;
      finished = true;
      clearLoop();
      emit();
      return accumulated;
    }

    function reset(initialMs) {
      clearLoop();
      accumulated = Math.max(0, Number(initialMs) || 0);
      startedAt = null;
      running = false;
      paused = false;
      finished = false;
      emit();
      return accumulated;
    }

    return {
      start: start,
      pause: pause,
      resume: resume,
      toggle: toggle,
      stop: stop,
      reset: reset,
      getElapsedMs: getElapsedMs,
      isRunning: function () { return running; },
      isPaused: function () { return paused; },
      isFinished: function () { return finished; },
      snapshot: function () {
        var ms = getElapsedMs();
        return {
          ms: ms,
          clock: formatClock(ms),
          human: formatHuman(ms),
          running: running,
          paused: paused,
          finished: finished
        };
      }
    };
  }

  function injectAutoStyles() {
    if (typeof document === "undefined" || document.getElementById("psy-timer-auto-css")) return;
    var st = document.createElement("style");
    st.id = "psy-timer-auto-css";
    st.textContent = [
      ".psy-timer-hud{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147480400;display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:rgba(10,20,16,.94);border:1px solid rgba(110,231,183,.38);box-shadow:0 10px 28px rgba(0,0,0,.45);color:#eef7f5;font:600 13px/1.2 'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace;backdrop-filter:blur(8px)}",
      ".psy-timer-hud.is-finished{border-color:#6ee7b7;background:rgba(14,34,26,.96)}",
      ".psy-timer-hud.is-paused{border-color:#fbbf24}",
      ".psy-timer-dot{width:8px;height:8px;border-radius:50%;background:#64748b;flex:none}",
      ".psy-timer-hud.is-running .psy-timer-dot{background:#6ee7b7;box-shadow:0 0 8px #6ee7b7}",
      ".psy-timer-hud.is-paused .psy-timer-dot{background:#fbbf24}",
      ".psy-timer-hud.is-finished .psy-timer-dot{background:#60a5fa}",
      ".psy-timer-btn{background:rgba(255,255,255,.06);border:1px solid rgba(148,163,184,.28);color:#e2f3eb;border-radius:999px;padding:4px 9px;font:600 11.5px/1 system-ui,-apple-system,sans-serif;cursor:pointer}",
      ".psy-timer-btn:hover{border-color:#6ee7b7;color:#fff}",
      ".psy-timer-result-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:12px 0;padding:12px 15px;border-radius:14px;background:linear-gradient(135deg,rgba(16,42,33,.92),rgba(17,28,44,.92));border:1px solid rgba(110,231,183,.42);color:#eef7f5;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}",
      ".psy-timer-result-banner strong{color:#6ee7b7;font-size:18px;font-family:'JetBrains Mono',ui-monospace,monospace}",
      ".psy-timer-result-banner .meta{font-size:13px;color:#b8cfc5}",
      "@media print{.psy-timer-hud{display:none!important}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function isNonTestPage() {
    if (typeof location === "undefined") return true;
    var p = (location.pathname || "").toLowerCase();
    if (
      p === "/" ||
      p.endsWith("/psy-tools/") ||
      p.endsWith("/psy-tools/index.html") ||
      p.endsWith("/yugatneo-academy/") ||
      p.endsWith("/yugatneo-academy/index.html") ||
      p.endsWith("/psychology/") ||
      p.endsWith("/psychology/index.html") ||
      p.endsWith("/profile-hub.html") ||
      p.endsWith("/qa.html") ||
      p.endsWith("/wheel/hub.html") ||
      p.endsWith("/wheel/cabinet.html") ||
      p.indexOf("/mini-apps/") !== -1 ||
      p.indexOf("/time-perception/") !== -1 ||
      p.indexOf("/research/") !== -1
    ) {
      return true;
    }
    return false;
  }

  function isVisibleElement(el) {
    if (!el || el.hidden) return false;
    if (el.getAttribute("aria-hidden") === "true") return false;
    if (typeof window !== "undefined" && window.getComputedStyle) {
      var cs = window.getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
    }
    return true;
  }

  function findVisibleResultBox() {
    if (typeof document === "undefined") return null;
    var selectors = [
      "#result",
      "#resultSection",
      "#results",
      "#res",
      "#resultScreen",
      "#resultsScreen",
      "#summarySection",
      ".result-screen",
      "[data-psy-result]"
    ];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el && isVisibleElement(el) && (el.textContent || "").trim().length > 40) {
        return el;
      }
    }
    return null;
  }

  function autoMount() {
    if (typeof document === "undefined") return null;
    if (isNonTestPage()) return null;
    if (document.documentElement.getAttribute("data-psy-native-timer") === "true") return null;
    if (document.getElementById("psyTimerAutoHud") || document.getElementById("quizTimerPill")) return null;

    injectAutoStyles();
    var sw = create({
      onTick: function (snap) {
        updateHud(snap);
      }
    });

    var hud = document.createElement("aside");
    hud.id = "psyTimerAutoHud";
    hud.className = "psy-timer-hud";
    hud.setAttribute("role", "timer");
    hud.setAttribute("aria-label", "Секундомер прохождения теста");
    hud.innerHTML =
      '<span class="psy-timer-dot" aria-hidden="true"></span>' +
      '<span id="psyTimerAutoClock" title="Время прохождения теста">⏱ 00:00</span>' +
      '<button type="button" class="psy-timer-btn" id="psyTimerAutoToggle" aria-label="Пауза или старт секундомера">Старт</button>' +
      '<button type="button" class="psy-timer-btn" id="psyTimerAutoReset" aria-label="Сбросить секундомер">↺</button>';
    document.body.appendChild(hud);

    var clockEl = hud.querySelector("#psyTimerAutoClock");
    var toggleBtn = hud.querySelector("#psyTimerAutoToggle");
    var resetBtn = hud.querySelector("#psyTimerAutoReset");
    var bannerShown = false;

    function updateHud(snap) {
      clockEl.textContent = "⏱ " + snap.clock;
      hud.classList.toggle("is-running", snap.running);
      hud.classList.toggle("is-paused", snap.paused);
      hud.classList.toggle("is-finished", snap.finished);
      if (snap.finished) {
        toggleBtn.textContent = "Готово";
        toggleBtn.disabled = true;
      } else if (snap.running) {
        toggleBtn.textContent = "Пауза";
        toggleBtn.disabled = false;
      } else if (snap.paused) {
        toggleBtn.textContent = "Продолжить";
        toggleBtn.disabled = false;
      } else {
        toggleBtn.textContent = "Старт";
        toggleBtn.disabled = false;
      }
    }

    function showResultBanner(targetBox) {
      if (!targetBox || bannerShown) return;
      var ms = sw.stop();
      if (ms < 500) return;
      bannerShown = true;
      var existing = targetBox.querySelector(".psy-timer-result-banner");
      if (existing) existing.remove();
      var banner = document.createElement("div");
      banner.className = "psy-timer-result-banner";
      banner.setAttribute("role", "status");
      banner.innerHTML =
        '<div><div class="meta">Время прохождения теста</div><strong>⏱ ' +
        formatClock(ms) +
        '</strong> <span class="meta">(' +
        formatHuman(ms) +
        ")</span></div>" +
        '<span class="meta">Зафиксировано секундомером автоматически</span>';
      targetBox.insertBefore(banner, targetBox.firstChild);
    }

    toggleBtn.addEventListener("click", function () {
      sw.toggle();
    });

    resetBtn.addEventListener("click", function () {
      bannerShown = false;
      var oldBanner = document.querySelector(".psy-timer-result-banner");
      if (oldBanner) oldBanner.remove();
      sw.reset(0);
    });

    function onFirstInteraction(e) {
      if (
        e.target &&
        e.target.closest &&
        (e.target.closest("#psyTimerAutoHud") || e.target.closest("#psyMethodMenu") || e.target.closest("#psyWheelQuickNav"))
      ) {
        return;
      }
      var target = e.target;
      var btnEl = target && target.closest ? target.closest("button, a") : null;
      var txt = (btnEl && btnEl.textContent ? btnEl.textContent : "").toLowerCase();
      if (btnEl && (txt.indexOf("заново") !== -1 || txt.indexOf("сначала") !== -1 || txt.indexOf("повторить") !== -1 || txt.indexOf("новый тест") !== -1)) {
        bannerShown = false;
        var oldBanner = document.querySelector(".psy-timer-result-banner");
        if (oldBanner) oldBanner.remove();
        sw.start(false);
        return;
      }
      if (!sw.isRunning() && !sw.isPaused() && !sw.isFinished()) {
        if (
          target &&
          (target.closest("button") || target.closest("input") || target.closest("label") || target.closest("select") || target.closest("canvas") || target.closest("[role='radio']"))
        ) {
          sw.start(false);
        }
      }
    }

    document.addEventListener("click", onFirstInteraction, true);
    document.addEventListener("input", onFirstInteraction, true);

    var checkResult = function () {
      if (sw.isFinished() || (!sw.isRunning() && sw.getElapsedMs() === 0)) return;
      var resBox = findVisibleResultBox();
      if (resBox) {
        showResultBanner(resBox);
      }
    };

    if (typeof MutationObserver === "function" && document.body) {
      var obs = new MutationObserver(checkResult);
      obs.observe(document.body, { attributes: true, subtree: true, childList: true, attributeFilter: ["hidden", "class", "style"] });
    }

    updateHud(sw.snapshot());
    return sw;
  }

  var api = {
    formatClock: formatClock,
    formatHuman: formatHuman,
    formatPace: formatPace,
    create: create,
    autoMount: autoMount
  };

  root.PsyTimer = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
