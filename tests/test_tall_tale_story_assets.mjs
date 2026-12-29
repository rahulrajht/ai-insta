import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const rendererSource = await readFile(
  new URL('../styles/tall-tale/example/src/story-assets.js', import.meta.url), 'utf8'
);
const rendererModule = await import(
  `data:text/javascript;base64,${Buffer.from(rendererSource).toString('base64')}`
);
const { buildStoryPlateShots } = rendererModule;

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

console.log(`Validated ${shots.shots.length} story-plate shots against the real Tall Tale script.`);
