// Rich hand-painted multi-plane parallax Indian village horror environments
// Each returns/draws layered planes (sky, distant, midground, foreground) driven by parallax camera offset.
const TAU = Math.PI * 2;
const rng = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function fillPattern(ctx, tex, x, y, w, h, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const pat = ctx.createPattern(tex, 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function drawFogLayer(ctx, t, yBase, { alpha = 0.24, speed = 26, col = '145,172,198', h = 190, n = 6 } = {}) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = (((i * 350 - t * (speed + (i % 3) * 11)) % 1820) + 1820) % 1820 - 380;
    const y = yBase + Math.sin(t * 0.55 + i * 1.9) * 16 + (i % 2) * 28;
    const rx = 280 + (i % 3) * 90;
    const g = ctx.createRadialGradient(x, y, 18, x, y, rx);
    g.addColorStop(0, `rgba(${col},${alpha})`);
    g.addColorStop(0.55, `rgba(${col},${(alpha * 0.4).toFixed(3)})`);
    g.addColorStop(1, `rgba(${col},0)`);
    // A radial gradient must be drawn into a full square around its radius, otherwise the
    // rectangle's top/bottom edges cut the still-visible gradient into a hard horizontal seam.
    ctx.fillStyle = g;
    ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  }
  ctx.restore();
}

export function drawAtmosphereParticles(ctx, t, W, H, { dust = 0, leaves = 0, rain = 0, smoke = 0, wind = 1 } = {}) {
  if (dust > 0) {
    ctx.save();
    for (let i = 0; i < Math.round(dust * 28); i++) {
      const px = ((rng(i * 4.7) * (W + 120) + Math.sin(t * 0.45 + i * 1.7) * 44) % (W + 120)) - 60;
      const py = (((rng(i * 8.3) * (H + 120) - t * (14 + rng(i * 2.3) * 18)) % (H + 120)) + (H + 120)) % (H + 120) - 60;
      const a = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.7));
      ctx.fillStyle = `rgba(220,235,252,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, 1.5 + rng(i * 3.1) * 2.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  if (leaves > 0) {
    ctx.save();
    for (let i = 0; i < Math.round(leaves * 14); i++) {
      const x = (((rng(i * 6.3) * (W + 300) - t * (65 + wind * 48 + rng(i) * 40)) % (W + 300)) + (W + 300)) % (W + 300) - 150;
      const y = ((rng(i * 9.1) * H + Math.sin(t * 2.2 + i) * 34 + t * 24) % (H + 80)) - 40;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.8 + i * 2.3);
      ctx.fillStyle = i % 2 ? 'rgba(28,38,28,0.85)' : 'rgba(58,42,26,0.75)';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  if (rain > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(185,212,240,${(0.24 * rain).toFixed(3)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < Math.round(rain * 55); i++) {
      const x = ((rng(i * 11.7) * (W + 200) - t * 260) % (W + 200) + (W + 200)) % (W + 200) - 100;
      const y = ((rng(i * 5.3) * (H + 200) + t * 1180) % (H + 200)) - 100;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 12, y + 48); ctx.stroke();
    }
    ctx.restore();
  }
  if (smoke > 0) {
    drawFogLayer(ctx, t, 1080, { alpha: 0.14 * smoke, speed: 34, col: '185,180,175', h: 240, n: 4 });
  }
}

function drawMoonAndSky(ctx, W, H, t, morning = false, parX = 0) {
  const g = ctx.createLinearGradient(0, -180, 0, H);
  if (morning) {
    g.addColorStop(0, '#5E748A'); g.addColorStop(0.45, '#8BA0B2'); g.addColorStop(0.8, '#C8D2D8'); g.addColorStop(1, '#758592');
  } else {
    g.addColorStop(0, '#040811'); g.addColorStop(0.36, '#0B1A2E'); g.addColorStop(0.72, '#172E4A'); g.addColorStop(1, '#0A1422');
  }
  ctx.fillStyle = g; ctx.fillRect(-350, -350, W + 700, H + 700);
  if (morning) return;

  // Crisp stars
  for (let i = 0; i < 48; i++) {
    const sx = rng(i * 3.7) * W + parX * 0.15;
    const sy = rng(i * 6.9) * 620;
    const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1));
    ctx.fillStyle = `rgba(220,236,252,${tw.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(sx, sy, 1.3 + rng(i * 2.1) * 1.6, 0, TAU); ctx.fill();
  }
  // Full moon + cold atmospheric halo
  const mx = 795 + parX * 0.22, my = 290;
  const mh = ctx.createRadialGradient(mx, my, 40, mx, my, 380);
  mh.addColorStop(0, 'rgba(185,214,248,0.44)');
  mh.addColorStop(0.45, 'rgba(92,132,182,0.16)');
  mh.addColorStop(1, 'rgba(20,40,70,0)');
  ctx.fillStyle = mh; ctx.beginPath(); ctx.arc(mx, my, 380, 0, TAU); ctx.fill();
  ctx.fillStyle = '#DCE8F4'; ctx.beginPath(); ctx.arc(mx, my, 62, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(96,120,148,0.18)';
  ctx.beginPath(); ctx.arc(mx - 18, my - 10, 15, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 18, my + 12, 20, 0, TAU); ctx.fill();
  // Drifting night clouds
  for (let i = 0; i < 4; i++) {
    const cx = (((i * 390 - t * (12 + i * 4)) % 1750) + 1750) % 1750 - 340 + parX * 0.3;
    ctx.fillStyle = 'rgba(12,24,42,0.42)';
    ctx.beginPath(); ctx.ellipse(cx, 210 + i * 105, 290, 38 + i * 6, 0, 0, TAU); ctx.fill();
  }
}

function drawBanyanTree(ctx, x, y, s, t, wind = 1) {
  const sway = Math.sin(t * 0.9 + x * 0.01) * (5 + wind * 6);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // Gnarled trunk
  ctx.fillStyle = '#0D1318'; ctx.strokeStyle = '#06090D'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-62, 20); ctx.bezierCurveTo(-52, -140, -78, -280, -34 + sway * 0.3, -430);
  ctx.lineTo(42 + sway * 0.3, -430);
  ctx.bezierCurveTo(78, -280, 56, -140, 74, 20);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Hanging aerial banyan roots swaying in wind!
  ctx.strokeStyle = 'rgba(20,26,30,0.85)'; ctx.lineWidth = 4.5;
  for (let r = -170; r <= 170; r += 36) {
    if (Math.abs(r) < 40) continue;
    const rs = Math.sin(t * 1.4 + r * 0.08) * (8 + wind * 7);
    ctx.beginPath(); ctx.moveTo(r, -410);
    ctx.quadraticCurveTo(r + rs * 0.6, -240, r + rs, -60 + (Math.abs(r) % 3) * 35);
    ctx.stroke();
  }
  // Lush layered canopy silhouettes
  const clusters = [[-170, -455, 130, 88], [0, -515, 195, 118], [175, -450, 135, 92], [-80, -420, 115, 74], [95, -425, 118, 76]];
  clusters.forEach(([cx, cy, rx, ry], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#0B1319' : '#121D25';
    ctx.beginPath(); ctx.ellipse(cx + sway * (0.7 + i * 0.1), cy, rx, ry, 0, 0, TAU); ctx.fill();
  });
  // Cold moon rim along the canopy crowns (painted foliage depth)
  clusters.forEach(([cx, cy, rx, ry], i) => {
    ctx.strokeStyle = `rgba(88,128,168,${0.20 - i * 0.02})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx + sway * (0.7 + i * 0.1), cy, rx - 4, ry - 4, 0, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  });
  // Trunk moon-kissed edge
  ctx.strokeStyle = 'rgba(78,108,140,0.22)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-56, 10); ctx.bezierCurveTo(-46, -140, -72, -280, -32 + sway * 0.3, -425); ctx.stroke();
  ctx.restore();
}

export function drawEnvironment(ctx, envName, W, H, t, tex, {
  morning = false, parX = 0, fogDensity = 0.6, fogSpeed = 26, wind = 1,
  winGlow = 0, winSil = 0, doorOpen = 0, lampFlicker = 1, localTime = 0, handRevealAt = null,
} = {}) {
  if (envName === 'village_road' || envName === 'old_house_exterior' || envName === 'dawn_clearing') {
    const isDawn = morning || envName === 'dawn_clearing';
    drawMoonAndSky(ctx, W, H, t, isDawn, parX);

    // Distant village hills (parallax 0.45)
    ctx.save(); ctx.translate(parX * 0.45, 0);
    ctx.fillStyle = isDawn ? '#65788A' : '#08111C';
    ctx.beginPath(); ctx.moveTo(-400, 1180);
    ctx.quadraticCurveTo(210, 990, 560, 1085);
    ctx.quadraticCurveTo(890, 975, 1500, 1130);
    ctx.lineTo(1500, 1960); ctx.lineTo(-400, 1960); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Midground weathered road + ancestral stone house (parallax 0.85)
    ctx.save(); ctx.translate(parX * 0.85, 0);
    ctx.fillStyle = isDawn ? '#5C656B' : '#0D131A';
    ctx.fillRect(-350, 1130, W + 700, 920);
    fillPattern(ctx, tex.ground, -350, 1130, W + 700, 920, isDawn ? 0.25 : 0.45);
    // Receding mud lane
    ctx.fillStyle = isDawn ? '#7A8182' : '#1B2129';
    ctx.beginPath(); ctx.moveTo(420, 1130); ctx.lineTo(660, 1130); ctx.lineTo(980, 1980); ctx.lineTo(100, 1980); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(495, 1130); ctx.lineTo(350, 1980); ctx.moveTo(585, 1130); ctx.lineTo(730, 1980); ctx.stroke();

    // Crumbling Indian stone house
    const hx = 540, hy = 1140;
    ctx.save();
    ctx.shadowColor = 'rgba(120,160,215,0.28)'; ctx.shadowBlur = isDawn ? 6 : 26;
    ctx.fillStyle = isDawn ? '#6D767E' : '#242930';
    ctx.fillRect(hx - 235, hy - 510, 470, 510);
    ctx.restore();
    fillPattern(ctx, tex.plaster, hx - 235, hy - 510, 470, 510, 0.48);
    // Shadow side
    ctx.fillStyle = 'rgba(6,10,18,0.36)'; ctx.fillRect(hx + 75, hy - 510, 160, 510);
    // Moonlit left rim along the battered wall & cornice highlight
    const rimG = ctx.createLinearGradient(hx - 235, 0, hx - 150, 0);
    rimG.addColorStop(0, isDawn ? 'rgba(230,240,250,0.30)' : 'rgba(150,190,240,0.26)');
    rimG.addColorStop(1, 'rgba(150,190,240,0)');
    ctx.fillStyle = rimG; ctx.fillRect(hx - 235, hy - 510, 120, 510);
    // Creeper vines clinging to the old stone
    const vineSway = Math.sin(t * 1.3 + wind) * (3 + wind * 4);
    ctx.strokeStyle = isDawn ? 'rgba(40,56,52,0.72)' : 'rgba(10,24,22,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    [[-212, -500, 120], [-176, -196, 150], [204, -470, 235]].forEach(([vx, vy, len], vi) => {
      ctx.beginPath(); ctx.moveTo(vx, vy);
      ctx.bezierCurveTo(vx + 14 + vineSway * 0.4, vy + len * 0.35, vx - 12 + vineSway, vy + len * 0.7, vx + 6 + vineSway, vy + len);
      ctx.stroke();
      for (let k = 1; k <= 4; k++) {
        const ly = vy + len * (k / 5), lx = vx + Math.sin(k * 1.7 + vi) * 14 + vineSway * (k / 5);
        ctx.fillStyle = isDawn ? 'rgba(52,72,60,0.72)' : 'rgba(16,34,26,0.85)';
        ctx.beginPath(); ctx.ellipse(lx + (k % 2 ? 13 : -13), ly, 13, 6, k % 2 ? 0.6 : -0.6, 0, TAU); ctx.fill();
      }
    });
    // Cornice & parapet roof
    ctx.fillStyle = isDawn ? '#858F98' : '#323B48';
    ctx.fillRect(hx - 252, hy - 526, 504, 24);
    ctx.fillStyle = isDawn ? 'rgba(235,242,250,0.35)' : 'rgba(150,190,240,0.20)';
    ctx.fillRect(hx - 252, hy - 526, 504, 5);
    ctx.fillStyle = isDawn ? '#858F98' : '#323B48';
    ctx.fillRect(hx - 242, hy - 320, 484, 14);
    ctx.fillRect(hx - 140, hy - 610, 280, 86);
    // Central dome
    ctx.fillStyle = isDawn ? '#5C6670' : '#18202B';
    ctx.beginPath(); ctx.arc(hx, hy - 610, 74, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = isDawn ? 'rgba(225,235,245,0.35)' : 'rgba(150,190,240,0.22)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hx, hy - 610, 72, Math.PI * 1.08, Math.PI * 1.55); ctx.stroke();
    // Stone plinth at the base
    ctx.fillStyle = isDawn ? '#59626A' : '#171C24';
    ctx.fillRect(hx - 250, hy - 16, 500, 20);
    // Wooden arched door
    ctx.fillStyle = '#231710';
    ctx.beginPath(); ctx.moveTo(hx - 56, hy); ctx.lineTo(hx - 56, hy - 122);
    ctx.quadraticCurveTo(hx, hy - 180, hx + 56, hy - 122); ctx.lineTo(hx + 56, hy); ctx.closePath(); ctx.fill();
    if (doorOpen > 0.05) {
      ctx.fillStyle = '#05080D'; ctx.fillRect(hx - 36 * doorOpen, hy - 126, 72 * doorOpen, 126);
    }
    // Windows (3rd floor lights up on cue!)
    const drawWin = (wx, wy, ww, wh, gl = 0, sil = 0) => {
      ctx.save();
      ctx.beginPath(); ctx.roundRect(wx - ww / 2, wy - wh / 2, ww, wh, [ww / 2, ww / 2, 0, 0]);
      ctx.fillStyle = '#090F17'; ctx.fill();
      if (gl > 0.02) {
        ctx.save(); ctx.clip();
        const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, ww * 0.9);
        wg.addColorStop(0, `rgba(255,222,140,${gl})`);
        wg.addColorStop(0.65, `rgba(235,140,48,${0.82 * gl})`);
        wg.addColorStop(1, `rgba(120,48,18,${0.65 * gl})`);
        ctx.fillStyle = wg; ctx.fillRect(wx - ww, wy - wh, ww * 2, wh * 2);
        if (sil >= 1) {
          ctx.fillStyle = `rgba(16,10,12,${0.92 * gl})`;
          ctx.beginPath(); ctx.arc(sil === 2 ? wx - 16 : wx, wy - 2, 12, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.moveTo((sil === 2 ? wx - 25 : wx - 10), wy + 10);
          ctx.lineTo((sil === 2 ? wx - 7 : wx + 10), wy + 10);
          ctx.lineTo((sil === 2 ? wx : wx + 17), wy + 44);
          ctx.lineTo((sil === 2 ? wx - 32 : wx - 17), wy + 44); ctx.closePath(); ctx.fill();
        }
        if (sil >= 2) {
          ctx.beginPath(); ctx.arc(wx + 17, wy - 18, 13, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.roundRect(wx + 4, wy - 4, 26, 52, 6); ctx.fill();
        }
        ctx.restore();
      }
      ctx.beginPath(); ctx.roundRect(wx - ww / 2, wy - wh / 2, ww, wh, [ww / 2, ww / 2, 0, 0]);
      ctx.strokeStyle = isDawn ? '#89949E' : '#354152'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx, wy - wh / 2); ctx.lineTo(wx, wy + wh / 2); ctx.stroke();
      ctx.restore();
    };
    drawWin(hx - 135, hy - 235, 58, 92, 0); drawWin(hx + 135, hy - 235, 58, 92, 0);
    drawWin(hx - 125, hy - 415, 58, 88, 0); drawWin(hx + 125, hy - 415, 58, 88, 0);
    drawWin(hx, hy - 415, 76, 108, 0);
    drawWin(hx, hy - 568, 84, 86, winGlow, winSil);

    // Banyan tree left & stone pillar right
    drawBanyanTree(ctx, 110, 1210, 0.92, t, wind);
    if (!isDawn) {
      // Flickering amber village pole lantern
      const fl = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 9.3) * Math.sin(t * 21.1) * lampFlicker);
      ctx.fillStyle = '#0C1219'; ctx.fillRect(855, 780, 16, 480); ctx.fillRect(790, 780, 78, 12);
      const lg = ctx.createLinearGradient(795, 792, 795, 1340);
      lg.addColorStop(0, `rgba(255,198,108,${0.32 * fl})`); lg.addColorStop(1, 'rgba(255,165,70,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.moveTo(780, 792); ctx.lineTo(815, 792); ctx.lineTo(955, 1360); ctx.lineTo(645, 1360); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,232,168,${fl})`; ctx.beginPath(); ctx.arc(797, 796, 12, 0, TAU); ctx.fill();
    }
    ctx.restore();

    drawFogLayer(ctx, t, 1135, { alpha: 0.28 * fogDensity, speed: fogSpeed, col: isDawn ? '220,232,240' : '138,166,194' });
  } else if (envName === 'village_well') {
    drawMoonAndSky(ctx, W, H, t, false, parX);
    // Lift the ground exposure: readable slate-blue midtones, not crushed black.
    const ground = ctx.createLinearGradient(0, 1080, 0, 1950);
    ground.addColorStop(0, '#263B50'); ground.addColorStop(1, '#172638');
    ctx.fillStyle = ground; ctx.fillRect(-350, 1080, W + 700, 980);
    fillPattern(ctx, tex.ground, -350, 1080, W + 700, 980, 0.22);
    ctx.save(); ctx.translate(parX * 0.72, 0);
    drawBanyanTree(ctx, 790, 1260, 1.28, t, wind);
    // Low village silhouettes remain distinct from the foreground.
    ctx.fillStyle = '#34495A'; ctx.fillRect(-60, 1000, 190, 180); ctx.fillRect(930, 1040, 210, 150);
    // Stone well rim and masonry.
    ctx.fillStyle = '#778791'; ctx.beginPath(); ctx.ellipse(535, 1390, 220, 82, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#435767'; ctx.beginPath(); ctx.ellipse(535, 1366, 192, 64, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#071522'; ctx.beginPath(); ctx.ellipse(535, 1360, 160, 43, 0, 0, TAU); ctx.fill();
    const water = ctx.createRadialGradient(510, 1348, 4, 535, 1360, 165);
    water.addColorStop(0, 'rgba(190,220,242,0.55)'); water.addColorStop(0.45, 'rgba(65,116,151,0.32)'); water.addColorStop(1, 'rgba(4,18,31,0.08)');
    ctx.fillStyle = water; ctx.beginPath(); ctx.ellipse(535, 1360, 155, 40, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(210,231,245,0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) { const q = i * TAU / 16; const x = 535 + Math.cos(q) * 190; const y = 1368 + Math.sin(q) * 57; ctx.beginPath(); ctx.ellipse(x, y, 28, 13, q, 0, TAU); ctx.stroke(); }
    // Moving water: expanding, fading rings are anchored to the well opening.
    ctx.save();
    ctx.beginPath(); ctx.ellipse(535, 1360, 155, 40, 0, 0, TAU); ctx.clip();
    for (let r = 0; r < 4; r++) {
      const phase = ((t * 0.72 + r * 0.24) % 1);
      const rx = 18 + phase * 118;
      ctx.strokeStyle = `rgba(190,222,242,${(0.28 * (1 - phase)).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(535, 1360, rx, 7 + rx * 0.17, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();

    // A hand with palm, separated fingers and a tapered forearm emerges from below the water.
    const reveal = handRevealAt == null ? 0 : Math.max(0, Math.min(1, (localTime - handRevealAt) / 1.05));
    if (reveal > 0) {
      const rise = reveal * reveal * (3 - 2 * reveal);
      const wristY = 1395 - rise * 125;
      const palmY = wristY - 28;
      ctx.save();
      ctx.globalAlpha = reveal;
      // Forearm disappears naturally behind the near inner edge of the well.
      ctx.fillStyle = '#BFC9C9';
      ctx.strokeStyle = '#53616A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(518, 1432); ctx.quadraticCurveTo(510, 1402, 514, wristY);
      ctx.quadraticCurveTo(535, wristY + 10, 556, wristY);
      ctx.quadraticCurveTo(560, 1404, 552, 1432); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Palm silhouette and curled fingers.
      ctx.beginPath();
      ctx.moveTo(514, palmY + 13);
      ctx.quadraticCurveTo(504, palmY - 5, 512, palmY - 20);
      ctx.quadraticCurveTo(519, palmY - 31, 527, palmY - 18);
      ctx.lineTo(531, palmY - 45);
      ctx.quadraticCurveTo(537, palmY - 56, 543, palmY - 43);
      ctx.lineTo(545, palmY - 24);
      ctx.lineTo(551, palmY - 39);
      ctx.quadraticCurveTo(559, palmY - 47, 562, palmY - 34);
      ctx.lineTo(558, palmY - 13);
      ctx.quadraticCurveTo(574, palmY - 27, 578, palmY - 12);
      ctx.quadraticCurveTo(578, palmY + 15, 557, palmY + 26);
      ctx.quadraticCurveTo(532, palmY + 32, 514, palmY + 13);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Cold wet highlights and waterline droplets.
      ctx.strokeStyle = 'rgba(238,247,250,0.82)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(520, palmY - 13); ctx.quadraticCurveTo(526, palmY - 27, 529, palmY - 18); ctx.stroke();
      ctx.fillStyle = 'rgba(205,230,245,0.75)';
      for (let i = 0; i < 5; i++) {
        const dx = 505 + i * 15;
        const dy = 1390 - rise * 18 + Math.sin(t * 5 + i) * 4;
        ctx.beginPath(); ctx.ellipse(dx, dy, 2.5, 5, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    drawFogLayer(ctx, t, 1220, { alpha: 0.14 * fogDensity, speed: fogSpeed * 0.72, col: '150,180,205' });
  } else if (envName === 'banyan_shrine') {
    drawMoonAndSky(ctx, W, H, t, false, parX);
    ctx.fillStyle = '#0B1219'; ctx.fillRect(-350, 1180, W + 700, 900);
    fillPattern(ctx, tex.ground, -350, 1180, W + 700, 900, 0.4);
    ctx.save(); ctx.translate(parX * 0.85, 0);
    drawBanyanTree(ctx, 540, 1250, 1.55, t, wind);
    // Stone shrine with flickering diya + crimson cloth ribbon
    ctx.fillStyle = '#33363C'; ctx.fillRect(465, 1110, 150, 145);
    ctx.fillStyle = '#222428'; ctx.fillRect(495, 1142, 90, 100);
    const fl = 0.8 + 0.2 * Math.sin(t * 14);
    const dg = ctx.createRadialGradient(540, 1220, 6, 540, 1220, 210);
    dg.addColorStop(0, `rgba(255,190,90,${0.55 * fl})`); dg.addColorStop(1, 'rgba(255,120,25,0)');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(540, 1220, 210, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFE4A2'; ctx.beginPath(); ctx.ellipse(540, 1218, 8, 15, 0, 0, TAU); ctx.fill();
    // Swaying sacred red cloth tied to banyan root
    const sw = Math.sin(t * 2.5 + wind) * 16;
    ctx.strokeStyle = '#9E2430'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(435, 920); ctx.quadraticCurveTo(435 + sw * 0.5, 995, 428 + sw, 1065); ctx.stroke();
    ctx.restore();
    drawFogLayer(ctx, t, 1210, { alpha: 0.30 * fogDensity, speed: fogSpeed * 1.1 });
  } else if (envName === 'dark_interior' || envName === 'corridor') {
    // Textured aged plaster interior
    ctx.fillStyle = '#151A22'; ctx.fillRect(-350, -350, W + 700, 1650);
    fillPattern(ctx, tex.plaster, -350, -350, W + 700, 1650, 0.72);
    // Wooden floor planks
    ctx.fillStyle = '#1C130E'; ctx.fillRect(-350, 1210, W + 700, 900);
    fillPattern(ctx, tex.wood, -350, 1210, W + 700, 900, 0.72);
    // Deep corridor perspective walls
    ctx.save(); ctx.translate(parX * 0.7, 0);
    ctx.fillStyle = 'rgba(6,10,16,0.58)';
    ctx.beginPath(); ctx.moveTo(-150, -150); ctx.lineTo(290, 390); ctx.lineTo(290, 1220); ctx.lineTo(-150, 1520); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W + 150, -150); ctx.lineTo(790, 390); ctx.lineTo(790, 1220); ctx.lineTo(W + 150, 1520); ctx.closePath(); ctx.fill();
    // Wooden doorway at center vanishing point
    ctx.fillStyle = '#04060A'; ctx.fillRect(420, 480, 240, 730);
    const dw = 240 * (1 - doorOpen * 0.78);
    ctx.fillStyle = '#2A1B12'; ctx.fillRect(420, 480, dw, 730);
    fillPattern(ctx, tex.wood, 420, 480, dw, 730, 0.55);
    ctx.strokeStyle = '#100A07'; ctx.lineWidth = 10; ctx.strokeRect(420, 480, dw, 730);
    if (doorOpen > 0.04) {
      const dg = ctx.createRadialGradient(540, 820, 15, 540, 820, 280);
      dg.addColorStop(0, `rgba(255,175,85,${0.28 * doorOpen})`);
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dg; ctx.fillRect(260, 420, 560, 820);
    }
    // Cold diagonal moonlight slash from cracked side window
    ctx.fillStyle = 'rgba(130,175,225,0.08)';
    ctx.beginPath(); ctx.moveTo(90, 360); ctx.lineTo(240, 390); ctx.lineTo(740, 1650); ctx.lineTo(360, 1650); ctx.closePath(); ctx.fill();
    // Cracked crooked portrait on left wall
    ctx.save(); ctx.translate(150, 650); ctx.rotate(-0.06);
    ctx.fillStyle = '#231811'; ctx.fillRect(-62, -82, 124, 164);
    ctx.fillStyle = '#3B322A'; ctx.fillRect(-50, -70, 100, 140);
    ctx.restore();
    ctx.restore();
    drawFogLayer(ctx, t, 1210, { alpha: 0.16 * fogDensity, speed: fogSpeed * 0.7 });
  }
}

export function drawForegroundFrame(ctx, envName, parX, W, H, t) {
  if (envName === 'dark_interior' || envName === 'corridor') {
    // Soft out-of-focus doorframe edges for parallax depth
    ctx.save(); ctx.translate(parX * 1.45, 0);
    ctx.fillStyle = 'rgba(4,7,12,0.72)';
    ctx.fillRect(-260, -200, 280, H + 400);
    ctx.fillRect(W - 20, -200, 280, H + 400);
    ctx.restore();
  } else {
    // Parallax blurred foreground tree branches left/right
    const sway = Math.sin(t * 1.1) * 14;
    ctx.save(); ctx.translate(parX * 1.5, 0);
    ctx.fillStyle = 'rgba(5,9,15,0.75)';
    ctx.beginPath(); ctx.ellipse(-18 + sway, 140, 185, 72, 0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(W + 18 - sway, 220, 195, 76, -0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
