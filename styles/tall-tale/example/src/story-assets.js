/**
 * Optional story-asset plate renderer.
 *
 * data/story-assets.json may contain:
 * {
 *   "shot_map": { "S01": "scene-hook", "S02": "scene-arrival" }
 * }
 * where each key is an existing shots.js shot ID and each value is an
 * asset ID from assets[].id (typically "scene-<scene-id>").
 *
 * Only explicitly mapped scenes replace the procedural 3D frame. This keeps
 * existing projects unchanged unless a mapping is supplied. Captions and
 * overlays are still rendered by main.js after the plate.
 */
const ROOT = 'assets/story/';

function safeProjectPath(value) {
  if (typeof value !== 'string' || !value || value.startsWith('/') ||
      value.includes('\\') || value.split('/').some((part) => part === '..')) {
    throw new Error('Unsafe story asset project_path');
  }
  return value;
}

export async function loadStoryAssets(url = 'data/story-assets.json') {
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch {
    return { enabled: false, reason: 'manifest-unavailable', shotMap: {}, images: {} };
  }
  if (response.status === 404) {
    return { enabled: false, reason: 'manifest-not-found', shotMap: {}, images: {} };
  }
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

  const shotMap = manifest.shot_map && typeof manifest.shot_map === 'object'
    ? manifest.shot_map : {};
  for (const [shotId, assetId] of Object.entries(shotMap)) {
    if (typeof shotId !== 'string' || !byId.has(assetId)) {
      throw new Error(`Invalid story shot mapping: ${shotId} -> ${assetId}`);
    }
  }
  return { enabled: Object.keys(shotMap).length > 0, reason: null, shotMap, images: Object.fromEntries(byId) };
}

export function drawStoryPlate(ctx, assets, shotId, width, height) {
  if (!assets?.enabled) return false;
  const assetId = assets.shotMap[shotId];
  const img = assetId && assets.images[assetId];
  if (!img) return false;

  // Cover-fill keeps the vertical 9:16 frame filled without stretching.
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const sw = width / scale, sh = height / scale;
  const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
  return true;
}
