// Procedural offscreen painterly textures for Horror Tale 2D (gouache plaster, wood grain, stone road, film grain)
// Generated deterministically once at boot for fast, rich, non-flat 2D backgrounds.
const rng = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const mkCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
};

export function buildTextures() {
  // 1. Weathered plaster wall with damp stains & brush strokes
  const [plaster, pg] = mkCanvas(512, 512);
  pg.fillStyle = '#2A2726'; pg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = rng(i * 3.1) * 512, y = rng(i * 7.3) * 512;
    const w = 18 + rng(i * 2.9) * 84, h = 10 + rng(i * 5.7) * 44;
    pg.fillStyle = i % 3 === 0 ? 'rgba(18,16,18,0.22)' : i % 3 === 1 ? 'rgba(84,74,64,0.14)' : 'rgba(38,52,66,0.12)';
    pg.fillRect(x, y, w, h);
  }
  // Vertical damp streaks
  for (let i = 0; i < 24; i++) {
    const x = rng(i * 11.3) * 512, len = 90 + rng(i * 4.7) * 280;
    const g = pg.createLinearGradient(x, 0, x, len);
    g.addColorStop(0, 'rgba(10,12,16,0.38)');
    g.addColorStop(1, 'rgba(10,12,16,0)');
    pg.fillStyle = g;
    pg.fillRect(x, 0, 6 + rng(i * 6.1) * 18, len);
  }
  // Hairline plaster cracks
  pg.strokeStyle = 'rgba(8,10,14,0.45)'; pg.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    let cx = rng(i * 17.3) * 512, cy = rng(i * 13.7) * 512;
    pg.beginPath(); pg.moveTo(cx, cy);
    for (let k = 0; k < 5; k++) {
      cx += (rng(i * 29 + k * 7) - 0.5) * 44;
      cy += 14 + rng(i * 31 + k * 5) * 32;
      pg.lineTo(cx, cy);
    }
    pg.stroke();
  }

  // 2. Dark aged wood grain planks
  const [wood, wg] = mkCanvas(512, 512);
  wg.fillStyle = '#2B1D16'; wg.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 6; p++) {
    const py = p * 86;
    wg.fillStyle = p % 2 === 0 ? 'rgba(65,44,32,0.35)' : 'rgba(16,10,8,0.28)';
    wg.fillRect(0, py, 512, 84);
    for (let i = 0; i < 28; i++) {
      wg.strokeStyle = i % 2 === 0 ? 'rgba(14,8,6,0.28)' : 'rgba(92,66,48,0.16)';
      wg.lineWidth = 1 + rng(p * 40 + i) * 2.2;
      const gy = py + rng(p * 19 + i * 3.1) * 82;
      wg.beginPath(); wg.moveTo(0, gy);
      wg.bezierCurveTo(170, gy + (rng(i * 5) - 0.5) * 9, 340, gy + (rng(i * 9) - 0.5) * 9, 512, gy);
      wg.stroke();
    }
    wg.fillStyle = 'rgba(6,4,4,0.68)'; wg.fillRect(0, py + 84, 512, 3);
  }

  // 3. Textured village mud & stone path
  const [ground, gg] = mkCanvas(512, 512);
  gg.fillStyle = '#1C1E22'; gg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 520; i++) {
    const x = rng(i * 4.3) * 512, y = rng(i * 8.1) * 512;
    const rx = 6 + rng(i * 2.7) * 28, ry = 3 + rng(i * 3.9) * 11;
    gg.fillStyle = i % 3 === 0 ? 'rgba(48,54,60,0.32)' : i % 3 === 1 ? 'rgba(12,14,18,0.36)' : 'rgba(72,62,52,0.18)';
    gg.beginPath(); gg.ellipse(x, y, rx, ry, rng(i) * 0.5, 0, Math.PI * 2); gg.fill();
  }

  // 4. Subtle painted canvas grain tile (multiplied/overlaid lightly for filmic feel)
  const [grain, gr] = mkCanvas(256, 256);
  const img = gr.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const v = 128 + (rng(i * 1.37) - 0.5) * 76;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v + 2;
    img.data[i * 4 + 3] = 28;
  }
  gr.putImageData(img, 0, 0);

  return { plaster, wood, ground, grain };
}
