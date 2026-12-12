(function (root) {
  "use strict";

  const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  function resolveCssVars(text) {
    if (typeof window === "undefined" || typeof document === "undefined" || !window.getComputedStyle) {
      return text;
    }
    const styles = window.getComputedStyle(document.documentElement);
    return text.replace(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g, function (_m, name, fallback) {
      const val = (styles.getPropertyValue(name) || "").trim();
      return val || (fallback ? fallback.trim() : "#83e9a5");
    });
  }

  function svgToImage(svgEl) {
    return new Promise(function (resolve, reject) {
      try {
        const clone = svgEl.cloneNode(true);
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");

        let vbW = 420;
        let vbH = 340;
        const vb = (clone.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
        if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
          vbW = vb[2];
          vbH = vb[3];
        } else {
          const rect = svgEl.getBoundingClientRect ? svgEl.getBoundingClientRect() : null;
          if (rect && rect.width > 0 && rect.height > 0) {
            vbW = rect.width;
            vbH = rect.height;
          }
          clone.setAttribute("viewBox", "0 0 " + vbW + " " + vbH);
        }

        const scale = 2;
        clone.setAttribute("width", String(Math.round(vbW * scale)));
        clone.setAttribute("height", String(Math.round(vbH * scale)));

        const styleNode = document.createElementNS("http://www.w3.org/2000/svg", "style");
        styleNode.textContent = "text { font-family: " + FONT_STACK + "; }";
        clone.insertBefore(styleNode, clone.firstChild);

        let xml = new XMLSerializer().serializeToString(clone);
        xml = resolveCssVars(xml);
        const encoded = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
        const img = new Image();
        img.onload = function () {
          resolve({ img: img, width: vbW, height: vbH });
        };
        img.onerror = function () {
          reject(new Error("Не удалось растеризовать SVG-диаграмму."));
        };
        img.src = encoded;
      } catch (err) {
        reject(err);
      }
    });
  }

  function chartToDrawable(item) {
    const el = typeof item.el === "string" ? document.querySelector(item.el) : item.el;
    if (!el) return Promise.resolve(null);
    const tag = (el.tagName || "").toLowerCase();
    if (tag === "svg") {
      return svgToImage(el).then(function (res) {
        return { kind: "img", img: res.img, width: res.width, height: res.height, caption: item.caption || "" };
      });
    }
    if (tag === "canvas" && el.width > 0 && el.height > 0) {
      return Promise.resolve({
        kind: "canvas",
        img: el,
        width: el.width,
        height: el.height,
        caption: item.caption || ""
      });
    }
    const nestedSvg = el.querySelector && el.querySelector("svg");
    if (nestedSvg) {
      return svgToImage(nestedSvg).then(function (res) {
        return { kind: "img", img: res.img, width: res.width, height: res.height, caption: item.caption || "" };
      });
    }
    const nestedCanvas = el.querySelector && el.querySelector("canvas");
    if (nestedCanvas && nestedCanvas.width > 0 && nestedCanvas.height > 0) {
      return Promise.resolve({
        kind: "canvas",
        img: nestedCanvas,
        width: nestedCanvas.width,
        height: nestedCanvas.height,
        caption: item.caption || ""
      });
    }
    return Promise.resolve(null);
  }

  function wrapLines(ctx, text, maxWidth) {
    const paragraphs = String(text || "").split(/\r?\n/);
    const lines = [];
    for (let p = 0; p < paragraphs.length; p++) {
      const words = paragraphs[p].trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        continue;
      }
      let line = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = line + " " + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          line = test;
        } else {
          lines.push(line);
          line = words[i];
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function composeReportCanvas(config) {
    const chartsInput = Array.isArray(config.charts) ? config.charts : [];
    const normalizedCharts = chartsInput.map(function (c) {
      return (c && typeof c === "object" && "el" in c) ? c : { el: c, caption: "" };
    });

    return Promise.all(normalizedCharts.map(chartToDrawable)).then(function (loaded) {
      const charts = loaded.filter(Boolean);
      const metrics = Array.isArray(config.metrics) ? config.metrics : [];
      const notes = Array.isArray(config.notes) ? config.notes.filter(Boolean) : (config.note ? [config.note] : []);
      const isPaper = config.mode === "pdf";

      const W = 1240;
      const PAD = 48;
      const INNER_W = W - PAD * 2;
      const DPR = 1.5;

      const palette = isPaper
        ? {
            bg: "#f7faf8",
            headerBg: "#102119",
            headerInk: "#eef6f1",
            headerMuted: "#a8c2b5",
            panelBg: "#101713",
            panelBorder: "#2b4d37",
            cardBg: "#ffffff",
            cardBorder: "#cfe0d5",
            ink: "#102018",
            muted: "#4a6155",
            accent: "#1f7a4c",
            barBg: "#e3efe8",
            barFill: "#258d58"
          }
        : {
            bg: "#080b09",
            headerBg: "#101c15",
            headerInk: "#eef6f1",
            headerMuted: "#9db4a7",
            panelBg: "#101713",
            panelBorder: "#31583e",
            cardBg: "#101713",
            cardBorder: "#31583e",
            ink: "#eef6f1",
            muted: "#9da9bb",
            accent: "#83e9a5",
            barBg: "#1a2820",
            barFill: "#60d394"
          };

      const measCanvas = document.createElement("canvas");
      const mctx = measCanvas.getContext("2d");

      // Header height
      const headerH = config.subtitle ? 132 : 108;

      // Charts layout height
      let chartsBlockH = 0;
      const chartBoxes = [];
      if (charts.length === 1) {
        const ch = charts[0];
        const maxW = INNER_W - 40;
        const maxH = 540;
        const ratio = Math.min(maxW / ch.width, maxH / ch.height);
        const drawW = Math.round(ch.width * ratio);
        const drawH = Math.round(ch.height * ratio);
        const capH = ch.caption ? 30 : 0;
        const boxH = drawH + 40 + capH;
        chartBoxes.push({ chart: ch, x: PAD, yOffset: 0, boxW: INNER_W, boxH: boxH, drawW: drawW, drawH: drawH, capH: capH });
        chartsBlockH = boxH + 22;
      } else if (charts.length >= 2) {
        const gap = 20;
        const cols = 2;
        const boxW = Math.floor((INNER_W - gap) / cols);
        let rowY = 0;
        for (let i = 0; i < charts.length; i += cols) {
          const rowCharts = charts.slice(i, i + cols);
          let rowH = 0;
          const rowItems = rowCharts.map(function (ch, idx) {
            const availW = rowCharts.length === 1 ? INNER_W - 40 : boxW - 32;
            const maxH = 420;
            const ratio = Math.min(availW / ch.width, maxH / ch.height);
            const drawW = Math.round(ch.width * ratio);
            const drawH = Math.round(ch.height * ratio);
            const capH = ch.caption ? 28 : 0;
            const bH = drawH + 36 + capH;
            if (bH > rowH) rowH = bH;
            return {
              chart: ch,
              x: PAD + idx * (boxW + gap),
              yOffset: rowY,
              boxW: rowCharts.length === 1 ? INNER_W : boxW,
              drawW: drawW,
              drawH: drawH,
              capH: capH
            };
          });
          rowItems.forEach(function (it) {
            it.boxH = rowH;
            chartBoxes.push(it);
          });
          rowY += rowH + 18;
        }
        chartsBlockH = rowY + 6;
      }

      // Metrics layout height (2 columns if >= 5 items)
      let metricsBlockH = 0;
      const metricCols = metrics.length >= 5 ? 2 : 1;
      const metricRowH = 46;
      if (metrics.length > 0) {
        const rows = Math.ceil(metrics.length / metricCols);
        metricsBlockH = 44 + rows * metricRowH + 24;
      }

      // Notes layout height
      mctx.font = "17px " + FONT_STACK;
      const wrappedNotes = [];
      let notesBlockH = 0;
      if (notes.length > 0) {
        for (let n = 0; n < notes.length; n++) {
          const lines = wrapLines(mctx, notes[n], INNER_W - 44);
          wrappedNotes.push(lines);
          notesBlockH += lines.length * 24 + 10;
        }
        notesBlockH += 46;
      }

      const footerH = 74;
      const totalH = PAD + headerH + 22 + chartsBlockH + (metricsBlockH ? metricsBlockH + 18 : 0) + (notesBlockH ? notesBlockH + 18 : 0) + footerH + PAD;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(totalH * DPR);
      const ctx = canvas.getContext("2d");
      ctx.scale(DPR, DPR);

      // Background
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, W, totalH);

      let cursorY = PAD;

      // Header card
      roundRectPath(ctx, PAD, cursorY, INNER_W, headerH, 18);
      ctx.fillStyle = palette.headerBg;
      ctx.fill();
      ctx.strokeStyle = palette.panelBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#83e9a5";
      ctx.font = "700 13px " + FONT_STACK;
      ctx.fillText("PSY-TOOLS · ЛОКАЛЬНЫЙ ОТЧЁТ САМОНАБЛЮДЕНИЯ", PAD + 26, cursorY + 32);

      const dateStr = config.dateText || new Date().toLocaleString("ru-RU");
      ctx.fillStyle = palette.headerMuted;
      ctx.font = "500 14px " + FONT_STACK;
      const dateW = ctx.measureText(dateStr).width;
      ctx.fillText(dateStr, PAD + INNER_W - 26 - dateW, cursorY + 32);

      ctx.fillStyle = palette.headerInk;
      ctx.font = "700 28px " + FONT_STACK;
      ctx.fillText(String(config.title || document.title || "Методика PSY-TOOLS"), PAD + 26, cursorY + 74);

      if (config.subtitle) {
        ctx.fillStyle = palette.headerMuted;
        ctx.font = "400 16px " + FONT_STACK;
        ctx.fillText(String(config.subtitle), PAD + 26, cursorY + 106);
      }

      cursorY += headerH + 22;

      // Charts
      for (let i = 0; i < chartBoxes.length; i++) {
        const b = chartBoxes[i];
        const by = cursorY + b.yOffset;
        roundRectPath(ctx, b.x, by, b.boxW, b.boxH, 16);
        ctx.fillStyle = palette.panelBg;
        ctx.fill();
        ctx.strokeStyle = palette.panelBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (b.chart.caption) {
          ctx.fillStyle = "#b8d4c3";
          ctx.font = "600 15px " + FONT_STACK;
          ctx.fillText(b.chart.caption, b.x + 20, by + 28);
        }

        const imgX = b.x + Math.round((b.boxW - b.drawW) / 2);
        const imgY = by + b.capH + Math.round((b.boxH - b.capH - b.drawH) / 2);
        ctx.drawImage(b.chart.img, imgX, imgY, b.drawW, b.drawH);
      }
      cursorY += chartsBlockH;

      // Metrics block
      if (metrics.length > 0) {
        roundRectPath(ctx, PAD, cursorY, INNER_W, metricsBlockH, 16);
        ctx.fillStyle = palette.cardBg;
        ctx.fill();
        ctx.strokeStyle = palette.cardBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = palette.accent;
        ctx.font = "700 14px " + FONT_STACK;
        ctx.fillText("ПОКАЗАТЕЛИ ПРОФИЛЯ", PAD + 22, cursorY + 30);

        const colGap = 28;
        const colW = metricCols === 2 ? Math.floor((INNER_W - 44 - colGap) / 2) : (INNER_W - 44);
        const rowsCount = Math.ceil(metrics.length / metricCols);

        for (let i = 0; i < metrics.length; i++) {
          const m = metrics[i];
          const col = metricCols === 2 ? Math.floor(i / rowsCount) : 0;
          const row = metricCols === 2 ? (i % rowsCount) : i;
          const mx = PAD + 22 + col * (colW + colGap);
          const my = cursorY + 52 + row * metricRowH;

          const valText = String(m.value !== undefined ? m.value : (m.pct !== undefined ? m.pct + "%" : ""));
          ctx.fillStyle = palette.accent;
          ctx.font = "700 15px " + FONT_STACK;
          const vw = ctx.measureText(valText).width;
          ctx.fillText(valText, mx + colW - vw, my + 14);

          ctx.fillStyle = palette.ink;
          ctx.font = "600 15px " + FONT_STACK;
          let labelText = String(m.label || "");
          const maxLabelW = Math.max(80, colW - vw - 14);
          if (ctx.measureText(labelText).width > maxLabelW) {
            while (labelText.length > 4 && ctx.measureText(labelText + "…").width > maxLabelW) {
              labelText = labelText.slice(0, -1);
            }
            labelText = labelText.trimEnd() + "…";
          }
          ctx.fillText(labelText, mx, my + 14);

          if (typeof m.pct === "number" && !Number.isNaN(m.pct)) {
            const pctClamped = Math.max(0, Math.min(100, m.pct));
            roundRectPath(ctx, mx, my + 24, colW, 10, 5);
            ctx.fillStyle = palette.barBg;
            ctx.fill();
            if (pctClamped > 0) {
              roundRectPath(ctx, mx, my + 24, Math.max(8, Math.round((colW * pctClamped) / 100)), 10, 5);
              ctx.fillStyle = m.color || palette.barFill;
              ctx.fill();
            }
          }
        }
        cursorY += metricsBlockH + 18;
      }

      // Notes block
      if (wrappedNotes.length > 0) {
        roundRectPath(ctx, PAD, cursorY, INNER_W, notesBlockH, 16);
        ctx.fillStyle = palette.cardBg;
        ctx.fill();
        ctx.strokeStyle = palette.cardBorder;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = palette.accent;
        ctx.font = "700 14px " + FONT_STACK;
        ctx.fillText("КРАТКОЕ РЕЗЮМЕ И КОНТЕКСТ", PAD + 22, cursorY + 30);

        let ny = cursorY + 56;
        ctx.fillStyle = palette.ink;
        ctx.font = "400 16.5px " + FONT_STACK;
        for (let n = 0; n < wrappedNotes.length; n++) {
          const lines = wrappedNotes[n];
          for (let l = 0; l < lines.length; l++) {
            ctx.fillText(lines[l], PAD + 22, ny);
            ny += 24;
          }
          ny += 8;
        }
        cursorY += notesBlockH + 18;
      }

      // Footer disclaimer
      roundRectPath(ctx, PAD, cursorY, INNER_W, footerH, 14);
      ctx.fillStyle = palette.cardBg;
      ctx.fill();
      ctx.strokeStyle = palette.cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = palette.muted;
      ctx.font = "600 13.5px " + FONT_STACK;
      ctx.fillText("Модель ≠ Реальность (Остаток сохраняется) · Другой — реален", PAD + 20, cursorY + 28);
      ctx.font = "400 13px " + FONT_STACK;
      ctx.fillText("Инструмент саморефлексии и учебных задач. Не является клиническим диагнозом. Сформировано локально в браузере.", PAD + 20, cursorY + 52);

      return canvas;
    });
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(b64, "base64"));
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function asciiBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function concatByteArrays(chunks) {
    let total = 0;
    for (let i = 0; i < chunks.length; i++) total += chunks[i].length;
    const merged = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
      merged.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return merged;
  }

  function buildPdfFromJpeg(jpegBytes, widthPx, heightPx) {
    // Fit image proportionally inside A4 (595.28 x 841.89 pt) with 24pt margins, or tall page if very long
    const pageW = 595.28;
    const margin = 24;
    const availW = pageW - margin * 2;
    const drawW = availW;
    const drawH = (heightPx / widthPx) * drawW;
    const pageH = Math.max(841.89, drawH + margin * 2);
    const imgX = margin;
    const imgY = pageH - margin - drawH;

    const contentStream = "q\n" + drawW.toFixed(2) + " 0 0 " + drawH.toFixed(2) + " " + imgX.toFixed(2) + " " + imgY.toFixed(2) + " cm\n/Im0 Do\nQ\n";
    const contentBytes = asciiBytes(contentStream);

    const chunks = [];
    const offsets = [0];
    let pos = 0;

    function push(bytes) {
      chunks.push(bytes);
      pos += bytes.length;
    }

    function pushStr(s) {
      push(asciiBytes(s));
    }

    pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

    // 1: Catalog
    offsets.push(pos);
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    offsets.push(pos);
    pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

    // 3: Page
    offsets.push(pos);
    pushStr(
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
        pageW.toFixed(2) +
        " " +
        pageH.toFixed(2) +
        "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
    );

    // 4: Image XObject (DCTDecode JPEG)
    offsets.push(pos);
    pushStr(
      "4 0 obj\n<< /Type /XObject /Subtype /Image /Width " +
        Math.round(widthPx) +
        " /Height " +
        Math.round(heightPx) +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        jpegBytes.length +
        " >>\nstream\n"
    );
    push(jpegBytes);
    pushStr("\nendstream\nendobj\n");

    // 5: Page Content Stream
    offsets.push(pos);
    pushStr("5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
    push(contentBytes);
    pushStr("endstream\nendobj\n");

    // XRef table
    const xrefOffset = pos;
    pushStr("xref\n0 " + offsets.length + "\n");
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i++) {
      const off = String(offsets[i]).padStart(10, "0");
      pushStr(off + " 00000 n \n");
    }

    pushStr(
      "trailer\n<< /Size " +
        offsets.length +
        " /Root 1 0 R >>\nstartxref\n" +
        xrefOffset +
        "\n%%EOF\n"
    );

    return concatByteArrays(chunks);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function exportPng(config) {
    const fileBase = (config.filename || "psy-tools-chart").replace(/\.png$/i, "");
    return composeReportCanvas(Object.assign({}, config, { mode: "png" })).then(function (canvas) {
      return new Promise(function (resolve, reject) {
        if (canvas.toBlob) {
          canvas.toBlob(function (blob) {
            if (!blob) {
              reject(new Error("Не удалось сформировать PNG."));
              return;
            }
            triggerDownload(blob, fileBase + ".png");
            resolve();
          }, "image/png");
        } else {
          const dataUrl = canvas.toDataURL("image/png");
          const bytes = base64ToBytes(dataUrl.split(",")[1]);
          triggerDownload(new Blob([bytes], { type: "image/png" }), fileBase + ".png");
          resolve();
        }
      });
    });
  }

  function exportPdf(config) {
    const fileBase = (config.filename || "psy-tools-report").replace(/\.pdf$/i, "");
    return composeReportCanvas(Object.assign({}, config, { mode: "pdf" })).then(function (canvas) {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.94);
      const b64 = dataUrl.split(",")[1];
      const jpegBytes = base64ToBytes(b64);
      const pdfBytes = buildPdfFromJpeg(jpegBytes, canvas.width, canvas.height);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      triggerDownload(blob, fileBase + ".pdf");
    });
  }

  function exportSvg(svgElOrSelector, filename) {
    const el = typeof svgElOrSelector === "string" ? document.querySelector(svgElOrSelector) : svgElOrSelector;
    if (!el || (el.tagName || "").toLowerCase() !== "svg") return false;
    const clone = el.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const xml = resolveCssVars(new XMLSerializer().serializeToString(clone));
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const fileBase = (filename || "psy-tools-diagram").replace(/\.svg$/i, "");
    triggerDownload(blob, fileBase + ".svg");
    return true;
  }

  const api = {
    composeReportCanvas: composeReportCanvas,
    exportPng: exportPng,
    exportPdf: exportPdf,
    exportSvg: exportSvg,
    buildPdfFromJpeg: buildPdfFromJpeg,
    base64ToBytes: base64ToBytes
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PsyExport = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
