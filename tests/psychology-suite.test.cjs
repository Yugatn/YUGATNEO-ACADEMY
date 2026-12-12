const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function extractInlineScript(html) {
  const matches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(matches.length > 0, "Expected inline <script>");
  return matches.map(m => m[1]).join("\n");
}

function loadLogicInVm(html, exportNames) {
  const js = extractInlineScript(html);
  // Strip trailing boot/DOM init lines only by providing minimal mock DOM
  const noopEl = () => ({
    hidden: false,
    disabled: false,
    innerHTML: "",
    textContent: "",
    value: "",
    style: {},
    dataset: {},
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    addEventListener(){},
    setAttribute(){},
    querySelector(){ return noopEl(); },
    querySelectorAll(){ return []; },
    appendChild(){}
  });
  const storage = new Map();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Set,
    Array,
    Number,
    String,
    Boolean,
    Object,
    Blob: class {},
    URL: { createObjectURL(){ return "blob:test"; }, revokeObjectURL(){} },
    setTimeout(){},
    clearTimeout(){},
    confirm(){ return false; },
    alert(){},
    window: { scrollTo(){}, print(){}, addEventListener(){} },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k)
    },
    document: {
      getElementById: () => noopEl(),
      querySelector: () => noopEl(),
      querySelectorAll: () => [],
      createElement: () => noopEl(),
      addEventListener(){}
    }
  };
  const suffix = "\n;globalThis.__EXPORTS = { " + exportNames.join(", ") + " };";
  vm.runInNewContext(js + suffix, sandbox, { timeout: 2000 });
  return sandbox.__EXPORTS;
}

test("migrated YUGATNEO psychology catalog and all 15 apps exist with shared theme", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "assets/yugatneo-theme.css")), "shared theme CSS exists");
  const migrated = [
    "moreno-sociometry",
    "life-quest",
    "psychologist-lab",
    "motivation-wheel",
    "belov-temperament",
    "psychogeometry",
    "luscher-color",
    "iq-lab",
    "coaching",
    "therapy-reflection",
    "house-tree-person",
    "imaginary-animal",
    "person-in-rain",
    "family-drawing",
    "sentence-completion"
  ];
  const catalog = read("psychology/index.html");
  for (const slug of migrated) {
    const file = path.join(ROOT, "psychology", slug, "index.html");
    assert.ok(fs.existsSync(file), `Missing migrated app: ${slug}`);
    const html = fs.readFileSync(file, "utf8");
    assert.match(html, /\.\.\/\.\.\/assets\/yugatneo-theme\.css/, `${slug} links local shared CSS`);
    assert.ok(!html.includes("YUGATNEO_GAME/blob/main"), `${slug} has no stale YUGATNEO_GAME roadmap link`);
    assert.ok(catalog.includes(`./${slug}/`), `psychology/index.html links to ${slug}`);
  }
  const rootIndex = read("index.html");
  assert.ok(!rootIndex.includes("yugatn.github.io/YUGATNEO_GAME/psychology"), "root index points to local psychology/");
  assert.ok(rootIndex.includes("./psychology/"), "root index links to ./psychology/");
});

test("upgraded existing PSY-TOOLS methodologies have valid JS, accessibility, print, nav and epistemic safeguards", () => {
  const upgraded = [
    "cattell/index.html",
    "gerchikov/index.html",
    "dellinger/index.html",
    "color-temperament-test/index.html",
    "candidate-wheel/index.html"
  ];
  for (const rel of upgraded) {
    const html = read(rel);
    new vm.Script(extractInlineScript(html));
    assert.ok(!/user-scalable=no/.test(html), `${rel} does not block zoom`);
    assert.match(html, /@media print/, `${rel} includes print styles`);
    assert.match(html, /href="\.\.\/"/, `${rel} links back to PSY-TOOLS`);
    assert.match(html, /href="\.\.\/psychology\/"/, `${rel} links to psychology catalog`);
    assert.match(html, /text\/csv/, `${rel} supports CSV export`);
  }

  const cattell = read("cattell/index.html");
  assert.ok(!cattell.includes("Тест можно пройти только один раз"), "cattell removes single-pass lockout");
  assert.match(cattell, /calcGlobalFactors/, "cattell computes second-order global factors");
  assert.match(cattell, /REMOTE_ENABLED/, "cattell guards placeholder GOOGLE_SCRIPT_URL");

  const cand = read("candidate-wheel/index.html");
  assert.match(cand, /Не проверялось \(Остаток\)/, "candidate-wheel supports UNKNOWN/Residual state");
  assert.match(cand, /compareRecord/, "candidate-wheel supports visual comparison");
});

test("burnout-energy methodology: scoring, residual handling, 4 zones and zero network sends", () => {
  const html = read("psychology/burnout-energy/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /@media print/);
  const { ITEMS, SCALES, calculateProfile } = loadLogicInVm(html, ["ITEMS", "SCALES", "calculateProfile"]);
  assert.equal(ITEMS.length, 24);
  assert.equal(SCALES.length, 6);

  // Steady zone: low load (0), high resources (4)
  const steadyAns = ITEMS.map(it => (SCALES.find(s => s.id === it.scale).group === "load" ? 0 : 4));
  const steady = calculateProfile(steadyAns);
  assert.equal(steady.loadIndex, 0);
  assert.equal(steady.resourceIndex, 100);
  assert.equal(steady.zone.id, "steady");

  // Overload zone: high load (4), low resources (0)
  const overloadAns = ITEMS.map(it => (SCALES.find(s => s.id === it.scale).group === "load" ? 4 : 0));
  const overload = calculateProfile(overloadAns);
  assert.equal(overload.loadIndex, 100);
  assert.equal(overload.resourceIndex, 0);
  assert.equal(overload.zone.id, "overload");

  // Residual (null) handling: excludes N/A items instead of treating as 0
  const withNull = steadyAns.slice();
  withNull[0] = null;
  withNull[12] = null;
  const res = calculateProfile(withNull);
  assert.equal(res.unknownCount, 2);
  assert.equal(res.byScale.exhaustion.answered, 3);
  assert.equal(res.byScale.autonomy.answered, 3);
  assert.equal(res.byScale.autonomy.pct, 100);
});

test("conflict-styles methodology: 30 balanced pairs across 3 contexts and scoring math", () => {
  const html = read("psychology/conflict-styles/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  const { PAIRS, STYLE_KEYS, calculateConflict } = loadLogicInVm(html, ["PAIRS", "STYLE_KEYS", "calculateConflict"]);
  assert.equal(PAIRS.length, 30);

  const counts = {};
  const ctxCounts = { work: {}, close: {}, stress: {} };
  for (const p of PAIRS) {
    counts[p.a] = (counts[p.a] || 0) + 1;
    counts[p.b] = (counts[p.b] || 0) + 1;
    ctxCounts[p.ctx][p.a] = (ctxCounts[p.ctx][p.a] || 0) + 1;
    ctxCounts[p.ctx][p.b] = (ctxCounts[p.ctx][p.b] || 0) + 1;
  }
  for (const k of STYLE_KEYS) {
    assert.equal(counts[k], 12, `${k} appears 12 times total`);
    assert.equal(ctxCounts.work[k], 4, `${k} appears 4 times in work`);
    assert.equal(ctxCounts.close[k], 4, `${k} appears 4 times in close`);
    assert.equal(ctxCounts.stress[k], 4, `${k} appears 4 times in stress`);
  }

  // Always pick collaborating whenever available
  const picks = PAIRS.map(p => (p.a === "collaborating" ? "a" : p.b === "collaborating" ? "b" : "a"));
  const res = calculateConflict(picks);
  assert.equal(res.total.collaborating, 12);
  const sum = STYLE_KEYS.reduce((acc, k) => acc + res.total[k], 0);
  assert.equal(sum, 30);
});

test("big-five-facets methodology: 50 balanced items (25 direct, 25 reverse) and facet math", () => {
  const html = read("psychology/big-five-facets/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  const { ITEMS, FACTORS, calculateBig5 } = loadLogicInVm(html, ["ITEMS", "FACTORS", "calculateBig5"]);
  assert.equal(ITEMS.length, 50);
  assert.equal(FACTORS.length, 5);
  assert.equal(ITEMS.filter(i => i.rev).length, 25);

  // Neutral (all 3) -> 50% on every factor and facet
  const mid = calculateBig5(Array(50).fill(3));
  for (const f of FACTORS) {
    assert.equal(mid.factors[f.code].pct, 50);
    for (const fc of mid.factors[f.code].facets) assert.equal(fc.pct, 50);
  }
  assert.equal(mid.neutralPct, 100);

  // Max-aligned answers -> 100% on every factor
  const maxAns = ITEMS.map(it => (it.rev ? 1 : 5));
  const hi = calculateBig5(maxAns);
  for (const f of FACTORS) assert.equal(hi.factors[f.code].pct, 100);
});

test("emotional-compass methodology: 20 self items + 8 cases + 36 emotion dictionary items", () => {
  const html = read("psychology/emotional-compass/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  const { SELF_ITEMS, CASES, EMO_DICT, calculateCompass } = loadLogicInVm(html, ["SELF_ITEMS", "CASES", "EMO_DICT", "calculateCompass"]);
  assert.equal(SELF_ITEMS.length, 20);
  assert.equal(CASES.length, 8);
  const dictTotal = Object.values(EMO_DICT).reduce((s, arr) => s + arr.length, 0);
  assert.equal(dictTotal, 36);

  const bestSelf = SELF_ITEMS.map(it => (it.rev ? 0 : 4));
  const bestCases = CASES.map(() => 0);
  const res = calculateCompass(bestSelf, bestCases);
  for (const k of ["granularity", "attunement", "regulation", "integration"]) {
    assert.equal(res[k].selfPct, 100);
    assert.equal(res[k].casePct, 100);
  }
});

test("values-compass methodology: 10 Schwartz values, ACT gaps, tensions and Residual exclusion", () => {
  const html = read("psychology/values-compass/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  const { VALUES, computeValues } = loadLogicInVm(html, ["VALUES", "computeValues"]);
  assert.equal(VALUES.length, 10);

  const sample = VALUES.map(v => ({
    imp: (v.id === "self_dir" || v.id === "security") ? 9 : 6,
    act: v.id === "self_dir" ? 2 : 6,
    unk: v.id === "power",
    note: ""
  }));
  const res = computeValues(sample);
  assert.equal(res.unkCount, 1);
  assert.equal(res.active.length, 9);
  assert.equal(res.topGaps[0].id, "self_dir");
  assert.equal(res.topGaps[0].gap, 7);
  assert.equal(res.tensions.length, 1);
  assert.deepEqual([res.tensions[0].a.id, res.tensions[0].b.id].sort(), ["security", "self_dir"]);
});

test("upgraded standalone wheels (skills, activity-health, work-relations) include accessibility, print, CSV and Residual notice", () => {
  const wheels = [
    "skills/index.html",
    "activity-health/index.html",
    "work-relations/index.html"
  ];
  for (const rel of wheels) {
    const html = read(rel);
    new vm.Script(extractInlineScript(html));
    assert.ok(!/user-scalable=no/.test(html), `${rel} does not block zoom`);
    assert.match(html, /@media print/, `${rel} includes print styles`);
    assert.match(html, /text\/csv/, `${rel} supports CSV export`);
    assert.match(html, /Модель ≠ Реальность|Остаток/, `${rel} includes Residual epistemic notice`);
    assert.match(html, /href="\.\.\/psychology\/"/, `${rel} links to psychology catalog`);
  }
});

test("coping-strategies methodology: 32 items, 8 scales, scoring math and zero network sends", () => {
  const html = read("psychology/coping-strategies/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /@media print/);
  const { ITEMS, COP_SCALES, calculateCoping } = loadLogicInVm(html, ["ITEMS", "COP_SCALES", "calculateCoping"]);
  assert.equal(ITEMS.length, 32);
  assert.equal(COP_SCALES.length, 8);

  const highConstructive = ITEMS.map(it => {
    const sc = COP_SCALES.find(s => s.id === it.s);
    return sc.group === "protect" ? 0 : 3;
  });
  const res = calculateCoping(highConstructive);
  assert.equal(res.activeMean, 100);
  assert.equal(res.protectMean, 0);
  assert.equal(res.breadth, COP_SCALES.filter(s => s.group !== "protect").length);
});

test("cognitive-traps methodology: 24 items, 12 CBT traps, scoring math and reframing journal", () => {
  const html = read("psychology/cognitive-traps/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /@media print/);
  assert.match(html, /psy_cog_traps_reframes_v1/, "includes local reframing journal");
  const { ITEMS, TRAPS, calculateTraps } = loadLogicInVm(html, ["ITEMS", "TRAPS", "calculateTraps"]);
  assert.equal(ITEMS.length, 24);
  assert.equal(TRAPS.length, 12);

  const targetTrap = TRAPS[0].id;
  const ans = ITEMS.map(it => (it.tr === targetTrap ? 4 : 0));
  const res = calculateTraps(ans);
  assert.equal(res.list[0].id, targetTrap);
  assert.equal(res.list[0].pct, 100);
  assert.equal(res.list[res.list.length - 1].pct, 0);
});

test("attachment-boundaries methodology: 28 items, 2D attachment quadrants and 4 boundary contours", () => {
  const html = read("psychology/attachment-boundaries/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /@media print/);
  const { ITEMS, BOUNDS, calculateAttachBounds } = loadLogicInVm(html, ["ITEMS", "BOUNDS", "calculateAttachBounds"]);
  assert.equal(ITEMS.length, 28);
  assert.equal(BOUNDS.length, 4);

  // Low anxiety, low avoidance, strong boundaries
  const secureAns = ITEMS.map(it => {
    if (it.dim === "anxiety" || it.dim === "avoidance") return it.rev ? 5 : 1;
    return it.rev ? 1 : 5;
  });
  const sec = calculateAttachBounds(secureAns);
  assert.equal(sec.anxiety, 0);
  assert.equal(sec.avoidance, 0);
  assert.equal(sec.boundsMean, 100);
  assert.equal(sec.quad.id, "secure");

  // High anxiety, low avoidance -> anxious
  const anxAns = ITEMS.map(it => {
    if (it.dim === "anxiety") return it.rev ? 1 : 5;
    if (it.dim === "avoidance") return it.rev ? 5 : 1;
    return 3;
  });
  const anx = calculateAttachBounds(anxAns);
  assert.equal(anx.anxiety, 100);
  assert.equal(anx.avoidance, 0);
  assert.equal(anx.quad.id, "anxious");
});

test("procrastination-focus methodology: 24 items, 6 mechanisms, scoring math and 5-minute timer", () => {
  const html = read("psychology/procrastination-focus/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /@media print/);
  const { ITEMS, ROOTS, calculateProcrast } = loadLogicInVm(html, ["ITEMS", "ROOTS", "calculateProcrast"]);
  assert.equal(ITEMS.length, 24);
  assert.equal(ROOTS.length, 6);

  const focusRoot = ROOTS[2].id;
  const ans = ITEMS.map(it => (it.r === focusRoot ? 4 : 0));
  const res = calculateProcrast(ans);
  assert.equal(res.list[0].id, focusRoot);
  assert.equal(res.list[0].pct, 100);
  assert.equal(res.by[focusRoot], 16);
});

test("all 9 new methodologies, profile-hub and qa page are wired into catalogs and README", () => {
  const catalog = read("psychology/index.html");
  const rootIndex = read("index.html");
  const readme = read("README.md");
  const newSlugs = [
    "burnout-energy",
    "conflict-styles",
    "big-five-facets",
    "emotional-compass",
    "values-compass",
    "coping-strategies",
    "cognitive-traps",
    "attachment-boundaries",
    "procrastination-focus"
  ];
  for (const slug of newSlugs) {
    assert.ok(catalog.includes(`./${slug}/`), `psychology/index.html links to ${slug}`);
    assert.ok(rootIndex.includes(`./psychology/${slug}/`), `index.html links to ${slug}`);
    assert.ok(readme.includes(`./psychology/${slug}/`), `README.md documents ${slug}`);
  }
  assert.ok(catalog.includes("./profile-hub.html"), "psychology/index.html links to profile-hub.html");
  assert.ok(catalog.includes("./qa.html"), "psychology/index.html links to qa.html");
  assert.ok(rootIndex.includes("./psychology/profile-hub.html"), "index.html links to profile-hub.html");
});

test("profile-hub.html: zero network calls, Residual tracking, backup export and restore round-trip", () => {
  const html = read("psychology/profile-hub.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "profile-hub has zero network requests");
  assert.match(html, /@media print/);
  const { REGISTRY, inspectRegistry, buildBackupPayload, applyBackupPayload } = loadLogicInVm(html, [
    "REGISTRY",
    "inspectRegistry",
    "buildBackupPayload",
    "applyBackupPayload"
  ]);
  assert.ok(REGISTRY.length >= 18, "tracks at least 18 methodologies");

  const empty = inspectRegistry();
  assert.equal(empty.dataCount, 0);
  assert.equal(empty.unkCount, REGISTRY.length);

  const samplePayload = {
    schema: "psy-tools-local-hub-v1",
    data: {
      psy_burnout_history_v1: JSON.stringify([{ date: "2026-12-12T00:00:00.000Z", loadIndex: 30, resourceIndex: 80, zone: "Устойчивый ресурс" }]),
      psy_coping_draft_v1: JSON.stringify({ idx: 5, answers: [1, 2] }),
      untrusted_unknown_key: "should-be-skipped"
    }
  };
  const applied = applyBackupPayload(samplePayload);
  assert.equal(applied.restored, 2);
  assert.equal(applied.skipped, 1);

  const after = inspectRegistry();
  assert.equal(after.dataCount, 1);
  assert.equal(after.draftCount, 1);
  assert.equal(after.unkCount, REGISTRY.length - 2);

  const exported = buildBackupPayload();
  assert.equal(exported.schema, "psy-tools-local-hub-v1");
  assert.equal(exported.keyCount, 2);
});

test("psychology/qa.html: valid JS and all listed PAGE_SPEC paths exist on disk", () => {
  const html = read("psychology/qa.html");
  const js = extractInlineScript(html);
  new vm.Script(js);
  const match = js.match(/const PAGE_SPEC = (\[[\s\S]*?\]);/);
  assert.ok(match, "PAGE_SPEC defined in psychology/qa.html");
  const spec = vm.runInNewContext(match[1]);
  assert.ok(spec.length >= 34, "covers full psychology catalog and upgraded methodologies");
  for (const entry of spec) {
    const resolved = path.resolve(ROOT, "psychology", entry.path);
    const targetFile = entry.path.endsWith("/") ? path.join(resolved, "index.html") : resolved;
    assert.ok(fs.existsSync(targetFile), `QA target exists: ${entry.path} -> ${targetFile}`);
  }
});

test("assets/psy-export.js generates spec-valid binary PDF 1.4 with exact xref offsets and zero network calls", () => {
  const src = read("assets/psy-export.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(src), "psy-export.js has zero network requests");
  const psyExport = require(path.join(ROOT, "assets/psy-export.js"));
  assert.equal(typeof psyExport.buildPdfFromJpeg, "function");
  assert.equal(typeof psyExport.exportPng, "function");
  assert.equal(typeof psyExport.exportPdf, "function");

  // Minimal synthetic JPEG-like byte payload to verify PDF 1.4 framing and xref byte offsets
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
  const pdfBytes = psyExport.buildPdfFromJpeg(fakeJpeg, 1240, 1754);
  assert.ok(pdfBytes instanceof Uint8Array);
  const latin1 = Buffer.from(pdfBytes).toString("latin1");

  assert.ok(latin1.startsWith("%PDF-1.4\n"), "starts with %PDF-1.4");
  assert.ok(latin1.includes("/Filter /DCTDecode"), "embeds JPEG via DCTDecode");
  assert.ok(latin1.includes("/Width 1240 /Height 1754"), "records image dimensions");
  assert.ok(latin1.includes("/Length " + fakeJpeg.length), "records exact JPEG byte length");
  assert.ok(latin1.trimEnd().endsWith("%%EOF"), "ends with %%EOF");

  const startXrefMatch = latin1.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(startXrefMatch, "contains startxref offset");
  const xrefPos = Number(startXrefMatch[1]);
  assert.equal(latin1.slice(xrefPos, xrefPos + 4), "xref", "startxref points to exact xref byte offset");

  const objMatches = [...latin1.slice(xrefPos).matchAll(/^(\d{10}) 00000 n $/gm)];
  assert.equal(objMatches.length, 5, "has 5 PDF object entries in xref");
  objMatches.forEach((m, idx) => {
    const off = Number(m[1]);
    assert.equal(latin1.slice(off, off + 8), `${idx + 1} 0 obj\n`, `xref entry ${idx + 1} points exactly to object ${idx + 1}`);
  });
});

test("all 9 new methodologies, profile-hub, 8 core methodologies, moreno and iq-lab wire psy-export.js with PNG/PDF export", () => {
  const targets = [
    "psychology/burnout-energy/index.html",
    "psychology/conflict-styles/index.html",
    "psychology/big-five-facets/index.html",
    "psychology/emotional-compass/index.html",
    "psychology/values-compass/index.html",
    "psychology/coping-strategies/index.html",
    "psychology/cognitive-traps/index.html",
    "psychology/attachment-boundaries/index.html",
    "psychology/procrastination-focus/index.html",
    "psychology/profile-hub.html",
    "psychology/moreno-sociometry/index.html",
    "psychology/iq-lab/index.html",
    "cattell/index.html",
    "gerchikov/index.html",
    "dellinger/index.html",
    "color-temperament-test/index.html",
    "candidate-wheel/index.html",
    "skills/index.html",
    "activity-health/index.html",
    "work-relations/index.html"
  ];
  for (const rel of targets) {
    const html = read(rel);
    new vm.Script(extractInlineScript(html));
    assert.match(html, /assets\/psy-export\.js/, `${rel} loads psy-export.js`);
    assert.match(html, /exportPdf/, `${rel} wires PDF export`);
  }
});

test("resilience-adaptability methodology: 24 balanced items, 6 pillars, Residual exclusion and zero network calls", () => {
  const html = read("psychology/resilience-adaptability/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /assets\/psy-export\.js/);
  assert.match(html, /@media print/);
  const { ITEMS, PILLARS, calculateResilience } = loadLogicInVm(html, ["ITEMS", "PILLARS", "calculateResilience"]);
  assert.equal(ITEMS.length, 24);
  assert.equal(PILLARS.length, 6);
  assert.equal(ITEMS.filter(i => i.rev).length, 8);

  const maxAns = ITEMS.map(it => (it.rev ? 1 : 5));
  const hi = calculateResilience(maxAns);
  for (const p of hi.list) assert.equal(p.pct, 100);
  assert.equal(hi.unkCount, 0);

  const withResidual = maxAns.slice();
  withResidual[0] = null;
  withResidual[1] = null;
  const res = calculateResilience(withResidual);
  assert.equal(res.unkCount, 2);
  assert.equal(res.byPillar.bounce.n, 2);
  assert.equal(res.byPillar.bounce.pct, 100);
});

test("decision-biases methodology: 12 scenarios + 12 self items, 6 biases and blindSpot detection", () => {
  const html = read("psychology/decision-biases/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /assets\/psy-export\.js/);
  const { SCENARIOS, SELF_ITEMS, BIASES, calculateBiases } = loadLogicInVm(html, ["SCENARIOS", "SELF_ITEMS", "BIASES", "calculateBiases"]);
  assert.equal(SCENARIOS.length, 12);
  assert.equal(SELF_ITEMS.length, 12);
  assert.equal(BIASES.length, 6);

  // Pick calibrated option (index 2, w=0) in all scenarios and 0 in self-report -> 0%
  const low = calculateBiases(Array(12).fill(2), Array(12).fill(0));
  for (const b of low.list) {
    assert.equal(b.scPct, 0);
    assert.equal(b.sfPct, 0);
  }

  // Pick biased option (index 0, w=2) for sunk scenarios only, 0 in self-report -> blindSpot = sunk (+100 gap)
  const scA = SCENARIOS.map(sc => (sc.b === "sunk" ? 0 : 2));
  const blind = calculateBiases(scA, Array(12).fill(0));
  assert.equal(blind.blindSpot.id, "sunk");
  assert.equal(blind.blindSpot.blindGap, 100);
});

test("sleep-recovery methodology: 24 items, 6 dimensions, Residual handling and reverse scoring", () => {
  const html = read("psychology/sleep-recovery/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /assets\/psy-export\.js/);
  const { ITEMS, DIMS, calculateSleepRecovery } = loadLogicInVm(html, ["ITEMS", "DIMS", "calculateSleepRecovery"]);
  assert.equal(ITEMS.length, 24);
  assert.equal(DIMS.length, 6);

  const optimal = ITEMS.map(it => (it.rev ? 1 : 5));
  const res = calculateSleepRecovery(optimal);
  for (const d of res.list) assert.equal(d.pct, 100);

  const withUnk = optimal.slice();
  for (let i = 0; i < 4; i++) withUnk[i] = null; // All regularity items Residual
  const resUnk = calculateSleepRecovery(withUnk);
  assert.equal(resUnk.unkCount, 4);
  assert.equal(resUnk.byDim.regularity.pct, null);
});

test("communication-compass methodology: 16 self items + 8 dialogue cases, 4 contours and scoring", () => {
  const html = read("psychology/communication-compass/index.html");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(html), "no network requests");
  assert.match(html, /assets\/psy-export\.js/);
  const { SELF_ITEMS, CASES, CONTOURS, calculateDialogue } = loadLogicInVm(html, ["SELF_ITEMS", "CASES", "CONTOURS", "calculateDialogue"]);
  assert.equal(SELF_ITEMS.length, 16);
  assert.equal(CASES.length, 8);
  assert.equal(CONTOURS.length, 4);

  const bestSelf = SELF_ITEMS.map(it => (it.rev ? 0 : 4));
  const bestCases = CASES.map(() => 0); // index 0 has s=2
  const res = calculateDialogue(bestSelf, bestCases);
  for (const c of CONTOURS) {
    assert.equal(res[c.id].selfPct, 100);
    assert.equal(res[c.id].casePct, 100);
  }
});

test("Wave 2 parity: all 13 new methodologies support PNG/PDF/JSON import, catalog filter works, and migrated charts support direct PDF", () => {
  const all13 = [
    "burnout-energy",
    "conflict-styles",
    "big-five-facets",
    "emotional-compass",
    "values-compass",
    "coping-strategies",
    "cognitive-traps",
    "attachment-boundaries",
    "procrastination-focus",
    "resilience-adaptability",
    "decision-biases",
    "sleep-recovery",
    "communication-compass"
  ];
  const catalog = read("psychology/index.html");
  const rootIndex = read("index.html");
  const readme = read("README.md");
  assert.match(catalog, /id="catSearch"/, "psychology/index.html includes instant search");
  assert.match(catalog, /id="catFilters"/, "psychology/index.html includes category filter chips");
  new vm.Script(extractInlineScript(catalog));

  for (const slug of all13) {
    const html = read(`psychology/${slug}/index.html`);
    new vm.Script(extractInlineScript(html));
    assert.match(html, /assets\/psy-export\.js/, `${slug} loads psy-export.js`);
    assert.match(html, /expPngBtn/, `${slug} has PNG export button`);
    assert.match(html, /expPdfBtn/, `${slug} has PDF export button`);
    assert.match(html, /impJson/, `${slug} supports JSON import`);
    assert.ok(catalog.includes(`./${slug}/`), `psychology/index.html links ${slug}`);
    assert.ok(rootIndex.includes(`./psychology/${slug}/`), `index.html links ${slug}`);
    assert.ok(readme.includes(`./psychology/${slug}/`), `README.md documents ${slug}`);
  }

  for (const m of ["motivation-wheel", "belov-temperament", "psychogeometry"]) {
    const html = read(`psychology/${m}/index.html`);
    new vm.Script(extractInlineScript(html));
    assert.match(html, /assets\/psy-export\.js/, `${m} loads psy-export.js`);
    assert.match(html, /id="pdfDirect"/, `${m} includes direct PDF export`);
  }
});

test("assets/psy-menu.js: zero network calls, all menu links resolve on disk, search/filter works, mounted across 41 pages", () => {
  const src = read("assets/psy-menu.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(src), "psy-menu.js has zero network requests");
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  assert.equal(menu.MENU_SECTIONS.length, 6);
  assert.ok(menu.CATEGORY_CHIPS.length >= 6);

  let totalLinks = 0;
  for (const sec of menu.MENU_SECTIONS) {
    for (const item of sec.items) {
      totalLinks++;
      const cleanPath = item.path.split("?")[0];
      const full = cleanPath === ""
        ? path.join(ROOT, "index.html")
        : (cleanPath.endsWith("/") ? path.join(ROOT, cleanPath, "index.html") : path.join(ROOT, cleanPath));
      assert.ok(fs.existsSync(full), `Menu link target exists: ${item.path} -> ${full}`);
    }
  }
  assert.ok(totalLinks >= 62, "menu covers full catalog including 18 balance wheels");

  const sleepRes = menu.filterSections("сон", "all");
  assert.ok(sleepRes.some(s => s.items.some(i => i.path === "psychology/sleep-recovery/")), "search finds sleep-recovery");
  const emptyRes = menu.filterSections("zz_no_such_tool_999", "all");
  assert.equal(emptyRes.length, 0, "empty search returns []");

  const mountedPages = [
    "index.html",
    "psychology/index.html",
    "psychology/profile-hub.html",
    "psychology/qa.html",
    "cattell/index.html",
    "gerchikov/index.html",
    "dellinger/index.html",
    "color-temperament-test/index.html",
    "candidate-wheel/index.html",
    "skills/index.html",
    "activity-health/index.html",
    "work-relations/index.html",
    "trainer/index.html"
  ];
  for (const rel of mountedPages) {
    const html = read(rel);
    assert.match(html, /assets\/psy-menu\.js/, `${rel} mounts psy-menu.js`);
  }
  const catalog = read("psychology/index.html");
  assert.match(catalog, /id="goalButtons"/, "psychology/index.html has guided methodology selector");
  new vm.Script(extractInlineScript(catalog));
});

test("Balance Wheels (wheel/) ecosystem: unified nav, universal PNG/PDF export, full cabinet discovery, profile-hub and catalog integration", () => {
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  assert.equal(menu.hasMeaningfulValue("[null,null,null]"), false, "psy-menu respects UNKNOWN != ABSENT for null-only arrays");
  assert.equal(menu.hasMeaningfulValue("[null,7,null]"), true, "psy-menu detects partially rated wheel");
  const wheelFiltered = menu.filterSections("", "wheels");
  assert.ok(wheelFiltered.some(s => s.id === "wheels" && s.items.length === 18), "psy-menu includes all 18 wheel links");

  // wheel/wheel-nav.js checks
  const wnavSrc = read("wheel/wheel-nav.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(wnavSrc), "wheel-nav.js has zero network calls");
  assert.match(wnavSrc, /assets\/psy-export\.js/, "wheel-nav.js wires universal PNG/PDF export");
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));
  assert.equal(wnav.hasMeaningfulValue("[null,null]"), false, "wheel-nav respects UNKNOWN != ABSENT");
  for (const sec of wnav.SECTIONS) {
    for (const item of sec.items) {
      const cleanPath = item.path.split("?")[0];
      const full = cleanPath === ""
        ? path.join(ROOT, "index.html")
        : (cleanPath.endsWith("/") ? path.join(ROOT, cleanPath, "index.html") : path.join(ROOT, cleanPath));
      assert.ok(fs.existsSync(full), `wheel-nav target exists on disk: ${item.path}`);
    }
  }

  // wheel/hub.html checks
  const hubHtml = read("wheel/hub.html");
  new vm.Script(extractInlineScript(hubHtml));
  assert.match(hubHtml, /id="hubSearch"/, "wheel/hub.html has instant search");
  assert.match(hubHtml, /id="all-wheels"/, "wheel/hub.html preserves required QA ID all-wheels");
  assert.match(hubHtml, /id="wheels-list"/, "wheel/hub.html preserves required QA ID wheels-list");
  assert.ok(!hubHtml.includes('href="/psy-tools/'), "wheel/hub.html uses portable relative links");

  // wheel/cabinet.html checks
  const cabHtml = read("wheel/cabinet.html");
  new vm.Script(extractInlineScript(cabHtml));
  assert.match(cabHtml, /id="exportPdfBtn"/, "wheel/cabinet.html includes PDF summary export");
  for (const keyName of [
    "wheelFearV3Values",
    "wheelSexualityV3Values",
    "wheelDestructivenessV3Values",
    "wheelBalanceSelfAwarenessValues",
    "wheelBalanceCustomV1",
    "wheelBalanceVirtuesV1",
    "psyToolsHabitFrequencyV1",
    "psyToolsSoftSkillsV1"
  ]) {
    assert.ok(cabHtml.includes(keyName), `wheel/cabinet.html discovers ${keyName}`);
  }

  // psychology/index.html checks (including .goal-btn regression!)
  const catHtml = read("psychology/index.html");
  new vm.Script(extractInlineScript(catHtml));
  assert.match(catHtml, /data-cat="wheels"/, "psychology/index.html has Balance Wheels category filter");
  assert.match(catHtml, /data-goal="balance"/, "psychology/index.html has Balance Wheels goal preset");
  assert.match(catHtml, /href="\.\.\/wheel\/custom\/"/, "psychology/index.html lists wheel constructor");
  assert.match(catHtml, /href="\.\.\/wheel\/virtues\/"/, "psychology/index.html lists virtues wheel");
  const goalPos = catHtml.indexOf('document.querySelectorAll(".goal-btn")');
  const chipClosePos = catHtml.indexOf("applyFilter();\n    });\n  });");
  assert.ok(goalPos > chipClosePos && chipClosePos > 0, ".goal-btn handler is NOT nested inside .cat-chip click handler");

  // psychology/profile-hub.html checks (UNKNOWN != ABSENT + Balance Wheels)
  const phHtml = read("psychology/profile-hub.html");
  const phScript = extractInlineScript(phHtml);
  new vm.Script(phScript);
  assert.match(phHtml, /group:\s*"Колёса баланса"/, "profile-hub.html includes Balance Wheels group");
  assert.match(phHtml, /data-filter="wheels"/, "profile-hub.html has Balance Wheels filter chip");
  const { inspectRegistry, applyBackupPayload } = loadLogicInVm(phHtml, ["inspectRegistry", "applyBackupPayload"]);
  applyBackupPayload({
    schema: "psy-tools-local-hub-v1",
    data: {
      wheelBalanceV3Values: "[null,null,null,null,null,null,null,null,null]",
      wheelNestedV2_health_Values: "[8,7,null,6,9,7,null,8]",
      wheelFearV3Values: "[5,4,6]"
    }
  });
  const rep = inspectRegistry();
  const mainW = rep.items.find(i => i.meta.id === "wheel-main");
  const healthW = rep.items.find(i => i.meta.id === "wheel-health");
  const fearW = rep.items.find(i => i.meta.id === "wheel-fear");
  assert.equal(mainW.state, "unknown", "all-null wheel array stays UNKNOWN (Residual)");
  assert.equal(healthW.state, "data", "partially rated wheel array is detected as data");
  assert.match(healthW.summary, /6\/8/, "health wheel summary reports 6/8 rated rays");
  assert.match(healthW.summary, /Остаток: 2/, "health wheel summary explicitly reports 2 Residual rays");
  assert.equal(fearW.state, "data", "thematic wheel (fear) is detected in unified profile-hub");
});

test("Wave 4 (7 new percentage + pie-chart methodologies): syntax, zero network, 100% pie math, Residual semantics, PNG/PDF/JSON parity & full wiring", () => {
  const specs = [
    { slug: "gerchikov-modern", itemCount: 25, scaleCount: 5, unkVal: 0, sampleVal: 4, pieProp: "scales", histKey: "psy_gerchikov_modern_hist_v1" },
    { slug: "belov-modern", itemCount: 80, scaleCount: 4, unkVal: -1, sampleVal: 2, pieProp: "scales", histKey: "psy_belov_modern_hist_v1" },
    { slug: "psychotypes", itemCount: 40, scaleCount: 8, unkVal: 0, sampleVal: 4, pieProp: "scales", histKey: "psy_psychotypes_hist_v1" },
    { slug: "cognitive-rigidity", itemCount: 34, scaleCount: 5, unkVal: 0, sampleVal: 4, pieProp: "scales", histKey: "psy_cog_rigidity_hist_v1" },
    { slug: "impostor-calibration", itemCount: 24, scaleCount: 4, unkVal: 0, sampleVal: 4, pieProp: "scales", histKey: "psy_impostor_hist_v1" },
    { slug: "locus-control", itemCount: 24, scaleCount: 6, unkVal: 0, sampleVal: 4, pieProp: "pieShares", histKey: "psy_locus_hist_v1" },
    { slug: "stress-triggers", itemCount: 24, scaleCount: 4, unkVal: 0, sampleVal: 4, pieProp: "scales", histKey: "psy_stress_triggers_hist_v1" }
  ];

  const catalog = read("psychology/index.html");
  const rootIndex = read("index.html");
  const qaHtml = read("psychology/qa.html");
  const profileHub = read("psychology/profile-hub.html");
  const readme = read("README.md");
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));

  const newSection = menu.MENU_SECTIONS.find(s => s.id === "new");
  assert.ok(newSection && newSection.items.length === 50, "psy-menu 'new' section has all 50 methodologies");

  for (const sp of specs) {
    const rel = `psychology/${sp.slug}/index.html`;
    const html = read(rel);
    const js = extractInlineScript(html);

    // Syntax & offline safety
    new vm.Script(js);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(js), `${rel} has zero network calls`);
    assert.ok(!/https?:\/\//i.test(js), `${rel} script has zero external URLs`);

    // UI & export parity
    assert.match(html, /assets\/yugatneo-theme\.css/, `${rel} links shared theme`);
    assert.match(html, /assets\/psy-export\.js/, `${rel} links psy-export.js`);
    assert.match(html, /assets\/psy-menu\.js/, `${rel} mounts psy-menu.js`);
    assert.match(html, /id="pieSvg"/, `${rel} renders SVG pie/donut chart`);
    assert.match(html, /exportPdf/, `${rel} supports direct PDF export`);
    assert.match(html, /exportPng/, `${rel} supports direct PNG export`);
    assert.match(html, /handleJsonImport|impJson/, `${rel} supports JSON import`);
    assert.match(html, /expCsvBtn/, `${rel} supports CSV export`);

    // Functional math & Residual verification inside VM
    const { ITEMS, computeResult, roundShares100 } = loadLogicInVm(html, ["ITEMS", "computeResult", "roundShares100"]);
    assert.equal(ITEMS.length, sp.itemCount, `${sp.slug} has ${sp.itemCount} items`);

    // 1) Mixed realistic answers -> shares sum to exact 100.0%
    const mixed = ITEMS.map((_, i) => {
      if (sp.slug === "belov-modern") return [2, 1, 0, 2, 1][i % 5];
      return [5, 4, 3, 2, 4, 1][i % 6];
    });
    const res = computeResult(mixed);
    assert.equal(res.scales.length, sp.scaleCount, `${sp.slug} outputs ${sp.scaleCount} scales`);
    assert.equal(res.unkCount, 0, `${sp.slug} has 0 residual when all answered`);
    const pieList = res[sp.pieProp];
    const pieSum = Math.round(pieList.reduce((a, s) => a + s.share, 0) * 10) / 10;
    assert.equal(pieSum, 100, `${sp.slug} pie chart shares sum to exactly 100.0% (got ${pieSum})`);

    // 2) Hamilton rounding stability check
    const r3 = roundShares100([1, 1, 1]);
    assert.equal(Math.round(r3.reduce((a, b) => a + b, 0) * 10) / 10, 100, `${sp.slug} roundShares100 sums to 100.0`);

    // 3) All Residual (UNKNOWN != ABSENT) -> intensities stay null, unkCount === itemCount
    const allUnk = new Array(sp.itemCount).fill(sp.unkVal);
    const unkRes = computeResult(allUnk);
    assert.equal(unkRes.unkCount, sp.itemCount, `${sp.slug} counts all ${sp.itemCount} Residual items`);
    assert.ok(unkRes.scales.every(s => s.intensity === null), `${sp.slug} keeps all intensities null under UNKNOWN != ABSENT`);

    // 4) Wiring checks across catalogs, nav, QA, profile-hub, README
    assert.ok(catalog.includes(`./${sp.slug}/`), `psychology/index.html links ${sp.slug}`);
    assert.ok(rootIndex.includes(`./psychology/${sp.slug}/`), `index.html links ${sp.slug}`);
    assert.ok(qaHtml.includes(`./${sp.slug}/`), `psychology/qa.html lists ${sp.slug}`);
    assert.ok(profileHub.includes(sp.histKey), `psychology/profile-hub.html tracks ${sp.histKey}`);
    assert.ok(readme.includes(`./psychology/${sp.slug}/`), `README.md documents ${sp.slug}`);
    assert.ok(newSection.items.some(i => i.path === `psychology/${sp.slug}/`), `psy-menu includes ${sp.slug}`);
    assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === `psychology/${sp.slug}/`)), `wheel-nav includes ${sp.slug}`);
  }

  // Verify profile-hub inspects the new methodologies cleanly
  const { inspectRegistry, applyBackupPayload } = loadLogicInVm(profileHub, ["inspectRegistry", "applyBackupPayload"]);
  applyBackupPayload({
    schema: "psy-tools-local-hub-v1",
    data: {
      psy_gerchikov_modern_hist_v1: JSON.stringify([{ date: "2026-12-12T10:00:00Z", top: "Профессиональный", topShare: 34.5, second: "Хозяйский" }]),
      psy_belov_modern_hist_v1: JSON.stringify([{ date: "2026-12-12T10:00:00Z", formula: "Т = 30.0% Х + 35.0% С + 20.0% Ф + 15.0% М", top: "Сангвиник" }]),
      psy_cog_rigidity_hist_v1: JSON.stringify([{ date: "2026-12-12T10:00:00Z", rigidityPct: 42, flexibilityPct: 58, top: "Когнитивная инертность" }]),
      psy_locus_hist_v1: JSON.stringify([{ date: "2026-12-12T10:00:00Z", intShare: 64.5, extShare: 35.5 }])
    }
  });
  const hubReport = inspectRegistry();
  for (const id of ["gerchikov-modern", "belov-modern", "cognitive-rigidity", "locus-control"]) {
    const entry = hubReport.items.find(i => i.meta.id === id);
    assert.ok(entry && entry.state === "data", `profile-hub detects saved state for ${id}`);
  }
  const untouched = hubReport.items.find(i => i.meta.id === "stress-triggers");
  assert.ok(untouched && untouched.state === "unknown", "profile-hub keeps untouched new tool as UNKNOWN (Residual)");
});

test("Wave 5: top methodologies menu + bottom Ambivalent Solipsism spoiler on index.html, psy-engine.js, and 50 modern methodologies", () => {
  // 1. index.html layout checks
  const rootIndex = read("index.html");
  new vm.Script(extractInlineScript(rootIndex));
  const menuPos = rootIndex.indexOf('id="tools-menu"');
  const toolsPos = rootIndex.indexOf('id="tools"');
  const spoilerPos = rootIndex.indexOf('<details id="ambivalent-solipsism"');
  const conceptPos = rootIndex.indexOf('id="concept"');
  const lawsPos = rootIndex.indexOf('id="laws"');
  assert.ok(menuPos > 0 && toolsPos > menuPos, "index.html places methodologies menu at the top");
  assert.ok(spoilerPos > toolsPos, "index.html moves Ambivalent Solipsism below the methodologies menu");
  assert.ok(conceptPos > spoilerPos && lawsPos > spoilerPos, "Ambivalent Solipsism sections live inside bottom spoiler");
  assert.ok(!/<details\s+id="ambivalent-solipsism"[^>]*\bopen\b/.test(rootIndex), "Ambivalent Solipsism spoiler is collapsed by default");
  assert.match(rootIndex, /id="homeSearch"/, "index.html has instant search in top menu");
  assert.match(rootIndex, /id="homeCatFilters"/, "index.html has category filter chips in top menu");

  // 2. assets/psy-engine.js checks
  const engineSrc = read("assets/psy-engine.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(engineSrc), "assets/psy-engine.js has zero network calls");
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  assert.equal(typeof engine.computeResult, "function");
  assert.equal(typeof engine.roundShares100, "function");

  // 3. Verify all 30 Wave-5 methodologies (bringing total modern methodologies to 50)
  const wave5Slugs = [
    "perfectionism-profile", "attention-executive", "critical-thinking", "learning-styles", "creativity-divergent",
    "uncertainty-tolerance", "rumination-worry", "digital-wellbeing", "habit-architecture", "chronotype-energy",
    "self-compassion", "time-perspective", "flow-engagement", "assertiveness-rights", "trust-safety",
    "empathy-contours", "social-energy", "manipulation-shield", "love-care-languages", "negotiation-style",
    "career-anchors", "leadership-styles", "team-roles", "self-efficacy", "meaning-purpose",
    "change-readiness", "financial-psychology", "boundary-audit", "inner-roles-transactional", "life-satisfaction"
  ];

  const catalog = read("psychology/index.html");
  const qaHtml = read("psychology/qa.html");
  const profileHub = read("psychology/profile-hub.html");
  const readme = read("README.md");
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));
  const newSection = menu.MENU_SECTIONS.find(s => s.id === "new");
  assert.equal(newSection.items.length, 50, "psy-menu exposes exactly 50 modern methodologies");

  const seenKeys = new Set();
  for (const slug of wave5Slugs) {
    const rel = `psychology/${slug}/index.html`;
    const html = read(rel);
    const js = extractInlineScript(html);
    new vm.Script(js);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest/.test(js), `${rel} has zero network calls`);
    assert.match(html, /assets\/yugatneo-theme\.css/, `${rel} links shared theme`);
    assert.match(html, /assets\/psy-export\.js/, `${rel} links psy-export.js`);
    assert.match(html, /assets\/psy-engine\.js/, `${rel} links psy-engine.js`);
    assert.match(html, /assets\/psy-menu\.js/, `${rel} links psy-menu.js`);

    // Extract CONFIG inside isolated sandbox
    let captured = null;
    const sb = { window: { PsyEngine: { mount(c) { captured = c; } } } };
    vm.runInNewContext(js, sb, { timeout: 1000 });
    assert.ok(captured && captured.slug === slug, `${slug} passes valid CONFIG to PsyEngine.mount`);
    assert.ok(captured.items.length >= 20, `${slug} has at least 20 modern items`);
    assert.ok(captured.scales.length >= 4, `${slug} has at least 4 scales`);
    assert.ok(!seenKeys.has(captured.histKey), `${slug} has unique histKey ${captured.histKey}`);
    seenKeys.add(captured.histKey);

    // Compute realistic answers -> 100.0% pie shares
    const mixed = captured.items.map((_, i) => [5, 4, 3, 2, 4, 1][i % 6]);
    const res = engine.computeResult(captured, mixed);
    const sumShare = Math.round(res.scales.reduce((a, s) => a + s.share, 0) * 10) / 10;
    assert.equal(sumShare, 100, `${slug} pie shares sum to 100.0%`);
    assert.equal(res.unkCount, 0, `${slug} has 0 residual when all answered`);

    // Compute all-Residual -> intensities stay null (UNKNOWN != ABSENT)
    const allUnk = new Array(captured.items.length).fill(0);
    const unkRes = engine.computeResult(captured, allUnk);
    assert.equal(unkRes.unkCount, captured.items.length, `${slug} tracks all Residual items`);
    assert.equal(unkRes.overallPct, null, `${slug} keeps overallPct null under UNKNOWN != ABSENT`);
    assert.ok(unkRes.scales.every(s => s.intensity === null), `${slug} keeps all scale intensities null`);

    // Full wiring checks
    assert.ok(rootIndex.includes(`./psychology/${slug}/`), `index.html links ${slug}`);
    assert.ok(catalog.includes(`./${slug}/`), `psychology/index.html links ${slug}`);
    assert.ok(qaHtml.includes(`./${slug}/`), `psychology/qa.html lists ${slug}`);
    assert.ok(profileHub.includes(captured.histKey), `profile-hub.html tracks ${captured.histKey}`);
    assert.ok(readme.includes(`./psychology/${slug}/`), `README.md documents ${slug}`);
    assert.ok(newSection.items.some(i => i.path === `psychology/${slug}/`), `psy-menu includes ${slug}`);
    assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === `psychology/${slug}/`)), `wheel-nav includes ${slug}`);
  }
});

test("Wave 6: universal stopwatch (psy-timer.js), IQ test (32 items + Raven matrices), Susan Dellinger & 5 new projective methodologies", () => {
  // 1. PsyTimer unit tests
  const timerSrc = read("assets/psy-timer.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(timerSrc), "psy-timer.js is strictly offline");
  const PsyTimer = require(path.join(ROOT, "assets/psy-timer.js"));
  assert.equal(PsyTimer.formatClock(0), "00:00");
  assert.equal(PsyTimer.formatClock(134000), "02:14");
  assert.equal(PsyTimer.formatClock(3665000), "1:01:05");
  assert.equal(PsyTimer.formatHuman(134000), "2 мин 14 сек");
  assert.match(PsyTimer.formatPace(60000, 10), /6\.0 сек/);

  let fakeNow = 1000;
  const sw = PsyTimer.create({ now: () => fakeNow });
  sw.start(false);
  fakeNow += 5000;
  assert.equal(sw.getElapsedMs(), 5000, "stopwatch tracks elapsed ms");
  sw.pause();
  fakeNow += 10000;
  assert.equal(sw.getElapsedMs(), 5000, "stopwatch freezes while paused");
  sw.resume();
  fakeNow += 3000;
  const finalMs = sw.stop();
  assert.equal(finalMs, 8000, "stopwatch resumes and stops accurately");
  sw.reset(0);
  assert.equal(sw.getElapsedMs(), 0, "stopwatch resets to 0");

  // 2. psy-engine.js native stopwatch integration
  const engSrc = read("assets/psy-engine.js");
  assert.ok(engSrc.includes("quizTimerPill") && engSrc.includes("Время прохождения"), "psy-engine.js integrates native stopwatch");

  // 3. Evaluate inline logic of each of the 7 new pages
  const loadPageExports = (rel) => {
    const html = read(rel);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(html), `${rel} has zero network/external URLs`);
    assert.match(html, /assets\/psy-timer\.js/, `${rel} links psy-timer.js`);
    assert.match(html, /assets\/psy-export\.js/, `${rel} links psy-export.js`);
    assert.match(html, /assets\/psy-menu\.js/, `${rel} links psy-menu.js`);
    assert.ok(html.includes("Reality = Model + Residual"), `${rel} includes Reality = Model + Residual`);
    assert.ok(html.includes("UNKNOWN != ABSENT"), `${rel} includes UNKNOWN != ABSENT`);
    assert.ok(html.includes("Другой — реален"), `${rel} includes Другой — реален`);
    const scripts = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .map(m => m[1])
      .filter(s => s.trim().length > 0);
    assert.ok(scripts.length >= 1, `${rel} has inline script`);
    const code = scripts[scripts.length - 1];
    new vm.Script(code, { filename: rel });
    const mod = { exports: {} };
    vm.runInNewContext(code, { module: mod, exports: mod.exports, PsyTimer, window: { PsyTimer }, console, Math, Date, Array, Object, Number, String, JSON });
    return { html, exp: mod.exports };
  };

  // 3a. IQ test (32 verified items + Raven SVG matrices)
  const { exp: iqExp } = loadPageExports("psychology/iq-test/index.html");
  assert.equal(iqExp.DOMAINS.length, 4, "IQ test has 4 cognitive domains");
  assert.equal(iqExp.QUESTIONS.length, 32, "IQ test has 32 questions");
  assert.equal(iqExp.QUESTIONS.filter(q => q.express).length, 16, "IQ test has 16 express questions");
  for (const dom of iqExp.DOMAINS) {
    assert.equal(iqExp.QUESTIONS.filter(q => q.domain === dom.id).length, 8, `IQ domain ${dom.id} has 8 questions`);
  }
  for (const q of iqExp.QUESTIONS) {
    const optCount = q.svgOptions ? q.svgOptions.length : q.options.length;
    assert.equal(optCount, 4, `IQ ${q.id} has 4 options`);
    assert.ok(q.ans >= 0 && q.ans < 4, `IQ ${q.id} has valid ans index`);
    assert.ok(q.exp && q.exp.length > 10, `IQ ${q.id} has explanation`);
    if (q.domain === "matrix") {
      assert.equal(q.matrix.length, 8, `IQ matrix ${q.id} has 8 cells (3x3 minus ?)`);
      assert.equal(q.svgOptions.length, 4, `IQ matrix ${q.id} has 4 SVG options`);
    }
  }
  const iqAllRight = iqExp.computeIqResult(iqExp.QUESTIONS, iqExp.QUESTIONS.map(q => q.ans), 420000, "full");
  const iqHalf = iqExp.computeIqResult(iqExp.QUESTIONS, iqExp.QUESTIONS.map((q, i) => i % 2 === 0 ? q.ans : (q.ans + 1) % 4), 300000, "full");
  const iqAllSkip = iqExp.computeIqResult(iqExp.QUESTIONS, new Array(32).fill(null), 15000, "full");
  assert.equal(iqAllRight.iq, 145, "all right yields IQ 145");
  assert.equal(iqAllRight.correct, 32);
  assert.equal(iqAllRight.durationClock, "07:00");
  assert.ok(iqHalf.iq >= 95 && iqHalf.iq <= 112, `half right yields average IQ range, got ${iqHalf.iq}`);
  assert.equal(iqAllSkip.iq, 70, "all skipped yields base floor IQ 70");
  assert.equal(iqAllSkip.skipped, 32, "all skipped recorded in Residual");
  assert.equal(Math.round(iqAllRight.domains.reduce((a, d) => a + d.share, 0) * 10) / 10, 100, "IQ pie shares sum to 100%");

  // 3b. Susan Dellinger
  const { exp: delExp } = loadPageExports("psychology/susan-dellinger/index.html");
  assert.equal(delExp.SHAPES.length, 5);
  assert.equal(delExp.ITEMS.length, 15);
  const delQuick = delExp.computeDellingerResult(["triangle", "zigzag", "square", "circle", "rectangle"], "quick", null, { totalMs: 65000 });
  assert.equal(delQuick.leadId, "triangle");
  assert.equal(delQuick.shadowId, "rectangle");
  assert.equal(delQuick.durationClock, "01:05");
  assert.equal(Math.round(delQuick.scales.reduce((a, s) => a + s.share, 0) * 10) / 10, 100, "Dellinger quick shares sum to 100%");
  const delFull = delExp.computeDellingerResult(["square", "circle", "triangle", "zigzag", "rectangle"], "full", new Array(15).fill(0), { totalMs: 120000, stage1Ms: 40000, stage2Ms: 80000 });
  assert.equal(delFull.unkCount, 15, "Dellinger tracks all Residual items in full mode");

  // 3c. 5 new projective methodologies
  const { exp: rorExp } = loadPageExports("psychology/rorschach-inkblots/index.html");
  assert.equal(rorExp.CARDS.length, 10);
  const rorRes = rorExp.computeRorschach(rorExp.CARDS.map((c, i) => ({ cardId: c.id, loc: i === 9 ? "UNK" : "W", det: "M", theme: "animal", assoc: "птица", cardMs: 5000 })), 50000);
  assert.equal(rorRes.unkCount, 1);
  assert.equal(rorRes.durationClock, "00:50");
  assert.equal(Math.round(rorRes.dets.reduce((a, d) => a + d.share, 0) * 10) / 10, 100);

  const { exp: tatExp } = loadPageExports("psychology/tat-stories/index.html");
  assert.equal(tatExp.SCENES.length, 8);
  const tatRes = tatExp.computeTat(tatExp.SCENES.map((s, i) => ({ sceneId: s.id, motive: i === 7 ? "UNK" : "achieve", outcome: "active", story: "шаг вперёд" })), 95000);
  assert.equal(tatRes.unkCount, 1);
  assert.equal(tatRes.durationClock, "01:35");
  assert.equal(Math.round(tatRes.motives.reduce((a, m) => a + m.share, 0) * 10) / 10, 100);

  const { exp: szExp } = loadPageExports("psychology/szondi-portraits/index.html");
  assert.equal(szExp.FACTORS.length, 8);
  const szRes = szExp.computeSzondi([
    { likes: ["h", "d"], dislikes: ["s", "e"] },
    { likes: ["h", "p"], dislikes: ["s", "k"] },
    { likes: ["d", "m"], dislikes: ["e", "k"] },
    { likes: ["h", "d"], dislikes: ["s", "hy"] }
  ], 88000);
  assert.equal(szRes.durationClock, "01:28");
  assert.equal(Math.round(szRes.factors.reduce((a, f) => a + f.share, 0) * 10) / 10, 100);

  const { exp: macExp } = loadPageExports("psychology/metaphor-cards/index.html");
  assert.equal(macExp.DECK.length, 24);
  const macRes = macExp.computeMacResult("Опора", 3, false, [
    { cardId: 1, slot: "Прошлое", tone: "calm", note: "ясность" },
    { cardId: 2, slot: "Настоящее", tone: "resource", note: "мост" },
    { cardId: 3, slot: "Шаг", tone: "UNK", note: "" }
  ], 112000);
  assert.equal(macRes.unkCount, 1);
  assert.equal(macRes.durationClock, "01:52");
  assert.equal(Math.round(macRes.tones.reduce((a, t) => a + t.share, 0) * 10) / 10, 100);

  const { exp: ctExp } = loadPageExports("psychology/cactus-tree-test/index.html");
  const ctRes = ctExp.computeCactusTree("cactus", { c1: "yes", c3: "yes", c5: "no", c6: "unk" }, "спокойный", "data:image/png;base64,", { totalMs: 140000, drawMs: 90000 });
  assert.equal(ctRes.durationClock, "02:20");
  assert.equal(Math.round(ctRes.themes.reduce((a, t) => a + t.share, 0) * 10) / 10, 100);

  // 4. Wiring across index.html, psy-menu.js, psychology/index.html, profile-hub.html, qa.html, wheel-nav.js, README.md
  const rootIndex = read("index.html");
  assert.ok(rootIndex.includes(".split(/\\s+/)"), "index.html filter splits categories by whitespace regex");
  assert.ok(rootIndex.includes('data-cat="projective"'), "index.html exposes Projective methodologies filter chip");

  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const menuSrc = read("assets/psy-menu.js");
  assert.ok(menuSrc.includes("assets/psy-timer.js"), "psy-menu.js loads psy-timer.js auto-stopwatch for legacy pages");
  const catalog = read("psychology/index.html");
  const profileHub = read("psychology/profile-hub.html");
  const qaHtml = read("psychology/qa.html");
  const readme = read("README.md");
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));

  const newSlugs = [
    "iq-test",
    "susan-dellinger",
    "rorschach-inkblots",
    "tat-stories",
    "szondi-portraits",
    "metaphor-cards",
    "cactus-tree-test"
  ];
  for (const slug of newSlugs) {
    assert.ok(rootIndex.includes(`./psychology/${slug}/`), `index.html links ${slug}`);
    assert.ok(catalog.includes(`./${slug}/`), `psychology/index.html links ${slug}`);
    assert.ok(profileHub.includes(`./${slug}/`), `profile-hub.html tracks ${slug}`);
    assert.ok(qaHtml.includes(`./${slug}/`), `qa.html lists ${slug}`);
    assert.ok(readme.includes(`psychology/${slug}/`), `README.md documents ${slug}`);
    assert.ok(menu.MENU_SECTIONS.some(s => s.items.some(i => i.path === `psychology/${slug}/`)), `psy-menu includes ${slug}`);
    assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === `psychology/${slug}/`)), `wheel-nav includes ${slug}`);
  }
});

test("Wave 7: smart offline search (PsySearch), full catalog coverage on index.html/psychology/wheel-nav, category-unlock during search, and stopwatch HUD fixes", () => {
  // 1. assets/psy-search.js checks
  const searchSrc = read("assets/psy-search.js");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(searchSrc), "psy-search.js has zero network/external URLs");
  const PsySearch = require(path.join(ROOT, "assets/psy-search.js"));

  assert.ok(PsySearch.matches("Делингер", { title: "Тест Сьюзен Деллингер", desc: "Психогеометрия" }), "doubled letter normalization: Делингер -> Деллингер");
  assert.ok(PsySearch.matches("Кеттел", { title: "Опросник Кеттелла (16PF)", desc: "16 факторов" }), "doubled letter normalization: Кеттел -> Кеттелла");
  assert.ok(PsySearch.matches("дождем", { title: "Человек под дождём", desc: "рисунок" }), "ё/е normalization: дождем -> дождём");
  assert.ok(PsySearch.matches("колеса здоровья", { title: "Колесо: Здоровье", desc: "сон питание энергия" }), "multi-word + ё/е: колеса здоровья");
  assert.ok(PsySearch.matches("тест на определение уровня iq", { title: "Тест на определение уровня IQ", desc: "матрицы Равена" }), "stop-word tolerance + multi-word IQ");
  assert.ok(PsySearch.matches("айкью", { title: "Тест на определение уровня IQ", desc: "матрицы" }), "Russian synonym: айкью -> IQ");
  assert.ok(PsySearch.matches("биг файв", { title: "Пятифакторный профиль (OCEAN)", desc: "личность" }), "Russian synonym: биг файв -> OCEAN");
  assert.ok(PsySearch.matches("зонди", { title: "Проективный тест Сонди", desc: "симпатии антипатии" }), "synonym: зонди -> Сонди");
  assert.ok(PsySearch.matches("мак", { title: "Метафорические ассоциативные карты (МАК)", desc: "24 карты" }), "synonym: мак -> МАК");
  assert.ok(PsySearch.matches("ltkkbyuth", { title: "Тест Сьюзен Деллингер", desc: "Психогеометрия" }), "wrong layout EN->RU: ltkkbyuth -> Деллингер");
  assert.ok(PsySearch.matches("uthxbrjd", { title: "Трудовая мотивация по Герчикову", desc: "работа" }), "wrong layout EN->RU: uthxbrjd -> Герчиков");
  assert.ok(PsySearch.matches("шй", { title: "Тест на определение уровня IQ", desc: "матрицы" }), "wrong layout RU->EN: шй -> IQ");
  assert.ok(PsySearch.matches("рошах", { title: "Проективный тест Роршаха", desc: "10 пятен" }), "typo tolerance: рошах -> Роршах");
  assert.ok(PsySearch.matches("герчеков", { title: "Трудовая мотивация по Герчикову", desc: "работа" }), "typo tolerance: герчеков -> Герчиков");
  assert.ok(PsySearch.matches("выгарание", { title: "Баланс ресурсов и выгорания (JD-R)", desc: "стресс" }), "typo tolerance: выгарание -> выгорание");
  assert.ok(PsySearch.matches("ригиднасть", { title: "Уровень ригидности и гибкости мышления", desc: "установки" }), "typo tolerance: ригиднасть -> ригидность");
  assert.equal(PsySearch.matches("zz_nonexistent_query_999", { title: "Тест Сьюзен Деллингер", desc: "фигуры" }), false, "nonexistent query does not match");

  // 2. psy-menu.js category-unlock + smart search
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const delFromWheels = menu.filterSections("Делингер", "wheels");
  assert.ok(delFromWheels.some(s => s.items.some(i => i.path === "psychology/susan-dellinger/")), "psy-menu unlocks category filter during search (Делингер while on wheels chip)");
  const iqFromEnergy = menu.filterSections("айкью", "energy");
  assert.ok(iqFromEnergy.some(s => s.items.some(i => i.path === "psychology/iq-test/")), "psy-menu finds IQ by Russian synonym across categories");
  const layoutFromAll = menu.filterSections("ltkkbyuth", "all");
  assert.ok(layoutFromAll.some(s => s.items.some(i => i.path === "psychology/susan-dellinger/")), "psy-menu handles wrong keyboard layout");
  const fearFromMind = menu.filterSections("колесо страхов", "mind");
  assert.ok(fearFromMind.some(s => s.items.some(i => i.path === "wheel/fear/")), "psy-menu finds wheel/fear/ across categories");

  // 3. wheel/wheel-nav.js full coverage + smart search
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));
  const luscherInWheelNav = wnav.filterSections("люшер", "spheres");
  assert.ok(luscherInWheelNav.some(s => s.items.some(i => i.path.startsWith("psychology/luscher-color/"))), "wheel-nav finds Люшер even when spheres chip is active");
  const delInWheelNav = wnav.filterSections("Делингер", "spheres");
  assert.ok(delInWheelNav.some(s => s.items.some(i => i.path === "psychology/susan-dellinger/")), "wheel-nav finds Susan Dellinger with 1-л typo");

  // 4. index.html full coverage (zero missing menu tools) + smart search wiring
  const rootIndex = read("index.html");
  new vm.Script(extractInlineScript(rootIndex));
  assert.match(rootIndex, /assets\/psy-search\.js/, "index.html loads psy-search.js");
  assert.match(rootIndex, /id="homeSearchClear"/, "index.html includes clear search button");
  assert.match(rootIndex, /id="homeEmpty"/, "index.html includes empty-state reset block");
  const homeToolHrefs = new Set([...rootIndex.matchAll(/<a class="tool"[^>]*href="([^"]+)"/g)].map(m => m[1].replace(/^\.\//, "").split("?")[0]));
  for (const sec of menu.MENU_SECTIONS) {
    for (const it of sec.items) {
      const clean = it.path.split("?")[0];
      if (!clean || clean === "psychology/profile-hub.html") continue;
      assert.ok(homeToolHrefs.has(clean), `index.html #homeToolsGrid contains ${clean} so homepage search finds it`);
    }
  }

  // 5. psychology/index.html full coverage + smart search wiring
  const psyIdx = read("psychology/index.html");
  new vm.Script(extractInlineScript(psyIdx));
  assert.match(psyIdx, /assets\/psy-search\.js/, "psychology/index.html loads psy-search.js");
  assert.ok(psyIdx.includes("../activity-health/"), "psychology/index.html includes activity-health");
  assert.ok(psyIdx.includes("../work-relations/"), "psychology/index.html includes work-relations");
  assert.match(psyIdx, /block\.heading\.hidden/, "psychology/index.html hides empty section headings during search");

  // 6. wheel/hub.html smart search wiring
  const hubHtml = read("wheel/hub.html");
  new vm.Script(extractInlineScript(hubHtml));
  assert.match(hubHtml, /assets\/psy-search\.js/, "wheel/hub.html loads psy-search.js");

  // 7. assets/psy-timer.js HUD overlap & selector fixes
  const timerSrc = read("assets/psy-timer.js");
  assert.match(timerSrc, /\.psy-timer-hud\{position:fixed;left:14px;/, "psy-timer HUD sits on bottom-left so it never overlaps right-side menu button");
  assert.ok(timerSrc.includes("#psyMethodMenu") && timerSrc.includes("#psyWheelQuickNav"), "psy-timer ignores clicks inside menu and wheel-nav");
});

test("Wave 8: PWA offline + theme/multi-profile vault (psy-shell), 3 cognitive tests, 2 projective labs, 4 modern tests, 6 batteries, cross-analysis & Before/After", () => {
  // 1. PWA offline assets
  const manifestRaw = read("manifest.webmanifest");
  const manifest = JSON.parse(manifestRaw);
  assert.ok(manifest.name && manifest.short_name && manifest.display === "standalone", "manifest.webmanifest has valid PWA metadata");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.some(ic => ic.src && ic.src.includes("icon.svg")), "manifest references assets/icon.svg");
  assert.ok(fs.existsSync(path.join(ROOT, "assets/icon.svg")), "assets/icon.svg exists");
  const swSrc = read("sw.js");
  new vm.Script(swSrc);
  assert.ok(!/https?:\/\//.test(swSrc), "sw.js has zero external https:// URLs");
  assert.match(swSrc, /self\.location\.origin/, "sw.js restricts caching to same-origin requests");

  // 2. assets/psy-shell.js (zero network, theme toggle, multi-profile local vault isolation)
  const shellSrc = read("assets/psy-shell.js");
  new vm.Script(shellSrc);
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(shellSrc), "psy-shell.js has zero network/external calls");
  const mem = new Map();
  const mockLS = {
    get length() { return mem.size; },
    key(i) { return Array.from(mem.keys())[i] ?? null; },
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); },
    removeItem(k) { mem.delete(k); }
  };
  const attrs = new Map();
  const mockDoc = {
    documentElement: {
      setAttribute(k, v) { attrs.set(k, String(v)); },
      removeAttribute(k) { attrs.delete(k); },
      getAttribute(k) { return attrs.get(k) || null; }
    },
    readyState: "complete",
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }; },
    head: { appendChild() {} },
    body: { appendChild() {} }
  };
  const shellMod = { exports: {} };
  vm.runInNewContext(shellSrc, {
    module: shellMod,
    exports: shellMod.exports,
    localStorage: mockLS,
    document: mockDoc,
    window: { location: { origin: "https://yugatn.github.io", href: "https://yugatn.github.io/YUGATNEO-ACADEMY/", pathname: "/YUGATNEO-ACADEMY/", protocol: "https:", reload() {} } },
    location: { origin: "https://yugatn.github.io", href: "https://yugatn.github.io/YUGATNEO-ACADEMY/", pathname: "/YUGATNEO-ACADEMY/", protocol: "https:", reload() {} },
    navigator: {},
    URL, setTimeout, Date, Math, JSON, Object, Array, Number, String, Boolean, RegExp, Set, Map, console
  });
  const shell = shellMod.exports;
  assert.equal(shell.getTheme(), "dark", "default theme is dark");
  assert.equal(shell.setTheme("light"), "light", "can switch theme to light");
  assert.equal(attrs.get("data-psy-theme"), "light", "sets data-psy-theme=light");
  assert.equal(shell.toggleTheme(), "dark", "toggleTheme flips back to dark");

  const initialProfiles = shell.listProfiles();
  assert.equal(initialProfiles.length, 1, "starts with 1 default profile");
  const defaultId = shell.getActiveProfile().id;
  mockLS.setItem("psy_schulte_v1", JSON.stringify([{ effSec: 32 }]));

  const created = shell.createProfile("Клиент 1", mockLS);
  assert.ok(created && created.ok && created.profile.name === "Клиент 1", "creates second profile");
  const clientProfile = created.profile;
  const sw1 = shell.switchProfile(clientProfile.id, mockLS);
  assert.ok(sw1.ok && sw1.changed, "switches to second profile");
  assert.equal(shell.getActiveProfile(mockLS).id, clientProfile.id, "active profile switched to Клиент 1");
  assert.equal(mockLS.getItem("psy_schulte_v1"), null, "default profile data is isolated from Клиент 1");
  mockLS.setItem("psy_schulte_v1", JSON.stringify([{ effSec: 54 }]));

  const sw2 = shell.switchProfile(defaultId, mockLS);
  assert.ok(sw2.ok && sw2.changed, "switches back to default profile");
  assert.equal(JSON.parse(mockLS.getItem("psy_schulte_v1"))[0].effSec, 32, "switching back restores default profile vault");
  const ren = shell.renameProfile(clientProfile.id, "Клиент А", mockLS);
  assert.ok(ren.ok && shell.listProfiles(mockLS).find(p => p.id === clientProfile.id).name === "Клиент А", "renameProfile updates name");
  const wiped = shell.resetActiveSession(mockLS);
  assert.ok(wiped.ok && wiped.removedKeys >= 1 && mockLS.getItem("psy_schulte_v1") === null, "resetActiveSession clears active profile results");
  const del = shell.deleteProfile(clientProfile.id, mockLS);
  assert.equal(del.ok, true, "deleteProfile removes non-active profile");
  assert.equal(shell.listProfiles(mockLS).length, 1, "profile list returns to 1 after deletion");

  // 3. 3 Cognitive tests (Schulte, Stroop, N-Back)
  const loadExports = (rel) => {
    const html = read(rel);
    const js = extractInlineScript(html);
    new vm.Script(js);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\/(?!www\.w3\.org\/)/.test(js), `${rel} has zero network/external calls`);
    assert.match(html, /assets\/psy-export\.js/, `${rel} wires psy-export.js`);
    assert.match(html, /assets\/psy-menu\.js/, `${rel} wires psy-menu.js`);
    const mod = { exports: {} };
    vm.runInNewContext(js, {
      module: mod, exports: mod.exports,
      Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite, console
    });
    return mod.exports;
  };

  const schulte = loadExports("psychology/schulte-tables/index.html");
  assert.equal(schulte.buildGorbovSequence().length, 25, "Gorbov-Schulte sequence has 25 alternating steps");
  const schRes = schulte.computeSchulteResult([34000, 31000, 30000, 32000, 33000], 2, "classic5");
  assert.equal(schRes.effSec, 32, "Schulte ЭР = 32s");
  assert.ok(schRes.warmup > 1 && schRes.stability === 1, "Schulte computes ВР and ПУ");

  const stroop = loadExports("psychology/stroop-test/index.html");
  const stroopRes = stroop.computeStroopResult([
    { stage: "neutral", correct: true, rtMs: 600 },
    { stage: "congruent", correct: true, rtMs: 550 },
    { stage: "incongruent", correct: true, rtMs: 820 },
    { stage: "incongruent", correct: false, rtMs: 900 }
  ], 15000);
  assert.equal(stroopRes.interferenceMs, 220, "Stroop interference = incongruent - neutral (220ms)");
  assert.equal(stroopRes.accIncongruent, 50, "Stroop incongruent accuracy = 50%");

  const nback = loadExports("psychology/n-back/index.html");
  const nbRes = nback.computeNBackResult({ hits: 8, misses: 2, falseAlarms: 1, correctRejects: 19, rts: [520, 600] }, 2, "pos", 65000);
  assert.equal(nbRes.accuracyPct, 90, "N-Back accuracy = 90%");
  assert.ok(nbRes.dPrime > 1.5, "N-Back computes positive d-prime");
  assert.equal(nbRes.meanRtMs, 560, "N-Back mean RT = 560ms");

  // 4. 2 Interactive projective methodologies (Rosenzweig & Luria Pictogram)
  const ros = loadExports("psychology/rosenzweig-frustration/index.html");
  assert.equal(ros.SCENES.length, 12, "Rosenzweig has 12 illustrated scenes");
  const rosAnswers = ros.SCENES.map((s, idx) => idx === 11 ? { unk: true } : s.options[idx % s.options.length]);
  const rosRes = ros.computeRosenzweig(rosAnswers, 120000);
  const rosDirSum = Math.round(rosRes.scales.reduce((a, d) => a + d.share, 0) * 10) / 10;
  const rosTypeSum = Math.round(rosRes.typeScales.reduce((a, d) => a + d.share, 0) * 10) / 10;
  assert.equal(rosDirSum, 100, "Rosenzweig E/I/M direction shares sum to 100.0%");
  assert.equal(rosTypeSum, 100, "Rosenzweig OD/ED/NP type shares sum to 100.0%");
  assert.equal(rosRes.unkCount, 1, "Rosenzweig tracks Residual items");
  assert.ok(rosRes.gcrPct >= 0 && rosRes.gcrPct <= 100, "Rosenzweig computes GCR %");

  const luria = loadExports("psychology/luria-pictogram/index.html");
  assert.equal(luria.WORDS.length, 12, "Luria Pictogram has 12 abstract words");
  assert.equal(luria.isRecallMatch("Тёплый ветер", "теплый ветер"), true, "Luria recall matching normalizes ё/е and case");
  const luriaRes = luria.computeLuriaResult([
    { word: "Тёплый ветер", type: "metaphor", recalled: "теплый ветер", unk: false },
    { word: "Справедливость", type: "abstract", recalled: "весы", unk: false },
    { word: "Сомнение", type: "emotional", recalled: "", unk: true }
  ], 180000);
  assert.equal(luriaRes.recallPct, 50, "Luria computes recall % on drawn items only");
  assert.equal(luriaRes.unkCount, 1, "Luria tracks Residual items separately");
  const luriaShareSum = Math.round(luriaRes.types.reduce((a, t) => a + t.share, 0) * 10) / 10;
  assert.equal(luriaShareSum, 100, "Luria symbol-type shares sum to 100.0%");

  // 5. 4 Modern PsyEngine methodologies (GAD/PHQ/PSS, EQ, Young Schemas, Leary)
  const engine = require(path.join(ROOT, "assets/psy-engine.js"));
  const wave8EngineSpecs = [
    { slug: "anxiety-mood-screening", items: 24, scales: 3 },
    { slug: "eq-intelligence", items: 25, scales: 5 },
    { slug: "young-schemas", items: 25, scales: 5 },
    { slug: "leary-interpersonal", items: 32, scales: 8 }
  ];
  for (const spec of wave8EngineSpecs) {
    const rel = `psychology/${spec.slug}/index.html`;
    const html = read(rel);
    const js = extractInlineScript(html);
    new vm.Script(js);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|https?:\/\//.test(js), `${rel} has zero network/external calls`);
    let captured = null;
    vm.runInNewContext(js, { window: { PsyEngine: { mount(c) { captured = c; } } } }, { timeout: 1000 });
    assert.ok(captured && captured.slug === spec.slug, `${spec.slug} passes valid CONFIG`);
    assert.equal(captured.items.length, spec.items, `${spec.slug} has ${spec.items} items`);
    assert.equal(captured.scales.length, spec.scales, `${spec.slug} has ${spec.scales} scales`);
    const mixed = captured.items.map((_, i) => [5, 4, 3, 2, 4, 1][i % 6]);
    const res = engine.computeResult(captured, mixed);
    const sumShare = Math.round(res.scales.reduce((a, s) => a + s.share, 0) * 10) / 10;
    assert.equal(sumShare, 100, `${spec.slug} pie shares sum to 100.0%`);
    const unkRes = engine.computeResult(captured, new Array(captured.items.length).fill(0));
    assert.equal(unkRes.overallPct, null, `${spec.slug} enforces UNKNOWN != ABSENT`);
  }

  // 6. Ready-made batteries (psychology/batteries.html)
  const bat = loadExports("psychology/batteries.html");
  assert.equal(bat.BATTERIES.length, 6, "batteries.html defines 6 ready-made routes");
  for (const b of bat.BATTERIES) {
    assert.ok(b.steps.length >= 4, `battery ${b.id} has at least 4 steps`);
    for (const s of b.steps) {
      const target = path.resolve(ROOT, "psychology", s.href.split("?")[0]);
      assert.ok(fs.existsSync(target) || fs.existsSync(path.join(target, "index.html")), `battery step ${s.href} resolves on disk`);
    }
  }
  const fakeStore = {
    getItem(k) {
      if (k === bat.BATTERIES[0].steps[0].keys[0]) return JSON.stringify([{ overallPct: 42 }]);
      if (k === bat.BATTERIES[0].steps[1].keys[0]) return JSON.stringify([{ effSec: 33 }]);
      return null;
    }
  };
  const ev = bat.evaluateBattery(bat.BATTERIES[0], fakeStore);
  assert.equal(ev.doneCount, 2, "evaluateBattery counts completed steps from localStorage");
  assert.equal(ev.residualCount, bat.BATTERIES[0].steps.length - 2, "evaluateBattery tracks Residual steps");

  // 7. profile-hub.html Cross-Analysis & Before/After Delta
  const hubHtml = read("psychology/profile-hub.html");
  const hub = loadLogicInVm(hubHtml, ["REGISTRY", "inspectRegistry", "buildCrossAnalysis", "buildBeforeAfterRows", "applyBackupPayload"]);
  const wave8Slugs = [
    "schulte-tables", "stroop-test", "n-back",
    "rosenzweig-frustration", "luria-pictogram",
    "anxiety-mood-screening", "eq-intelligence", "young-schemas", "leary-interpersonal"
  ];
  for (const slug of wave8Slugs) {
    assert.ok(hub.REGISTRY.some(r => r.id === slug), `profile-hub REGISTRY includes ${slug}`);
  }
  hub.applyBackupPayload({
    schema: "psy-tools-local-hub-v1",
    data: {
      psy_schulte_v1: JSON.stringify([
        { date: "2026-12-12T10:00:00.000Z", effSec: 29.5 },
        { date: "2026-12-01T10:00:00.000Z", effSec: 37.5 }
      ]),
      psy_eq_intel_hist_v1: JSON.stringify([
        { date: "2026-12-12T10:00:00.000Z", overallPct: 78 },
        { date: "2026-12-01T10:00:00.000Z", overallPct: 66 }
      ])
    }
  });
  const hubReport = hub.inspectRegistry();
  const clusters = hub.buildCrossAnalysis(hubReport);
  assert.equal(clusters.length, 4, "buildCrossAnalysis builds 4 multi-lens clusters");
  assert.ok(clusters.some(c => c.done >= 1 && c.residual >= 1), "clusters track both data and Residual");
  const deltaRows = hub.buildBeforeAfterRows();
  const eqDelta = deltaRows.find(r => r.id === "eq-intelligence");
  assert.ok(eqDelta && eqDelta.delta === 12, "Before/After computes +12% delta for EQ");
  const schDelta = deltaRows.find(r => r.id === "schulte-tables");
  assert.ok(schDelta && schDelta.delta === -8, "Before/After computes -8s improvement for Schulte");

  // 8. Full Wave 8 wiring across search, menu, wheel-nav, catalogs, QA, README
  const PsySearch = require(path.join(ROOT, "assets/psy-search.js"));
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));
  const rootIndex = read("index.html");
  const psyIdx = read("psychology/index.html");
  const qaHtml = read("psychology/qa.html");
  const readme = read("README.md");

  assert.ok(PsySearch.matches("шульте", { title: "Таблицы Шульте и Горбова-Шульте" }), "PsySearch finds Шульте");
  assert.ok(PsySearch.matches("струп", { title: "Тест Струпа (Stroop)" }), "PsySearch finds Струп");
  assert.ok(PsySearch.matches("н-бэк", { title: "Тест N-Back (Рабочая память)" }), "PsySearch finds N-Back by Russian synonym");
  assert.ok(PsySearch.matches("розенцвейг", { title: "Тест фрустрации Розенцвейга" }), "PsySearch finds Розенцвейг");
  assert.ok(PsySearch.matches("лурия", { title: "Пиктограмма Лурии" }), "PsySearch finds Лурия");
  assert.ok(PsySearch.matches("gad", { title: "Скрининг тревоги, настроения и стресса" }), "PsySearch finds GAD/PHQ/PSS");
  assert.ok(PsySearch.matches("эмоциональный интеллект", { title: "Эмоциональный интеллект (EQ)" }), "PsySearch finds EQ");
  assert.ok(PsySearch.matches("янг", { title: "Ранние дезадаптивные схемы (Янг)" }), "PsySearch finds Young Schemas");
  assert.ok(PsySearch.matches("лири", { title: "Межличностный октант Лири" }), "PsySearch finds Leary");
  assert.ok(PsySearch.matches("батареи", { title: "Готовые батареи методик" }), "PsySearch finds Batteries");

  for (const slug of wave8Slugs) {
    assert.ok(menu.MENU_SECTIONS.some(s => s.items.some(i => i.path === `psychology/${slug}/`)), `psy-menu includes ${slug}`);
    assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === `psychology/${slug}/`)), `wheel-nav includes ${slug}`);
    assert.ok(rootIndex.includes(`./psychology/${slug}/`), `index.html includes ${slug}`);
    assert.ok(psyIdx.includes(`./${slug}/`), `psychology/index.html includes ${slug}`);
    assert.ok(qaHtml.includes(`./${slug}/`), `psychology/qa.html includes ${slug}`);
  }
  assert.ok(menu.MENU_SECTIONS.some(s => s.items.some(i => i.path === "psychology/batteries.html")), "psy-menu includes batteries.html");
  assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === "psychology/batteries.html")), "wheel-nav includes batteries.html");
  assert.ok(rootIndex.includes("./psychology/batteries.html"), "index.html links batteries.html");
  assert.ok(rootIndex.includes("manifest.webmanifest"), "index.html links manifest.webmanifest");
  assert.ok(qaHtml.includes("./batteries.html"), "psychology/qa.html lists batteries.html");
  assert.match(readme, /Wave 8|батаре|Шульте/i, "README documents Wave 8");
});

test("addictions-habits methodology: 24 factors, 9 frequency choices, remission/absent/Residual separation, 100% pie math, craving layer & full wiring", () => {
  const rel = "psychology/addictions-habits/index.html";
  const html = read(rel);
  const js = extractInlineScript(html);
  new vm.Script(js);
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\/(?!www\.w3\.org\/)/.test(js), "addictions-habits has zero network/external calls");
  assert.match(html, /assets\/psy-export\.js/, "links psy-export.js");
  assert.match(html, /assets\/psy-menu\.js/, "links psy-menu.js");

  const mod = { exports: {} };
  vm.runInNewContext(js, {
    module: mod, exports: mod.exports,
    Math, Date, JSON, Object, Array, Number, String, Boolean, RegExp, Set, Map, parseInt, parseFloat, isNaN, isFinite, console
  });
  const { ITEMS, CLUSTERS, CHOICES, computeAddictionsResult } = mod.exports;

  assert.equal(ITEMS.length, 24, "has 24 habit/addiction factors");
  assert.equal(CLUSTERS.length, 4, "has 4 clusters");
  assert.equal(CHOICES.length, 9, "has exact 9 frequency choices");
  for (const requiredId of ["alcohol", "nicotine", "coffee", "tea", "social_media", "meat", "sugar", "video_games", "sex"]) {
    assert.ok(ITEMS.some(i => i.id === requiredId), `includes requested factor ${requiredId}`);
  }

  // All-skip -> UNKNOWN != ABSENT
  const allSkip = {};
  ITEMS.forEach(i => { allSkip[i.id] = "skip"; });
  const resSkip = computeAddictionsResult(ITEMS, allSkip, {}, 60000, "full24");
  assert.equal(resSkip.overallPct, null, "all-skip yields null overallPct");
  assert.equal(resSkip.unkCount, 24, "all-skip tracks 24 Residual items");

  // Mixed realistic profile: separates remission (>3y), never (absent), skip (Residual) and craving layer
  const ans = {
    alcohol: "over_3_years",
    nicotine: "never",
    coffee: "daily",
    tea: "multi_day",
    sugar: "multi_week",
    meat: "daily",
    social_media: "multi_day",
    video_games: "multi_month",
    sex: "multi_week",
    porn: "skip"
  };
  ITEMS.forEach(i => { if (!ans[i.id]) ans[i.id] = "never"; });
  const crv = { social_media: true, sugar: true, nicotine: true };
  const res = computeAddictionsResult(ITEMS, ans, crv, 145000, "full24");
  assert.equal(res.unkCount, 1, "tracks 1 skipped item as Residual");
  assert.equal(res.remissionCount, 1, "tracks 1 remission (>3y) item separately");
  assert.equal(res.neverCount, 15, "tracks never-experienced items separately");
  assert.equal(res.cravingCount, 2, "craving layer counts only frequent items (ignores never)");
  assert.equal(res.durationClock, "02:25", "formats stopwatch duration");
  const shareSum = Math.round(res.clusters.reduce((a, c) => a + c.share, 0) * 10) / 10;
  assert.equal(shareSum, 100, "cluster pie shares sum to 100.0%");

  // Search & full navigation wiring
  const PsySearch = require(path.join(ROOT, "assets/psy-search.js"));
  const menu = require(path.join(ROOT, "assets/psy-menu.js"));
  const wnav = require(path.join(ROOT, "wheel/wheel-nav.js"));
  for (const q of ["зависимости", "алкоголь", "никотин", "кофе", "чай", "мясо", "сахар", "секс"]) {
    assert.ok(
      menu.filterSections(q, "all").some(s => s.items.some(i => i.path === "psychology/addictions-habits/")),
      `psy-menu search finds addictions-habits by query "${q}"`
    );
  }
  assert.ok(wnav.SECTIONS.some(s => s.items.some(i => i.path === "psychology/addictions-habits/")), "wheel-nav includes addictions-habits");
  assert.ok(read("index.html").includes("./psychology/addictions-habits/"), "index.html includes addictions-habits");
  assert.ok(read("psychology/index.html").includes("./addictions-habits/"), "psychology/index.html includes addictions-habits");
  assert.ok(read("psychology/profile-hub.html").includes("psy_addictions_hist_v1"), "profile-hub tracks psy_addictions_hist_v1");
  assert.ok(read("psychology/qa.html").includes("./addictions-habits/"), "qa.html lists addictions-habits");
});
