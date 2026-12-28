// 1914: When a family mailed their daughter by post — Tall Tale 3D (Hindi voiceover + Hinglish captions)
// Zero-overhead cinematic pass: aerial fog, golden sunset grading, living film grain, camera breathing/tilt,
// rack focus, squash/anticipation acting, floating dust motes, impact shake, and crisp transitions.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import * as WD from './core/world.js';
import * as PR from './core/props.js';
import { Toon, PROPS } from './core/toon.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a.clone().lerp(b, k);
const talk = (t, on = 1) => (on ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0);
const blink = (t, off = 0) => (((t + off) % 3.3) < 0.12 ? 1 : 0);
const FONT = (w, px) => `${w} ${px}px Inter, sans-serif`;

const LOOK = {
  may: { body: '#7FC8E8', hat: 'bow', hatCol: '#D8343F', hairCol: '#7A4A2E', kid: true, neck: 'collar', pattern: 'stamps', stamps: 0 },
  dad: { body: '#6FA35A', pattern: 'overalls', patCol: '#3E5FA8', hat: 'boater', hatCol: '#E8C77A', band: '#B5372E', extra: ['mustache'] },
  mom: { body: '#B98ACF', hat: 'bun', hatCol: '#7A4A2E', pattern: 'apron' },
  clerk: { body: '#4FB3A9', hat: 'visor', hatCol: '#2F8F5B', neck: 'collar', pattern: 'vest', patCol: '#2B5E73', extra: ['pencil'] },
  grandma: { body: '#E58A6A', hat: 'bun', hatCol: '#D9D9E2', pattern: 'apron', patCol: '#FFF4E0', extra: ['glasses', 'blush'] },
  cousin: { body: '#3E5FA8', hat: 'mailcap', hatCol: '#2E4E8A', neck: 'tie', neckCol: '#E2B33C' },
  boss: { body: '#4A4560', hat: 'tophat', hatCol: '#2A2638', neck: 'bowtie', neckCol: '#D8343F', dots: 1, pattern: 'vest', patCol: '#2A2638', extra: ['monocle', 'mustache'] },
};
const person = (k, opts) => new Toon({ ...LOOK[k], extra: [...(LOOK[k].extra || [])] }, opts);

// lightweight atmospheric 2D overlays (zero 3D overhead)
function dustMotes(t, col = 'rgba(255,240,205,0.28)', n = 14) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const px = ((i * 197.3 + Math.sin(t * 0.45 + i * 1.7) * 55) % (W + 80)) - 40;
    const py = ((i * 283.7 - t * (16 + (i % 4) * 7)) % (H + 80) + (H + 80)) % (H + 80) - 40;
    const r = 3 + (i % 4) * 2.4;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + i * 2.1));
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function cutFlash(lt, dur = 0.14, alpha = 0.28, col = '#FFF6E5') {
  if (lt >= dur) return;
  const a = (1 - lt / dur) ** 2 * alpha;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function blitShake(blit, t, power = 0) {
  if (power <= 0.01) { blit(); return; }
  const dx = Math.sin(t * 95) * power * 18;
  const dy = Math.cos(t * 112) * power * 14;
  ctx.save(); ctx.translate(dx, dy); ctx.scale(1.03, 1.03); ctx.translate(-W * 0.015, -H * 0.015);
  blit();
  ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.06);
  const cam = camera(36);
  const LOOKS = {
    street: { bloom: 0.16, aperture: 0.0012, maxblur: 0.008, warm: 0.04, sat: 1.16, vignette: 0.20, grain: 0.012 },
    room:   { bloom: 0.28, aperture: 0.0011, maxblur: 0.008, warm: 0.05, sat: 1.13, vignette: 0.24, grain: 0.014 },
    field:  { bloom: 0.24, aperture: 0.0010, maxblur: 0.007, warm: 0.05, sat: 1.16, vignette: 0.19, grain: 0.012 },
    sunset: { bloom: 0.34, aperture: 0.0012, maxblur: 0.008, warm: 0.10, sat: 1.20, vignette: 0.25, grain: 0.014, exposure: 1.03 },
    office: { bloom: 0.22, aperture: 0.0012, maxblur: 0.008, warm: -0.02, sat: 1.15, vignette: 0.30, grain: 0.016, exposure: 0.97 },
  };
  const shoot = (scene, people, from, to, at, at2, k, look, t = 0, { focus, roll = 0, drift = 0.025 } = {}) => {
    if (cam.fov !== (look.fov || 36)) { cam.fov = look.fov || 36; cam.updateProjectionMatrix(); }
    const pos = mix(from, to, k);
    pos.x += Math.sin(t * 1.35) * drift;
    pos.y += Math.cos(t * 1.05) * drift * 0.65;
    const tgt = at2 ? mix(at, at2, k) : at;
    cam.position.copy(pos);
    cam.lookAt(tgt);
    if (roll) cam.rotateZ(roll);
    people.forEach((p) => p.face(cam));
    E.render(scene, cam, { ...look, t, focus: focus ?? cam.position.distanceTo(tgt) });
  };

  // ── sets ─────────────────────────────────────────────────────────────
  const SHOP_ORDER = [
    ['BAKERY', '#C9603F', 'brick', '#D8343F'], ['GENERAL STORE', '#6FA3B8', 'wood', null],
    ['BARBER', '#E3C16F', 'wood', '#3C6FB6'], ['GRAND HOTEL', '#9E4A3A', 'brick', null],
    ['TAILOR', '#B98ACF', 'wood', '#2E4E3F'], ['POST OFFICE', '#7FA36A', 'brick', '#2E4E8A'],
    ['HARDWARE', '#B5553C', 'brick', '#F2C230'], ['CAFE', '#E58A6A', 'wood', '#2E4E3F'],
    ['BANK', '#C7B79A', 'brick', null], ['PHARMACY', '#5FA39A', 'wood', '#D8343F'],
    ['SHOES', '#D9A34A', 'wood', null], ['THEATER', '#A3485A', 'brick', '#F2C230'],
  ];
  const ST = WD.mainStreet(E, { shops: SHOP_ORDER });
  ST.scene.fog = new THREE.Fog('#C4E2F6', 24, 98);
  ST.sun.key.target.position.set(-4, 0, 0); ST.sun.key.position.set(5, 13, 6);
  const PO = ST.buildings.find((b) => b.name === 'POST OFFICE');
  // Layered hills & trees behind the street (+Z) so S01 horizon has real depth
  WD.hills(ST.scene, {
    col: '#6AB850',
    list: [[-22, PO.z + 46, 30, 12], [18, PO.z + 52, 34, 15], [-2, PO.z + 64, 38, 16]],
  });
  [[-10, PO.z + 24, 1.35], [6, PO.z + 28, 1.5], [-16, PO.z + 32, 1.7]].forEach(([x, z, s]) => {
    const tr = WD.tree(s, '#458F36'); tr.position.set(x, 0, z); ST.scene.add(tr);
  });
  const stDad = person('dad'), stMom = person('mom'), stMay = person('may', { height: 1.4 });
  [stDad, stMom, stMay].forEach((p) => ST.scene.add(p.group));
  const streetPeople = () => [...ST.people, stDad, stMom, stMay];

  const view = (scene, from, look, people = []) => {
    const c = new THREE.PerspectiveCamera(42, 4 / 3, 0.1, 800);
    c.position.copy(from); c.lookAt(look); people.forEach((p) => p.face(c));
    const t = WD.snapshot(E, scene, c); t.wrapS = THREE.RepeatWrapping; return t;
  };

  // post office interior
  const IN = WD.interior(E, {
    wall: '#2F6B5A', motif: '#3B7D69', ceiling: '#5A3A2A', signText: 'PARCEL POST',
    view: view(ST.scene, V3(2, 1.8, -12), V3(-3, 2.2, 10), ST.people), picture: false,
  });
  {
    const cb = PR.cubbies(2.6, 2.2); cb.position.set(-2.4, 0.95, -6.75); IN.scene.add(cb);
    const sb = WD.signBoard('POST OFFICE', { w: 2.8, h: 0.48, bg: '#2E4E8A', fg: '#F2E6CF' }); sb.position.set(0, 3.55, -6.86); IN.scene.add(sb);
    [[-3.3, -4.6], [-3.2, -3.9], [-3.4, -3.2]].forEach(([x, z], i) => { const s = PR.mailSack(0.9 + i * 0.1); s.position.set(x, 0, z); IN.scene.add(s); });
    [[-3.3, -1.8, 0], [-3.1, -1.3, 0.32]].forEach(([x, z, y], i) => { const p = PR.parcel(0.6, 0.4, 0.5); p.position.set(x, y, z); p.rotation.y = i; IN.scene.add(p); });
  }
  const scale = PR.platformScale(); scale.position.set(2.7, 1.18, -2.0); IN.scene.add(scale);
  const inClerk = person('clerk'), inMay = person('may', { height: 1.4 }), inDad = person('dad'), inMom = person('mom');
  inClerk.at(3.55, 0, -2.5);
  [inClerk, inMay, inDad, inMom].forEach((p) => IN.scene.add(p.group));
  const inPeople = [inClerk, inMay, inDad, inMom];

  // meadow with home & grandma's house (warm golden sunset tint + soft fog)
  const MD = WD.meadow(E, { fenceOn: false });
  MD.scene.fog = new THREE.Fog('#F2D2BE', 22, 85);
  MD.sun.key.color.set('#FFD4A6');
  MD.sun.key.position.set(11, 10, 7); MD.sun.key.target.position.set(5, 0, -6);
  Object.assign(MD.sun.key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 }); MD.sun.key.shadow.camera.updateProjectionMatrix();
  const home = PR.house({ wall: '#F2E6CF', roof: '#B5553C', door: '#3C6FB6' }); home.position.set(0, 0, -6); MD.scene.add(home);
  const gma = PR.house({ wall: '#F2C9D6', roof: '#3E5FA8', door: '#D8343F', trim: '#FFFFFF' }); gma.position.set(12, 0, -9); gma.rotation.y = -0.35; MD.scene.add(gma);
  const f1 = WD.fence(10); f1.position.set(-12, 0, -1); MD.scene.add(f1);
  const f2 = WD.fence(8); f2.position.set(15, 0, -2); MD.scene.add(f2);
  const mdDad = person('dad'), mdMom = person('mom'), mdMay = person('may', { height: 1.4 }), mdGma = person('grandma'), mdCousin = person('cousin');
  [mdDad, mdMom, mdMay, mdGma, mdCousin].forEach((p) => MD.scene.add(p.group));
  const gmaFront = (dx, dz) => gma.localToWorld(V3(dx, 0, dz));
  const mdPeople = [mdDad, mdMom, mdMay, mdGma, mdCousin];

  // railway meadow with aerial fog
  const TR = WD.meadow(E, { fenceOn: false, treesOn: false });
  TR.scene.fog = new THREE.Fog('#CAE5F6', 24, 98);
  TR.sun.key.position.set(6, 12, 10); TR.sun.key.target.position.set(0, 0, -12);
  const rl = PR.rails(400); rl.position.set(0, 0, -12); TR.scene.add(rl);
  const tr = PR.train(); tr.position.set(0, 0, -12); TR.scene.add(tr);
  { const p = WD.pole(6); for (let x = -60; x < 80; x += 14) { const q = p.clone(); q.position.set(x, 0, -15); TR.scene.add(q); } }

  // Postmaster General's office
  const OF = WD.interior(E, {
    w: 7, depth: 6, wall: '#2E4E8A', motif: '#3A5E9C', ceiling: '#2A2638', floor: '#7A3E24', signText: null, counterOn: false, litter: false,
    view: view(ST.scene, V3(0, 6, 6), V3(0, 3, -40)),
  });
  const dk = PR.desk(2.4); dk.position.set(0.4, 0, -3.2); OF.scene.add(dk);
  { const p = PR.parcel(0.4, 0.15, 0.3); p.position.set(1.2, 0.88, -3.1); OF.scene.add(p); }
  const ofBoss = person('boss'); ofBoss.at(0.4, 0, -3.95); OF.scene.add(ofBoss.group);

  const counterScene = (o = {}) => {
    inMay.at(2.7, 1.26, -1.95); inDad.at(1.65, 0, -2.75); inMom.at(1.0, 0, -3.4);
    inDad.group.visible = o.dad ?? true; inMom.group.visible = o.mom ?? true; inMay.group.visible = o.may ?? true;
    inClerk.at(3.55, 0, -2.5);
  };

  // ── S01 · L0 "1914 mein" ─────────────────────────────────────────────
  {
    const st = cut(0);
    add({ id: 'S01', at: st, note: 'Crane-down main street with layered hills & aerial fog; 1914 pill', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); const z = PO.z;
      stDad.at(-5.0, 0.18, z - 3.2 + k * 1.4); stMom.at(-4.6, 0.18, z - 2.4 + k * 1.4); stMay.at(-4.8, 0.18, z - 2.8 + k * 1.4);
      [stDad, stMom].forEach((p, i) => p.set({ legs: 'walk', phase: t * 7 + i * 2, mood: 'happy', blink: blink(t, i), bob: Math.abs(Math.sin(t * 7 + i * 2)) * 5 }));
      stMay.set({ legs: 'walk', phase: t * 9, mood: 'happy', armL: [40, 20], blink: blink(t, 1.3), bob: Math.abs(Math.sin(t * 9)) * 7 });
      shoot(ST.scene, streetPeople(), V3(0.5, 5.8, z - 20), V3(-2.1, 1.85, z - 6.8), V3(-2.6, 3.0, z), V3(-4.8, 1.3, z - 1.6), k, { ...LOOKS.street, fov: 44 }, t, { drift: 0.02 });
      blit();
      cutFlash(lt, 0.18, 0.22);
      const a = eob(seg(lt, 0.05, 0.35));
      ctx.save(); ctx.translate(540, 230); ctx.scale(a, a);
      ctx.fillStyle = '#2E4E8A'; ctx.beginPath(); ctx.roundRect(-145, -48, 290, 96, 48); ctx.fill();
      ctx.strokeStyle = '#FFD43B'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = FONT(900, 56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-1px';
      ctx.fillText('1914', 0, 2);
      ctx.restore();
    } });
    cue(st + 0.04, 'whoosh', { gain: 0.6 }); cue(st + 0.12, 'chirp', { dur: 1.1, gain: 0.45 });
  }

  // ── S02 · L1 "Ek parivaar ne apni beti ko post se bhej diya!" ────────
  {
    const st = cut(1), wd = Wd('डाक', 1);
    add({ id: 'S02', at: st, note: 'Post Office reveal with rack focus & dust motes; clerk shocks on post', draw(lt, d, t, blit) {
      const k = eo(clamp(lt / d)); counterScene();
      const sw = eob(seg(lt, 0, 0.55)); scale.set(lerp(28, 48.5, sw));
      if (inMay.look.stamps !== 4) inMay.restyle({ stamps: 4 });
      const shocked = t > wd - 0.5;
      inMay.set({ mood: 'proud', armL: [25, 10], armR: [25, 10], blink: blink(t), bob: Math.sin(t * 2.6) * 4, squash: shocked ? 0.03 * Math.sin(t * 10) : 0 });
      inClerk.set({ mood: shocked ? 'shock' : 'neutral', armL: [shocked ? 55 : 30, -20], armR: [shocked ? 65 : 40, -30], sweat: 1, squash: shocked && t < wd - 0.15 ? 0.10 : 0 });
      inDad.set({ mood: 'smug', armR: [60, -60], blink: blink(t, 1), bob: Math.sin(t * 2.2) * 3 });
      inMom.set({ mood: 'happy', armL: [40, -90], bob: Math.sin(t * 2.4 + 1) * 3 });
      const rf = eo(clamp((t - wd + 0.4) / 0.55));
      const focusDist = lerp(3.5, 4.45, rf);
      shoot(IN.scene, inPeople, V3(-0.5, 1.9, 1.7), V3(0.15, 1.82, 0.85), V3(2.65, 1.85, -2.2), null, k, LOOKS.room, t, { focus: focusDist, roll: shocked ? -0.018 * eo(clamp((t - wd + 0.5) / 0.25)) : 0 });
      blit();
      dustMotes(t);
      cutFlash(lt, 0.14, 0.25);
    } });
    cue(st, 'whoosh', { gain: 0.7 }); cue(st + 0.45, 'pop', { gain: 0.7 }); cue(wd, 'boing', { gain: 0.7 });
  }

  // ── S03 · L2 "Train ka ticket mehanga tha," ──────────────────────────
  {
    const st = cut(2);
    add({ id: 'S03', at: st, note: 'Both parents framed wide at home yard with warm sunset light & sweat drops', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d));
      mdMay.group.visible = mdGma.group.visible = mdCousin.group.visible = false;
      mdDad.group.visible = mdMom.group.visible = true;
      mdDad.at(-0.45, 0, -1.0); mdMom.at(0.6, 0, -1.35);
      mdDad.set({ mood: 'worried', armR: [30, -90], holdR: PROPS.ticket, sweat: 1, look: [0.5, 0.5], v: 'tk', bob: Math.sin(t * 3.1) * 4, lean: Math.sin(t * 2.1) * 1.5 });
      mdMom.set({ mood: 'worried', armL: [30, -90], holdL: PROPS.purse, look: [-0.8, 0.4], v: 'pu', bob: Math.sin(t * 2.8 + 1) * 3.5 });
      shoot(MD.scene, mdPeople, V3(0.05, 1.72, 3.7), V3(0.05, 1.65, 2.9), V3(0.05, 1.4, -1.15), null, k, LOOKS.field, t, { drift: 0.02 });
      blit();
      dustMotes(t, 'rgba(255,228,175,0.22)', 10);
      cutFlash(lt, 0.14, 0.28, '#FFE9C9');
    } });
    cue(st, 'whoosh', { gain: 0.65 }); cue(st + 0.35, 'slide', { dur: 0.7, gain: 0.5 });
  }

  // ── S04 · L3 "Par 50 pound tak parcel sasta tha." ────────────────────
  {
    const st = cut(3), wp = Wd('पचास', 3);
    add({ id: 'S04', at: st, note: 'Post Office: clerk checks RULES then shrugs; Limit: 50 Pound badge pops', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); counterScene({ dad: true, mom: false, may: false });
      const shrug = eob(seg(lt, 1.05, 1.45));
      if (lt < 1.0) {
        inClerk.set({ mood: 'worried', armL: [60, -40], armR: [100, -30], holdR: PROPS.book('RULES', 1), look: [0, 0.7], v: 'open' + (Math.floor(t * 4) % 2), sweat: 1, lean: Math.sin(t * 5) * 1.5 });
      } else {
        inClerk.set({ mood: 'happy', armL: [lerp(40, 75, shrug), -60], armR: [lerp(40, 75, shrug), -60], holdR: null, v: 'shut', bob: -shrug * 8, squash: -0.05 * (1 - shrug) });
      }
      inDad.set({ mood: lt > 1.0 ? 'smug' : 'happy', armR: [45, -45], bob: Math.sin(t * 2.5) * 3 });
      shoot(IN.scene, inPeople, V3(0.65, 1.82, 0.8), V3(1.15, 1.75, 0.1), V3(3.25, 1.52, -2.5), null, k, LOOKS.room, t);
      blit();
      dustMotes(t);
      const p = eob(clamp((t - wp) / 0.25));
      if (p > 0) {
        ctx.save(); ctx.translate(540, 290); ctx.scale(p, p);
        ctx.fillStyle = '#F4EBD6'; ctx.beginPath(); ctx.roundRect(-270, -68, 540, 136, 24); ctx.fill();
        ctx.strokeStyle = '#B5372E'; ctx.lineWidth = 9; ctx.stroke();
        ctx.fillStyle = '#B5372E'; ctx.font = FONT(900, 56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-1px';
        ctx.fillText('Limit: 50 Pound', 0, 2);
        ctx.restore();
      }
    } });
    cue(st, 'whoosh', { gain: 0.65 }); cue(wp, 'ding', { gain: 0.75 }); cue(st + 1.05, 'pop', { gain: 0.6 });
  }

  // ── S05 · L4a "Beti ka weight nikla" ─────────────────────────────────
  const wsade = Wd('साढ़े', 4);
  {
    const st = cut(4);
    add({ id: 'S05', at: st, note: 'May anticipates then hops on scale with squash & overshoot', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); counterScene({ dad: false, mom: false });
      const a = clamp((t - st - 0.18) / Math.max(0.5, d - 0.22));
      scale.set(48.5 * eob(a) + Math.sin(t * 22) * (1 - a) * 2.5);
      // anticipation crouch (0–0.14s) -> jump -> landing squash (0.35–0.55s)
      const sq = lt < 0.14 ? -0.14 * (lt / 0.14) : lt < 0.32 ? 0.12 : lt < 0.55 ? lerp(-0.10, 0, (lt - 0.32) / 0.23) : 0;
      inMay.set({ mood: 'happy', armL: [35, 10], armR: [35, 10], legs: lt >= 0.14 && lt < 0.32 ? 'jump' : 'stand', blink: blink(t), squash: sq });
      inClerk.set({ mood: 'neutral', armL: [20, 10], armR: [40, -60], look: [-0.6, 0.5] });
      shoot(IN.scene, inPeople, V3(1.25, 1.9, 0.65), V3(1.6, 1.85, 0.05), V3(2.7, 1.78, -2.1), null, k, LOOKS.room, t);
      blit();
      dustMotes(t);
    } });
    cue(st, 'whoosh', { gain: 0.65 }); cue(st + 0.15, 'thud', { gain: 0.7 }); cue(st + 0.22, 'slide', { dur: 0.85, gain: 0.55 });
  }

  // ── S06 · L4b "48.5 pound!" (dial close-up) ──────────────────────────
  {
    const st = wsade - 0.08;
    add({ id: 'S06', at: st, note: 'Scale dial close-up clearly above caption; 48.5 Pound! badge pops', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); counterScene({ dad: false, mom: false });
      scale.set(48.5 + Math.sin(t * 30) * 0.35);
      inMay.set({ mood: 'smug' });
      const dial = V3(2.7, 2.68, -2.28);
      shoot(IN.scene, inPeople, V3(2.55, 2.82, -0.35), V3(2.66, 2.78, -0.78), dial, null, k, { ...LOOKS.room, aperture: 0.002 }, t, { focus: 1.5, roll: 0.015 * Math.sin(t * 14) * (1 - clamp(lt / 0.6)) });
      blit();
      const a = eob(clamp(lt / 0.22));
      ctx.save(); ctx.translate(540, 290); ctx.scale(a, a);
      ctx.fillStyle = '#2F8F5B'; ctx.beginPath(); ctx.roundRect(-220, -64, 440, 128, 26); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = FONT(900, 62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-1px';
      ctx.fillText('48.5 Pound!', 0, 2);
      ctx.restore();
    } });
    cue(st, 'ding', { gain: 0.85 });
  }

  // ── S07 · L5a "Toh ticket chipkaye" ──────────────────────────────────
  const wtrain = Wd('ट्रेन', 5);
  {
    const st = cut(5);
    add({ id: 'S07', at: st, note: 'Clerk slaps stamps onto May coat with micro impact shake', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); counterScene({ dad: false, mom: false });
      const n = Math.min(10, 4 + Math.floor(lt / 0.24));
      if (inMay.look.stamps !== n) inMay.restyle({ stamps: n });
      const hit = (lt % 0.24) / 0.24;
      inClerk.set({ mood: 'happy', armR: [lerp(150, 95, eo(hit)), -20], holdR: PROPS.stamp, armL: [30, -30], v: 'st', lean: (hit - 0.5) * 4 });
      inMay.set({ mood: 'laugh', armL: [30, -10], armR: [30, -10], bob: (1 - hit) * 8, squash: hit < 0.2 ? 0.06 : 0 });
      shoot(IN.scene, inPeople, V3(0.95, 1.95, 0.72), V3(1.25, 1.95, 0.2), V3(3.0, 1.85, -2.2), null, k, LOOKS.room, t);
      blitShake(blit, t, hit < 0.16 ? 0.22 * (1 - hit / 0.16) : 0);
      dustMotes(t);
    } });
    for (let i = 1; i <= 4; i++) cue(st + i * 0.24 - 0.02, 'stamp', { gain: 0.7 });
  }

  // ── S08 · L5b "aur train se bhej diya." ──────────────────────────────
  {
    const st = wtrain - 0.1;
    add({ id: 'S08', at: st, note: 'Wide meadow with aerial fog: steam train chugs past pulling mail car', draw(lt, d, t, blit) {
      const k = clamp(lt / d); const x = -8 + lt * 6.0;
      tr.position.x = x; tr.update(t);
      shoot(TR.scene, [], V3(x + 8, 1.5, -3.4), V3(x + 5.6, 2.55, -4.4), V3(x + 0.5, 2.0, -12), V3(x - 1.4, 2.0, -12), k, { ...LOOKS.field, aperture: 0.0005, fov: 48 }, t, { focus: 11, drift: 0.03 });
      blit();
      cutFlash(lt, 0.12, 0.20);
    } });
    cue(st, 'whoosh', { gain: 0.65 }); cue(st + 0.05, 'chug', { dur: Math.max(0.6, cut(6) - st), gain: 0.85 });
  }

  // ── S09 · L6 "Woh sahi salamat dadi ke ghar pahunch gayi." ───────────
  {
    const st = cut(6), wd = Wd('दादी', 6);
    add({ id: 'S09', at: st, note: 'Golden sunset cottage: door opens, Grandma beams with warm grading & dust motes', draw(lt, d, t, blit) {
      const k = clamp(lt / d);
      mdDad.group.visible = mdMom.group.visible = false;
      [mdMay, mdCousin, mdGma].forEach((p) => (p.group.visible = true));
      const walk = eio(clamp(lt / Math.max(0.5, wd - st)));
      mdCousin.group.position.copy(gmaFront(1.25, lerp(7.0, 3.6, walk))).setY(walk > 0.85 ? 0.25 : 0);
      mdMay.group.position.copy(gmaFront(0.5, lerp(6.7, 3.3, walk))).setY(walk > 0.85 ? 0.25 : 0);
      mdCousin.set({ legs: walk < 1 ? 'walk' : 'stand', phase: t * 7, mood: 'happy', armL: [40, 0] });
      if (mdMay.look.stamps !== 10) mdMay.restyle({ stamps: 10 });
      mdMay.set({ legs: walk < 1 ? 'walk' : 'stand', phase: t * 9, mood: 'happy', armR: [lerp(40, 150, clamp((t - wd) / 0.3)), 10], squash: walk >= 1 ? Math.sin(t * 9) * 0.03 : 0 });
      const open = eo(clamp((t - wd + 0.15) / 0.35));
      gma.door.rotation.y = -open * 1.6;
      mdGma.group.visible = open > 0.12;
      mdGma.group.position.copy(gmaFront(-0.05, 2.3));
      mdGma.set({ mood: open > 0.6 ? 'laugh' : 'shock', armL: [lerp(10, 120, open), 0], armR: [lerp(10, 120, open), 0] });
      shoot(MD.scene, mdPeople, gmaFront(0.4, 10.2).setY(1.8), gmaFront(0.3, 8.0).setY(1.6), gmaFront(0.3, 3.2).setY(1.3), null, eio(k), LOOKS.sunset, t, { drift: 0.02 });
      blit();
      dustMotes(t, 'rgba(255,216,155,0.28)', 12);
      cutFlash(lt, 0.18, 0.26, '#FFE3BD');
    } });
    cue(st, 'whoosh', { gain: 0.6 }); cue(wd, 'ding', { gain: 0.7 }); cue(wd + 0.25, 'sparkle', { gain: 0.55 });
  }

  // ── S10 · L7 "Phir insaanon ki post band ho gayi!" ───────────────────
  {
    const st = cut(7), wb = Wd('बंद', 7);
    add({ id: 'S10', at: st, note: 'Postmaster slams rubber stamp with shake/flash; Hinglish Naya Rule! card', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d));
      const hit = clamp((t - wb + 0.18) / 0.2);
      const slammed = t > wb;
      ofBoss.set({
        mood: slammed ? 'angry' : 'neutral',
        armR: [lerp(40, 145, eo(seg(lt, 0, Math.max(0.2, wb - st - 0.18)))) - hit * 115, -20],
        holdR: PROPS.rubberStamp, armL: [20, 10], v: 'rs',
        lean: hit > 0 && hit < 1 ? 6 * hit : 0,
        squash: slammed && t < wb + 0.22 ? 0.09 * (1 - (t - wb) / 0.22) : 0,
      });
      const shakePow = t >= wb && t < wb + 0.24 ? (1 - (t - wb) / 0.24) * 0.75 : 0;
      shoot(OF.scene, [ofBoss], V3(0.6, 1.7, 0.4), V3(0.5, 1.65, -0.5), V3(0.4, 1.45, -4), null, k, LOOKS.office, t, { roll: slammed ? 0.018 * (1 - clamp((t - wb) / 0.4)) : 0 });
      blitShake(blit, t, shakePow);
      if (t >= wb && t < wb + 0.14) cutFlash(t - wb, 0.14, 0.32, '#FFFFFF');
      const pop = clamp((t - wb + 0.04) / 0.2);
      if (pop > 0) {
        ctx.save(); ctx.translate(540, 420); ctx.rotate(lerp(-0.35, -0.05, eo(pop)));
        const sc = lerp(1.85, 0.96, eo(pop)); ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-260, -220, 540, 440);
        ctx.fillStyle = '#F4EBD6'; ctx.fillRect(-280, -240, 540, 440);
        ctx.strokeStyle = '#B5372E'; ctx.lineWidth = 12; ctx.strokeRect(-256, -216, 492, 392);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-1px';
        ctx.fillStyle = '#1F1C33'; ctx.font = FONT(900, 62); ctx.fillText('Naya Rule!', -10, -115);
        ctx.fillStyle = '#B5372E'; ctx.fillRect(-190, -56, 360, 10);
        ctx.font = FONT(900, 82); ctx.fillText('Post Band!', -10, 32);
        ctx.fillStyle = '#1F1C33'; ctx.font = FONT(800, 40); ctx.fillText('No people by mail!', -10, 128);
        ctx.restore();
      }
    } });
    cue(st, 'whoosh', { gain: 0.65 }); cue(wb, 'stamp', { gain: 1 }); cue(wb + 0.05, 'slam', { gain: 0.65 });
  }

  return { shots: S, cues: CUES };
}
