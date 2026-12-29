import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const rendererSource = await readFile(
  new URL('../styles/tall-tale/example/src/story-assets.js', import.meta.url), 'utf8'
);
const rendererModule = await import(
  `data:text/javascript;base64,${Buffer.from(rendererSource).toString('base64')}`
);
const { buildStoryPlateShots, drawStoryPlate } = rendererModule;

const script = JSON.parse(await readFile(
  new URL('../styles/tall-tale/example/script.json', import.meta.url), 'utf8'
));
const assets = {
  enabled: true,
  sceneIds: ['scene-a', 'scene-b', 'scene-c', 'scene-d'],
  shotMap: {},
};
const shots = buildStoryPlateShots(assets, script, (index) => index * 1.25);

assert.ok(shots, 'scene plates plus narration lines should produce a shot plan');
assert.equal(shots.shots.length, script.lines.length, 'one timed shot should be created per narration line');
assert.equal(shots.shots[0].at, 0, 'first shot must begin at zero');
assert.equal(shots.shots[1].at, 1.25, 'later shots must use narration line timing');
assert.equal(shots.shots[0].id, 'S01');
assert.equal(shots.shots.at(-1).id, `S${String(script.lines.length).padStart(2, '0')}`);
assert.ok(shots.shots.every((shot) => typeof shot.note === 'string' && shot.note.length));
assert.equal(shots.cues.length, 0, 'story plate fallback must explicitly declare no generated SFX cues');
assert.ok(shots.shots.every((shot) => assets.sceneIds.includes(assets.shotMap[shot.id])));
assert.deepEqual(buildStoryPlateShots({ sceneIds: [] }, script, (i) => i), null);
assert.deepEqual(buildStoryPlateShots(assets, { lines: [] }, (i) => i), null);

// Exercise the actual 2.5D draw path with a deterministic image/context fixture.
const calls = [];
const image = { naturalWidth: 1920, naturalHeight: 1080 };
const ctx = { drawImage: (...args) => calls.push(args) };
const drawable = {
  enabled: true,
  shotMap: { S01: 'scene-a' },
  images: { 'scene-a': image },
};
assert.equal(drawStoryPlate(ctx, drawable, 'S01', 1080, 1920, 0), true);
assert.equal(calls.length, 1, 'a mapped scene plate must draw exactly once');
assert.equal(calls[0][0], image);
assert.equal(calls[0].length, 9, 'drawImage must use the source and destination rectangle overload');
assert.deepEqual(calls[0].slice(5), [0, 0, 1080, 1920]);
assert.equal(drawStoryPlate(ctx, drawable, 'missing-shot', 1080, 1920, 0.5), false);
assert.equal(drawStoryPlate(ctx, { ...drawable, enabled: false }, 'S01', 1080, 1920), false);

console.log(`Validated ${shots.shots.length} story-plate shots against the real Tall Tale script.`);
