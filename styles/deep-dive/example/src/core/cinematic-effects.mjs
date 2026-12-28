// Optional Three.js cinematic building blocks. Add only the effects a shot needs;
// keep particle counts and shadow/texture resolutions quality-tier aware.
import * as THREE from 'three';

export function createDust(scene, { count = 180, bounds = [5, 4, 5], color = '#d9c8aa', opacity = 0.24, seed = 19 } = {}) {
  let s = seed >>> 0;
  const rand = () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
  const positions = new Float32Array(count * 3), phases = new Float32Array(count), speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * bounds[0];
    positions[i * 3 + 1] = rand() * bounds[1];
    positions[i * 3 + 2] = (rand() - 0.5) * bounds[2];
    phases[i] = rand() * Math.PI * 2; speeds[i] = 0.12 + rand() * 0.3;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color, size: 0.018, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const points = new THREE.Points(geometry, material); points.frustumCulled = false; scene.add(points);
  const base = positions.slice();
  return {
    object: points,
    update(time) {
      const p = geometry.attributes.position;
      for (let i = 0; i < count; i++) {
        p.array[i * 3] = base[i * 3] + Math.sin(time * speeds[i] + phases[i]) * 0.045;
        p.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(time * speeds[i] * 0.7 + phases[i]) * 0.06;
      }
      p.needsUpdate = true;
    },
    dispose() { scene.remove(points); geometry.dispose(); material.dispose(); },
  };
}

export function createVolumetricBeam(scene, {
  position = [0, 2.2, -1.5], rotation = [0, 0, 0], length = 4, radius = 0.75,
  color = '#ffd9a1', opacity = 0.075,
} = {}) {
  // A soft transparent cone gives a low-cost art-directed light shaft. It is not a
  // physically ray-marched volume; use sparingly and pair with dust for depth cues.
  const geometry = new THREE.ConeGeometry(radius, length, 32, 1, true);
  const material = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(geometry, material);
  beam.position.set(...position); beam.rotation.set(...rotation); scene.add(beam);
  return { object: beam, dispose() { scene.remove(beam); geometry.dispose(); material.dispose(); } };
}

export function makeProceduralCanvasTexture(draw, { width = 512, height = 512, repeat = [1, 1] } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'); draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(...repeat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

export function createFractalTree({
  depth = 5, length = 0.8, spread = 0.48, thickness = 0.045, color = '#62452f', seed = 7,
} = {}) {
  const group = new THREE.Group(); let s = seed >>> 0;
  const rand = () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
  const unit = new THREE.CylinderGeometry(1, 1, 1, 7);
  function branch(x, y, z, angle, len, radius, level) {
    const dx = Math.sin(angle) * len, dy = Math.cos(angle) * len;
    const mesh = new THREE.Mesh(unit, material);
    mesh.position.set(x + dx / 2, y + dy / 2, z);
    mesh.scale.set(radius * 0.72, len, radius);
    mesh.rotation.z = -angle; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    if (level <= 0) return;
    const next = len * (0.68 + rand() * 0.08), r = radius * 0.68;
    branch(x + dx, y + dy, z, angle - spread * (0.8 + rand() * 0.4), next, r, level - 1);
    branch(x + dx, y + dy, z, angle + spread * (0.8 + rand() * 0.4), next, r, level - 1);
  }
  branch(0, 0, 0, 0, length, thickness, depth);
  return group;
}

export function displaceGeometry(geometry, { amplitude = 0.035, frequency = 5, seed = 0.7 } = {}) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * frequency + seed) * Math.cos(y * frequency * 0.83) * Math.sin(z * frequency * 1.17);
    p.setXYZ(i, x + n * amplitude, y + n * amplitude, z + n * amplitude);
  }
  p.needsUpdate = true; geometry.computeVertexNormals();
  return geometry;
}

export function makeFlowMaterial({ color = '#6aa8b8', speed = 0.35, opacity = 0.7 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1, depthWrite: opacity >= 1,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uSpeed: { value: speed }, uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime,uSpeed,uOpacity; varying vec2 vUv;
      void main(){ float wave=0.5+0.5*sin((vUv.x*8.0+vUv.y*3.0-uTime*uSpeed)*6.28318);
      float streak=smoothstep(0.25,0.9,wave); gl_FragColor=vec4(uColor*(0.72+0.28*streak),uOpacity*(0.65+0.35*streak)); }`,
  });
}

export function makeAlphaMaskTexture(draw, size = 512) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas); texture.needsUpdate = true; return texture;
}

export function makeSoftShadow({ color = '#1a1714', opacity = 0.22, size = 1 } = {}) {
  const texture = makeAlphaMaskTexture((ctx, n) => {
    const g = ctx.createRadialGradient(n / 2, n / 2, n * 0.04, n / 2, n / 2, n * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(0.55, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, n, n);
  });
  const material = new THREE.MeshBasicMaterial({ map: texture, color, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material); mesh.rotation.x = -Math.PI / 2;
  return { mesh, dispose() { texture.dispose(); mesh.geometry.dispose(); material.dispose(); } };
}

export function makeEmissiveMaterial(color = '#54d9ff', intensity = 1.5) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, metalness: 0.05, roughness: 0.35 });
}
