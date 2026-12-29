// Layered transparent-PNG character rig. Art is authored/generated separately; this module only animates it.
// Each part is a transparent PNG canvas with a shared full-character coordinate space.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const ACTIONS={
 idle:{bodyBob:2,headTilt:0,armSwing:0,blink:true},
 talk:{bodyBob:3,headTilt:1.5,armSwing:8,blink:true},
 walk:{bodyBob:5,headTilt:0,armSwing:22,blink:true},
 surprised:{bodyBob:2,headTilt:-5,armSwing:-18,blink:true},
 wave:{bodyBob:2,headTilt:2,armSwing:32,blink:true}
};
export async function loadCharacterRig(url='assets/characters/raja-sher-singh/rig.json'){
 const manifestUrl=new URL(url,document.baseURI);
 const response=await fetch(manifestUrl,{cache:'no-store'});
 if(!response.ok) throw new Error(`Character rig manifest missing: ${url} (${response.status})`);
 const manifest=await response.json();
 const manifestErrors=validateRigManifest(manifest);
 if(manifestErrors.length) throw new Error('Invalid character rig manifest: '+manifestErrors.join('; '));
 const parts=await Promise.all(manifest.parts.map(async part=>{
  const image=new Image(); image.src=new URL(part.src,manifestUrl).href;
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error(`Could not load character layer: ${part.src}`))});
  return {...part,image};
 }));
 return {manifest,parts};
}
export function drawCharacterRig(ctx,rig,{x,y,scale=1,time=0,action='idle'}={}){
 const cfg={...ACTIONS.idle,...(ACTIONS[action]||{})};
 const t=time, blink=cfg.blink&&((Math.sin(t*1.7)>0.985)||(action==='talk'&&Math.sin(t*3.1)>0.97));
 const mouthPhase=Math.floor(t*7)%2===0?'talk-a':'talk-b';
 const motion={
  torso:{x:0,y:Math.sin(t*4)*cfg.bodyBob,rotation:0},
  head:{x:Math.sin(t*1.2)*2,y:Math.sin(t*4)*cfg.bodyBob*.25,rotation:Math.sin(t*1.1)*.025+cfg.headTilt*Math.PI/180},
  leftArm:{x:0,y:0,rotation:Math.sin(t*4)*cfg.armSwing*Math.PI/180},
  rightArm:{x:0,y:0,rotation:-Math.sin(t*4)*cfg.armSwing*Math.PI/180},
  leftLeg:{x:0,y:Math.max(0,Math.sin(t*7))*4,rotation:action==='walk'?Math.sin(t*7)*.22:0},
  rightLeg:{x:0,y:Math.max(0,-Math.sin(t*7))*4,rotation:action==='walk'?-Math.sin(t*7)*.22:0}
 };
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 const canvas=rig.manifest.canvas||{width:1024,height:1536};
 const anchor=rig.manifest.anchor||[canvas.width/2,canvas.height];
 ctx.translate(-anchor[0],-anchor[1]);
 for(const part of [...rig.parts].sort((a,b)=>(a.z||0)-(b.z||0))){
  const m=motion[part.group]||{x:0,y:0,rotation:0};
  let rot=m.rotation+(part.rotation||0);
  if(part.group==='head'&&blink&&part.id==='eyes-closed') rot+=0;
  ctx.save();ctx.translate((part.position?.[0]||0)+m.x,(part.position?.[1]||0)+m.y);
  if(part.group==='head'||part.group?.includes('Arm')||part.group?.includes('Leg')) ctx.translate(part.pivot[0],part.pivot[1]);
  ctx.rotate(rot);ctx.translate(-part.pivot[0],-part.pivot[1]);
  const state=part.visibleWhen;
  const show=state==='blink'?blink:state==='not-blink'?!blink:state==='not-talk'?! (action==='talk'):state==='talk-a'?action==='talk'&&mouthPhase==='talk-a':state==='talk-b'?action==='talk'&&mouthPhase==='talk-b':state==='talk'?action==='talk':true;
  if(show)ctx.drawImage(part.image,0,0);
  ctx.restore();
 }
 ctx.restore();
}
export function validateRigManifest(manifest){
 const errors=[];
 if(manifest?.version!==1)errors.push('version must be 1');
 const cw=manifest?.canvas?.width,ch=manifest?.canvas?.height;
 if(!Number.isInteger(cw)||!Number.isInteger(ch)||cw<1||ch<1)errors.push('canvas width and height must be positive integers');
 if(!Array.isArray(manifest?.parts)||!manifest.parts.length)errors.push('parts must be a non-empty array');
 const ids=new Set();
 for(const p of manifest?.parts||[]){
  if(!p.id||ids.has(p.id))errors.push('part ids must be present and unique');
  ids.add(p.id);
  if(!p.src)errors.push(`part ${p.id||'?'} is missing src`);
  if(!Array.isArray(p.pivot)||p.pivot.length!==2||!p.pivot.every(Number.isFinite))errors.push(`part ${p.id||'?'} needs a two-number pivot`);
  else if(Number.isInteger(cw)&&Number.isInteger(ch)&&(p.pivot[0]<0||p.pivot[1]<0||p.pivot[0]>cw||p.pivot[1]>ch))errors.push(`part ${p.id||'?'} pivot is outside the canvas`);
  if(p.position!==undefined&&(!Array.isArray(p.position)||p.position.length!==2||!p.position.every(Number.isFinite)))errors.push(`part ${p.id||'?'} position must be [x,y]`);
  if(p.z!==undefined&&!Number.isFinite(p.z))errors.push(`part ${p.id||'?'} z must be a finite number`);
  if(p.visibleWhen!==undefined&&!['blink','not-blink','not-talk','talk','talk-a','talk-b'].includes(p.visibleWhen))errors.push(`part ${p.id||'?'} has an unsupported visibleWhen state`);
 }
 return errors;
}
