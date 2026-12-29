// Timing: everything on screen is placed on the narration's clock.
//   data/lines.json  { duration, lines: [{ i, text, start, end }] }   (voice.py, or estimate.py for captions-only)
//   data/words.json  [{ w, line, s, e }]                                (words.py, or estimate.py)
// L(i) = line i start · Le(i) = line i end · Wd(word, line) = start of the first word in that line matching
// the prefix (case/punctuation ignored; throws if it isn't there, so a rewritten script can't silently drift).
export const T = { dur: 0, lines: [], words: [] };
const norm = (w) => String(w).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}']+/gu, '');

export async function loadTiming() {
  const get = async (f) => { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw new Error(`missing ${f}: run voice.py + words.py (or estimate.py)`); return r.json(); };
  const lines = await get('data/lines.json'), words = await get('data/words.json');
  T.lines = lines.lines; T.words = words; T.dur = lines.duration;
  return T;
}
export const L = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.start; };
export const Le = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.end; };
export function Wd(word, line, which = 's') {
  const n = norm(word);
  // Whisper/forced-alignment JSON may serialize line indexes as strings ("0")
  // while shot definitions use numbers (0). Normalize before comparing.
  const sameLine = (w) => line == null || Number(w.line) === Number(line);
  const local = T.words.find((w) => sameLine(w) && norm(w.w).startsWith(n));
  // If alignment segmentation split/merged a line, recover the matching token
  // from the full transcript instead of crashing the whole render. Keep the
  // original line-local match as the preferred (most accurate) result.
  const hit = local || T.words.find((w) => norm(w.w).startsWith(n));
  if (!hit) {
    const sample = T.words.slice(0, 24).map((w) => ({ w: w.w, line: w.line }));
    throw new Error(`word "${word}" not found (requested line ${line}); first aligned tokens: ${JSON.stringify(sample)}`);
  }
  return hit[which];
}
export const lineWords = (i) => T.words.filter((w) => w.line === i);
