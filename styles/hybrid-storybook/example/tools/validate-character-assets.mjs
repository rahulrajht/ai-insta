#!/usr/bin/env node
// Validate the PNG layer contract for the Hybrid Storybook character rig.
// Usage: node tools/validate-character-assets.mjs [path/to/rig.json] [--strict]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const strict=process.argv.includes('--strict');
const arg=process.argv.slice(2).find(v=>v!== '--strict');
const manifestPath=path.resolve(arg||'assets/characters/raja-sher-singh/rig.json');
const errors=[],warnings=[];
const fail=m=>errors.push(m);
if(!fs.existsSync(manifestPath)){console.error('Missing rig manifest:',manifestPath);process.exit(2)}
let manifest;
try{manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))}catch(e){console.error('Invalid JSON:',e.message);process.exit(2)}
if(manifest.version!==1)fail('manifest version must be 1');
const cw=manifest.canvas?.width,ch=manifest.canvas?.height;
if(!Number.isInteger(cw)||!Number.isInteger(ch)||cw<1||ch<1)fail('canvas width/height must be positive integers');
if(!Array.isArray(manifest.parts)||!manifest.parts.length)fail('manifest parts must be a non-empty array');
const required=['left-leg','right-leg','body','left-arm','right-arm','head','eyes-open','eyes-closed','mouth-neutral','mouth-talk-1','mouth-talk-2'];
const ids=new Set();let found=0;
const base=path.resolve(path.dirname(manifestPath));
for(const p of manifest.parts||[]){
 if(!p.id||ids.has(p.id))fail('part ids must be unique and non-empty');ids.add(p.id);
 if(!p.src){fail('part '+(p.id||'?')+' has no src');continue}
 if(!Array.isArray(p.pivot)||p.pivot.length!==2||!p.pivot.every(Number.isFinite))fail((p.id||'?')+' pivot must be [x,y]');
 else if(Number.isInteger(cw)&&Number.isInteger(ch)&&(p.pivot[0]<0||p.pivot[1]<0||p.pivot[0]>cw||p.pivot[1]>ch))fail((p.id||'?')+' pivot must stay inside the character canvas');
 if(p.position!==undefined&&(!Array.isArray(p.position)||p.position.length!==2||!p.position.every(Number.isFinite)))fail((p.id||'?')+' position must be [x,y]');
 if(p.z!==undefined&&!Number.isFinite(p.z))fail((p.id||'?')+' z must be a finite number');
 if(p.visibleWhen!==undefined&&!['blink','not-blink','not-talk','talk','talk-a','talk-b'].includes(p.visibleWhen))fail((p.id||'?')+' has unsupported visibleWhen state: '+p.visibleWhen);
 const file=path.resolve(base,p.src);
 if(!file.startsWith(base+path.sep)){fail('part path escapes character asset folder: '+p.src);continue}
 if(!fs.existsSync(file)){if(strict)fail('missing '+p.src);else warnings.push('missing '+p.src);continue}
 found++;
 const b=fs.readFileSync(file);
 if(b.length<26||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'){fail(p.src+' is not a valid PNG');continue}
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),colorType=b[25];
 if(w!==cw||h!==ch)fail(p.src+' dimensions '+w+'x'+h+' do not match '+cw+'x'+ch);
 if(colorType!==6&&colorType!==4)fail(p.src+' must contain alpha (RGBA or grayscale+alpha); PNG color type='+colorType);
}
if(strict){
 for(const id of required)if(!ids.has(id))fail('required rig layer missing from manifest: '+id);
 const byId=new Map((manifest.parts||[]).map(p=>[p.id,p]));
 for(const [id,state] of [['eyes-open','not-blink'],['eyes-closed','blink'],['mouth-neutral','not-talk'],['mouth-talk-1','talk-a'],['mouth-talk-2','talk-b']]){
  if(byId.has(id)&&byId.get(id).visibleWhen!==state)fail(id+' must use visibleWhen: '+state);
 }
 if(found!==manifest.parts.length)fail('all declared PNG layers must exist before production validation can pass');
}
if(!found)warnings.push('No PNG layers found: renderer will show the artwork-required slate.');
for(const w of warnings)console.warn('WARN:',w);
for(const e of errors)console.error('FAIL:',e);
if(errors.length){console.error(strict?'Production artwork validation FAILED':'Character asset validation FAILED');process.exit(1)}
if(strict)console.log('PRODUCTION ARTWORK GATE PASSED:',found,'transparent PNG layers at',cw+'x'+ch);
else if(warnings.length)console.log('Smoke manifest OK; artwork incomplete (expected until artwork is added).');
else console.log('Character asset validation OK:',found,'layers at',cw+'x'+ch);
