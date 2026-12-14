/* ==========================================================================
   YUGATNEO-ACADEMY · Психогеометрия Сьюзен Деллингер
   report-export.js — автономный экспорт отчёта в PNG и PDF (без библиотек)
   ========================================================================== */
(function (root) {
  "use strict";

  const W = 1240, PAD = 64;
  const C = {
    bg: "#0b1310", panel: "#111d18", line: "#2b4a3a", text: "#eef6f2",
    muted: "#a8c0b5", accent: "#6ee7b7", warn: "#fbbf24"
  };
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach(function (w) {
      const test = cur ? cur + " " + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- подготовка раскладки (сухой прогон по высоте) ---------- */
  function layout(result, blocks, notes) {
    const meas = document.createElement("canvas").getContext("2d");
    const ops = [];
    const breaks = [];
    let y = PAD;

    function text(str, opt) {
      const o = opt || {};
      const size = o.size || 15;
      const lh = o.lh || Math.round(size * 1.5);
      meas.font = (o.weight || 400) + " " + size + "px " + FONT;
      const lines = o.width ? wrap(meas, str, o.width) : [String(str)];
      lines.forEach(function (line, i) {
        ops.push({ t: "text", x: o.x == null ? PAD : o.x, y: y + size, s: line,
          size: size, weight: o.weight || 400, color: o.color || C.muted, align: o.align || "left" });
        if (i < lines.length - 1) y += lh;
      });
      y += lh + (o.gap || 0);
    }
    function gap(px) { y += px; }

    /* точки возможного разрыва страницы */
    const markBreak = function () { breaks.push(Math.round(y)); };

    /* шапка */
    text("YUGATNEO-ACADEMY · ПСИХОГЕОМЕТРИЯ СЬЮЗЕН ДЕЛЛИНГЕР", { size: 13, weight: 700, color: C.accent, gap: 2 });
    text("Профиль психогеометрического типа", { size: 30, weight: 800, color: C.text, gap: 4 });
    const dt = new Date(result.date);
    text(dt.toLocaleString("ru-RU") + "  ·  режим: " + (result.mode === "full" ? "полный (фигуры + 15 ситуаций)" : "быстрый (только фигуры)"), { size: 14, gap: 0 });
    text("Время прохождения: " + (result.durationClock || "—") + "  ·  уверенность интерпретации: " + result.confidenceLabel +
      "  ·  форма профиля: " + result.profileShape, { size: 14, gap: 22 });

    /* донат + легенда */
    ops.push({ t: "donut", x: PAD + 150, y: y + 150, r: 118, result: result });
    let ly = y + 10;
    result.order.forEach(function (id) {
      const sc = result.scales.find(function (s) { return s.id === id; });
      ops.push({ t: "swatch", x: PAD + 320, y: ly + 10, color: sc.color });
      ops.push({ t: "text", x: PAD + 342, y: ly + 16,
        s: "#" + sc.rank + "  " + sc.name + " — " + sc.share.toFixed(1) + "% доли",
        size: 15, weight: 600, color: C.text });
      ops.push({ t: "text", x: PAD + 342, y: ly + 33,
        s: sc.intensity + "% выраженности — " + sc.intensityLabel, size: 12.5, color: C.muted });
      ly += 46;
    });
    ops.push({ t: "text", x: PAD + 320, y: ly + 12, s: "Доли = структура вашего ранжирования (всегда 100%).", size: 11.5, color: C.muted });
    ops.push({ t: "text", x: PAD + 320, y: ly + 30, s: "Выраженность = отдельная шкала силы стиля.", size: 11.5, color: C.muted });
    y += 322;

    /* радар */
    markBreak();
    text("Профиль выраженности фигур (0–100%)", { size: 18, weight: 700, color: C.text, gap: 4 });
    ops.push({ t: "radar", cx: PAD + 200, cy: y + 175, r: 135, result: result });
    let ry = y + 26;
    result.order.forEach(function (id) {
      const sc = result.scales.find(function (s) { return s.id === id; });
      meas.font = "700 14.5px " + FONT;
      const head = sc.name + ": " + sc.intensity + "% — ";
      ops.push({ t: "text", x: PAD + 420, y: ry, s: head, size: 14.5, weight: 700, color: sc.color });
      ops.push({ t: "text", x: PAD + 420 + meas.measureText(head).width, y: ry, s: sc.intensityLabel, size: 13.5, color: C.muted });
      ry += 30;
    });
    y += 372;

    /* интуиция против поведения */
    if (result.mode === "full" && result.behavRanking.length) {
      markBreak();
      text("Интуиция против поведения", { size: 18, weight: 700, color: C.text, gap: 2 });
      text("Верхняя полоса — вес ранга интуитивного выбора, нижняя — поведенческий профиль по ответам.", { size: 12.5, gap: 8 });
      result.order.forEach(function (id) {
        const sc = result.scales.find(function (s) { return s.id === id; });
        const g = result.gaps.find(function (x) { return x.id === id; });
        ops.push({ t: "pairbar", x: PAD, y: y + 14, w: W - PAD * 2, name: sc.name, color: sc.color,
          rank: sc.rank, behav: sc.behavCal, behavRank: g ? g.behavRank : null, gap: g ? g.gap : 0 });
        y += 44;
      });
      y += 18;

      /* поведенческий профиль в баллах */
      text("Поведенческий профиль в исходных баллах (медиана ответов по шкале 1–5)", { size: 15, weight: 700, color: C.text, gap: 4 });
      result.order.forEach(function (id) {
        const sc = result.scales.find(function (s) { return s.id === id; });
        ops.push({ t: "scorebar", x: PAD, y: y + 12, w: W - PAD * 2, name: sc.name, color: sc.color,
          median: sc.behavMedian, mean: sc.behavMean, answered: sc.answered });
        y += 32;
      });
      y += 16;
    }

    /* блоки интерпретации */
    blocks.forEach(function (b) {
      markBreak();
      text(b.title, { size: 17, weight: 800, color: C.accent, gap: 0 });
      text(b.text, { size: 15, color: C.text, width: W - PAD * 2, gap: 16 });
      y += 4;
    });

    /* рекомендации */
    y += 12;
    markBreak();
    text("Что делать дальше", { size: 18, weight: 800, color: C.text, gap: 6 });
    result.recommendations.forEach(function (r) {
      text("• " + r.tag + ": " + r.text, { size: 14.5, color: C.muted, width: W - PAD * 2, gap: 8 });
    });

    /* заметки */
    if (notes && notes.length) {
      y += 8;
      text("Мои заметки", { size: 18, weight: 800, color: C.text, gap: 6 });
      notes.forEach(function (n) {
        text("Ситуация: " + n.f1 + " → приём: " + n.f2, { size: 14, color: C.muted, width: W - PAD * 2, gap: 6 });
      });
    }

    y += 24;
    ops.push({ t: "rule", y: y });
    y += 18;
    text("Методическая рамка: психогеометрия — проективный инструмент самонаблюдения и настройки коммуникации, не клинический диагноз и не психометрический тест. " +
      "Ранговые выборы относительны (внутри собственного набора фигур), поэтому проценты описывают структуру профиля, а не «долю личности».",
      { size: 12.5, color: C.muted, width: W - PAD * 2, gap: 4 });
    text("Reality = Model + Residual · UNKNOWN ≠ ABSENT · Другой — реален.", { size: 12.5, weight: 700, color: C.accent });

    return { ops: ops, height: Math.ceil(y + PAD), breaks: breaks };
  }

  /* ---------- отрисовка ---------- */
  function drawPage(ctx, ops, offsetY) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, ctx.canvas.height);
    ops.forEach(function (op) {
      const y = op.y - offsetY;
      if (y < -260 || y > ctx.canvas.height + 260) return;
      if (op.t === "text") {
        ctx.fillStyle = op.color; ctx.textAlign = op.align === "center" ? "center" : "left";
        ctx.font = op.weight + " " + op.size + "px " + FONT;
        ctx.fillText(op.s, op.x, y);
      } else if (op.t === "swatch") {
        ctx.fillStyle = op.color; roundRect(ctx, op.x, y, 14, 14, 4); ctx.fill();
      } else if (op.t === "rule") {
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
      } else if (op.t === "donut") {
        drawDonut(ctx, op.x, op.y, op.r, op.result, offsetY);
      } else if (op.t === "radar") {
        drawRadar(ctx, op.cx, op.cy - offsetY, op.r, op.result);
      } else if (op.t === "pairbar") {
        drawPairBar(ctx, op, y);
      } else if (op.t === "scorebar") {
        drawScoreBar(ctx, op, y);
      }
    });
  }

  function drawDonut(ctx, cx, cy, r, res, offsetY) {
    const rIn = r * 0.58;
    let a = -Math.PI / 2;
    res.order.forEach(function (id) {
      const sc = res.scales.find(function (s) { return s.id === id; });
      const sweep = (sc.share / 100) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a, a + sweep);
      ctx.closePath();
      ctx.fillStyle = sc.color;
      ctx.fill();
      a += sweep;
    });
    ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, Math.PI * 2);
    ctx.fillStyle = C.bg; ctx.fill();
    ctx.fillStyle = C.muted; ctx.textAlign = "center"; ctx.font = "600 11px " + FONT;
    ctx.fillText("ВЕДУЩАЯ", cx, cy - 12);
    ctx.fillText("ФИГУРА", cx, cy + 2);
    ctx.fillStyle = C.text; ctx.font = "800 17px " + FONT;
    ctx.fillText(res.leadName, cx, cy + 26);
    ctx.fillStyle = C.accent; ctx.font = "700 12px " + FONT;
    const leadSc = res.scales.find(function (s) { return s.id === res.leadId; });
    ctx.fillText(leadSc.share.toFixed(1) + "%", cx, cy + 44);
  }

  function drawRadar(ctx, cx, cy, r, res) {
    const n = res.order.length;
    const ang = function (i) { return (Math.PI * 2 * i) / n - Math.PI / 2; };
    ctx.strokeStyle = "#254233"; ctx.lineWidth = 1;
    [0.25, 0.5, 0.75, 1].forEach(function (lv) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = cx + Math.cos(ang(i)) * r * lv, yy = cy + Math.sin(ang(i)) * r * lv;
        i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      }
      ctx.closePath(); ctx.stroke();
    });
    ctx.beginPath();
    res.order.forEach(function (id, i) {
      const sc = res.scales.find(function (s) { return s.id === id; });
      const x = cx + Math.cos(ang(i)) * r * (sc.intensity / 100);
      const yy = cy + Math.sin(ang(i)) * r * (sc.intensity / 100);
      i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(110,231,183,.22)"; ctx.fill();
    ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5; ctx.stroke();

    res.order.forEach(function (id, i) {
      const sc = res.scales.find(function (s) { return s.id === id; });
      const x = cx + Math.cos(ang(i)) * r * (sc.intensity / 100);
      const yy = cy + Math.sin(ang(i)) * r * (sc.intensity / 100);
      ctx.beginPath(); ctx.arc(x, yy, 5, 0, Math.PI * 2);
      ctx.fillStyle = sc.color; ctx.fill();
      const lx = cx + Math.cos(ang(i)) * (r + 30), ly = cy + Math.sin(ang(i)) * (r + 30);
      ctx.fillStyle = C.text; ctx.font = "600 12px " + FONT; ctx.textAlign = "center";
      ctx.fillText(sc.name, lx, ly);
    });
  }

  function drawPairBar(ctx, op, y) {
    const labelW = 190, barW = op.w - labelW - 200;
    ctx.fillStyle = C.text; ctx.font = "600 14px " + FONT; ctx.textAlign = "left";
    ctx.fillText(op.name, op.x, y);
    /* интуиция: 1 → 100%, 5 → 20% */
    const intu = { 1: 100, 2: 80, 3: 60, 4: 40, 5: 20 }[op.rank] || 20;
    const bh = 9, bx = op.x + labelW;
    ctx.fillStyle = "#1c2b22";
    roundRect(ctx, bx, y - bh, barW, bh, 4); ctx.fill();
    ctx.fillStyle = op.color;
    roundRect(ctx, bx, y - bh, barW * (intu / 100), bh, 4); ctx.fill();

    ctx.fillStyle = "#1c2b22";
    roundRect(ctx, bx, y + 3, barW, bh, 4); ctx.fill();
    ctx.fillStyle = op.behav == null ? "#3b4f45" : C.accent;
    roundRect(ctx, bx, y + 3, barW * ((op.behav == null ? 0 : op.behav) / 100), bh, 4); ctx.fill();

    ctx.fillStyle = C.muted; ctx.font = "600 12px " + FONT; ctx.textAlign = "left";
    ctx.fillText("интуиция #" + op.rank, bx + barW + 10, y - 1);
    const bTxt = op.behav == null ? "поведение: нет данных"
      : "поведение " + (op.behavRank ? "#" + op.behavRank + " · " : "") + op.behav + "%";
    ctx.fillText(bTxt, bx + barW + 10, y + 11);
    if (op.gap) {
      ctx.fillStyle = Math.abs(op.gap) >= 2 ? C.warn : C.muted;
      ctx.font = "700 12px " + FONT; ctx.textAlign = "left";
      ctx.fillText("Δ " + (op.gap > 0 ? "+" : "−") + Math.abs(op.gap) + " поз.", bx + barW + 10, y + 25);
    }
  }

  function drawScoreBar(ctx, op, y) {
    const labelW = 190, barW = op.w - labelW - 200;
    const bx = op.x + labelW;
    ctx.fillStyle = C.text; ctx.font = "600 14px " + FONT; ctx.textAlign = "left";
    ctx.fillText(op.name, op.x, y);
    /* сетка 1..5 */
    ctx.fillStyle = "#1c2b22";
    roundRect(ctx, bx, y - 9, barW, 9, 4); ctx.fill();
    if (op.median != null) {
      const w = barW * (op.median - 1) / 4;
      ctx.fillStyle = op.color;
      roundRect(ctx, bx, y - 9, Math.max(3, w), 9, 4); ctx.fill();
      ctx.fillStyle = C.muted; ctx.font = "600 12px " + FONT;
      ctx.fillText("мед. " + op.median + " · ср. " + op.mean + " · n=" + op.answered, bx + barW + 10, y);
    } else {
      ctx.fillStyle = C.muted; ctx.font = "600 12px " + FONT;
      ctx.fillText("нет данных", bx + barW + 10, y);
    }
  }

  async function renderCanvas(result, blocks, notes) {
    const data = layout(result, blocks, notes);
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = data.height;
    drawPage(canvas.getContext("2d"), data.ops, 0);
    return canvas;
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function dataUrlToBytes(dataUrl) {
    const b64 = dataUrl.split(",")[1];
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /* ---------- минимальный PDF-писатель (страницы = JPEG-изображения) ---------- */
  function buildPdf(pagesJpeg, pageW, pageH) {
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const push = function (u8) { chunks.push(u8); offset += u8.length; };
    const pushStr = function (s) { push(enc.encode(s)); };
    const offsets = [0];

    pushStr("%PDF-1.4\n");

    const nPages = pagesJpeg.length;
    const objCount = 2 + nPages * 3;
    const pageObjIds = function (i) { return 3 + i * 3; };

    const header = [];
    header.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    const kids = [];
    for (let i = 0; i < nPages; i++) kids.push(pageObjIds(i) + " 0 R");
    header.push("2 0 obj\n<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + nPages + " >>\nendobj\n");
    header.forEach(function (s) { offsets.push(offset); pushStr(s); });

    for (let i = 0; i < nPages; i++) {
      const pageId = pageObjIds(i);
      const contentId = pageId + 1;
      const imageId = pageId + 2;

      const content = "q\n" + pageW + " 0 0 " + pageH + " 0 0 cm\n/Im0 Do\nQ\n";
      offsets.push(offset);
      pushStr(pageId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH +
        "] /Resources << /XObject << /Im0 " + imageId + " 0 R >> >> /Contents " + contentId + " 0 R >>\nendobj\n");

      offsets.push(offset);
      pushStr(contentId + " 0 obj\n<< /Length " + content.length + " >>\nstream\n" + content + "endstream\nendobj\n");

      const img = pagesJpeg[i];
      offsets.push(offset);
      pushStr(imageId + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + img.width + " /Height " + img.height +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + img.bytes.length + " >>\nstream\n");
      push(img.bytes);
      pushStr("\nendstream\nendobj\n");
    }

    const xrefStart = offset;
    let xref = "xref\n0 " + (objCount + 1) + "\n0000000000 65535 f \n";
    for (let i = 1; i <= objCount; i++) {
      xref += String(offsets[i] || 0).padStart(10, "0") + " 00000 n \n";
    }
    xref += "trailer\n<< /Size " + (objCount + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefStart + "\n%%EOF\n";
    pushStr(xref);

    const total = chunks.reduce(function (a, c) { return a + c.length; }, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
    return new Blob([out], { type: "application/pdf" });
  }

  async function exportPng(result, blocks, notes, baseName) {
    const canvas = await renderCanvas(result, blocks, notes);
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        download(blob, (baseName || "susan-dellinger") + ".png");
        resolve(blob);
      }, "image/png");
    });
  }

  async function exportPdf(result, blocks, notes, baseName) {
    const canvas = await renderCanvas(result, blocks, notes);
    /* A4 портрет при 150 dpi: 1240 × 1754 px на страницу */
    const pagePxW = W, pagePxH = 1754;
    const data = layout(result, blocks, notes);

    /* разбиение по «безопасным» точкам: не рвём блок интерпретации пополам */
    const cuts = [0];
    let cursor = 0;
    while (canvas.height - cursor > pagePxH) {
      const ideal = cursor + pagePxH;
      const candidates = (data.breaks || []).filter(function (b) { return b > cursor + pagePxH * 0.45 && b <= ideal; });
      const cut = candidates.length ? Math.max.apply(null, candidates) : ideal;
      cuts.push(cut);
      cursor = cut;
    }
    cuts.push(canvas.height);

    const pages = [];
    const total = cuts.length - 1;
    for (let i = 0; i < total; i++) {
      const from = cuts[i], to = cuts[i + 1];
      const sliceH = Math.max(1, Math.min(pagePxH, to - from));
      const c = document.createElement("canvas");
      c.width = pagePxW; c.height = pagePxH;
      const g = c.getContext("2d");
      g.fillStyle = C.bg; g.fillRect(0, 0, pagePxW, pagePxH);
      g.drawImage(canvas, 0, from, pagePxW, sliceH, 0, 0, pagePxW, sliceH);
      if (total > 1) {
        g.fillStyle = C.muted;
        g.font = "600 12px " + FONT;
        g.textAlign = "right";
        g.fillText("YUGATNEO-ACADEMY · стр. " + (i + 1) + " из " + total, pagePxW - PAD, pagePxH - 28);
        g.textAlign = "left";
        g.fillText("Психогеометрия Сьюзен Деллингер", PAD, pagePxH - 28);
      }
      const dataUrl = c.toDataURL("image/jpeg", 0.9);
      pages.push({ bytes: dataUrlToBytes(dataUrl), width: pagePxW, height: pagePxH });
    }
    /* точка = 1/72", переводим 150 dpi → pt */
    const ptW = Math.round((pagePxW / 150) * 72 * 100) / 100;
    const ptH = Math.round((pagePxH / 150) * 72 * 100) / 100;
    const blob = buildPdf(pages, ptW, ptH);
    download(blob, (baseName || "susan-dellinger") + ".pdf");
    return blob;
  }

  root.DellingerExport = { exportPng: exportPng, exportPdf: exportPdf, download: download };
})(typeof window !== "undefined" ? window : globalThis);
