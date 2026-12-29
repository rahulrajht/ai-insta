// Horror Tale 2D — Scene-Graph JSON Execution Engine
// Reads script.json's "characters", "scenes", and "lines" directly and drives EVERY visual field statelessly.
import { buildTextures } from './textures.js';
import { drawCharacter } from './characters.js';
import { drawEnvironment, drawAtmosphereParticles, drawForegroundFrame } from './environments.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eio = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const blink = (t, off = 0, period = 3.7) => (((t + off) % period) < 0.13 ? 1 : 0);
const talkEnv = (t, on) => (on ? 0.2 + 0.8 * Math.abs(Math.sin(t * 11.5)) * (0.55 + 0.45 * Math.sin(t * 4.7)) : 0);

function easeOf(name, p) {
  if (name === 'ease_out') return eo(p);
  if (name === 'linear') return clamp(p);
  return eio(p);
}

export function createHorrorRenderer(W, H) {
  const tex = buildTextures();
  const prevCv = document.createElement('canvas'); prevCv.width = W; prevCv.height = H;
  const prevCtx = prevCv.getContext('2d');

  function renderSceneTo(ctx, scene, lt, d, t, script, timing) {
    const camCfg = scene.camera || {};
    const p = easeOf(camCfg.easing || 'ease_in_out', clamp(lt / Math.max(0.05, d)));
    const [fx, fy, fz] = camCfg.from || [540, 960, 1.0];
    const [tx, ty, tz] = camCfg.to || [540, 960, 1.1];
    const drift = camCfg.drift ?? 6;
    const shake = camCfg.shakeAt != null && lt >= camCfg.shakeAt && lt < camCfg.shakeAt + 0.35
      ? Math.sin(lt * 92) * (1 - (lt - camCfg.shakeAt) / 0.35) ** 2 * 22
      : 0;
    const cx = lerp(fx, tx, p) + Math.sin(t * 0.9) * drift + shake;
    const cy = lerp(fy, ty, p) + Math.cos(t * 0.7) * drift * 0.65;
    const zoom = lerp(fz, tz, p);
    const parX = (540 - cx) * 0.65;

    const lit = scene.lighting || {};
    const atm = scene.atmosphere || {};

    ctx.save();
    ctx.fillStyle = '#04070D'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H / 2);
    if (camCfg.roll) ctx.rotate(camCfg.roll);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);

    // 1. Multi-plane parallax painted environment
    const doorOpen = scene.doorOpen ? eio(clamp((lt - (scene.doorOpenAt ?? 0.4)) / Math.max(0.3, scene.doorOpenDur ?? 2.2))) : 0;
    const winGlow = scene.windowGlow
      ? (scene.windowGlowAt != null ? eo(clamp((lt - scene.windowGlowAt) / 0.55)) : 1) * scene.windowGlow
      : 0;
    const winSil = scene.windowSilAt != null ? (lt >= scene.windowSilAt ? (scene.windowSil || 1) : 0) : (scene.windowSil || 0);

    drawEnvironment(ctx, scene.environment || 'village_road', W, H, t, tex, {
      morning: scene.timeOfDay === 'dawn',
      parX,
      fogDensity: atm.fogDensity ?? 0.6,
      fogSpeed: atm.fogSpeed ?? 26,
      wind: atm.wind ?? 1,
      winGlow, winSil, doorOpen,
      lampFlicker: lit.lanternFlicker ?? 1,
      localTime: lt, handRevealAt: scene.handRevealAt ?? null,
    });

    // 2. Reusable registry-driven animated actors
    const actors = scene.actors || [];
    actors.forEach((a, idx) => {
      const spec = script.characters?.[a.id];
      if (!spec) return;
      const moveP = easeOf(a.easing || 'ease_in_out', clamp(lt / Math.max(0.05, d)));
      const x = a.toX != null ? lerp(a.x, a.toX, moveP) : a.x;
      const y = a.toY != null ? lerp(a.y, a.toY, moveP) : a.y;
      const dist = a.toX != null ? Math.abs(x - a.x) : 0;
      // Cadence is coupled to real travelled distance (so the stride slows & stops with the walk);
      // a walk/run without a destination marches in place on local shot time.
      const phase = a.action === 'run'
        ? (a.toX != null ? dist * 0.085 : lt * 10.5) + idx
        : a.action === 'walk'
          ? (a.toX != null ? dist * 0.095 : lt * 2.8)
          : 0;
      const expr = a.expressionAt != null && lt >= a.expressionAt ? (a.expressionTo || a.expression) : (a.expression || 'neutral');
      const isTalk = a.talkSpeaker && timing.lines.some((l) => l.speaker === a.talkSpeaker && t >= l.start && t <= l.end);
      const isVisible = a.appearAt == null || lt >= a.appearAt;
      if (!isVisible) return;
      const fadeIn = a.appearAt != null ? clamp((lt - a.appearAt) / 0.45) : 1;

      if (a.reflection) {
        // A reflection is painted inside the well-water ellipse, mirrored and vertically compressed.
        ctx.save();
        ctx.beginPath(); ctx.ellipse(535, 1360, 148, 39, 0, 0, Math.PI * 2); ctx.clip();
        // Mirror the character across the waterline and compress the reflection into the
        // elliptical water surface. The face remains visible inside the opening, not on the bank.
        ctx.translate(0, 1496); ctx.scale(1, -0.1);
        ctx.globalAlpha *= 0.64;
        drawCharacter(ctx, spec, {
          x, y: 1360, scale: (a.scale ?? 1) * 0.72, facing: a.facing || 'right',
          action: 'idle', phase: 0, expression: expr,
          look: a.look || [0, 0], headTurn: a.headTurn ?? 0, headTilt: a.headTilt ?? 0,
          talk: talkEnv(t, isTalk), blink: blink(t, idx * 1.3 + 0.4),
          wind: atm.wind ?? 1, alpha: 0.82 * fadeIn, t,
        }, { keyDir: lit.keyDir || [-0.6, -0.5], rimColor: lit.rimColor || 'rgba(155,195,245,0.48)', warmOnFace: 0 });
        ctx.restore();
        return;
      }
      drawCharacter(ctx, spec, {
        x, y, scale: a.scale ?? 1.0, facing: a.facing || 'right',
        action: a.action || 'idle', phase, expression: expr,
        look: a.look || [0, 0], headTurn: a.headTurn ?? 0, headTilt: a.headTilt ?? 0,
        armL: a.armL, armR: a.armR, elL: a.elL, elR: a.elR, lean: a.lean, prop: a.prop,
        flashAngle: a.flashAngle, flashPower: lit.flashlightPower ?? 1,
        lanternPower: lit.lanternPower ?? 1,
        talk: talkEnv(t, isTalk), blink: blink(t, idx * 1.3 + 0.4),
        wind: atm.wind ?? 1, alpha: (a.alpha ?? 1) * fadeIn, t,
      }, {
        keyDir: lit.keyDir || [-0.6, -0.5],
        rimColor: lit.rimColor || 'rgba(155,195,245,0.48)',
        warmOnFace: lit.warmOnFace ?? 0,
        lanternFlicker: lit.lanternFlicker ?? 1,
      });
    });

    // 3. Foreground silhouette parallax layer + atmospheric particles
    drawForegroundFrame(ctx, scene.environment || 'village_road', parX, W, H, t);
    drawAtmosphereParticles(ctx, t, W, H, {
      dust: atm.dust ?? 0.4,
      leaves: atm.leaves ?? 0,
      rain: atm.rain ?? 0,
      smoke: atm.smoke ?? 0,
      wind: atm.wind ?? 1,
    });
    ctx.restore();

    // 4. Optional dramatic blackout ramp (end of scene)
    if (scene.blackoutAt != null && lt >= scene.blackoutAt) {
      const bk = clamp((lt - scene.blackoutAt) / 0.45);
      ctx.fillStyle = `rgba(0,0,0,${bk.toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    }

    // 5. Scene vignette + painted film grain
    const vig = lit.vignette ?? 0.48;
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.25, W / 2, H * 0.5, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.7, `rgba(4,7,14,${(vig * 0.45).toFixed(3)})`);
    vg.addColorStop(1, `rgba(2,4,8,${vig.toFixed(3)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // Subtle shifting grain overlay
    const ox = ((Math.floor(t * 12) * 37) % 128), oy = ((Math.floor(t * 12) * 53) % 128);
    ctx.save(); ctx.globalAlpha = lit.grain ?? 0.28;
    ctx.drawImage(tex.grain, -ox, -oy, W + 160, H + 160);
    ctx.restore();

    // 6. Optional title card overlay
    if (scene.titleCard) {
      const a = clamp(Math.min(lt / 0.4, (d - lt) / 0.35));
      ctx.save(); ctx.globalAlpha = a;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 94px "Nirmala UI", "Noto Sans Devanagari", Inter, sans-serif';
      ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.strokeText(scene.titleCard.main, W / 2, H * 0.47);
      ctx.fillStyle = '#EFE9DC'; ctx.fillText(scene.titleCard.main, W / 2, H * 0.47);
      if (scene.titleCard.sub) {
        ctx.fillStyle = '#B82A38'; ctx.fillRect(W / 2 - 200, H * 0.47 + 68, 400, 5);
        ctx.font = '700 38px "Nirmala UI", "Noto Sans Devanagari", Inter, sans-serif';
        ctx.fillStyle = '#E04654'; ctx.fillText(scene.titleCard.sub, W / 2, H * 0.47 + 116);
      }
      ctx.restore();
    }
  }

  return function drawFrame(ctx, t, script, timing, timeline) {
    let i = timeline.length - 1;
    while (i > 0 && timeline[i].at > t) i--;
    const cur = timeline[i];
    const lt = t - cur.at, d = cur.end - cur.at;
    renderSceneTo(ctx, cur.scene, lt, d, t, script, timing);

    // Cinematic transitions driven directly by scene.transition!
    const tr = cur.scene.transition || { type: 'dip_black', dur: 0.25 };
    if (i > 0 && lt < (tr.dur ?? 0.28)) {
      const p = clamp(lt / Math.max(0.05, tr.dur ?? 0.28));
      if (tr.type === 'dissolve') {
        const prev = timeline[i - 1];
        renderSceneTo(prevCtx, prev.scene, prev.end - prev.at, prev.end - prev.at, t, script, timing);
        ctx.save(); ctx.globalAlpha = 1 - eio(p); ctx.drawImage(prevCv, 0, 0); ctx.restore();
      } else if (tr.type === 'whip') {
        const prev = timeline[i - 1];
        renderSceneTo(prevCtx, prev.scene, prev.end - prev.at, prev.end - prev.at, t, script, timing);
        ctx.save(); ctx.globalAlpha = (1 - eo(p)) * 0.72; ctx.drawImage(prevCv, -eo(p) * W * 0.45, 0); ctx.restore();
      } else if (tr.type === 'dip_black' || tr.type === 'fade_black') {
        ctx.fillStyle = `rgba(3,5,10,${((1 - eo(p)) * 0.85).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
      }
    }
  };
}
