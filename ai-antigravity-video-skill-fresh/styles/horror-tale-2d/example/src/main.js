// Boot & window.OP capture driver for Horror Tale 2D (reads structured script.json directly)
import { createHorrorRenderer } from './core/renderer.js';
import { buildCaptions, drawCaption } from './core/captions.js';

const W = 1080, H = 1920;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const OP = (window.OP = { ready: false });

function buildTimeline(script, timing) {
  // Optional narration-locked micro-shots: every shot is timed to a fraction of one spoken line.
  if (Array.isArray(script.shots) && script.shots.length) {
    const byId = new Map(script.scenes.map((s) => [s.id, s]));
    const timeline = script.shots.map((shot, index) => {
      const line = timing.lines[shot.lineIndex];
      if (!line) throw new Error(`Shot ${shot.id || index} references missing line ${shot.lineIndex}`);
      const span = Math.max(0.01, line.end - line.start);
      const at = line.start + span * (shot.from ?? 0);
      const end = line.start + span * (shot.to ?? 1);
      const base = byId.get(shot.scene);
      if (!base) throw new Error(`Shot ${shot.id || index} references missing scene ${shot.scene}`);
      return { id: shot.id || `SHOT_${index + 1}`, at, end, scene: { ...base, ...(shot.overrides || {}), shotId: shot.id || `SHOT_${index + 1}` } };
    }).sort((a, b) => a.at - b.at);
    for (let i = 0; i < timeline.length - 1; i++) timeline[i].end = timeline[i + 1].at;
    timeline[timeline.length - 1].end = timing.duration;
    return timeline;
  }
  // Backward-compatible scene-level timing for existing stories.
  const timeline = [];
  let cursor = 0;
  script.scenes.forEach((sc, idx) => {
    const scLines = timing.lines.filter((l) => l.scene === sc.id);
    let at = idx === 0 ? 0 : (scLines.length ? Math.max(cursor, scLines[0].start - 0.14) : cursor);
    if (timeline.length) timeline[timeline.length - 1].end = at;
    let end = sc.duration ? at + sc.duration : (scLines.length ? scLines[scLines.length - 1].end + 0.35 : at + 2.5);
    timeline.push({ id: sc.id, at, end, scene: sc });
    cursor = end;
  });
  if (timeline.length) timeline[timeline.length - 1].end = timing.duration;
  return timeline;
}

function buildCues(timeline, timing) {
  const cues = [{ t: 0.15, type: 'wind_gust', dur: 3.2 }];
  timeline.forEach((seg, i) => {
    if (i > 0) cues.push({ t: +seg.at.toFixed(3), type: seg.scene.transition?.type === 'whip' ? 'whoosh' : 'boom', gain: 0.5 });
    if (seg.scene.titleCard) cues.push({ t: +(seg.at + 0.08).toFixed(3), type: 'title_hit' });
    if (seg.scene.windowGlowAt != null) cues.push({ t: +(seg.at + seg.scene.windowGlowAt).toFixed(3), type: 'window_on' });
    if (seg.scene.doorOpen && seg.scene.doorOpenAt != null) cues.push({ t: +(seg.at + seg.scene.doorOpenAt).toFixed(3), type: 'door_creak', dur: 2.0 });
    if (seg.scene.camera?.shakeAt != null) cues.push({ t: +(seg.at + seg.scene.camera.shakeAt).toFixed(3), type: 'door_slam' });
    if (seg.scene.sfx) seg.scene.sfx.forEach((s) => cues.push({ t: +(seg.at + (s.offset ?? 0)).toFixed(3), type: s.type, dur: s.dur, gain: s.gain }));
  });
  return cues.sort((a, b) => a.t - b.t);
}

(async () => {
  try {
    await document.fonts.ready;
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    const lines = await (await fetch('data/lines.json', { cache: 'no-store' })).json();
    const words = await (await fetch('data/words.json', { cache: 'no-store' })).json();
    const timing = { duration: lines.duration, lines: lines.lines, words };
    // Map speaker/scene onto timing.lines from script.json when needed
    timing.lines.forEach((l, i) => {
      if (!l.scene && script.lines[i]?.scene) l.scene = script.lines[i].scene;
      if (!l.speaker && script.lines[i]?.speaker) l.speaker = script.lines[i].speaker;
    });
    const timeline = buildTimeline(script, timing);
    const caps = buildCaptions(script, timing);
    const drawFrame = createHorrorRenderer(W, H);

    const draw = (t) => {
      t = Math.max(0, Math.min(timing.duration - 1e-4, t));
      drawFrame(ctx, t, script, timing, timeline);
      const cur = timeline.find((s) => t >= s.at && t < s.end) || timeline[timeline.length - 1];
      const blackedOut = cur.scene.blackoutAt != null && t - cur.at >= cur.scene.blackoutAt + 0.3;
      if (!cur.scene.titleCard && !blackedOut) drawCaption(ctx, caps, t, W);
      const fade = Math.min(Math.min(1, t / 0.35), Math.min(1, (timing.duration - t) / 0.4));
      if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${(1 - fade).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    };

    OP.draw = draw;
    OP.duration = () => timing.duration;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => timeline.map((s) => ({ id: s.id, at: +s.at.toFixed(3), end: +s.end.toFixed(3), note: s.scene.visualPrompt || s.scene.environment }));
    OP.captions = () => caps.map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => buildCues(timeline, timing);
    OP.ready = true;

    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t0 == null ? 0 : t); if (t0 != null && t > timing.duration) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
