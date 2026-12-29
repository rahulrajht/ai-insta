// Reusable Character Registry Renderer for Horror Tale 2D
// Expressive, sculpted, cel-shaded 2D animated-film characters with articulated joints,
// hair/cloth secondary sway, genuine facial expressions (fear/shock/suspicion/sadness/tension/relief/unsettling),
// directional key-light rim highlights, walk/run cycles, blinking, eye movement & lip-sync.
const D2R = Math.PI / 180;
const TAU = Math.PI * 2;
const INK = '#0A0D13';

function shade(hex, k = 0.72) {
  const n = parseInt((hex || '#888888').slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * k)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * k)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * k)));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function drawLimb(ctx, x0, y0, x1, y1, x2, y2, w1, w2, fill, rimCol, lw = 4.5) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Outer dark ink silhouette
  ctx.strokeStyle = INK; ctx.lineWidth = w1 + lw * 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.lineWidth = w2 + lw * 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // Core shaded fill
  ctx.strokeStyle = fill; ctx.lineWidth = w1;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.lineWidth = w2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // Subtle key-light rim highlight along outer edge
  if (rimCol) {
    ctx.strokeStyle = rimCol; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x0 - w1 * 0.35, y0); ctx.lineTo(x1 - w1 * 0.25, y1); ctx.lineTo(x2 - w2 * 0.25, y2); ctx.stroke();
  }
}

function drawOilLantern(ctx, x, y, t, flicker = 1, power = 1) {
  const fl = power * (0.78 + 0.22 * (0.5 + 0.5 * Math.sin(t * 14.3) * Math.sin(t * 5.7) * flicker));
  ctx.save(); ctx.translate(x, y);
  // Warm glow halo
  if (fl > 0.05) {
    const g = ctx.createRadialGradient(0, 22, 6, 0, 22, 230);
    g.addColorStop(0, `rgba(255,220,130,${0.62 * fl})`);
    g.addColorStop(0.35, `rgba(255,155,55,${0.25 * fl})`);
    g.addColorStop(1, 'rgba(255,120,25,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 22, 230, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#6A4E2A'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(0, -14, 17, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3B2B18'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(-18, -14, 36, 11, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fl > 0.08 ? '#FFD06A' : '#3A3E44';
  ctx.beginPath(); ctx.roundRect(-15, -3, 30, 46, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3B2B18';
  ctx.beginPath(); ctx.roundRect(-20, 42, 40, 12, 3); ctx.fill(); ctx.stroke();
  // Wire cage bars
  ctx.strokeStyle = 'rgba(28,20,14,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-15, 19); ctx.lineTo(15, 19); ctx.moveTo(0, -3); ctx.lineTo(0, 42); ctx.stroke();
  // Flame tongue
  if (fl > 0.08) {
    ctx.fillStyle = '#FFF5D2';
    ctx.beginPath(); ctx.ellipse(0, 21, 6, 12 + Math.sin(t * 17) * 2.2, Math.sin(t * 9) * 0.1, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawFlashlight(ctx, x, y, angle, t, power = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#20262E'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-10, -8, 34, 16, 4); ctx.fill(); ctx.stroke();
  if (power > 0.05) {
    ctx.fillStyle = '#EAF3FF'; ctx.beginPath(); ctx.arc(24, 0, 7, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(22, 0, 760, 0);
    g.addColorStop(0, `rgba(235,245,255,${0.50 * power})`);
    g.addColorStop(0.28, `rgba(195,222,250,${0.22 * power})`);
    g.addColorStop(0.72, `rgba(155,190,235,${0.08 * power})`);
    g.addColorStop(1, 'rgba(155,190,235,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(22, -7); ctx.lineTo(760, -270); ctx.lineTo(760, 270); ctx.lineTo(22, 7); ctx.closePath(); ctx.fill();
    // Dust motes inside beam
    for (let i = 0; i < 16; i++) {
      const rx = ((Math.sin(i * 19.7) * 43758) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 41.3) * 19283) % 1 + 1) % 1;
      const d = 65 + rx * 640;
      const py = (ry * 2 - 1) * d * 0.30 + Math.sin(t * 1.1 + i * 2) * 12;
      ctx.fillStyle = `rgba(240,248,255,${(power * (1 - d / 780) * 0.55).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(d, py, 1.8 + rx * 2.5, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draw one character strictly from its reusable registry entry.
 * Local origin = feet center (0, 0); adult height ~470 px at scale 1.0, child ~330 px.
 */
export function drawCharacter(ctx, spec, state = {}, light = {}) {
  const s = state.scale ?? 1;
  const dir = state.facing === 'left' ? -1 : 1;
  const t = state.t ?? 0;
  const phase = state.phase ?? 0;
  const action = state.action || 'idle';
  const expr = state.expression || 'neutral';
  const blinkAmt = state.blink ?? 0;
  const talk = state.talk ?? 0;
  const look = state.look || [0, 0];
  const wind = state.wind ?? 1;
  const keyX = light.keyDir?.[0] ?? -0.6;
  const rimCol = light.rimColor || 'rgba(155,195,245,0.48)';
  const litWarm = light.warmOnFace ?? 0;
  const isChild = spec.build === 'child';
  const isElder = spec.build === 'elder';

  // Articulated posture & motion
  const walking = action === 'walk' || action === 'run';
  const amp = action === 'run' ? 1.0 : action === 'walk' ? 0.58 : 0;
  const stride = Math.sin(phase) * amp;
  const liftL = walking ? Math.max(0, -Math.cos(phase)) * (action === 'run' ? 42 : 20) : 0;
  const liftR = walking ? Math.max(0, Math.cos(phase)) * (action === 'run' ? 42 : 20) : 0;
  const bob = walking ? Math.abs(Math.sin(phase)) * (action === 'run' ? -18 : -9) : Math.sin(t * 2.0 + (spec.seed || 0)) * 3.5;
  const tremble = action === 'tremble' ? Math.sin(t * 36) * 2.4 : 0;
  const bodyLean = (state.lean ?? 0) + (action === 'run' ? 10 : action === 'walk' ? 4 : isElder ? 6 : 0) + (action === 'step_back' ? -7 : 0);

  const skin = spec.skin || '#C5926E';
  const skinSh = shade(skin, 0.78);
  const outfit = spec.outfitColor || '#2F3D46';
  const outfitSh = shade(outfit, 0.72);
  const pants = spec.pantsColor || '#151922';
  const shoes = spec.shoesColor || '#463124';
  const hair = spec.hairColor || '#121318';
  const scaleH = isChild ? 0.72 : 1.0;

  ctx.save();
  ctx.globalAlpha *= (state.alpha ?? 1);
  ctx.translate((state.x ?? 0) + tremble, state.y ?? 0);
  ctx.scale(s * dir * scaleH, s * scaleH);

  // Soft tinted ground shadow cast away from key light
  const shOff = -keyX * 26;
  ctx.fillStyle = 'rgba(4,7,14,0.48)';
  ctx.beginPath(); ctx.ellipse(shOff, 0, isChild ? 52 : 74, 15, 0, 0, TAU); ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(bodyLean * D2R);

  const hipY = -175;
  const shY = -318;
  const headY = -396;
  const hairSway = Math.sin(t * 2.2 + wind * 0.7) * (6 + wind * 6);
  const clothSway = Math.sin(t * 1.9 + 0.8) * (5 + wind * 5);

  // Back leg
  const legLx = -18 - stride * 42, legLy = -liftL;
  const kneeLx = -14 - stride * 20, kneeLy = -88 - liftL * 0.55;
  drawLimb(ctx, -16, hipY, kneeLx, kneeLy, legLx, legLy, 32, 24, spec.barefoot ? skinSh : shade(pants, 0.85), null);
  if (!spec.barefoot) {
    ctx.fillStyle = shade(shoes, 0.82); ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(legLx + 12, legLy - 6, 24, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = skinSh; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(legLx + 8, legLy - 4, 16, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }

  // Front leg
  const legRx = 18 + stride * 42, legRy = -liftR;
  const kneeRx = 20 + stride * 26, kneeRy = -88 - liftR * 0.55;
  drawLimb(ctx, 16, hipY, kneeRx, kneeRy, legRx, legRy, 32, 24, spec.barefoot ? skin : pants, rimCol);
  if (!spec.barefoot) {
    ctx.fillStyle = shoes; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(legRx + 14, legRy - 6, 25, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(legRx + 9, legRy - 4, 17, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }

  // Long hair behind shoulders (e.g. Ghost Girl)
  if (spec.hairStyle === 'long_flowing') {
    ctx.fillStyle = hair; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-42, headY - 12);
    ctx.bezierCurveTo(-72 + hairSway * 0.5, headY + 60, -68 + hairSway, shY + 125, -48 + hairSway * 1.2, hipY + 10);
    ctx.lineTo(48 + hairSway * 0.9, hipY + 10);
    ctx.bezierCurveTo(66 + hairSway * 0.7, shY + 115, 62 + hairSway * 0.4, headY + 55, 42, headY - 12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // Back arm
  const aL = state.armL ?? (action === 'point' ? -72 : action === 'reach' ? -56 : walking ? -stride * 30 : 12);
  const eL = state.elL ?? (action === 'point' ? -8 : action === 'reach' ? -12 : 16);
  const sLx = -46, sLy = shY + 8;
  const exL = sLx + Math.sin(aL * D2R) * 62, eyL = sLy + Math.cos(aL * D2R) * 62;
  const hxL = exL + Math.sin((aL + eL) * D2R) * 58, hyL = eyL + Math.cos((aL + eL) * D2R) * 58;
  drawLimb(ctx, sLx, sLy, exL, eyL, hxL, hyL, 26, 20, outfitSh, null);
  ctx.fillStyle = skinSh; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(hxL, hyL, 12, 0, TAU); ctx.fill(); ctx.stroke();

  // Torso (tailored jacket, kurta+shawl, or faded frock — cel-shaded with folds!)
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  if (spec.outfit === 'frock') {
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.moveTo(-36, shY); ctx.lineTo(36, shY);
    ctx.quadraticCurveTo(64 + clothSway * 0.5, hipY - 25, 76 + clothSway, hipY + 95);
    ctx.quadraticCurveTo(0, hipY + 108, -76 + clothSway, hipY + 95);
    ctx.quadraticCurveTo(-62 + clothSway * 0.5, hipY - 25, -36, shY);
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = outfitSh; ctx.fillRect(10, shY, 90, 260);
    ctx.fillStyle = spec.accentColor || '#8E949C'; ctx.fillRect(-60, hipY - 40, 120, 13);
    ctx.restore();
    ctx.stroke();
  } else if (spec.outfit === 'kurta') {
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.roundRect(-56, shY - 6, 112, 224, 24);
    ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = outfitSh; ctx.fillRect(14, shY - 6, 60, 230);
    ctx.strokeStyle = shade(outfit, 0.58); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, shY); ctx.lineTo(-6, shY + 75); ctx.stroke();
    ctx.restore();
    // restore() does not restore the canvas path: rebuild the kurta silhouette before inking it
    ctx.beginPath(); ctx.roundRect(-56, shY - 6, 112, 224, 24); ctx.stroke();
    // Draped wool shawl (Watchman Kaka signature!)
    if (spec.hasShawl) {
      const shCol = spec.accentColor || '#5C3828';
      ctx.fillStyle = shCol;
      ctx.beginPath();
      ctx.moveTo(-62, shY - 4);
      ctx.quadraticCurveTo(0, shY - 26, 62, shY - 4);
      ctx.lineTo(74 + clothSway, shY + 160);
      ctx.quadraticCurveTo(18, shY + 135, -18, shY + 72);
      ctx.lineTo(-66 + clothSway * 0.6, shY + 124);
      ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = shade(shCol, 0.72); ctx.fillRect(22, shY - 20, 70, 200);
      // Woven border strip
      ctx.fillStyle = 'rgba(210,175,130,0.42)';
      ctx.fillRect(-68, shY + 106, 150, 10);
      ctx.restore();
      ctx.stroke();
    }
  } else {
    // Field Jacket over inner shirt (Rohan signature!)
    ctx.fillStyle = outfit;
    ctx.beginPath(); ctx.roundRect(-54, shY - 4, 108, 166, 22); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = outfitSh; ctx.fillRect(14, shY - 4, 52, 175);
    // Inner dark shirt placket
    ctx.fillStyle = spec.accentColor || '#262B34';
    ctx.fillRect(-14, shY - 4, 28, 166);
    // Pocket & seam lines
    ctx.strokeStyle = shade(outfit, 0.56); ctx.lineWidth = 3;
    ctx.strokeRect(-42, shY + 92, 24, 26); ctx.strokeRect(18, shY + 92, 24, 26);
    ctx.restore();
    ctx.stroke();
    // Jacket collar
    ctx.fillStyle = shade(outfit, 0.85);
    ctx.beginPath(); ctx.moveTo(-26, shY - 4); ctx.lineTo(-10, shY + 34); ctx.lineTo(-34, shY + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, shY - 4); ctx.lineTo(10, shY + 34); ctx.lineTo(34, shY + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Rim highlight on left shoulder edge facing moonlight
    ctx.strokeStyle = rimCol; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-52, shY + 12); ctx.lineTo(-52, shY + 145); ctx.stroke();
  }
  ctx.restore();

  // Neck
  ctx.fillStyle = skinSh; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-15, shY - 30, 30, 34, 8); ctx.fill(); ctx.stroke();

  // ---- HEAD (sculpted jawline, ears, nose, brows, eyes, mouth) ----
  const hTurn = (state.headTurn ?? 0) * 10;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate((state.headTilt ?? 0) * D2R);

  // Ears
  ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(-46, 2, 11, 15, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = skinSh;
  ctx.beginPath(); ctx.ellipse(46, 2, 11, 15, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // Sculpted head silhouette
  const headPath = () => {
    ctx.beginPath();
    ctx.moveTo(-45, -18);
    ctx.bezierCurveTo(-48, -68, 48, -68, 45, -18);
    ctx.bezierCurveTo(46, 30, 26, 56, 0, 58);
    ctx.bezierCurveTo(-26, 56, -46, 30, -45, -18);
    ctx.closePath();
  };
  ctx.fillStyle = skin;
  headPath(); ctx.fill();

  // Cel shading shadow crescent + warm lantern bounce (clipped to the head; path context is not saved by restore)
  ctx.save();
  headPath(); ctx.clip();
  ctx.fillStyle = skinSh;
  ctx.beginPath(); ctx.ellipse(30, 6, 36, 68, 0.15, 0, TAU); ctx.fill();
  if (litWarm > 0.05) {
    ctx.fillStyle = `rgba(255,180,92,${0.32 * litWarm})`;
    ctx.beginPath(); ctx.ellipse(-18, 28, 38, 34, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 4.6; headPath(); ctx.stroke();

  // Hair front styles (fringe kept above the brow line so expressions always read clearly)
  ctx.fillStyle = hair; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  if (spec.hairStyle === 'messy_wavy') {
    ctx.beginPath();
    ctx.moveTo(-48, -10);
    ctx.bezierCurveTo(-58, -70, -16, -80, 18, -74);
    ctx.bezierCurveTo(50, -76, 60, -44, 48, -8);
    ctx.lineTo(40, -34); ctx.quadraticCurveTo(22, -52, 6, -34 + hairSway * 0.18);
    ctx.quadraticCurveTo(-14, -54, -34, -32 + hairSway * 0.14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (spec.hairStyle === 'elder_sides') {
    // Receding grey side tufts tucked over the ears (never round puffs)
    ctx.beginPath(); ctx.ellipse(-42, -32, 10, 17, -0.18, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(42, -32, 10, 17, 0.18, 0, TAU); ctx.fill(); ctx.stroke();
    // Subtle aged forehead wrinkles above the brow line
    ctx.strokeStyle = 'rgba(72,44,28,0.46)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-22, -40); ctx.lineTo(20, -40); ctx.moveTo(-15, -33); ctx.lineTo(16, -33); ctx.stroke();
  } else if (spec.hairStyle === 'long_flowing') {
    ctx.beginPath();
    ctx.arc(0, -14, 48, Math.PI * 0.96, Math.PI * 0.04);
    ctx.lineTo(42, -16); ctx.quadraticCurveTo(0, -34, -42, -16); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // ---- EXPRESSIONS (fear, shock, suspicion, sadness, tension, relief, unsettling) ----
  const exOff = hTurn * 0.35;
  const ey = -4;
  const px = look[0] * 4.5, py = look[1] * 3.5;
  const eyeRy = expr === 'shock' ? 12.5 : expr === 'fear' ? 11.5 : expr === 'suspicion' ? 6.5 : expr === 'tension' ? 8 : expr === 'sadness' ? 8.5 : expr === 'unsettling' ? 11 : 9.5;
  const irisR = expr === 'fear' || expr === 'shock' || expr === 'unsettling' ? 4.2 : 5.6;

  [-1, 1].forEach((side) => {
    const cx = side * 18 + exOff;
    if (blinkAmt > 0.5) {
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 10, ey); ctx.lineTo(cx + 10, ey); ctx.stroke();
    } else {
      ctx.fillStyle = '#F3F0EA'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(cx, ey, 11, eyeRy, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2A1D18';
      ctx.beginPath(); ctx.arc(cx + px, ey + py, irisR + 1.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#090B0F';
      ctx.beginPath(); ctx.arc(cx + px, ey + py, irisR * 0.72, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(cx + px - 2, ey + py - 2.2, 2.0, 0, TAU); ctx.fill();
    }
    // Brows drive emotion!
    ctx.strokeStyle = hair; ctx.lineWidth = isElder ? 6 : 5; ctx.lineCap = 'round';
    let by1 = ey - 18, by2 = ey - 18;
    if (expr === 'fear') { by1 = ey - 24; by2 = ey - 17; }
    else if (expr === 'shock') { by1 = ey - 28; by2 = ey - 27; }
    else if (expr === 'suspicion') { by1 = side < 0 ? ey - 15 : ey - 20; by2 = side < 0 ? ey - 18 : ey - 14; }
    else if (expr === 'sadness') { by1 = ey - 23; by2 = ey - 14; }
    else if (expr === 'tension') { by1 = ey - 14; by2 = ey - 19; }
    else if (expr === 'unsettling') { by1 = ey - 20; by2 = ey - 23; }
    ctx.beginPath(); ctx.moveTo(cx - side * 11, by1); ctx.lineTo(cx + side * 10, by2); ctx.stroke();
  });

  // Nose bridge
  ctx.strokeStyle = shade(skin, 0.62); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(exOff, -2); ctx.lineTo(exOff + 5, 13); ctx.lineTo(exOff - 3, 15); ctx.stroke();

  // Elder thick grey moustache
  if (spec.hasMoustache) {
    ctx.fillStyle = '#B8BDC4'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(exOff, 17); ctx.quadraticCurveTo(exOff - 22, 11, exOff - 34, 28);
    ctx.quadraticCurveTo(exOff - 14, 30, exOff, 24);
    ctx.quadraticCurveTo(exOff + 14, 30, exOff + 34, 28);
    ctx.quadraticCurveTo(exOff + 22, 11, exOff, 17);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // Mouth (lip-sync overrides closed expression cleanly)
  ctx.strokeStyle = '#331A16'; ctx.lineWidth = 3.8;
  if (talk > 0.22) {
    ctx.fillStyle = '#261010';
    ctx.beginPath(); ctx.ellipse(exOff, 32, 9 + talk * 4, 3 + talk * 7.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (expr === 'shock' || expr === 'fear') {
    ctx.fillStyle = '#261010';
    ctx.beginPath(); ctx.ellipse(exOff, 33, 9, expr === 'shock' ? 9 : 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (expr === 'sadness') {
    ctx.beginPath(); ctx.moveTo(exOff - 11, 36); ctx.quadraticCurveTo(exOff, 28, exOff + 11, 36); ctx.stroke();
  } else if (expr === 'unsettling') {
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(exOff - 19, 29); ctx.quadraticCurveTo(exOff, 47, exOff + 20, 25); ctx.stroke();
    ctx.lineWidth = 3.8;
  } else if (expr === 'suspicion' || expr === 'tension') {
    ctx.beginPath(); ctx.moveTo(exOff - 10, 33); ctx.lineTo(exOff + 10, 31); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(exOff - 9, 32); ctx.quadraticCurveTo(exOff, 35, exOff + 9, 32); ctx.stroke();
  }
  ctx.restore();

  // Front arm (+ prop: glowing oil lantern or flashlight beam!)
  // state.prop overrides the registry default, so prop:"none" truly hides the default prop.
  const propName = state.prop ?? spec.defaultProp;
  const hasLantern = propName === 'lantern';
  const hasFlash = propName === 'flashlight';
  const aR = state.armR ?? (hasLantern ? 28 + Math.sin(t * 2.1) * 4 : hasFlash ? 78 + Math.sin(t * 1.4) * 6 : action === 'reach' ? 68 : walking ? stride * 28 : 12);
  const eR = state.elR ?? (hasLantern ? 24 : hasFlash ? 16 : 16);
  const sRx = 46, sRy = shY + 8;
  const exR = sRx + Math.sin(aR * D2R) * 62, eyR = sRy + Math.cos(aR * D2R) * 62;
  const hxR = exR + Math.sin((aR + eR) * D2R) * 58, hyR = eyR + Math.cos((aR + eR) * D2R) * 58;
  drawLimb(ctx, sRx, sRy, exR, eyR, hxR, hyR, 26, 20, outfit, rimCol);
  ctx.fillStyle = skin; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(hxR, hyR, 12, 0, TAU); ctx.fill(); ctx.stroke();

  if (hasLantern) {
    drawOilLantern(ctx, hxR + 2, hyR + 30, t, light.lanternFlicker ?? 1, state.lanternPower ?? 1);
  }
  if (hasFlash) {
    drawFlashlight(ctx, hxR + 4, hyR, (state.flashAngle ?? -0.14) + Math.sin(t * 1.2) * 0.08, t, state.flashPower ?? 1);
  }

  ctx.restore();
}
