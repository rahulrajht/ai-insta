// Motion Director: deterministic, frame-time based motion primitives for cinematic shots.
// All functions are pure or explicitly stateful; no wall-clock timers are used.
export const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
export const ease = {
  enter: (t) => { t = clamp01(t); return 1 - Math.pow(1 - t, 3); },
  exit: (t) => { t = clamp01(t); return t * t * t; },
  inOut: (t) => { t = clamp01(t); return t * t * (3 - 2 * t); },
  expo: (t) => { t = clamp01(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
  back: (t, s = 1.7) => { t = clamp01(t); return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
};
export const stagger = (index, delay = 0.06, start = 0) => start + Math.max(0, index) * delay;
export const window01 = (time, start, end) => ease.inOut((time - start) / Math.max(1e-6, end - start));
export const arc2 = (a, b, lift = 0.12, t = 0) => {
  const k = clamp01(t), h = 4 * lift * k * (1 - k);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k + h, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k };
};

// Semi-implicit spring. dt is seconds, so the result is independent of display frame rate.
export function spring(state, target, dt, stiffness = 170, damping = 26) {
  const step = Math.max(0, Math.min(0.05, dt));
  const acceleration = -stiffness * (state.x - target) - damping * state.v;
  state.v += acceleration * step;
  state.x += state.v * step;
  return state.x;
}

export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt)));
}

export function cameraMove(camera, from, to, time, duration, curve = ease.inOut) {
  const k = curve(time / Math.max(1e-6, duration));
  camera.position.set(
    from[0] + (to[0] - from[0]) * k,
    from[1] + (to[1] - from[1]) * k,
    from[2] + (to[2] - from[2]) * k,
  );
  return k;
}

// Record a leader path by cumulative distance; followers sample the same path with a delay.
export function createTrail() {
  const points = [];
  return {
    points,
    push(x, y, z = 0) {
      const p = points[points.length - 1];
      const s = p ? p.s + Math.hypot(x - p.x, y - p.y, z - p.z) : 0;
      points.push({ x, y, z, s });
      if (points.length > 4096) points.shift();
    },
    behind(distance) {
      if (!points.length) return null;
      const target = Math.max(0, points[points.length - 1].s - Math.max(0, distance));
      for (let i = points.length - 1; i > 0; i--) {
        const a = points[i - 1], b = points[i];
        if (a.s <= target) {
          const k = (target - a.s) / Math.max(1e-8, b.s - a.s);
          return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
        }
      }
      const p = points[0]; return { x: p.x, y: p.y, z: p.z };
    },
  };
}
