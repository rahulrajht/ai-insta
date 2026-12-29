// Devanagari-safe cinematic horror captions (Nirmala UI / Noto Sans Devanagari + Inter)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const nm = (w) => String(w).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '');

export function buildCaptions(script, timing) {
  const caps = [];
  script.lines.forEach((ln, i) => {
    const ws = timing.words.filter((w) => w.line === i);
    if (!ws.length) return;
    const parts = (ln.caps ? ln.caps.split('|') : [ln.text]).map((s) => s.trim()).filter(Boolean);
    const counts = parts.map((c) => c.split(/\s+/).length);
    const tot = counts.reduce((a, b) => a + b, 0);
    let acc = 0, from = 0;
    parts.forEach((p, j) => {
      const first = nm(p.split(/\s+/)[0].replace(/^\*/, ''));
      let idx = j === 0 ? 0 : ws.findIndex((w, k) => k > from && first && (nm(w.w) === first || (first.length > 2 && nm(w.w).startsWith(first))));
      if (idx < 0) idx = Math.max(from + (j ? 1 : 0), Math.min(ws.length - 1, Math.round(acc * ws.length / Math.max(1, tot))));
      acc += counts[j]; from = idx;
      caps.push({
        line: i, speaker: ln.speaker,
        s: Math.max(0, ws[idx].s - 0.06),
        words: p.split(/\s+/).map((w) => ({ txt: w.replace(/^\*/, ''), hi: w.startsWith('*') })),
      });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], le = timing.lines[c.line].end;
    c.e = next ? (next.s - le > 0.7 && next.line !== c.line ? le + 0.35 : next.s) : timing.duration - 0.15;
  });
  return caps;
}

export function drawCaption(ctx, caps, t, W = 1080) {
  const c = caps.find((x) => t >= x.s && t < x.e);
  if (!c) return;
  const lt = t - c.s, rem = c.e - t;
  const alpha = clamp(Math.min(lt / 0.14, rem / 0.12));
  const hiCol = c.speaker === 'ghost' ? '#9EE6FF' : c.speaker === 'watchman' ? '#FFB85C' : '#E34654';
  const size = 54, maxW = 920, gap = 14;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${size}px "Nirmala UI", "Noto Sans Devanagari", Inter, sans-serif`;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const mw = c.words.map((w) => ctx.measureText(w.txt).width);
  const totalW = mw.reduce((a, b) => a + b, 0) + gap * Math.max(0, c.words.length - 1);
  const fit = Math.min(1, maxW / Math.max(1, totalW));
  ctx.translate(W / 2, 1605); ctx.scale(fit, fit);
  ctx.fillStyle = 'rgba(7,11,18,0.74)';
  ctx.beginPath(); ctx.roundRect(-totalW / 2 - 34, -size / 2 - 18, totalW + 68, size + 36, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(184,42,56,0.32)'; ctx.lineWidth = 2; ctx.stroke();
  let x = -totalW / 2;
  c.words.forEach((w, idx) => {
    ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(4,6,10,0.92)';
    ctx.strokeText(w.txt, x, 0);
    ctx.fillStyle = w.hi ? hiCol : '#F2EDE2';
    ctx.fillText(w.txt, x, 0);
    x += mw[idx] + gap;
  });
  ctx.restore();
}
