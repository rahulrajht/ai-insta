#!/usr/bin/env node
// Validate the PNG layer contract for the Hybrid Storybook character rig.
// Usage: node tools/validate-character-assets.mjs [path/to/rig.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifestPath=path.resolve(process.argv[2]||'assets/characters/raja-sher-singh/rig.json');
const errors=[],warnings=[];
const fail=m=>errors.push(m);
if(!fs.existsSync(manifestPath)){console.error('Missing rig manifest:',manifestPath);process.exit(2)}
let manifest;
try{manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))}catch(e){console.error('Invalid JSON:',e.message);process.exit(2)}
if(manifest.version!==1)fail('manifest version must be 1');
const cw=manifest.canvas?.width,ch=manifest.canvas?.height;
if(!Number.isInteger(cw)||!Number.isInteger(ch)||cw<1||ch<1)fail('canvas width/height must be positive integers');
if(!Array.isArray(manifest.parts)||!manifest.parts.length)fail('manifest parts must be a non-empty array');
const ids=new Set();let found=0;
for(const p of manifest.parts||[]){
 if(!p.id||ids.has(p.id))fail('part ids must be unique and non-empty');ids.add(p.id);
 if(!p.src){fail('part '+(p.id||'?')+' has no src');continue}
 const file=path.resolve(path.dirname(manifestPath),p.src);
 if(!file.startsWith(path.resolve(path.dirname(manifestPath))+path.sep)){fail('part path escapes character asset folder: '+p.src);continue}
 if(!fs.existsSync(file)){warnings.push('missing '+p.src);continue}
 found++;
 const b=fs.readFileSync(file);
 if(b.length<26||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'){fail(p.src+' is not a valid PNG');continue}
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),colorType=b[25];
 if(w!==cw||h!==ch)fail(p.src+' dimensions '+w+'x'+h+' do not match '+cw+'x'+ch);
 if(colorType!==6&&colorType!==4)fail(p.src+' must use PNG alpha (RGBA or grayscale+alpha); PNG color type='+colorType);
 if(!Array.isArray(p.pivot)||p.pivot.length!==2||!p.pivot.every(Number.isFinite))fail(p.id+' pivot must be [x,y]');
}
if(!found)warnings.push('No PNG layers found: renderer will show the artwork-required slate.');
for(const w of warnings)console.warn('WARN:',w);
for(const e of errors)console.error('FAIL:',e);
if(errors.length){console.error('Character asset validation FAILED');process.exit(1)}
if(warnings.length)console.log('Manifest structure OK; artwork incomplete.');
else console.log('Character asset validation OK:',found,'layers at',cw+'x'+ch);
