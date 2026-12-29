// Story-driven native 3D shot builder. No narration-word anchors or story-specific cast.
import * as THREE from 'three';
import { T } from './core/timing.js';
import { Toon } from './core/toon.js';
import { meadow } from './core/world.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(v)=>{v=clamp(v);return v*v*(3-2*v)};
const hash=(s)=>[...String(s)].reduce((a,c)=>((a*33)^c.charCodeAt(0))>>>0,5381);
const palette=['#58A6C8','#D97757','#8A70B5','#D4A83E','#4F9A70','#C66C91'];
const moodFor=(s)=>/ डर|डराव|खतरा|भूत|रात|अंधेर| डरावना|horror|scary|ghost|dark/i.test(s)?'worried':/खुश|हँस|जीत|मिला|प्यार|happy|smile|won/i.test(s)?'happy':/गुस्सा|लड़|क्रोध|angry|fight/i.test(s)?'angry':'neutral';
const settingFor=(s)=>/घर|कमर|दफ्तर|स्कूल|घर|room|house|office|school/i.test(s)?'interior':/जंगल|पेड़|खेत|गाँव|पहाड़|forest|village|field|mountain/i.test(s)?'nature':/सड़क|शहर|बाजार|स्टेशन|road|city|market|station/i.test(s)?'town':'open';
export function buildShots(E){
  const S=[], CUES=[];
  const world=meadow(E,{fenceOn:true});
  const scene=world.scene;
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(18,22,0.22,48),new THREE.MeshStandardMaterial({color:'#78A94F',roughness:1}));
  floor.position.set(0,-0.12,0); floor.receiveShadow=true; scene.add(floor);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#79A94E',roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-0.25;scene.add(ground);
  const looks=[0,1,2].map(i=>({body:palette[i],head:'#F7D8B8',hairCol:['#49352B','#33251F','#6B4935'][i],pattern:i===1?'stripes':'plain',hat:i===0?'none':i===1?'cap':'bun',hatCol:'#3D477A',neck:'collar',neckCol:'#F1C45B'}));
  const cast=looks.map((look,i)=>new Toon(look,{height:i===0?1.55:1.75}));
  cast.forEach((p,i)=>{p.group.position.set((i-1)*1.55,0,0);scene.add(p.group)});
  const propMat=new THREE.MeshStandardMaterial({color:'#E2B34C',roughness:.55,metalness:.12});
  const prop=new THREE.Group();
  const parcel=new THREE.Mesh(new THREE.BoxGeometry(.65,.5,.55),propMat);parcel.castShadow=true;prop.add(parcel);
  const ribbon=new THREE.Mesh(new THREE.BoxGeometry(.68,.08,.57),new THREE.MeshStandardMaterial({color:'#C94D45'}));ribbon.position.y=.05;prop.add(ribbon);
  prop.position.set(1.7,.3,-.5);scene.add(prop);
  const cam=new THREE.PerspectiveCamera(38,1080/1920,.1,500);
  const lines=(T.lines||[]).filter(x=>Number.isFinite(+x.start)&&Number.isFinite(+x.end)&&+x.end>+x.start);
  if(!lines.length)throw new Error('Dynamic renderer: narration has no valid timed lines.');
  const cuesFor=(at,d,i)=>{CUES.push({t:Math.max(0,at+.08),type:'whoosh',gain:.28});CUES.push({t:Math.max(0,at+.22),type:i%3===0?'birds':i%3===1?'roomtone':'wind',dur:Math.max(.3,d-.2),gain:.22});};
  lines.forEach((line,i)=>{
    const at=Math.max(0,+line.start),end=Math.min(T.dur,+line.end),duration=Math.max(.15,end-at);
    const text=String(line.text||''); const mood=moodFor(text), setting=settingFor(text), seed=hash(text+i);
    const active=cast[i%cast.length], other=cast[(i+1)%cast.length];
    const from=new THREE.Vector3(Math.sin(i*.7)*4,3.0,8.5+Math.cos(i*.4)*1.5);
    const to=new THREE.Vector3(Math.sin(i*.7+1)*2.8,2.15,6.2);
    const target=new THREE.Vector3((i%3-1)*.8,1.35,0);
    S.push({id:'D'+String(i+1).padStart(3,'0'),at,note:'Dynamic native 3D scene: '+text.slice(0,90),draw(lt,d,t,blit){
      const k=smooth(lt/Math.max(.1,d));
      // Each timed narration line gets a distinct camera move, pose, and stage treatment.
      cam.position.copy(from).lerp(to,k);cam.lookAt(target.x,target.y,target.z);
      const night=/रात|अंधेर|night|dark/i.test(text);
      world.sun.key.intensity=night?.45:1.25;
      scene.background=new THREE.Color(night?'#18233E':setting==='interior'?'#D8B58C':setting==='nature'?'#A8D5E8':'#8CC8E8');
      cast.forEach((p,j)=>{
        const focus=j===i%cast.length;
        const phase=t*7+j*2.2;
        p.group.visible=focus||j===(i+1)%cast.length;
        p.group.position.x=(j-1)*1.55+(focus?Math.sin(k*Math.PI)*.45:0);
        p.group.position.z=focus?0:-.35;
        p.set({mood:focus?mood:'neutral',talk:focus?.55+.45*Math.abs(Math.sin(t*10)):0,blink:(Math.sin(t*2.7+j*4)> .985)?1:0,legs:focus&&duration>1.2?'walk':'stand',phase,armL:focus?[25+Math.sin(t*4)*18,-18]:[8,4],armR:focus?[35+Math.cos(t*3)*20,12]:[8,4],bob:focus?Math.sin(t*5)*5:0,lean:focus?Math.sin(k*Math.PI)*4:0});
        p.face(cam);
      });
      prop.visible=/पत्र|चिट्ठी|डाक|पार्सल|खत|box|letter|mail|parcel/i.test(text);
      prop.position.y=.3+Math.abs(Math.sin(t*4))*.12;prop.rotation.y=t*.35;
      E.render(scene,cam,{bloom:night?.22:.16,aperture:.0012,maxblur:.008,focus:cam.position.distanceTo(target)});
      blit();
    }});
    cuesFor(at,duration,i);
  });
  // Add a few timed accents so cue generation remains useful even for short narration.
  for(let i=0;i<Math.min(12,lines.length);i++){const at=+lines[i].start;CUES.push({t:Math.max(0,at+.4),type:'pop',gain:.18});}
  return {shots:S,cues:CUES};
}
