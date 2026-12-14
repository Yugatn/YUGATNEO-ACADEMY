/* ==========================================================================
   YUGATNEO-ACADEMY · Психогеометрия Сьюзен Деллингер
   shapes-score.js — расчёт профиля и интерпретация (v2)
   Требует shapes-data.js (window.DellingerData / require).
   ========================================================================== */
(function (root) {
  "use strict";

  const D = root.DellingerData || (typeof require === "function" ? require("./shapes-data.js") : null);
  if (!D) throw new Error("DellingerData не загружен");
  const SHAPES = D.SHAPES, ITEMS = D.ITEMS, PRESENT_ORDER = D.PRESENT_ORDER;

  function clamp(n, lo, hi) {
    const v = Number(n);
    if (v !== v || v === Infinity || v === -Infinity) return lo;
    return Math.max(lo, Math.min(hi, v));
  }
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function median(a) {
    if (!a.length) return null;
    const b = a.slice().sort(function (x, y) { return x - y; });
    const m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  }
  function std(a) {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / a.length);
  }

  /** Доли в %, округлённые до 0.1 так, чтобы сумма была ровно 100.0 */
  function roundShares100(weights) {
    const sum = weights.reduce(function (a, b) { return a + b; }, 0);
    if (!sum) return weights.map(function () { return 0; });
    const exact = weights.map(function (w) { return (w / sum) * 1000; });
    const fl = exact.map(Math.floor);
    const rem = 1000 - fl.reduce(function (a, b) { return a + b; }, 0);
    exact.map(function (e, i) { return { i: i, frac: e - fl[i] }; })
      .sort(function (a, b) { return b.frac - a.frac || a.i - b.i; })
      .slice(0, Math.max(0, rem))
      .forEach(function (o) { fl[o.i] += 1; });
    /* держим десятые как целые, чтобы сумма всегда была ровно 100.0 */
    return fl.map(function (x) { return Math.round(x) / 10; });
  }

  function intensityLabel(v) {
    if (v >= 80) return "ярко выражена";
    if (v >= 62) return "выражена";
    if (v >= 42) return "умеренно";
    if (v >= 25) return "слабо";
    return "почти не проявлена";
  }

  function confLabel(c) {
    return c === "high" ? "высокая" : c === "medium" ? "средняя" : "низкая";
  }

  /**
   * @param {string[]} order  порядок 5 фигур (#1 … #5)
   * @param {"quick"|"full"} mode
   * @param {Array<number|null>} answers  ответы в ИСХОДНОМ порядке ITEMS (1..5, 0 = Остаток)
   * @param {{totalMs:number,stage1Ms:number,stage2Ms:number,pauses:number,clickCount:number}} timing
   */
  function normalizeOrder(order) {
    const ids = SHAPES.map(function (s) { return s.id; });
    const clean = [];
    if (Array.isArray(order)) {
      order.forEach(function (id) { if (ids.indexOf(id) !== -1 && clean.indexOf(id) === -1) clean.push(id); });
    }
    ids.forEach(function (id) { if (clean.indexOf(id) === -1) clean.push(id); });
    return clean;
  }

  function computeDellingerResult(orderIn, modeIn, answers, timingIn) {
    const order = normalizeOrder(orderIn);
    const mode = modeIn === "full" ? "full" : "quick";
    const t = timingIn || {};
    const rankMap = {};
    order.forEach(function (id, i) { rankMap[id] = i; });

    /* ---------- поведенческие баллы ---------------------------------- */
    const beh = {};
    SHAPES.forEach(function (s) { beh[s.id] = { sum: 0, count: 0, unk: 0, na: 0, values: [] }; });
    let unkCount = 0, notAnswered = 0, answeredCount = 0;

    if (mode === "full" && Array.isArray(answers)) {
      ITEMS.forEach(function (it, i) {
        const v = answers[i];
        if (v === 0) { beh[it.s].unk += 1; unkCount += 1; }
        else if (v === null || v === undefined) { beh[it.s].na += 1; notAnswered += 1; }
        else { beh[it.s].sum += v; beh[it.s].count += 1; beh[it.s].values.push(v); answeredCount += 1; }
      });
    }

    /* ---------- поведенческий «сырой» процент по каждой фигуре -------- */
    const rawBehav = {};
    SHAPES.forEach(function (s) {
      const b = beh[s.id];
      if (!b.count) { rawBehav[s.id] = null; return; }
      const m = b.sum / b.count;
      const raw = 4 + (m - 1) * 23;                 /* 1 → 4%, 3 → 50%, 5 → 96% */
      const rel = (b.count / 3) * 0.7 + 0.3;        /* надёжность шкалы 1–3 ответа */
      rawBehav[s.id] = { raw: raw, rel: rel, mean: m, count: b.count,
        shrunk: raw * rel + 50 * (1 - rel) };
    });

    /* ---------- относительная калибровка: убираем «всё по 4–5» ----------
       Если человек всем ставит высокие баллы, абсолютные проценты ничего не
       различают. Поэтому поведенческий профиль переводится в относительный:
       диапазон личных баллов растягивается на 20–95%. Если разброс мал,
       профиль честно остаётся плоским (около 50). */
    const shrunkVals = SHAPES.map(function (s) { return rawBehav[s.id] ? rawBehav[s.id].shrunk : null; })
      .filter(function (v) { return v !== null; });
    const lo = shrunkVals.length ? Math.min.apply(null, shrunkVals) : 0;
    const hi = shrunkVals.length ? Math.max.apply(null, shrunkVals) : 0;
    const range = hi - lo;
    const behavCal = {};
    const behavInformative = range >= 8;
    SHAPES.forEach(function (s) {
      const rb = rawBehav[s.id];
      if (!rb) { behavCal[s.id] = null; return; }
      if (!behavInformative) behavCal[s.id] = Math.round(clamp(50 + (rb.shrunk - lo - range / 2) * 0.8, 2, 98));
      else behavCal[s.id] = Math.round(clamp(20 + ((rb.shrunk - lo) / range) * 75, 2, 98));
    });

    /* ---------- доли: 55% интуиция + 45% поведение -------------------- */
    const rawWeights = SHAPES.map(function (s) {
      const rIdx = rankMap[s.id];
      const rw = D.RANK_WEIGHTS[rIdx] != null ? D.RANK_WEIGHTS[rIdx] : 7;
      const b = beh[s.id];
      if (mode !== "full" || b.count === 0) return rw;
      const cal = behavCal[s.id];
      return rw * 0.55 + Math.max(5, cal) * 0.45;
    });
    const shares = roundShares100(rawWeights);

    const scales = SHAPES.map(function (s, i) {
      const rIdx = rankMap[s.id];
      const b = beh[s.id];
      const anchor = D.RANK_ANCHOR[rIdx] != null ? D.RANK_ANCHOR[rIdx] : 15;

      let behavPct = null, cal = null, intens = anchor;

      if (b.count > 0) {
        behavPct = Math.round(((b.sum / b.count) - 1) / 4 * 100);
        cal = behavCal[s.id];
        if (mode === "full" && behavInformative) intens = anchor * 0.5 + cal * 0.5;
      }
      intens = clamp(Math.round(intens), 0, 100);

      return {
        id: s.id, name: s.name, short: s.short, color: s.color,
        rank: rIdx + 1,
        share: shares[i],
        intensity: intens,
        intensityLabel: intensityLabel(intens),
        behavPct: behavPct,
        behavCal: cal,
        behavMean: b.count ? r2(b.sum / b.count) : null,
        behavMedian: b.count ? median(b.values) : null,
        behavSpread: b.count > 1 ? r2(std(b.values)) : null,
        answered: b.count,
        unk: b.unk,
        missing: b.na,
        coverage: b.count / 3
      };
    });

    const byRank = order.map(function (id) { return scales.find(function (sc) { return sc.id === id; }); });
    const lead = byRank[0], second = byRank[1], middle = byRank[2], fourth = byRank[3], shadow = byRank[4];
    const meta = function (id) { return SHAPES.find(function (s) { return s.id === id; }); };

    /* ---------- поведенческий рейтинг и расхождения ------------------- */
    const withBehav = scales.filter(function (s) { return s.behavCal !== null; });
    const behavSorted = withBehav.slice().sort(function (a, b) {
      return (b.behavCal - a.behavCal) || (b.behavMean - a.behavMean) || (a.rank - b.rank);
    });
    const behavRank = {};
    behavSorted.forEach(function (s, i) { behavRank[s.id] = i + 1; });

    const topBehav = behavSorted[0] || null;

    const gaps = behavSorted.map(function (s) {
      return {
        id: s.id, name: s.name, color: s.color,
        rank: s.rank, behavRank: behavRank[s.id],
        gap: s.rank - behavRank[s.id],   /* >0: в поведении выше, чем в интуиции */
        behavCal: s.behavCal, share: s.share
      };
    }).sort(function (a, b) { return Math.abs(b.gap) - Math.abs(a.gap) || a.rank - b.rank; });

    const maxGap = gaps.length ? Math.abs(gaps[0].gap) : 0;

    /* коэффициент совпадения рангов (ρ Спирмена, %), только по фигурам с данными */
    const matchIndex = (function () {
      const arr = behavSorted;
      const n = arr.length;
      if (n < 3) return null;
      let d2 = 0;
      arr.forEach(function (s) {
        const d = s.rank - behavRank[s.id];
        d2 += d * d;
      });
      const rho = 1 - (6 * d2) / (n * (n * n - 1));
      return Math.round(clamp(rho, -1, 1) * 100);
    })();
    const bigGap = gaps.filter(function (g) { return Math.abs(g.gap) >= 2; });

    /* ---------- уверенность интерпретации ----------------------------- */
    const noData = unkCount + notAnswered;
    const thin = withBehav.filter(function (s) { return s.answered < 2; });
    let confidence, reasons = [];

    if (mode === "quick") {
      confidence = "low";
      reasons = ["быстрый режим: есть только интуитивный выбор, поведенческих данных нет"];
    } else {
      if (noData > 0) reasons.push("Остаток в " + noData + " из " + ITEMS.length + " утверждений — это не «ноль», а отсутствие данных");
      if (maxGap >= 2) reasons.push("интуиция и поведение расходятся на " + maxGap + " позиции (фигура «" + gaps[0].name + "»)");
      if (thin.length) reasons.push("по " + thin.length + " фигур(ам) меньше двух содержательных ответов");
      if (!behavInformative && answeredCount > 0) reasons.push("поведенческие ответы почти не различают фигуры (все баллы близки), поэтому расчёт опирается на интуитивный выбор");
      if (answeredCount === 0) { confidence = "low"; reasons.push("содержательных ответов нет вовсе — итог опирается только на выбор фигур"); }
      else if (noData > 5 || maxGap >= 3 || thin.length >= 2 || (!behavInformative && answeredCount > 0)) confidence = "low";
      else if (noData > 1 || maxGap >= 2) confidence = "medium";
      else confidence = "high";
    }

    /* ---------- форма профиля ----------------------------------------- */
    const ints = scales.map(function (s) { return s.intensity; });
    const spread = Math.max.apply(null, ints) - Math.min.apply(null, ints);
    const flatness = Math.round(clamp(100 - spread, 0, 100));
    const profileShape = flatness >= 72 ? "плоский (поливалентный)"
      : flatness >= 52 ? "умеренно очерченный"
        : "контрастный (монотипный)";

    /* ---------- динамика ---------------------------------------------- */
    const transitions = (D.TRANSITIONS[lead.id] || []).map(function (id) {
      const sc = scales.find(function (x) { return x.id === id; });
      const m = meta(id);
      const ease = sc.rank <= 2 ? "лёгкий и естественный"
        : sc.rank === 3 ? "возможен при необходимости"
          : "требует усилия и внешней опоры";
      return { id: id, name: m.name, color: m.color, rank: sc.rank, intensity: sc.intensity, ease: ease, hint: m.comm };
    });

    /* ---------- ось напряжения ---------------------------------------- */
    const shadowMeta = meta(shadow.id);
    const pair = D.CONTRAST_PAIRS.filter(function (p) {
      return (p.a === lead.id && p.b === shadow.id) || (p.b === lead.id && p.a === shadow.id);
    })[0];
    const contrast = {
      shadowId: shadow.id,
      shadowName: shadowMeta.name,
      shadowColor: shadowMeta.color,
      shadowIntensity: shadow.intensity,
      axis: pair ? pair.why : "разные способы обращаться с задачей и с людьми",
      text: "Ведущий стиль — «" + lead.name + "» (" + lead.intensity + "%), а «" + shadowMeta.name + "» стоит последним (" +
        shadow.intensity + "% выраженности): это ось «" + (pair ? pair.why : "ваш и чужой способ действовать") + "». " +
        "Раздражение к такому стилю у других часто указывает на неосвоенную зону: её развитие расширяет диапазон, но не обязано менять вашу основу."
    };

    /* ---------- сочетание #1 + #2 ------------------------------------- */
    const combo = D.COMBO[lead.id + "+" + second.id] ||
      ("Сочетание «" + lead.name + " + " + second.name + "»: две стратегии, которые вы используете по очереди, в зависимости от задачи.");

    /* ---------- рекомендации ------------------------------------------ */
    const leadMeta = meta(lead.id), secondMeta = meta(second.id);
    const recs = [];
    recs.push({ tag: "Опора (#1 " + lead.name + ")", text: leadMeta.practice });
    recs.push({ tag: "Ресурс (#2 " + secondMeta.name + ")", text: secondMeta.practice });

    if (bigGap.length) {
      const g = bigGap[0];
      recs.push({
        tag: "Расхождение",
        text: g.gap > 0
          ? "В поведении «" + g.name + "» звучит сильнее, чем в интуитивном выборе (на " + Math.abs(g.gap) + " позиции). Возможно, вы недооцениваете этот ресурс как «слишком простой» — попробуйте называть его своим."
          : "«" + g.name + "» выбран высоко интуитивно, но в делах встречается реже (на " + Math.abs(g.gap) + " позиции). Это может быть желаемый, но пока не освоенный стиль, либо стиль без условий для реализации."
      });
    }
    if (mode === "full" && answeredCount > 0 && !behavInformative) {
      recs.push({ tag: "Плоские ответы", text: "Вы поставили почти одинаковые баллы всем утверждениям — по такому набору поведенческий профиль не различает фигуры. Это бывает при высокой социальной желательности или усталости от опросника; интуитивный выбор фигур в этом случае весомее." });
    }
    if (flatness >= 72) {
      recs.push({ tag: "Плоский профиль", text: "Яркой доминанты нет — вы ситуативны и подстраиваетесь под контекст. Вместо «поиска себя» выберите 1–2 постоянные опоры, на которые можно опираться независимо от ситуации." });
    }
    recs.push({ tag: "Зона роста (#5 " + shadowMeta.name + ")", text: shadowMeta.practice + " Начать лучше с одной ситуации в неделю, а не с перестройки характера." });
    recs.push({ tag: "Коммуникация", text: leadMeta.comm });
    if (mode === "full" && noData > 0) {
      recs.push({ tag: "Остаток", text: "Дозаполните " + noData + " пропущенных утверждений — это самый быстрый способ повысить точность профиля." });
    }

    /* ---------- длительности ------------------------------------------ */
    const safeMs = function (v) {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const durations = {
      totalMs: safeMs(t.totalMs),
      stage1Ms: safeMs(t.stage1Ms) || safeMs(t.totalMs),
      stage2Ms: safeMs(t.stage2Ms),
      pauses: safeMs(t.pauses),
      clicks: safeMs(t.clicks)
    };

    return {
      schema: D.SCHEMA,
      date: new Date().toISOString(),
      mode: mode,
      order: order.slice(),
      answers: mode === "full" && Array.isArray(answers) ? answers.slice() : null,
      itemOrder: mode === "full" ? PRESENT_ORDER.slice() : null,

      unkCount: unkCount,
      notAnsweredCount: notAnswered,
      answeredCount: answeredCount,

      leadId: lead.id, leadName: lead.name,
      secondId: second.id, secondName: second.name,
      middleId: middle.id, middleName: middle.name,
      fourthId: fourth.id, fourthName: fourth.name,
      shadowId: shadow.id, shadowName: shadow.name,

      topBehavId: topBehav ? topBehav.id : null,
      topBehavName: topBehav ? topBehav.name : null,
      topBehavCal: topBehav ? topBehav.behavCal : null,
      behavRanking: behavSorted.map(function (s) {
        return { id: s.id, name: s.name, color: s.color, behavCal: s.behavCal, behavMean: s.behavMean, answered: s.answered };
      }),

      gaps: gaps, maxGap: maxGap, bigGap: bigGap, matchIndex: matchIndex,
      scales: scales,
      combo: combo,
      transitions: transitions,
      contrast: contrast,
      recommendations: recs,

      behavInformative: behavInformative,
      confidence: confidence,
      confidenceLabel: confLabel(confidence),
      confidenceReasons: reasons,
      flatness: flatness,
      profileShape: profileShape,

      durations: durations,
      durationMs: durations.totalMs,
      stage1Ms: durations.stage1Ms,
      stage2Ms: durations.stage2Ms
    };
  }

  /* ==================================================================== */
  /* Текстовые блоки интерпретации                                        */
  /* ==================================================================== */
  function buildInterpretation(res) {
    const byRank = res.order.map(function (id) { return res.scales.find(function (s) { return s.id === id; }); });
    const blocks = [];

    blocks.push({
      key: "who",
      title: "Кто вы в этой модели",
      text: "Ведущая фигура — «" + res.leadName + "» (" + byRank[0].intensity + "% выраженности). " +
        "Вторая стратегия — «" + res.secondName + "» (" + byRank[1].intensity + "%): включается, когда первая упирается в предел. " +
        "Наименее близка «" + res.shadowName + "» (" + byRank[4].intensity + "%). Профиль " + res.profileShape +
        ", уверенность интерпретации — " + res.confidenceLabel + "."
    });

    blocks.push({ key: "combo", title: "Сочетание #1 и #2", text: res.combo });

    if (res.mode === "full") {
      if (res.maxGap >= 2 && res.gaps[0]) {
        const g = res.gaps[0];
        blocks.push({
          key: "gap",
          title: "Интуиция ≠ поведение (расхождение " + Math.abs(g.gap) + ")",
          text: g.gap > 0
            ? "Интуитивно вы выбрали «" + res.leadName + "», но в повседневных привычках ярче проявилась «" + g.name + "». " +
              "Часто это значит, что среда требует от вас другого стиля, чем тот, который вы считаете своим. " +
              "Понаблюдайте неделю за тем, что делаете «на автомате» — это и есть поведенческий стиль."
            : "По интуиции «" + g.name + "» у вас выше, чем по поведению. Иногда это стиль, который вам нравится, но условий для него пока нет, — либо вы только начинаете его осваивать."
        });
      } else if (res.topBehavName) {
        blocks.push({
          key: "match",
          title: "Интуиция = поведение",
          text: "Интуитивный выбор и повседневное поведение совпадают: ярче всего в делах звучит «" + res.topBehavName + "». " +
            "Это самый надёжный вариант интерпретации — описанный стиль у вас действительно рабочий, а не желаемый."
        });
      }

      const noData = res.unkCount + res.notAnsweredCount;
      if (noData > 0) {
        blocks.push({
          key: "residual",
          title: "Остаток: " + noData + " из " + ITEMS.length,
          text: "По " + noData + " утверждениям данных нет. Остаток — это не «ноль баллов» и не «противоположная черта», а отсутствие информации: " +
            "выводы по этим фигурам опираются в основном на интуитивный выбор фигур. " +
            "Заполните пропуски, если хотите уточнить профиль: это повысит уверенность интерпретации."
        });
      }
    }

    blocks.push({
      key: "dyn",
      title: "Динамика: куда естественно двигаться",
      text: res.transitions.map(function (t) {
        return "→ «" + t.name + "» (ранг #" + t.rank + ", " + t.intensity + "%): переход " + t.ease + ". " + t.hint;
      }).join(" ")
    });

    blocks.push({ key: "axis", title: "Ось напряжения", text: res.contrast.text });

    blocks.push({
      key: "notme",
      title: "Если профиль кажется «не вашим»",
      text: "Частая причина — контекст: на работе вы можете быть одним, дома другим. Психогеометрия описывает привычный способ действовать, а не весь набор ваших возможностей. " +
        "Если узнали себя меньше чем в половине описания, доверяйте конкретным наблюдениям из блока «Интуиция ≠ поведение» — они точнее любой типологии."
    });

    return blocks;
  }

  /** Короткое резюме одной строкой — для истории и заголовков экспорта */
  function oneLiner(res) {
    if (res.mode === "full" && res.maxGap >= 2 && res.gaps[0]) {
      return "Интуиция: «" + res.leadName + "» · поведение: «" + res.topBehavName + "» · расхождение " + res.maxGap;
    }
    return "Ведущая фигура: «" + res.leadName + "» · ресурс: «" + res.secondName + "»";
  }

  const api = {
    roundShares100: roundShares100,
    intensityLabel: intensityLabel,
    computeDellingerResult: computeDellingerResult,
    buildInterpretation: buildInterpretation,
    oneLiner: oneLiner
  };

  root.DellingerScore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
