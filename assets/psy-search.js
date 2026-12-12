/* PSY-TOOLS / YUGATNEO-ACADEMY: smart offline search engine (zero network).
 * Handles: ё/е, doubled letters (Делингер -> Деллингер), multi-word order-free matching,
 * Russian/English synonyms, wrong keyboard layout (ltkkbyuth -> деллингер),
 * filler-word tolerance ("тест на iq"), and 1-edit Damerau-Levenshtein fuzzy typo matching.
 */
(function (root) {
  "use strict";

  const EN_TO_RU = {
    q: "й", w: "ц", e: "у", r: "к", t: "е", y: "н", u: "г", i: "ш", o: "щ", p: "з", "[": "х", "]": "ъ",
    a: "ф", s: "ы", d: "в", f: "а", g: "п", h: "р", j: "о", k: "л", l: "д", ";": "ж", "'": "э",
    z: "я", x: "ч", c: "с", v: "м", b: "и", n: "т", m: "ь", ",": "б", ".": "ю", "`": "е"
  };
  const RU_TO_EN = {};
  Object.keys(EN_TO_RU).forEach(function (k) {
    RU_TO_EN[EN_TO_RU[k]] = k;
  });
  RU_TO_EN["ё"] = "`";

  const STOP_TOKENS = {
    "тест": true,
    "методика": true,
    "методики": true,
    "опросник": true,
    "на": true,
    "по": true,
    "для": true,
    "про": true,
    "об": true,
    "от": true,
    "до": true,
    "из": true,
    "и": true,
    "в": true,
    "с": true,
    "у": true,
    "о": true,
    "определение": true,
    "уровень": true,
    "уровня": true,
    "оценка": true,
    "диагностика": true,
    "анализ": true,
    "профиль": true
  };

  const SYNONYM_GROUPS = [
    ["iq", "айкью", "айку", "интеллект", "интеллекта", "равен", "равена", "матрицы", "матрица", "логика", "коэффициент"],
    ["делингер", "сьюзен", "психогеометрия", "фигуры", "фигура", "квадрат", "треугольник", "круг", "зигзаг", "прямоугольник"],
    ["роршах", "роршаха", "рошах", "rorschach", "пятна", "кляксы", "чернильные"],
    ["сонди", "зонди", "szondi", "портреты", "маски", "влечения"],
    ["тат", "tat", "апперцептивный", "мюррей", "сюжеты", "сцены"],
    ["мак", "mac", "метафорические", "ассоциативные", "карты", "расклад"],
    ["кактус", "кох", "коха", "дерево", "рисуночный", "рисование", "холст"],
    ["ддч", "htp", "дом", "человек"],
    ["люшер", "люшера", "luscher", "цветовой", "цвета", "цвет"],
    ["герчиков", "герчикова", "мотивация", "трудовая", "инструментальный", "профессиональный", "патриотический", "хозяйский", "люмпенизированный"],
    ["белов", "белова", "темперамент", "темперамента", "формула", "холерик", "сангвиник", "флегматик", "меланхолик"],
    ["психотип", "психотипы", "психотипов", "радикалы", "радикалов", "пономаренко", "леонгард", "личко", "акцентуации", "характер"],
    ["ригидность", "ригидности", "гибкость", "инертность", "установки", "переключение"],
    ["кетел", "кетела", "catel", "16pf", "16пф", "факторы"],
    ["ocean", "океан", "пятифакторный", "big", "five", "биг", "файв", "пятерка"],
    ["кпт", "cbt", "искажения", "ловушки", "рефрейминг", "когнитивные"],
    ["выгорание", "выгорания", "усталость", "burnout", "jdr", "истощение"],
    ["сдвг", "adhd", "внимание", "внимания", "фокус", "исполнительные", "концентрация", "память"],
    ["прокрастинация", "прокрастинации", "откладывание", "лень", "дедлайн"],
    ["самозванец", "самозванца", "impostor", "компетентность", "обесценивание"],
    ["перфекционизм", "перфекционизма", "идеальность", "идеализм"],
    ["локус", "роттер", "роттера", "интернальность", "экстернальность", "контроля"],
    ["шварц", "шварца", "ценности", "ценностей", "act", "смысл", "франкл", "франкла"],
    ["берн", "берна", "транзактный", "эго", "родитель", "взрослый", "ребенок"],
    ["белбин", "белбина", "командные", "роли"],
    ["шейн", "шейна", "якоря", "карьеры", "карьера", "профориентация"],
    ["зимбардо", "временная", "перспектива"],
    ["неф", "самосострадание", "самокритик", "критик"],
    ["селигман", "perma", "перма", "счастье", "благополучие", "благополучия"],
    ["чиксентмихайи", "поток", "flow", "вовлеченность"],
    ["бандура", "самоэффективность", "агентность"],
    ["морено", "социометрия", "социограмма", "коллектив"],
    ["ассертивность", "границы", "границ", "отказ", "манипуляции", "манипуляциям", "газлайтинг"],
    ["привязанность", "отношения", "семья", "семьи", "любовь", "любви", "забота", "заботы", "близость", "сексуальность", "сексуальности"],
    ["конфликт", "конфликте", "томас", "килман", "переговоры", "переговорный", "диалог", "общение", "эмпатия", "эмпатии"],
    ["сон", "сна", "хронотип", "жаворонок", "сова", "циркадный", "отдых", "восстановление", "восстановления"],
    ["колесо", "колеса", "баланс", "баланса", "сферы", "wheel", "лучи"],
    ["дети", "детей", "ребенок", "подросток", "возрастная", "soft", "skils", "гибкие", "навыки"],
    ["проективные", "проективный", "проективная", "рисунок", "ассоциации", "подсознание"],
    ["деньги", "денежные", "финансы", "финансовая", "доход", "бюджет"],
    ["тревога", "тревожные", "страх", "страхи", "страхов", "руминация", "стресс", "стресса", "копинг"],
    ["привычки", "привычек", "зависимости", "зависимостей", "дисциплина", "цифровая", "дофамин", "телефон", "экран"],
    ["коучинг", "дневник", "рефлексия", "письменная", "вопросы"],
    ["таймер", "часы", "калькулятор", "crm", "пифагор", "пифагора", "натальная", "астрология", "стаж", "возраст"],
    ["добродетели", "добродетелей", "этика", "via", "сократ", "аристотель"],
    ["деструктивность", "деструктивности", "импульсы"],
    ["креативность", "творчество", "творческий", "дивергентное"],
    ["лидерство", "лидерства", "управление", "руководитель"],
    ["критическое", "фактчекинг", "гигиена", "аргументы"],
    ["неопределенность", "неопределенности", "неизвестность"],
    ["интроверсия", "экстраверсия", "батарейка", "социальная"],
    ["обучение", "обучения", "метапознание", "учеба"],
    ["перемены", "переменам", "изменения", "трансформация", "адаптация", "устойчивость"],
    ["дождь", "дождем"],
    ["несуществующее", "животное"],
    ["незаконченные", "предложения"],
    ["кандидат", "кандидата", "собеседование", "hr"],
    ["югатн", "югатна", "квест", "тренажер", "кейсы", "консультации"],
    ["шульте", "горбов", "горбова", "таблицы", "поиск", "скорость"],
    ["струп", "струпа", "stroop", "интерференция", "торможение"],
    ["nback", "нбэк", "нбек", "бэк", "бек", "back", "dual", "рабочая", "память"],
    ["розенцвейг", "розенцвейга", "фрустрация", "фрустрационный", "gcr"],
    ["лурия", "лурии", "пиктограмма", "опосредованная", "запоминание"],
    ["gad", "phq", "pss", "скрининг", "депрессия", "настроение", "тревожность"],
    ["eq", "гоулман", "гоулмана", "майер", "саловей", "эмоциональный"],
    ["янг", "янга", "схемы", "схематерапия", "домены", "дезадаптивные"],
    ["лири", "октант", "межличностный", "доминирование", "дружелюбие"],
    ["батареи", "батарея", "маршруты", "маршрут", "пакеты", "комплекс"],
    ["зависимость", "зависимости", "аддикция", "аддикции", "привычки", "алкоголь", "никотин", "курение", "кофе", "чай", "сахар", "сладкое", "мясо", "соцсети", "игры", "секс", "порно", "шопинг", "трудоголизм"]
  ];

  function collapseDoubles(s) {
    return s.replace(/([а-яa-z])\1+/g, "$1");
  }

  function normalize(str) {
    if (!str) return "";
    return collapseDoubles(
      String(str)
        .toLowerCase()
        .replace(/ё/g, "е")
        .replace(/[^a-zа-я0-9]+/g, " ")
        .trim()
    );
  }

  function tokenize(str) {
    const n = normalize(str);
    return n ? n.split(" ") : [];
  }

  function ruFromWrongLayout(str) {
    const s = String(str || "").toLowerCase();
    let out = "";
    let changed = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (EN_TO_RU[ch]) {
        out += EN_TO_RU[ch];
        changed = true;
      } else {
        out += ch;
      }
    }
    return changed ? out : "";
  }

  function enFromWrongLayout(str) {
    const s = String(str || "").toLowerCase();
    let out = "";
    let changed = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (RU_TO_EN[ch]) {
        out += RU_TO_EN[ch];
        changed = true;
      } else {
        out += ch;
      }
    }
    return changed ? out : "";
  }

  const SYNONYM_MAP = Object.create(null);
  SYNONYM_GROUPS.forEach(function (group) {
    const normGroup = [];
    for (let i = 0; i < group.length; i++) {
      const ng = normalize(group[i]);
      if (ng && normGroup.indexOf(ng) === -1) normGroup.push(ng);
    }
    normGroup.forEach(function (w) {
      if (!SYNONYM_MAP[w]) SYNONYM_MAP[w] = [];
      normGroup.forEach(function (other) {
        if (other !== w && SYNONYM_MAP[w].indexOf(other) === -1) {
          SYNONYM_MAP[w].push(other);
        }
      });
    });
  });

  function isWithinEdit1(a, b) {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la < 4 || lb < 4) return false;
    if (a === b) return true;

    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      edits++;
      if (edits > 1) return false;
      // Adjacent transposition check
      if (la === lb && i + 1 < la && a[i] === b[j + 1] && a[i + 1] === b[j]) {
        i += 2;
        j += 2;
      } else if (la > lb) {
        i++;
      } else if (lb > la) {
        j++;
      } else {
        i++;
        j++;
      }
    }
    if (i < la || j < lb) edits++;
    return edits <= 1;
  }

  function expandQueryToken(tok) {
    const list = [tok];
    if (SYNONYM_MAP[tok]) {
      for (let i = 0; i < SYNONYM_MAP[tok].length; i++) {
        list.push(SYNONYM_MAP[tok][i]);
      }
    } else if (tok.length >= 4) {
      const keys = Object.keys(SYNONYM_MAP);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.length >= 4 && (k.indexOf(tok) === 0 || (tok.length >= 5 && isWithinEdit1(tok, k)))) {
          if (list.indexOf(k) === -1) list.push(k);
          const syns = SYNONYM_MAP[k];
          for (let j = 0; j < syns.length; j++) {
            if (list.indexOf(syns[j]) === -1) list.push(syns[j]);
          }
          break;
        }
      }
    }
    return list;
  }

  function scoreTokenAgainstText(tok, hayNorm, hayWords, titleNorm, titleWords) {
    // 1) Direct checks on primary token
    for (let i = 0; i < titleWords.length; i++) {
      const w = titleWords[i];
      if (w === tok) return 100;
      if (w.indexOf(tok) === 0) return 85;
    }
    if (titleNorm && titleNorm.indexOf(tok) !== -1) return 75;

    for (let i = 0; i < hayWords.length; i++) {
      const w = hayWords[i];
      if (w === tok) return 68;
      if (w.indexOf(tok) === 0) return 58;
    }
    if (hayNorm.indexOf(tok) !== -1) return 48;

    // 2) Fuzzy 1-edit check on title & haystack words (for tokens >= 4 chars)
    if (tok.length >= 4) {
      for (let i = 0; i < titleWords.length; i++) {
        const w = titleWords[i];
        if (isWithinEdit1(tok, w) || (w.length > tok.length && isWithinEdit1(tok, w.slice(0, tok.length)))) {
          return 52;
        }
      }
      for (let i = 0; i < hayWords.length; i++) {
        const w = hayWords[i];
        if (isWithinEdit1(tok, w) || (w.length > tok.length && isWithinEdit1(tok, w.slice(0, tok.length)))) {
          return 38;
        }
      }
    }

    // 3) Synonym expansion
    const expanded = expandQueryToken(tok);
    for (let e = 1; e < expanded.length; e++) {
      const syn = expanded[e];
      if (titleNorm && titleNorm.indexOf(syn) !== -1) return 44;
      if (hayNorm.indexOf(syn) !== -1) return 30;
    }

    return 0;
  }

  function scoreNormalizedQuery(rawQuery, hayNorm, hayWords, titleNorm, titleWords) {
    const allTokens = tokenize(rawQuery);
    if (!allTokens.length) return 1;

    const meaningful = allTokens.filter(function (t) { return !STOP_TOKENS[t]; });
    const tokens = meaningful.length ? meaningful : allTokens;

    let total = 0;
    for (let i = 0; i < tokens.length; i++) {
      const s = scoreTokenAgainstText(tokens[i], hayNorm, hayWords, titleNorm, titleWords);
      if (s === 0) return 0;
      total += s;
    }

    // Phrase bonus
    const phrase = tokens.join(" ");
    if (titleNorm && titleNorm.indexOf(phrase) !== -1) total += 60;
    else if (hayNorm.indexOf(phrase) !== -1) total += 25;

    return total;
  }

  function prepareIndex(item) {
    if (typeof item === "string") {
      const h = normalize(item);
      return { titleNorm: h, titleWords: h ? h.split(" ") : [], hayNorm: h, hayWords: h ? h.split(" ") : [] };
    }
    const titleNorm = normalize(item && item.title ? item.title : "");
    const combined = [
      item && item.title ? item.title : "",
      item && item.desc ? item.desc : "",
      item && item.tags ? item.tags : "",
      item && item.path ? item.path : ""
    ].join(" ");
    const hayNorm = normalize(combined);
    return {
      titleNorm: titleNorm,
      titleWords: titleNorm ? titleNorm.split(" ") : [],
      hayNorm: hayNorm,
      hayWords: hayNorm ? hayNorm.split(" ") : []
    };
  }

  function scoreMatch(query, itemOrIndex) {
    const raw = String(query || "").trim();
    if (!raw) return 1;

    const idx = itemOrIndex && typeof itemOrIndex === "object" && typeof itemOrIndex.hayNorm === "string"
      ? itemOrIndex
      : prepareIndex(itemOrIndex);

    let best = scoreNormalizedQuery(raw, idx.hayNorm, idx.hayWords, idx.titleNorm, idx.titleWords);

    if (best === 0 && raw.indexOf("-") !== -1) {
      const joined = raw.replace(/-+/g, "");
      const sJoined = scoreNormalizedQuery(joined, idx.hayNorm, idx.hayWords, idx.titleNorm, idx.titleWords);
      if (sJoined > best) best = Math.max(1, Math.round(sJoined * 0.95));
    }

    // Wrong keyboard layout fallback (EN -> RU or RU -> EN)
    if (best === 0) {
      const asRu = ruFromWrongLayout(raw);
      if (asRu) {
        const sRu = scoreNormalizedQuery(asRu, idx.hayNorm, idx.hayWords, idx.titleNorm, idx.titleWords);
        if (sRu > best) best = Math.max(1, Math.round(sRu * 0.9));
      }
      if (best === 0) {
        const asEn = enFromWrongLayout(raw);
        if (asEn) {
          const sEn = scoreNormalizedQuery(asEn, idx.hayNorm, idx.hayWords, idx.titleNorm, idx.titleWords);
          if (sEn > best) best = Math.max(1, Math.round(sEn * 0.9));
        }
      }
    }

    return best;
  }

  function matches(query, itemOrIndex) {
    return scoreMatch(query, itemOrIndex) > 0;
  }

  const api = {
    normalize: normalize,
    tokenize: tokenize,
    ruFromWrongLayout: ruFromWrongLayout,
    enFromWrongLayout: enFromWrongLayout,
    isWithinEdit1: isWithinEdit1,
    prepareIndex: prepareIndex,
    scoreMatch: scoreMatch,
    matches: matches,
    SYNONYM_GROUPS: SYNONYM_GROUPS
  };

  root.PsySearch = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
