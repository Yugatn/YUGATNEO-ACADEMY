(function (root) {
  "use strict";

  const DEFAULT_CHOICES = [
    { v: 1, label: "1 — Совсем не про меня" },
    { v: 2, label: "2 — Скорее редко" },
    { v: 3, label: "3 — 50/50, зависит от ситуации" },
    { v: 4, label: "4 — Часто замечаю за собой" },
    { v: 5, label: "5 — Очень точно описывает меня" },
    { v: 0, label: "? Остаток — сложно оценить / не относится ко мне", unk: true }
  ];

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function formatClock(ms) {
    if (root.PsyTimer && typeof root.PsyTimer.formatClock === "function") return root.PsyTimer.formatClock(ms);
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    return h > 0 ? (h + ":" + pad2(m) + ":" + pad2(s)) : (pad2(m) + ":" + pad2(s));
  }
  function formatHuman(ms) {
    if (root.PsyTimer && typeof root.PsyTimer.formatHuman === "function") return root.PsyTimer.formatHuman(ms);
    const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    const h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    const out = [];
    if (h > 0) out.push(h + " ч");
    if (m > 0) out.push(m + " мин");
    out.push(s + " сек");
    return out.join(" ");
  }
  function formatPace(ms, count) {
    if (root.PsyTimer && typeof root.PsyTimer.formatPace === "function") return root.PsyTimer.formatPace(ms, count);
    if (!count) return "";
    return "~" + (Math.max(0, (Number(ms) || 0) / 1000) / count).toFixed(1) + " сек / вопрос";
  }

  function roundShares100(rawWeights) {
    const sum = rawWeights.reduce(function (a, b) { return a + b; }, 0);
    if (!sum) return rawWeights.map(function () { return 0; });
    const exact = rawWeights.map(function (w) { return (w / sum) * 1000; });
    const floored = exact.map(Math.floor);
    let rem = 1000 - floored.reduce(function (a, b) { return a + b; }, 0);
    const order = exact.map(function (e, i) { return { i: i, frac: e - floored[i] }; })
      .sort(function (a, b) { return b.frac - a.frac || a.i - b.i; });
    for (let k = 0; k < rem; k++) floored[order[k].i]++;
    return floored.map(function (x) { return Math.round(x) / 10; });
  }

  function classifyOverall(pct, bands) {
    if (pct === null) {
      return { label: "Остаток (недостаточно данных)", note: "Слишком много пунктов оставлено в Остатке — интерпретация не фиксируется." };
    }
    const list = bands || [
      { max: 35, label: "Низкая выраженность", note: "Показатель находится в спокойной зоне; опирайтесь на сильные стороны профиля." },
      { max: 60, label: "Сбалансированный уровень", note: "Умеренная выраженность с гибким откликом на разные жизненные ситуации." },
      { max: 80, label: "Выраженный профиль", note: "Ось заметно проявляется в повседневных решениях — полезно осознанно направлять её ресурс." },
      { max: 101, label: "Высокая выраженность", note: "Ярко выраженный паттерн; проверьте баланс между его сильной стороной и возможной перегрузкой." }
    ];
    for (let i = 0; i < list.length; i++) {
      if (pct < list[i].max) return list[i];
    }
    return list[list.length - 1];
  }

  function computeResult(cfg, ans) {
    const scalesMeta = cfg.scales;
    const items = cfg.items;
    const map = {};
    scalesMeta.forEach(function (s) { map[s.id] = { sum: 0, count: 0, unk: 0 }; });

    let totalUnk = 0;
    let totalSum = 0;
    let totalCount = 0;

    items.forEach(function (it, i) {
      const raw = ans[i];
      if (raw === 0 || raw === null || raw === undefined) {
        map[it.s].unk++;
        totalUnk++;
      } else {
        const val = it.rev ? (6 - Number(raw)) : Number(raw);
        map[it.s].sum += val;
        map[it.s].count++;
        totalSum += val;
        totalCount++;
      }
    });

    const intensities = scalesMeta.map(function (s) {
      const m = map[s.id];
      if (!m.count) return null;
      return Math.round(((m.sum - m.count) / (4 * m.count)) * 100);
    });

    const rawWeights = scalesMeta.map(function (s, i) {
      if (intensities[i] === null) return 0;
      return intensities[i] > 0 ? intensities[i] : (map[s.id].sum / map[s.id].count);
    });
    const shares = roundShares100(rawWeights);

    const scales = scalesMeta.map(function (s, i) {
      return {
        id: s.id,
        name: s.name,
        short: s.short,
        color: s.color,
        share: shares[i],
        intensity: intensities[i],
        answered: map[s.id].count,
        unk: map[s.id].unk
      };
    });

    const overallPct = totalCount ? Math.round(((totalSum - totalCount) / (4 * totalCount)) * 100) : null;
    const ranked = scales.slice().sort(function (a, b) {
      return (b.intensity === null ? -1 : b.intensity) - (a.intensity === null ? -1 : a.intensity) || b.share - a.share;
    });
    const band = classifyOverall(overallPct, cfg.bands);

    return {
      date: new Date().toISOString(),
      scales: scales,
      overallPct: overallPct,
      band: band.label,
      bandNote: band.note,
      top: ranked[0] ? ranked[0].name : "—",
      topId: ranked[0] ? ranked[0].id : null,
      topShare: ranked[0] ? ranked[0].share : 0,
      second: ranked[1] ? ranked[1].name : "—",
      low: ranked[ranked.length - 1] ? ranked[ranked.length - 1].name : "—",
      unkCount: totalUnk,
      answers: ans.slice()
    };
  }

  function polar(cx, cy, r, deg) {
    const rad = (deg - 90) * Math.PI / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function donutArc(cx, cy, rOut, rIn, startDeg, endDeg) {
    const span = Math.min(359.99, endDeg - startDeg);
    const end = startDeg + span;
    const large = span > 180 ? 1 : 0;
    const p1 = polar(cx, cy, rOut, startDeg);
    const p2 = polar(cx, cy, rOut, end);
    const p3 = polar(cx, cy, rIn, end);
    const p4 = polar(cx, cy, rIn, startDeg);
    return "M " + p1[0].toFixed(2) + " " + p1[1].toFixed(2) +
      " A " + rOut + " " + rOut + " 0 " + large + " 1 " + p2[0].toFixed(2) + " " + p2[1].toFixed(2) +
      " L " + p3[0].toFixed(2) + " " + p3[1].toFixed(2) +
      " A " + rIn + " " + rIn + " 0 " + large + " 0 " + p4[0].toFixed(2) + " " + p4[1].toFixed(2) + " Z";
  }

  function injectStyles() {
    if (document.getElementById("psyEngineStyles")) return;
    const st = document.createElement("style");
    st.id = "psyEngineStyles";
    st.textContent = [
      ":root{color-scheme:dark;--bg:#080b09;--panel:#101713;--panel2:#151f19;--line:#31583e;--text:#eef6f1;--muted:#9da9bb;--accent:#83e9a5;--warn:#f5c57a;--soft:#7cc8f8}",
      "*{box-sizing:border-box}",
      "body{margin:0;background:var(--bg);color:var(--text);font:15.5px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;padding:20px 14px 64px}",
      "main{max-width:980px;margin:auto}",
      "header.kicker{font-size:11px;letter-spacing:.15em;color:var(--accent);font-weight:700;text-transform:uppercase}",
      "nav.topnav{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 20px}",
      "nav.topnav a{padding:8px 13px;border:1px solid var(--line);border-radius:10px;text-decoration:none;color:var(--text);background:var(--panel2);font-size:13.5px}",
      "nav.topnav a:hover{border-color:var(--accent)}",
      "h1{font-size:clamp(26px,5vw,39px);line-height:1.12;letter-spacing:-.03em;margin:10px 0 8px}",
      "h2{font-size:clamp(19px,3vw,24px);margin:18px 0 10px}",
      "h3{font-size:16.5px;margin:12px 0 6px}",
      "p{color:var(--muted);margin:0 0 12px}",
      ".panel{border:1px solid var(--line);border-radius:16px;background:var(--panel);padding:20px;margin:14px 0}",
      ".notice{border-left:3px solid var(--accent);background:var(--panel2);padding:12px 14px;border-radius:0 12px 12px 0;font-size:14px;color:#d6e5dc;margin:12px 0}",
      ".row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}",
      "button,label.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:9px 14px;border-radius:11px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}",
      "button.primary{background:#204b30;border-color:var(--accent);color:#fff}",
      "button.danger{border-color:#7c3a3a;color:#ffb4b4}",
      "button:hover,label.btn:hover{border-color:var(--accent)}",
      "button:disabled{opacity:.48;cursor:default}",
      "button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--accent);outline-offset:3px}",
      ".progress{height:8px;border-radius:999px;background:#1a2820;overflow:hidden;margin:10px 0 16px}",
      ".progress>i{display:block;height:100%;background:var(--accent);width:0;transition:width .2s}",
      ".q-meta{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--muted);flex-wrap:wrap}",
      ".q-text{font-size:clamp(18px,3vw,22px);line-height:1.38;color:var(--text);margin:12px 0 16px;min-height:58px}",
      ".choices{display:grid;gap:8px;margin-bottom:14px}",
      ".choice{text-align:left;justify-content:flex-start;padding:12px 14px;background:var(--panel2);border:1px solid var(--line);border-radius:12px}",
      ".choice[aria-pressed=true]{background:#1e442c;border-color:var(--accent);color:#fff}",
      ".choice.unk{border-style:dashed;color:var(--muted)}",
      ".timer-pill{display:inline-flex;align-items:center;gap:8px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--accent);font:700 13px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace}",".timer-pill.paused{border-color:var(--warn);color:var(--warn)}",".timer-pill button{min-height:26px;padding:2px 9px;font-size:11.5px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid var(--line);color:var(--text)}",".kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:12px 0}",
      ".kpi{background:var(--panel2);border:1px solid var(--line);border-radius:13px;padding:12px 14px}",
      ".kpi .lbl{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}",
      ".kpi .val{font-size:23px;font-weight:800;color:#fff;margin-top:2px}",
      ".kpi .sub{font-size:12.5px;color:#cfe2d6;margin-top:2px}",
      ".formula-box{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--panel2);font-size:clamp(14.5px,3vw,18px);font-weight:750;text-align:center;color:#fff;margin:12px 0}",
      ".charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px;margin:14px 0}",
      ".chart-box{background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:14px;text-align:center}",
      ".chart-box svg{width:100%;height:auto;max-width:400px}",
      ".legend{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:10px;text-align:left}",
      ".legend-item{display:flex;align-items:center;gap:7px;font-size:12px;color:#dcebe2;background:#0d1410;border:1px solid #263f2e;border-radius:9px;padding:6px 8px}",
      ".legend-dot{width:10px;height:10px;border-radius:50%;flex:0 0 10px}",
      ".bars{display:grid;gap:10px;margin:14px 0}",
      ".bar-item{background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px 14px}",
      ".bar-head{display:flex;justify-content:space-between;gap:8px;font-size:14.5px;font-weight:700;flex-wrap:wrap}",
      ".bar-track{height:8px;border-radius:999px;background:#1c2b22;margin:7px 0 6px;overflow:hidden}",
      ".bar-fill{height:100%;border-radius:999px}",
      ".bar-desc{font-size:13px;color:var(--muted);line-height:1.48}",
      ".grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px;margin-top:10px}",
      ".mini-card{background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px 14px}",
      ".mini-card ul{margin:6px 0 0;padding-left:18px;color:#d6e5dc;font-size:13.5px}",
      ".mini-card li{margin:4px 0}",
      ".field{display:grid;gap:5px;margin:8px 0}",
      ".field label{font-size:13px;color:#dcebe2;font-weight:600}",
      "input[type=text],textarea{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:#0d1410;color:var(--text);font:inherit;font-size:14px}",
      "textarea{min-height:66px;resize:vertical}",
      ".hist-list{display:grid;gap:8px;margin-top:10px}",
      ".hist-item{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;background:var(--panel2);border:1px solid var(--line);border-radius:10px;font-size:13.5px}",
      "footer{margin:28px 0 8px;padding-top:14px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted);line-height:1.6}",
      "footer a{color:var(--accent)}",
      "@media print{body{background:#fff;color:#111;padding:0}nav.topnav,.no-print{display:none!important}.panel,.bar-item,.chart-box,.mini-card,.formula-box,.kpi{background:#fff;color:#111;border-color:#999}p,.bar-desc,.mini-card li,.kpi .lbl,.kpi .sub{color:#333}}"
    ].join("");
    document.head.appendChild(st);
  }

  function mount(cfg) {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-psy-native-timer", "true");
    injectStyles();

    const mountEl = document.getElementById("app") || document.body;
    const choices = cfg.choices || DEFAULT_CHOICES;
    const histKey = cfg.histKey;
    const draftKey = cfg.draftKey;
    const exKey = cfg.exerciseKey || (histKey + "_ex");
    const schema = cfg.schema || ("psy-" + cfg.slug + "-v1");
    const items = cfg.items;
    const scalesMeta = cfg.scales;

    mountEl.innerHTML =
      '<main>' +
      '<header class="kicker">PSY-TOOLS / ' + esc(cfg.kicker || cfg.slug.toUpperCase()) + '</header>' +
      '<nav class="topnav" aria-label="Навигация">' +
        '<a href="../../">← Главная PSY-TOOLS</a>' +
        '<a href="../">Каталог методик (50+)</a>' +
        '<a href="../profile-hub.html">Кабинет самонаблюдения</a>' +
        '<a href="../../wheel/hub.html">Колёса баланса</a>' +
      '</nav>' +
      '<h1>' + esc(cfg.title) + '</h1>' +
      '<p>' + esc(cfg.lead) + '</p>' +
      '<section id="intro" class="panel">' +
        '<h2 style="margin-top:0">О методике</h2>' +
        '<p>' + esc(cfg.about) + '</p>' +
        '<div class="notice"><strong>Принцип «Остатка» (UNKNOWN ≠ ABSENT):</strong> если утверждение не относится к вашему опыту или зависит от контекста, выберите «? Остаток». Пункт честно исключается из расчёта, а не обнуляется. Все данные хранятся только локально в вашем браузере.</div>' +
        '<div id="resumeBox" class="notice" hidden><strong>Найден черновик.</strong> Можно продолжить с сохранённого вопроса.' +
          '<div class="row" style="margin-top:8px"><button id="resumeBtn" class="primary" type="button">Продолжить черновик</button><button id="discardBtn" type="button">Начать заново</button></div>' +
        '</div>' +
        '<div class="row" style="margin-top:14px">' +
          '<button id="startBtn" class="primary" type="button">Начать тест (' + items.length + ' пунктов)</button>' +
          '<button id="openLastBtn" type="button" hidden>Открыть последний результат</button>' +
          '<label class="btn" for="impJsonIntro">Импорт JSON</label>' +
          '<input id="impJsonIntro" type="file" accept=".json,application/json" hidden>' +
        '</div>' +
      '</section>' +
      '<section id="quiz" class="panel" hidden aria-live="polite">' +
        '<div class="q-meta"><span id="qCounter"></span><span id="quizTimerPill" class="timer-pill" role="timer" aria-label="Секундомер прохождения теста"><span id="qTimerClock">⏱ 00:00</span><button id="qTimerPause" type="button">Пауза</button></span><span id="qAnswered"></span></div>' +
        '<div class="progress"><i id="qBar"></i></div>' +
        '<div id="qText" class="q-text" tabindex="-1"></div>' +
        '<div id="choices" class="choices"></div>' +
        '<div class="row" style="justify-content:space-between"><button id="prevBtn" type="button">← Назад</button><button id="nextBtn" class="primary" type="button" disabled>Далее →</button></div>' +
        '<p style="font-size:12.5px;margin:10px 0 0">Клавиши: <strong>1–5</strong> — ответ, <strong>0</strong> — Остаток, <strong>← / →</strong> — навигация.</p>' +
      '</section>' +
      '<section id="result" class="panel" hidden>' +
        '<h2 style="margin-top:0">Ваш профиль в процентах</h2>' +
        '<p id="resSummary"></p>' +
        '<div id="kpiGrid" class="kpi-grid"></div>' +
        '<div id="formulaBox" class="formula-box"></div>' +
        '<div id="deltaBox" class="notice" hidden></div>' +
        '<div class="charts">' +
          '<div class="chart-box"><h3 style="margin-top:0">Структура профиля (100%)</h3><svg id="pieSvg" viewBox="0 0 380 380" role="img" aria-label="Круговая диаграмма профиля в процентах"></svg><div id="pieLegend" class="legend"></div></div>' +
          '<div class="chart-box"><h3 style="margin-top:0">Радар выраженности шкал (0–100%)</h3><svg id="radarSvg" viewBox="0 0 380 380" role="img" aria-label="Радар выраженности шкал"></svg></div>' +
        '</div>' +
        '<h3>Подробный разбор шкал</h3>' +
        '<div id="scalesBars" class="bars"></div>' +
        '<div id="recsGrid" class="grid2"></div>' +
        '<div class="mini-card no-print" style="margin-top:16px">' +
          '<h3 style="margin-top:0;color:var(--accent)">' + esc(cfg.exerciseTitle || "Практическая заметка и личный шаг (локально)") + '</h3>' +
          '<p style="font-size:13.5px;margin-bottom:8px">' + esc(cfg.exerciseHint || "Зафиксируйте один наблюдаемый вывод и маленький конкретный шаг на ближайшую неделю — он попадёт в экспорт PNG/PDF.") + '</p>' +
          '<div class="field"><label for="exInput1">' + esc(cfg.exerciseField1 || "Наблюдение / ключевая ситуация") + '</label><input id="exInput1" type="text" placeholder="' + esc(cfg.exercisePlaceholder1 || "Опишите конкретный эпизод из жизни или работы...") + '"></div>' +
          '<div class="field"><label for="exInput2">' + esc(cfg.exerciseField2 || "Мой маленький рабочий шаг") + '</label><textarea id="exInput2" placeholder="' + esc(cfg.exercisePlaceholder2 || "Что конкретно я попробую в ближайшие 7 дней?") + '"></textarea></div>' +
          '<div class="row"><button id="saveExBtn" class="primary" type="button">Сохранить заметку</button><button id="clearExBtn" class="danger" type="button">Очистить заметки</button></div>' +
          '<div id="exList" class="hist-list"></div>' +
        '</div>' +
        '<div class="row no-print" style="margin-top:16px">' +
          '<button id="expPngBtn" class="primary" type="button">Скачать PNG</button>' +
          '<button id="expPdfBtn" class="primary" type="button">Скачать PDF</button>' +
          '<button id="expJsonBtn" type="button">Экспорт JSON</button>' +
          '<button id="expCsvBtn" type="button">Экспорт CSV</button>' +
          '<label class="btn" for="impJsonRes">Импорт JSON</label>' +
          '<input id="impJsonRes" type="file" accept=".json,application/json" hidden>' +
          '<button id="printBtn" type="button">Печать</button>' +
          '<button id="editBtn" type="button">Изменить ответы</button>' +
          '<button id="retakeBtn" type="button">Пройти заново</button>' +
        '</div>' +
        '<h3 class="no-print" style="margin-top:20px">Локальная история прохождений</h3>' +
        '<div id="histList" class="hist-list no-print"></div>' +
        '<div class="row no-print" style="margin-top:10px"><button id="clearHistBtn" class="danger" type="button">Очистить историю</button></div>' +
      '</section>' +
      '<footer><strong>Методическая рамка:</strong> ' + esc(cfg.footerNote || "инструмент самонаблюдения; не является клиническим или медицинским диагнозом.") + ' Модель ≠ Реальность: <code>Reality = Model + Residual</code>, <code>UNKNOWN != ABSENT</code>. Другой — реален. <a href="../profile-hub.html">Открыть кабинет самонаблюдения</a>.</footer>' +
      '</main>';

    const $ = function (id) { return document.getElementById(id); };
    let answers = new Array(items.length).fill(null);
    let idx = 0;
    let lastResult = null;
    let swAccMs = 0;
    let swStartAt = null;
    let swRunning = false;
    let swPaused = false;
    let swTickId = null;

    function swElapsedMs() {
      return swRunning && swStartAt !== null ? swAccMs + Math.max(0, Date.now() - swStartAt) : swAccMs;
    }
    function swRender() {
      const clockEl = $("qTimerClock");
      const pillEl = $("quizTimerPill");
      const pauseBtn = $("qTimerPause");
      if (clockEl) clockEl.textContent = "⏱ " + formatClock(swElapsedMs());
      if (pillEl) pillEl.classList.toggle("paused", swPaused);
      if (pauseBtn) pauseBtn.textContent = swPaused ? "Продолжить" : "Пауза";
    }
    function swStart(initialMs) {
      if (swTickId) { clearInterval(swTickId); swTickId = null; }
      swAccMs = Math.max(0, Number(initialMs) || 0);
      swStartAt = Date.now();
      swRunning = true;
      swPaused = false;
      swTickId = setInterval(swRender, 250);
      swRender();
    }
    function swPause() {
      if (!swRunning) return;
      swAccMs = swElapsedMs();
      swStartAt = null;
      swRunning = false;
      swPaused = true;
      if (swTickId) { clearInterval(swTickId); swTickId = null; }
      swRender();
    }
    function swResume() {
      if (swRunning) return;
      swStartAt = Date.now();
      swRunning = true;
      swPaused = false;
      if (swTickId) clearInterval(swTickId);
      swTickId = setInterval(swRender, 250);
      swRender();
    }
    function swStop() {
      const total = swElapsedMs();
      swAccMs = total;
      swStartAt = null;
      swRunning = false;
      swPaused = false;
      if (swTickId) { clearInterval(swTickId); swTickId = null; }
      swRender();
      return total;
    }

    function readHist() {
      try { const a = JSON.parse(localStorage.getItem(histKey) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    }
    function saveHist(res) {
      const h = readHist(); h.unshift(res);
      try { localStorage.setItem(histKey, JSON.stringify(h.slice(0, 30))); } catch (e) {}
    }
    function readEx() {
      try { const a = JSON.parse(localStorage.getItem(exKey) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    }
    function saveEx(arr) {
      try { localStorage.setItem(exKey, JSON.stringify(arr.slice(0, 20))); } catch (e) {}
    }
    function saveDraft() {
      try { localStorage.setItem(draftKey, JSON.stringify({ idx: idx, answers: answers, elapsedMs: swElapsedMs() })); } catch (e) {}
    }
    function clearDraft() {
      try { localStorage.removeItem(draftKey); } catch (e) {}
    }
    function showSection(name) {
      ["intro", "quiz", "result"].forEach(function (s) { $(s).hidden = s !== name; });
    }

    function renderEx() {
      const list = readEx();
      const box = $("exList");
      if (!list.length) {
        box.innerHTML = '<p style="font-size:13px;margin:6px 0 0">Сохранённых заметок пока нет.</p>';
        return;
      }
      box.innerHTML = list.map(function (it, i) {
        return '<div class="hist-item"><div style="flex:1;min-width:220px">' +
          '<div style="font-size:12px;color:var(--accent)">' + new Date(it.date).toLocaleDateString("ru-RU") + '</div>' +
          '<div><strong>' + esc(it.f1) + '</strong></div>' +
          '<div style="color:#d6e5dc">' + esc(it.f2) + '</div>' +
          '</div><button type="button" data-del-ex="' + i + '" style="min-height:32px;padding:4px 10px;font-size:12px">Удалить</button></div>';
      }).join("");
      box.querySelectorAll("button[data-del-ex]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          saveEx(readEx().filter(function (_, i) { return i !== Number(btn.getAttribute("data-del-ex")); }));
          renderEx();
        });
      });
    }

    function renderQuestion() {
      const it = items[idx];
      const done = answers.filter(function (v) { return v !== null; }).length;
      $("qCounter").textContent = "Утверждение " + (idx + 1) + " из " + items.length;
      $("qAnswered").textContent = "Отвечено: " + done + " / " + items.length;
      $("qBar").style.width = Math.round((done / items.length) * 100) + "%";
      $("qText").textContent = it.text;
      const box = $("choices");
      box.replaceChildren();
      choices.forEach(function (ch) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice" + (ch.unk ? " unk" : "");
        btn.textContent = ch.label;
        btn.setAttribute("aria-pressed", String(answers[idx] === ch.v));
        btn.addEventListener("click", function () {
          answers[idx] = ch.v;
          saveDraft();
          if (idx < items.length - 1) { idx++; renderQuestion(); $("qText").focus(); }
          else finishQuiz();
        });
        box.appendChild(btn);
      });
      $("prevBtn").disabled = idx === 0;
      $("nextBtn").disabled = answers[idx] === null;
      $("nextBtn").textContent = idx === items.length - 1 ? "Показать профиль →" : "Далее →";
    }

    function renderPieSvg(res) {
      const svg = $("pieSvg");
      const cx = 190, cy = 190, rOut = 148, rIn = 68;
      const sum = res.scales.reduce(function (a, s) { return a + s.share; }, 0);
      const parts = ['<rect width="380" height="380" rx="16" fill="#0d1410"/>'];
      if (sum <= 0) {
        parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rOut + '" fill="#1b2a22"/><circle cx="' + cx + '" cy="' + cy + '" r="' + rIn + '" fill="#0d1410"/>');
      } else {
        let cursor = 0;
        res.scales.forEach(function (sc) {
          if (sc.share <= 0) return;
          const sweep = (sc.share / sum) * 360;
          parts.push('<path d="' + donutArc(cx, cy, rOut, rIn, cursor, cursor + sweep) + '" fill="' + sc.color + '" stroke="#0d1410" stroke-width="2"/>');
          if (sc.share >= 7) {
            const lp = polar(cx, cy, (rOut + rIn) / 2, cursor + sweep / 2);
            parts.push('<text x="' + lp[0].toFixed(1) + '" y="' + lp[1].toFixed(1) + '" text-anchor="middle" dominant-baseline="central" fill="#0b110e" font-weight="800" font-size="13" font-family="system-ui,sans-serif">' + sc.share.toFixed(1) + '%</text>');
          }
          cursor += sweep;
        });
        parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (rIn - 2) + '" fill="#0d1410"/>');
        parts.push('<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" fill="#eef6f1" font-size="22" font-weight="800" font-family="system-ui,sans-serif">' + (res.overallPct === null ? "Ост." : res.overallPct + "%") + '</text>');
        parts.push('<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" fill="#9da9bb" font-size="10.5" font-family="system-ui,sans-serif">' + esc(cfg.centerLabel || "ИНДЕКС") + '</text>');
      }
      svg.innerHTML = parts.join("");
      $("pieLegend").innerHTML = res.scales.map(function (sc) {
        return '<div class="legend-item"><span class="legend-dot" style="background:' + sc.color + '"></span><span><strong>' + esc(sc.short) + '</strong>: ' + sc.share.toFixed(1) + '%</span></div>';
      }).join("");
    }

    function renderRadarSvg(res) {
      const svg = $("radarSvg");
      const cx = 190, cy = 190, R = 114;
      const n = res.scales.length;
      const parts = ['<rect width="380" height="380" rx="16" fill="#0d1410"/>'];
      for (let ring = 1; ring <= 4; ring++) {
        const rr = (R * ring) / 4;
        const pts = res.scales.map(function (_, i) {
          const p = polar(cx, cy, rr, (360 / n) * i);
          return p[0].toFixed(1) + "," + p[1].toFixed(1);
        }).join(" ");
        parts.push('<polygon points="' + pts + '" fill="none" stroke="#2a4635" stroke-width="1"/>');
      }
      res.scales.forEach(function (sc, i) {
        const deg = (360 / n) * i;
        const ep = polar(cx, cy, R, deg);
        parts.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + ep[0].toFixed(1) + '" y2="' + ep[1].toFixed(1) + '" stroke="#2a4635" stroke-width="1"/>');
        const tp = polar(cx, cy, R + 30, deg);
        const anc = Math.abs(tp[0] - cx) < 16 ? "middle" : (tp[0] > cx ? "start" : "end");
        const cxLabel = Math.max(10, Math.min(370, tp[0]));
        parts.push('<text x="' + cxLabel.toFixed(1) + '" y="' + (tp[1] - 3).toFixed(1) + '" text-anchor="' + anc + '" fill="' + sc.color + '" font-size="11" font-weight="700" font-family="system-ui,sans-serif">' + esc(sc.short) + '</text>');
        parts.push('<text x="' + cxLabel.toFixed(1) + '" y="' + (tp[1] + 10).toFixed(1) + '" text-anchor="' + anc + '" fill="#dcebe2" font-size="11" font-weight="700" font-family="system-ui,sans-serif">' + (sc.intensity === null ? "Ост." : sc.intensity + "%") + '</text>');
      });
      const polyPts = res.scales.map(function (sc, i) {
        const p = polar(cx, cy, (R * (sc.intensity || 0)) / 100, (360 / n) * i);
        return p[0].toFixed(1) + "," + p[1].toFixed(1);
      }).join(" ");
      parts.push('<polygon points="' + polyPts + '" fill="rgba(131,233,165,.22)" stroke="#83e9a5" stroke-width="2.5" stroke-linejoin="round"/>');
      res.scales.forEach(function (sc, i) {
        if (sc.intensity === null) return;
        const p = polar(cx, cy, (R * sc.intensity) / 100, (360 / n) * i);
        parts.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + sc.color + '" stroke="#0d1410" stroke-width="1.5"/>');
      });
      svg.innerHTML = parts.join("");
    }

    function renderHistory() {
      const hist = readHist();
      const rootEl = $("histList");
      if (!hist.length) { rootEl.innerHTML = '<p style="font-size:13.5px">История пока пуста.</p>'; return; }
      rootEl.innerHTML = hist.slice(0, 10).map(function (h, i) {
        return '<div class="hist-item"><span><strong>' + new Date(h.date).toLocaleString("ru-RU") +
          '</strong> · Индекс: ' + (h.overallPct === null ? "Ост." : h.overallPct + "%") + ' · ' + esc(h.top) + (typeof h.durationMs === 'number' ? ' · ⏱ ' + esc(h.durationClock || formatClock(h.durationMs)) : '') + '</span>' +
          '<button type="button" data-open="' + i + '" style="min-height:32px;padding:4px 10px;font-size:12.5px">Открыть</button></div>';
      }).join("");
      rootEl.querySelectorAll("button[data-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const item = hist[Number(btn.getAttribute("data-open"))];
          if (item) renderResult(item, true);
        });
      });
    }

    function renderResult(res, skipSave) {
      lastResult = res;
      if (!skipSave) saveHist(res);
      showSection("result");

      const ranked = res.scales.slice().sort(function (a, b) {
        return (b.intensity === null ? -1 : b.intensity) - (a.intensity === null ? -1 : a.intensity) || b.share - a.share;
      });
      $("resSummary").textContent = res.band + ". " + res.bandNote +
        (res.unkCount ? " В Остатке (не оценивались): " + res.unkCount + " из " + items.length + "." : "");

      $("kpiGrid").innerHTML =
        '<div class="kpi"><div class="lbl">' + esc(cfg.overallLabel || "Общий индекс") + '</div><div class="val" style="color:var(--accent)">' + (res.overallPct === null ? "Остаток" : res.overallPct + "%") + '</div><div class="sub">' + esc(res.band) + '</div></div>' +
        '<div class="kpi"><div class="lbl">Ведущая ось</div><div class="val" style="font-size:18px;color:' + ranked[0].color + '">' + esc(ranked[0].short) + '</div><div class="sub">Доля: ' + ranked[0].share.toFixed(1) + '%</div></div>' +
        '<div class="kpi"><div class="lbl">Точка внимания</div><div class="val" style="font-size:18px;color:var(--soft)">' + esc(ranked[ranked.length - 1].short) + '</div><div class="sub">Выраженность: ' + (ranked[ranked.length - 1].intensity === null ? "Остаток" : ranked[ranked.length - 1].intensity + "%") + '</div></div>' +
        (typeof res.durationMs === "number" ? ('<div class="kpi"><div class="lbl">Время прохождения</div><div class="val" style="color:var(--accent)">⏱ ' + esc(res.durationClock || formatClock(res.durationMs)) + '</div><div class="sub">' + esc(res.durationHuman || formatHuman(res.durationMs)) + (res.paceText ? " · " + esc(res.paceText) : "") + '</div></div>') : "");

      $("formulaBox").textContent = "Доли профиля: " + ranked.map(function (s) { return s.short + " " + s.share.toFixed(1) + "%"; }).join(" · ");

      const hist = readHist();
      const prev = hist.find(function (h) { return h.date !== res.date; });
      if (prev && prev.overallPct !== null && res.overallPct !== null) {
        const diff = res.overallPct - prev.overallPct;
        $("deltaBox").hidden = false;
        $("deltaBox").innerHTML = "<strong>Динамика с " + new Date(prev.date).toLocaleDateString("ru-RU") + ":</strong> " +
          (diff >= 0 ? "+" : "") + diff + "% (было " + prev.overallPct + "%, стало " + res.overallPct + "%).";
      } else {
        $("deltaBox").hidden = true;
      }

      renderPieSvg(res);
      renderRadarSvg(res);

      $("scalesBars").innerHTML = ranked.map(function (sc) {
        const meta = scalesMeta.find(function (m) { return m.id === sc.id; });
        const intTxt = sc.intensity === null ? "Остаток" : ("выраженность " + sc.intensity + "%");
        return '<div class="bar-item"><div class="bar-head"><span style="color:' + sc.color + '">' + esc(sc.name) + '</span>' +
          '<span>Доля: <strong>' + sc.share.toFixed(1) + '%</strong> · <span style="color:var(--muted);font-weight:500">' + esc(intTxt) + '</span></span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + Math.min(100, sc.intensity || 0) + '%;background:' + sc.color + '"></div></div>' +
          '<div class="bar-desc">' + esc(meta.desc) + '</div></div>';
      }).join("");

      const topMeta = scalesMeta.find(function (m) { return m.id === ranked[0].id; });
      const secondMeta = scalesMeta.find(function (m) { return m.id === ranked[1].id; });
      const lowMeta = scalesMeta.find(function (m) { return m.id === ranked[ranked.length - 1].id; });
      $("recsGrid").innerHTML =
        '<div class="mini-card"><h3 style="margin-top:0;color:var(--accent)">На что опереться (ведущие оси)</h3><ul>' +
        '<li><strong>' + esc(topMeta.name) + ':</strong> ' + esc(topMeta.tip) + '</li>' +
        '<li><strong>' + esc(secondMeta.name) + ':</strong> ' + esc(secondMeta.tip) + '</li></ul></div>' +
        '<div class="mini-card"><h3 style="margin-top:0;color:var(--warn)">Зона развития и баланса</h3><ul>' +
        '<li><strong>' + esc(lowMeta.name) + ':</strong> ' + esc(lowMeta.tip) + '</li>' +
        '<li>Сверяйте профиль с реальным контекстом: цифры показывают текущую модель, а не фиксированный ярлык.</li></ul></div>';

      renderEx();
      renderHistory();
    }

    function finishQuiz() {
      const durationMs = swStop();
      clearDraft();
      const res = computeResult(cfg, answers);
      res.durationMs = durationMs;
      res.durationClock = formatClock(durationMs);
      res.durationHuman = formatHuman(durationMs);
      res.paceText = formatPace(durationMs, items.length);
      renderResult(res, false);
    }

    function exportVisual(mode) {
      if (!lastResult || !root.PsyExport) return;
      const exNotes = readEx().slice(0, 2).map(function (x) { return "Заметка: " + x.f1 + " -> " + x.f2; });
      const exportCfg = {
        filename: cfg.slug + "-" + new Date().toISOString().slice(0, 10),
        title: cfg.title,
        subtitle: (cfg.overallLabel || "Индекс") + ": " + (lastResult.overallPct === null ? "Остаток" : lastResult.overallPct + "%") + " · Ведущая ось: " + lastResult.top + " (" + lastResult.topShare.toFixed(1) + "%)",
        charts: [
          { el: "#pieSvg", caption: "Круговая диаграмма долей (100%)" },
          { el: "#radarSvg", caption: "Радар выраженности шкал (0–100%)" }
        ],
        metrics: lastResult.scales.map(function (s) {
          return {
            label: s.name,
            value: s.share.toFixed(1) + "% · выр. " + (s.intensity === null ? "Остаток" : s.intensity + "%"),
            pct: Math.round(s.intensity || 0)
          };
        }),
        notes: [
          $("formulaBox").textContent,
          typeof lastResult.durationMs === "number" ? ("Время прохождения теста: " + (lastResult.durationClock || formatClock(lastResult.durationMs)) + " (" + (lastResult.durationHuman || formatHuman(lastResult.durationMs)) + (lastResult.paceText ? ", " + lastResult.paceText : "") + ").") : "",
          lastResult.unkCount ? ("Остаток (UNKNOWN != ABSENT): " + lastResult.unkCount + " из " + items.length + " пунктов.") : ("Все " + items.length + " пунктов оценены.")
        ].filter(Boolean).concat(exNotes),
        disclaimer: "PSY-TOOLS · Самонаблюдение. Не является клиническим диагнозом; Reality = Model + Residual."
      };
      return mode === "pdf" ? root.PsyExport.exportPdf(exportCfg) : root.PsyExport.exportPng(exportCfg);
    }

    function downloadFile(blob, name) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function handleJsonImport(file) {
      if (!file) return;
      const r = new FileReader();
      r.onload = function () {
        try {
          const obj = JSON.parse(String(r.result));
          const payload = obj && obj.schema === schema ? obj.result : obj;
          if (!payload || !Array.isArray(payload.scales) || payload.scales.length !== scalesMeta.length) throw new Error("Неверная схема JSON");
          if (Array.isArray(payload.answers) && payload.answers.length === items.length) answers = payload.answers.slice();
          renderResult(payload, false);
        } catch (e) { alert("Ошибка импорта JSON: " + (e && e.message ? e.message : e)); }
      };
      r.readAsText(file);
    }

    try {
      const d = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (d && Array.isArray(d.answers) && d.answers.length === items.length && d.answers.some(function (v) { return v !== null; })) {
        $("resumeBox").hidden = false;
        $("resumeBtn").addEventListener("click", function () {
          answers = d.answers.slice();
          idx = Math.max(0, Math.min(items.length - 1, Number(d.idx) || 0));
          showSection("quiz"); swStart(Number(d.elapsedMs) || 0); renderQuestion();
        });
        $("discardBtn").addEventListener("click", function () { clearDraft(); $("resumeBox").hidden = true; });
      }
    } catch (e) {}

    const hist = readHist();
    if (hist.length) {
      $("openLastBtn").hidden = false;
      $("openLastBtn").addEventListener("click", function () { renderResult(hist[0], true); });
    }

    $("startBtn").addEventListener("click", function () { answers = new Array(items.length).fill(null); idx = 0; showSection("quiz"); swStart(0); renderQuestion(); $("qText").focus(); });
    $("qTimerPause").addEventListener("click", function () { if (swRunning) swPause(); else swResume(); });
    $("prevBtn").addEventListener("click", function () { if (idx > 0) { idx--; renderQuestion(); $("qText").focus(); } });
    $("nextBtn").addEventListener("click", function () { if (answers[idx] === null) return; if (idx === items.length - 1) finishQuiz(); else { idx++; renderQuestion(); $("qText").focus(); } });
    $("editBtn").addEventListener("click", function () { idx = 0; showSection("quiz"); swResume(); renderQuestion(); });
    $("retakeBtn").addEventListener("click", function () { answers = new Array(items.length).fill(null); idx = 0; showSection("quiz"); swStart(0); renderQuestion(); });
    $("expPngBtn").addEventListener("click", function () { exportVisual("png"); });
    $("expPdfBtn").addEventListener("click", function () { exportVisual("pdf"); });
    $("printBtn").addEventListener("click", function () { window.print(); });
    $("expJsonBtn").addEventListener("click", function () {
      if (!lastResult) return;
      downloadFile(new Blob([JSON.stringify({ schema: schema, exportedAt: new Date().toISOString(), result: lastResult, notes: readEx() }, null, 2)], { type: "application/json" }), cfg.slug + "-" + new Date().toISOString().slice(0, 10) + ".json");
    });
    $("expCsvBtn").addEventListener("click", function () {
      if (!lastResult) return;
      const rows = [["Шкала", "Доля_%", "Выраженность_%", "Остаток"]];
      lastResult.scales.forEach(function (s) { rows.push([s.name, s.share.toFixed(1), s.intensity === null ? "UNKNOWN" : s.intensity, s.unk]); });
      if (typeof lastResult.durationMs === "number") rows.push(["Время прохождения", lastResult.durationClock || formatClock(lastResult.durationMs), lastResult.durationHuman || formatHuman(lastResult.durationMs), lastResult.paceText || ""]);
      downloadFile(new Blob(["\uFEFF" + rows.map(function (r) { return r.join(";"); }).join("\n")], { type: "text/csv;charset=utf-8" }), cfg.slug + "-" + new Date().toISOString().slice(0, 10) + ".csv");
    });
    $("impJsonIntro").addEventListener("change", function (e) { handleJsonImport(e.target.files && e.target.files[0]); e.target.value = ""; });
    $("impJsonRes").addEventListener("change", function (e) { handleJsonImport(e.target.files && e.target.files[0]); e.target.value = ""; });
    $("saveExBtn").addEventListener("click", function () {
      const f1 = $("exInput1").value.trim();
      const f2 = $("exInput2").value.trim();
      if (!f1 || !f2) return;
      const arr = readEx();
      arr.unshift({ date: new Date().toISOString(), f1: f1, f2: f2 });
      saveEx(arr);
      $("exInput1").value = ""; $("exInput2").value = "";
      renderEx();
    });
    $("clearExBtn").addEventListener("click", function () {
      if (!confirm("Очистить сохранённые заметки?")) return;
      saveEx([]); renderEx();
    });
    $("clearHistBtn").addEventListener("click", function () {
      if (!confirm("Удалить локальную историю методики?")) return;
      try { localStorage.removeItem(histKey); } catch (e) {}
      renderHistory();
    });

    document.addEventListener("keydown", function (e) {
      if ($("quiz").hidden) return;
      if (["1", "2", "3", "4", "5", "0"].indexOf(e.key) !== -1) {
        answers[idx] = Number(e.key); saveDraft();
        if (idx < items.length - 1) { idx++; renderQuestion(); } else finishQuiz();
      } else if (e.key === "ArrowLeft" && idx > 0) { idx--; renderQuestion(); }
      else if (e.key === "ArrowRight" && answers[idx] !== null) { if (idx === items.length - 1) finishQuiz(); else { idx++; renderQuestion(); } }
    });
  }

  const api = {
    mount: mount,
    computeResult: computeResult,
    roundShares100: roundShares100,
    DEFAULT_CHOICES: DEFAULT_CHOICES
  };

  root.PsyEngine = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
