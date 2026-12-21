// COPIED from the app (engine/static/captions-draw.js) so captions here are drawn exactly as in the app. Only the font path differs. Copy it again when the app's changes.
// Caption and hook text pictures, drawn in this browser (no server work). Same maths as captions_render.py (which this PC's own folder export still uses):
// keep the two equal when a look gains a value. Emojis come from the device's own emoji font.
(function (root) {
  "use strict";
  const BOLD_FAT = 0.03, ITALIC_LEAN = 0.25, MAX_STILLS = 3000;
  const EMOJI = /([#*0-9]\uFE0F?\u20E3|[\u{1F000}-\u{1FAFF}\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]+)/u;
  const EMOJI_FONTS = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  const HOOK_SIZE = 76, HOOK_WIDTH = 84;   // hook text: letter size on a 1920 frame, widest line in % of the frame
  // timeline.DEFAULT_CAPTIONS: what a look that doesn't say gets
  const DEFAULTS = {
    enabled: true, max_words: 3, max_chars: 18, uppercase: false, gap_break: 0.5, template: "box-round", font: "TikTok Sans SemiBold",
    size: 45, y: 77.5, x: 50, max_width: 80, style: "box", text_color: "#121212", box_color: "#ffffff", box_opacity: 100, text_opacity: 100,
    box_radius: 29, box_pad_x: 30, box_pad_y: 26, outline_color: "#000000", outline_width: 5, shadow: 0, shadow_color: "", highlight_color: "#000000",
    line_gap: 6, font_scale: 1.0, box_end_color: "", glow: 0, glow_color: "#000000", tilt: 0, tilt_alt: false, active_mode: "off",
    active_color: "#ffffff", active_end_color: "", active_text_color: "#111111", active_scale: 1.0, box_joined: false,
    drop_x: 0, drop_y: 0, drop_blur: 0, drop_spread: 0, drop_opacity: 0, drop_color: "",
  };

  const hex = (c, op = 100) => { c = String(c).replace("#", ""); const n = (i) => parseInt(c.slice(i, i + 2), 16); return `rgba(${n(0)},${n(2)},${n(4)},${pyRound(255 * op / 100) / 255})`; };
  const pyRound = (x) => { const r = Math.round(x); return (Math.abs(x % 1) === 0.5 && r % 2 !== 0) ? r - 1 : r; };
  const canvas = (w, h) => new OffscreenCanvas(w, h);
  function pen(c) {   // letters placed like the server's: no kerning
    const g = c.getContext("2d");
    if ("fontKerning" in g) g.fontKerning = "none";
    g.textBaseline = "alphabetic";
    return g;
  }

  function highlightOf(cfg) {
    const text = String(cfg.text_color || "#ffffff").toLowerCase(), hl = String(cfg.highlight_color || "").toLowerCase();
    if (hl && hl !== text && hl !== "#000000") return hl;
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(text.slice(k, k + 2), 16));
    return (0.299 * r + 0.587 * g + 0.114 * b) < 140 ? "#d97706" : "#facc15";
  }

  // ---- fonts: the same files the server drew with, from /fonts/<id> ----
  const faces = new Map();   // font id -> Promise of the canvas family name
  let list = null;
  function face(id) {
    if (!faces.has(id)) {
      const family = "cap " + id.replace(/["\\]/g, "");
      const made = new FontFace(family, `url("fonts/tiktok-sans-medium.ttf")`).load().then((f) => { document.fonts.add(f); return family; });
      made.catch(() => faces.delete(id));   // a failed download is tried again next time
      faces.set(id, made);
    }
    return faces.get(id);
  }
  // like fonts.find: the exact font, else the same family's boldest, else the app's own default
  async function familyOf(id) {
    try { return await face(String(id)); } catch (e) { /* not an exact file name */ }
    list ||= await fetch("/cloud/fonts").then((r) => r.json()).catch(() => null);
    const family = (list || []).find((f) => String(id).toLowerCase().startsWith(f.family.toLowerCase()));
    if (family) {
      const styles = list.filter((f) => f.family === family.family);
      const hit = ["Extrabold", "Bold", "Semibold", "Medium", "Regular"].map((w) => styles.find((f) => f.style.toLowerCase() === w.toLowerCase())).find(Boolean) || styles[0];
      try { return await face(hit.id); } catch (e) { /* fall through */ }
    }
    return face("TikTok Sans SemiBold").catch(() => { throw new Error("couldn't load the caption font"); });
  }

  // The pictures one caption needs: [tl_in, tl_out, active word number]. One, unless the look marks the word being said.
  function stills(caption, cfg0) {
    const cfg = Object.assign({}, cfg0, caption.look || {});
    if ((cfg.active_mode || "off") === "off") return [[caption.tl_in, caption.tl_out, null]];
    const words = caption.words, out = [];
    words.forEach((w, n) => {
      const start = n === 0 ? caption.tl_in : Math.max(w.tl_in, caption.tl_in);
      const end = n + 1 === words.length ? caption.tl_out : Math.min(words[n + 1].tl_in, caption.tl_out);
      if (end > start) out.push([start, end, n]);
    });
    return out.length ? out : [[caption.tl_in, caption.tl_out, 0]];
  }

  const rtlScript = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
  function visualOrder(line) {
    if (!line.some((word) => rtlScript.test(word.t))) return line;
    const box = document.createElement("div");
    box.dir = "auto";
    box.style.cssText = "position:fixed;left:-9999px;top:0;width:max-content;white-space:pre;visibility:hidden";
    const spans = line.map((word, i) => {
      if (i) box.append(" ");
      const span = document.createElement("span");
      span.textContent = word.t;
      box.append(span);
      return span;
    });
    document.body.append(box);
    try {
      const ordered = spans.map((span, i) => ({ word: line[i], x: span.getBoundingClientRect().left }));
      return ordered.sort((a, b) => a.x - b.x).map(({ word }) => word);
    } finally { box.remove(); }
  }

  function previewJoinedBox(target, rects, radius, cfg) {
    joinedBox(target, rects, radius, cfg.box_color, cfg.box_end_color || "", cfg.box_opacity);
  }

  // One caption on a full frame -> { canvas, box: [x0, y0, x1, y1] around everything that can be drawn }
  // Reserve room for any word to become active so word highlighting does not reflow the caption.
  function captionLayout(words, maxWidth, size, measure, { pad = 0, grow = 1, boxed = false } = {}) {
    if (!(maxWidth > 0 && size > 0)) return { scale: 1, lines: [] };
    const widths = words.map((w) => {
      const plain = measure(w.t, size);
      const active = measure(w.t, size * grow) + (boxed ? 0.44 * size * grow : 0);
      return { plain, extra: Math.max(0, active - plain) };
    });
    const widest = widths.reduce((max, w) => Math.max(max, w.plain + w.extra), 0);
    const scale = widest + 2 * pad > maxWidth ? maxWidth / (widest + 2 * pad) : 1;   // no limit (Infinity, the style cards) must give 1, not Infinity / Infinity
    const limit = maxWidth / scale - 2 * pad;
    const space = measure(" ", size), lines = [];
    let line = [], width = 0, extra = 0;
    for (const [i, word] of words.entries()) {
      const w = widths[i], next = width + (line.length ? space : 0) + w.plain;
      if (line.length && (word.br || next + Math.max(extra, w.extra) > limit + 1e-6)) {
        lines.push(line);
        line = [];
        width = extra = 0;
      }
      width += (line.length ? space : 0) + w.plain;
      extra = Math.max(extra, w.extra);
      line.push(i);
    }
    if (line.length) lines.push(line);
    return { scale, lines };
  }

  function draw(caption, cfg, width, height, active, family) {
    const k = height / 1920, size = cfg.size * (cfg.font_scale || 1);
    const basePx = Math.max(8, pyRound(size * k));
    const fontStr = (p) => `${p}px "${family}", ${EMOJI_FONTS}`;
    const meter = pen(canvas(8, 8));
    const measure = (t, p, emoji) => { meter.font = emoji ? `${p}px ${EMOJI_FONTS}` : fontStr(p); return meter.measureText(t); };
    const runs = (t) => (EMOJI.test(t) ? t.split(EMOJI).map((piece, n) => [piece, n % 2 === 1]).filter(([piece]) => piece) : [[t, false]]);
    const tw = (t, p) => runs(t).reduce((s, [piece, emoji]) => s + measure(piece, p, emoji).width, 0);
    const capH = (p) => measure("H", p).actualBoundingBoxAscent;
    const fit = capH(basePx) / basePx / 0.705;
    const grow = (cfg.active_mode || "off") === "off" ? 1 : (cfg.active_scale || 1);
    const words = caption.words.map((w, n) => ({ ...w, n }));
    const layout = captionLayout(words, width * cfg.max_width / 100, basePx, tw, {
      pad: cfg.box_pad_x * k * size / 56 * fit, grow, boxed: cfg.active_mode === "box",
    });
    const r = size * layout.scale / 56;
    const px = basePx * layout.scale, bigPx = px * grow;
    let padX = cfg.box_pad_x * k * r * fit, padY = cfg.box_pad_y * k * r * fit, gap = cfg.line_gap * k * r;
    const space = measure(" ", px).width, lines = layout.lines.map((line) => visualOrder(line.map((i) => words[i])));
    let cap = capH(px);
    if (active != null && grow > 1) cap = Math.max(cap, capH(bigPx));
    const joined = cfg.box_joined && cfg.style === "box";
    let outer = 0;
    if (joined) { const inner = 0.26 * cap; outer = padY - inner; padY = inner; gap = 0; }
    const lineH = cap + 2 * padY, blockH = lines.length * lineH + (lines.length - 1) * gap;
    const top = height * cfg.y / 100 - blockH / 2, center = width * (cfg.x == null ? 50 : cfg.x) / 100;
    const isBig = (w) => bigPx !== px && w.n === active, boxed = (w) => active != null && cfg.active_mode === "box" && w.n === active;
    const pxOf = (w) => (isBig(w) ? bigPx : px);
    const room = 0.22 * px * grow;   // a word on its own box gets this much extra room on each side
    const xOf = (line, i) => {
      const before = line.slice(0, i);
      return tw(before.filter((w) => !isBig(w)).map((w) => w.t + " ").join(""), px) + before.filter(isBig).reduce((s, w) => s + tw(w.t, bigPx) + space, 0)
        + room * (2 * before.filter(boxed).length + (i < line.length && boxed(line[i]) ? 1 : 0));
    };
    const placed = lines.map((line, n) => {
      const text = line.map((w) => w.t).join(" ");
      let left, right;
      if (line.some((w) => isBig(w) || boxed(w))) { left = 0; right = xOf(line, line.length) - space; }
      else if (EMOJI.test(text) || rtlScript.test(text)) { left = 0; right = xOf(line, line.length) - space; }
      else { const m = measure(text, px); left = -m.actualBoundingBoxLeft; right = m.actualBoundingBoxRight; }
      return { line, origin: center - (left + right) / 2, left, right, y0: top + n * (lineH + gap) };
    });

    const frame = canvas(width, height);
    let ctx = pen(frame);
    const outlined = cfg.style === "outline", reach = Math.max(2, Math.trunc(0.03 * height));   // outline, shadow and glow never reach further than 3% of the frame
    const stroke = outlined ? Math.min(reach, pyRound(cfg.outline_width * k * r)) : 0;

    const roundRect = (c, x0, y0, x1, y1, rad) => {
      const w = x1 - x0 + 1, h = y1 - y0 + 1, q = Math.max(0, Math.min(rad, (x1 - x0) / 2, (y1 - y0) / 2));
      c.beginPath();
      if (c.roundRect) return c.roundRect(x0, y0, w, h, q);
      c.moveTo(x0 + q, y0); c.arcTo(x0 + w, y0, x0 + w, y0 + h, q); c.arcTo(x0 + w, y0 + h, x0, y0 + h, q); c.arcTo(x0, y0 + h, x0, y0, q); c.arcTo(x0, y0, x0 + w, y0, q); c.closePath();
    };
    // a box in one colour, or fading left to right into end
    const fillBox = (c, rect, rad, color, end, op = 100) => {
      const [x0, y0, x1, y1] = rect.map(Math.round);
      if (end) { const g = c.createLinearGradient(x0, 0, x1 - 1, 0); g.addColorStop(0, hex(color, op)); g.addColorStop(1, hex(end, op)); c.fillStyle = g; } else c.fillStyle = hex(color, op);
      roundRect(c, x0, y0, x1, y1, rad); c.fill();
    };

    const put = (c, w, x, y, fill, sw, sfill, colourEmoji) => {
      const used = pxOf(w), bold = w.bold ? Math.max(1, pyRound(used * BOLD_FAT)) : 0;
      c.font = fontStr(used); c.lineJoin = "round"; c.textAlign = "left";
      if (w.under) {   // the underline, with the word's outline around it
        const t = y + used * 0.1, thick = Math.max(2, used * 0.07), rt = x + tw(w.t, used);
        if (sw) { c.fillStyle = sfill; c.fillRect(x - sw, t - sw, rt - x + 2 * sw, thick + 2 * sw); }
        c.fillStyle = fill; c.fillRect(x, t, rt - x, thick);
      }
      for (const [piece, emoji] of runs(w.t)) {
        if (emoji) {   // no outline, shadow or glow on an emoji: only its own colours, on the last pass; centred on the capitals
          c.font = `${used}px ${EMOJI_FONTS}`;
          const m = c.measureText(piece);
          if (colourEmoji) { c.fillStyle = "#000"; c.fillText(piece, x, y - capH(used) / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
          x += m.width;
          c.font = fontStr(used);
          continue;
        }
        c.direction = rtlScript.test(piece.match(/\p{L}/u)?.[0] || "") ? "rtl" : "ltr";
        const letters = () => {
          if (bold && sw) { c.strokeStyle = sfill; c.lineWidth = 2 * (sw + bold); c.strokeText(piece, x, y); }
          if (bold) { c.strokeStyle = fill; c.lineWidth = 2 * bold; c.strokeText(piece, x, y); }
          else if (sw) { c.strokeStyle = sfill; c.lineWidth = 2 * sw; c.strokeText(piece, x, y); }
          c.fillStyle = fill; c.fillText(piece, x, y);
        };
        if (w.italic) { c.save(); c.transform(1, 0, -ITALIC_LEAN, 1, ITALIC_LEAN * y, 0); letters(); c.restore(); } else letters();
        x += c.measureText(piece).width;
      }
    };

    if (joined) {
      const rects = placed.map((p) => [center - (p.right - p.left) / 2 - padX, p.y0, center + (p.right - p.left) / 2 + padX, p.y0 + lineH]);
      // A caption: the same room above the capitals and under the baseline, so the box is one height whatever the words are (tails hang into it).
      // Hook text (box_ink) is one still picture: the same room above and below what is really drawn.
      const around = outer + padY, baseTop = placed[0].y0 + padY + cap, baseBottom = placed[placed.length - 1].y0 + padY + cap;
      const ink = (w) => {   // -> [top, bottom] of what a word really draws, from its baseline; an emoji sits centred on the capitals
        const parts = runs(w.t).map(([piece, emoji]) => {
          const m = measure(piece, px, emoji);
          if (!emoji) return [-m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
          const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, high = capH(px);
          return [-high / 2 - tall / 2, -high / 2 + tall / 2];
        });
        return [Math.min(...parts.map((q) => q[0])), Math.max(...parts.map((q) => q[1]))];
      };
      rects[0][1] = baseTop + (cfg.box_ink ? Math.min(...placed[0].line.map((w) => ink(w)[0])) : -cap) - around;
      rects[rects.length - 1][3] = baseBottom + (cfg.box_ink ? Math.max(...placed[placed.length - 1].line.map((w) => ink(w)[1])) : 0) + around;
      joinedBox(ctx, rects, Math.max(cfg.box_radius * k * r, cfg.box_ink ? 0.5 * cap : 0), cfg.box_color, cfg.box_end_color || "", cfg.box_opacity);
    } else if (cfg.style === "box") {
      for (const p of placed) fillBox(ctx, [center - (p.right - p.left) / 2 - padX, p.y0, center + (p.right - p.left) / 2 + padX, p.y0 + lineH], cfg.box_radius * k * r, cfg.box_color, cfg.box_end_color || "", cfg.box_opacity);
    }

    const glow = cfg.glow ? Math.min(reach, cfg.glow * k * r) : 0;
    if (glow) {   // the letters blurred, under the letters. Drawn as a shadow of letters held off the picture (canvas blur filters are missing in Safari)
      const mask = canvas(width, height), mc = pen(mask);
      for (const p of placed) p.line.forEach((w, i) => put(mc, w, p.origin + xOf(p.line, i), p.y0 + padY + cap, "#ffffff", stroke, "#ffffff", false));
      const soft = canvas(width, height), sc = soft.getContext("2d"), away = width * 2;
      sc.shadowColor = hex(cfg.glow_color || "#000000"); sc.shadowBlur = 2 * glow; sc.shadowOffsetX = away; sc.drawImage(mask, -away, 0);
      ctx.drawImage(soft, 0, 0); ctx.drawImage(soft, 0, 0);   // twice: as strong as the preview's two text-shadows
    }

    // outline style, drop shadow: the outlined letters again, a little fatter, moved, softened and see-through, under the letters ("" colour = the outline's)
    const dropOn = outlined && cfg.drop_opacity > 0, within = (v) => Math.max(-reach, Math.min(reach, (v || 0) * k * r));
    const dropX = dropOn ? within(cfg.drop_x) : 0, dropY = dropOn ? within(cfg.drop_y) : 0, dropBlur = dropOn ? within(cfg.drop_blur) : 0, spread = dropOn ? within(cfg.drop_spread) : 0;
    if (dropOn) {
      const mask = canvas(width, height), mc = pen(mask);
      for (const p of placed) p.line.forEach((w, i) => put(mc, w, p.origin + xOf(p.line, i), p.y0 + padY + cap, "#ffffff", stroke + spread, "#ffffff", false));
      const soft = canvas(width, height), sc = soft.getContext("2d"), away = width * 2;
      sc.shadowColor = hex(cfg.drop_color || cfg.outline_color); sc.shadowBlur = 2 * dropBlur; sc.shadowOffsetX = away + dropX; sc.shadowOffsetY = dropY; sc.drawImage(mask, -away, 0);
      ctx.globalAlpha = cfg.drop_opacity / 100; ctx.drawImage(soft, 0, 0); ctx.globalAlpha = 1;
    }

    for (const p of placed) {
      const i = p.line.findIndex(boxed);
      if (i < 0) continue;
      const w = p.line[i], x = p.origin + xOf(p.line, i), y = p.y0 + padY + cap;
      const unit = px * grow, used = pxOf(w), high = capH(used);
      fillBox(ctx, [x - 0.22 * unit, y - high - 0.2 * unit, x + tw(w.t, used) + 0.22 * unit, y + 0.2 * unit], 0.14 * unit, cfg.active_color || "#ffffff", cfg.active_end_color || "");
    }

    const textOp = cfg.text_opacity == null ? 100 : cfg.text_opacity, under = ctx;
    let layer = null;
    if (textOp < 100) { layer = canvas(width, height); ctx = pen(layer); }   // the letters on their own layer, faded, over the boxes
    const shadow = outlined ? Math.min(reach, pyRound((cfg.shadow || 0) * k * r)) : 0;
    for (const p of placed) {
      const y = p.y0 + padY + cap;
      if (shadow) {   // a hard shadow: the outlined text again, offset down-right in its colour, behind
        const col = hex(cfg.shadow_color || cfg.outline_color);
        p.line.forEach((w, i) => put(ctx, w, p.origin + xOf(p.line, i) + shadow, y + shadow, col, stroke, col, false));
      }
      p.line.forEach((w, i) => {
        const x = p.origin + xOf(p.line, i), on = w.n === active;
        if (boxed(w)) {
          put(ctx, w, x, y, hex(cfg.active_text_color || "#111111"), 0, null, true);
          return;
        }
        let col = on && cfg.active_mode === "color" ? cfg.active_color : null;
        col = col || (w.hl ? highlightOf(cfg) : cfg.text_color);
        put(ctx, w, x, y, hex(col), stroke, hex(cfg.outline_color), true);
      });
    }
    if (layer) { under.globalAlpha = textOp / 100; under.drawImage(layer, 0, 0); under.globalAlpha = 1; }

    // everything drawn lies inside this
    const extra = stroke + shadow + 4 * glow + spread + Math.max(Math.abs(dropX), Math.abs(dropY)) + 4 * dropBlur + 0.7 * Math.max(px, bigPx);
    let box = [Math.min(...placed.map((p) => p.origin + p.left)) - padX - extra, top - extra,
               Math.max(...placed.map((p) => p.origin + p.right)) + padX + extra, top + blockH + extra];
    let out = frame, tilt = cfg.tilt || 0;
    if (tilt) {
      if (cfg.tilt_alt && Math.trunc(caption.tl_in) % 2) tilt = -tilt;
      const cy = height * cfg.y / 100, a = tilt * Math.PI / 180;
      out = canvas(width, height);
      const oc = out.getContext("2d");
      oc.translate(center, cy); oc.rotate(a); oc.translate(-center, -cy); oc.drawImage(frame, 0, 0);
      const turned = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(([x, y]) =>
        [center + (x - center) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - center) * Math.sin(a) + (y - cy) * Math.cos(a)]);
      box = [Math.min(...turned.map((q) => q[0])), Math.min(...turned.map((q) => q[1])), Math.max(...turned.map((q) => q[0])), Math.max(...turned.map((q) => q[1]))];
    }
    box = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.min(width, Math.ceil(box[2])), Math.min(height, Math.ceil(box[3]))];
    return { canvas: out, box };
  }

  // The boxes of several lines as ONE shape (hook text): drawn 4x as a mask, scaled down, so the curves stay smooth
  function joinedBox(target, rects, radius, color, end, op) {
    const ss = 4;
    const x0 = Math.trunc(Math.min(...rects.map((q) => q[0]))) - 1, y0 = Math.trunc(rects[0][1]) - 1;
    const x1 = Math.trunc(Math.max(...rects.map((q) => q[2]))) + 2, y1 = Math.trunc(rects[rects.length - 1][3]) + 2;
    const w = x1 - x0, h = y1 - y0, mask = canvas(w * ss, h * ss), pad = mask.getContext("2d");
    const boxes = rects.map(([a, b, c, d]) => [(a - x0) * ss, (b - y0) * ss, (c - x0) * ss, (d - y0) * ss].map(Math.round));   // whole pixels: no hairlines between the pieces
    const mode = (on) => { pad.globalCompositeOperation = on ? "source-over" : "destination-out"; pad.fillStyle = "#fff"; };
    const rect = (q) => { mode(true); pad.fillRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); };
    const quarter = { "1,1": [180, 270], "-1,1": [270, 360], "1,-1": [90, 180], "-1,-1": [0, 90] };
    // outward: the shape lies towards (sx, sy) and the corner is cut round. Inward: that quarter is empty and gets filled, leaving a curve
    const corner = (px, py, sx, sy, rad, outward) => {
      if (rad < 1) return;
      rad = Math.round(rad);
      const cx = px + sx * rad, cy = py + sy * rad;
      mode(!outward);
      pad.fillRect(Math.min(px, cx), Math.min(py, cy), Math.abs(cx - px), Math.abs(cy - py));
      const [s, e] = quarter[`${sx},${sy}`];
      mode(outward);
      pad.beginPath(); pad.moveTo(cx, cy); pad.arc(cx, cy, rad, s * Math.PI / 180, e * Math.PI / 180); pad.closePath(); pad.fill();
    };
    const rad = radius * ss, halfH = Math.min(...boxes.map((q) => q[3] - q[1])) / 2;
    // two lines whose edges differ by less than a corner radius are one straight edge
    for (let n = 0; n < boxes.length; n++) for (let i = 0; i + 1 < boxes.length; i++) for (const [side, wider] of [[0, Math.min], [2, Math.max]]) {
      const up = boxes[i], down = boxes[i + 1], d = Math.abs(up[side] - down[side]);
      if (d > 0 && d < rad) up[side] = down[side] = wider(up[side], down[side]);
    }
    boxes.forEach(rect);
    const first = boxes[0], last = boxes[boxes.length - 1];
    for (const [q, py, sy] of [[first, first[1], 1], [last, last[3], -1]]) {
      const edge = Math.min(rad, halfH, (q[2] - q[0]) / 2);
      corner(q[0], py, 1, sy, edge, true); corner(q[2], py, -1, sy, edge, true);
    }
    for (let i = 0; i + 1 < boxes.length; i++) {
      const up = boxes[i], down = boxes[i + 1], py = down[1];
      for (const [side, sx] of [[0, 1], [2, -1]]) {
        const a = up[side], b = down[side], step = Math.abs(a - b);
        if (step < ss) continue;
        const edge = Math.min(rad, step / 2, halfH);
        if ((b - a) * sx < 0) { corner(b, py, sx, 1, edge, true); corner(a, py, -sx, -1, edge, false); }   // the lower line sticks out here
        else { corner(a, py, sx, -1, edge, true); corner(b, py, -sx, 1, edge, false); }                      // the upper line sticks out here
      }
    }
    const lay = canvas(w, h), lc = lay.getContext("2d");
    if (end) { const g = lc.createLinearGradient(0, 0, w - 1, 0); g.addColorStop(0, hex(color, op)); g.addColorStop(1, hex(end, op)); lc.fillStyle = g; } else lc.fillStyle = hex(color, op);
    lc.fillRect(0, 0, w, h);
    lc.globalCompositeOperation = "destination-in"; lc.imageSmoothingQuality = "high"; lc.drawImage(mask, 0, 0, w, h);
    target.drawImage(lay, x0, y0);
  }

  // Every caption picture of the video, in order: [{ tl_in, tl_out, x, y, img }] (img = the drawn part only, placed at x, y)
  async function pictures(timeline, cfg, W, H, note) {
    const todo = [];
    for (const cap of timeline.captions || []) {
      const spans = stills(cap, cfg);
      if (todo.length + spans.length > MAX_STILLS) {
        throw new Error(`This video needs more than ${MAX_STILLS} caption images. Turn off active-word highlighting or shorten the edit, then try exporting again.`);
      }
      for (const span of spans) todo.push([cap, ...span]);
    }
    const out = [], families = new Map();   // one lookup per font: a font we don't have was asked for again for every picture
    try {   // a failure half way must not leave the pictures already made open (review 2026-12-04 #8)
    for (const [i, [cap, tlIn, tlOut, active]] of todo.entries()) {
      const mine = Object.assign({}, DEFAULTS, cfg, cap.look || {});
      if (!families.has(mine.font)) families.set(mine.font, await familyOf(mine.font));
      const { canvas: frame, box: [x0, y0, x1, y1] } = draw(cap, mine, W, H, active, families.get(mine.font));
      if (x1 <= x0 || y1 <= y0) continue;
      out.push({ tl_in: tlIn, tl_out: tlOut, x: x0, y: y0, img: await createImageBitmap(frame, x0, y0, x1 - x0, y1 - y0) });
      if (i % 20 === 0) {
        if (note) note(i / todo.length);
        await new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });   // let the page breathe, hidden tabs included
      }
    }
    } catch (e) { for (const c of out) { try { c.img.close(); } catch (e2) { /* already closed */ } } throw e; }
    return out;
  }

  // Hook text as a transparent PNG in a caption look, cropped to what is drawn. The same rules the server used.
  async function hook(text, look, width, height, fixed = true) {
    const typed = String(text || "").slice(0, 120).split(/\r?\n/).map((line) => line.split(/\s+/).filter(Boolean)).filter((l) => l.length);
    if (!typed.length || !look) throw new Error("There is no text to draw.");
    const cfg = Object.assign({}, DEFAULTS);
    for (const key of Object.keys(DEFAULTS)) {
      const v = look[key];
      if (v === undefined || v === null || typeof v !== typeof DEFAULTS[key]) continue;
      if (key.endsWith("_color") && v !== "" && !/^#[0-9a-fA-F]{6}$/.test(v)) continue;
      if (typeof v === "number" && !Number.isFinite(v)) continue;
      cfg[key] = v;
    }
    Object.assign(cfg, { size: Math.min(140, Math.max(40, Number(look.size) || HOOK_SIZE)), max_width: fixed ? 100 : HOOK_WIDTH, active_mode: "off", active_scale: 1, y: 50, x: 50, box_joined: true, box_ink: true });
    const words = typed.flatMap((line, n) => line.map((t, i) => ({ t: cfg.uppercase ? t.toUpperCase() : t, br: n > 0 && i === 0 })));
    const W = Math.round(Math.min(3840, Math.max(64, width || 1080))), H = Math.round(Math.min(3840, Math.max(64, height || 1920)));
    const { canvas: frame } = draw({ tl_in: 0, tl_out: 1, words }, cfg, W, H, null, await familyOf(cfg.font));
    const data = frame.getContext("2d").getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; y1 = y + 1; }
    if (x1 <= x0) throw new Error("There is no text to draw.");
    const part = canvas(x1 - x0, y1 - y0);
    part.getContext("2d").drawImage(frame, -x0, -y0);
    return part.convertToBlob({ type: "image/png" });
  }

  root.CaptionPictures = { pictures, hook, stills, draw, captionLayout, previewJoinedBox, DEFAULTS };
})(typeof window !== "undefined" ? window : globalThis);
