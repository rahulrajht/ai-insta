/**
 * Optional story-asset plate renderer.
 *
 * When a story-assets manifest is present, this module can build a generic
 * timed shot list from its generated scene plates and the existing narration
 * line timings. This is a still-image/2.5D fallback, not a character rig.
 */
function safeProjectPath(value) {
  if (typeof value !== 'string' || !value || value.startsWith('/') ||
      value.includes('\\\\') || value.split('/').some((part) => part === '..')) {
    throw new Error('Unsafe story asset project_path');
  }
  return value;
}

export async function loadStoryAssets(url = 'data/story-assets.json') {
  let response;
  try { response = await fetch(url, { cache: 'no-store' }); }
  catch { return { enabled: false, reason: 'manifest-unavailable', shotMap: {}, images: {}, sceneIds: [] }; }
  if (response.status === 404) return { enabled: false, reason: 'manifest-not-found', shotMap: {}, images: {}, sceneIds: [] };
  if (!response.ok) throw new Error(`Story asset manifest failed: HTTP ${response.status}`);
  const manifest = await response.json();
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.assets)) {
    throw new Error('Unsupported story asset manifest format');
  }

  const byId = new Map();
  await Promise.all(manifest.assets.map(async (asset) => {
    if (!asset || asset.asset_type !== 'scene' || !asset.id || !asset.project_path) return;
    const path = safeProjectPath(asset.project_path);
    const img = new Image();
    img.src = path;
    if (img.decode) await img.decode();
    else await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error(`Could not load story plate: ${path}`));
    });
    byId.set(asset.id, img);
  }));

  const shotMap = manifest.shot_map && typeof manifest.shot_map === 'object' ? manifest.shot_map : {};
  for (const [shotId, assetId] of Object.entries(shotMap)) {
    if (typeof shotId !== 'string' || !byId.has(assetId)) throw new Error(`Invalid story shot mapping: ${shotId} -> ${assetId}`);
  }
  const sceneIds = [...byId.keys()].sort();
  return { enabled: sceneIds.length > 0, reason: null, shotMap: { ...shotMap }, images: Object.fromEntries(byId), sceneIds };
}

/**
 * Dynamic story fallback: map generated scene plates across narration lines.
 * The existing voice, word timings, captions, soundtrack and FFmpeg stay intact.
 */
export function buildStoryPlateShots(assets, script, lineStart) {
  const lines = Array.isArray(script?.lines) ? script.lines : [];
  const scenes = assets?.sceneIds || [];
  if (!scenes.length || !lines.length) return null;
  const shots = lines.map((line, index) => {
    const sceneIndex = Math.min(scenes.length - 1, Math.floor(index * scenes.length / lines.length));
    const id = `S${String(index + 1).padStart(2, '0')}`;
    assets.shotMap[id] = scenes[sceneIndex];
    return {
      id,
      at: index === 0 ? 0 : lineStart(index),
      note: typeof line?.text === 'string' ? line.text : `Story scene ${index + 1}`,
      draw() {}
    };
  });
  return { shots, cues: [] };
}

export function drawStoryPlate(ctx, assets, shotId, width, height, progress = 0) {
  if (!assets?.enabled) return false;
  const assetId = assets.shotMap[shotId];
  const img = assetId && assets.images[assetId];
  if (!img) return false;

  // Gentle Ken Burns push-in gives generated still plates subtle movement.
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight) * (1.025 + 0.045 * Math.max(0, Math.min(1, progress)));
  const sw = width / scale, sh = height / scale;
  const drift = Math.max(0, Math.min(1, progress));
  const sx = (img.naturalWidth - sw) * (0.42 + 0.16 * drift);
  const sy = (img.naturalHeight - sh) * (0.55 - 0.1 * drift);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  return true;
}
