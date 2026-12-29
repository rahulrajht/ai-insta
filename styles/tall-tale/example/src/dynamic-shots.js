// Story-driven native 3D shot builder. No narration-word anchors or story-specific cast.
import * as THREE from 'three';
import { T } from './core/timing.js';
import { Toon } from './core/toon.js';
import { meadow, mainStreet, interior } from './core/world.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(v)=>{v=clamp(v);return v*v*(3-2*v)};
const hash=(s)=>[...String(s)].reduce((a,c)=>((a*33)^c.charCodeAt(0))>>>0,5381);
const palette=['#58A6C8','#D97757','#8A70B5','#D4A83E','#4F9A70','#C66C91'];
const moodFor=(s)=>/ डर|डराव|खतरा|भूत|रात|अंधेर| डरावना|horror|scary|ghost|dark/i.test(s)?'worried':/खुश|हँस|जीत|मिला|प्यार|happy|smile|won/i.test(s)?'happy':/गुस्सा|लड़|क्रोध|angry|fight/i.test(s)?'angry':'neutral';
const settingFor=(s)=>/घर|कमर|दफ्तर|स्कूल|रसोई|अस्पताल|दुकान के अंदर|room|house|office|school|kitchen|hospital|inside/i.test(s)?'interior':/जंगल|पेड़|खेत|गाँव|पहाड़|नदी|समुद्र|forest|village|field|mountain|river|sea/i.test(s)?'nature':/सड़क|शहर|बाजार|स्टेशन|रेल|बस अड्डा|road|city|market|station|railway|train|bus stop/i.test(s)?'town':'open';
export function buildShots(E){
  const S=[], CUES=[];
  // Build reusable, genuinely different 3D sets; select one per narration beat.
  const worlds={
    open:meadow(E,{fenceOn:false,flowers:true,treesOn:true}),
    nature:meadow(E,{sunset:true,fenceOn:false,flowers:true,treesOn:true}),
    town:mainStreet(E,{len:90,people:true,cars:true,dusk:false}),
    nightTown:mainStreet(E,{len:90,people:true,cars:false,dusk:true}),
    interior:interior(E,{wall:'#9E2E3A',motif:'#C65A58',floor:'#A8693E',signText:'',counterOn:true}),
    warmInterior:interior(E,{wall:'#557B76',motif:'#78A69A',floor:'#6B4935',signText:'',counterOn:true})
  };
  const scene=worlds.open.scene;
  const looks=[0,1,2].map(i=>({body:palette[i],head:'#F7D8B8',hairCol:['#49352B','#33251F','#6B4935'][i],pattern:i===1?'stripes':'plain',hat:i===0?'none':i===1?'cap':'bun',hatCol:'#3D477A',neck:'collar',neckCol:'#F1C45B'}));
  const cast=looks.map((look,i)=>new Toon(look,{height:i===0?1.55:1.75}));
  const actorsByWorld=Object.fromEntries(Object.entries(worlds).map(([key,w])=>[key,cast.map((p,i)=>{const actor=p.group.clone(true);actor.userData.storyActor=true;actor.position.set((i-1)*1.55,0,0);w.scene.add(actor);return actor;})]));
  const propMat=new THREE.MeshStandardMaterial({color:'#E2B34C',roughness:.55,metalness:.12});
  const prop=new THREE.Group();
  const parcel=new THREE.Mesh(new THREE.BoxGeometry(.65,.5,.55),propMat);parcel.castShadow=true;prop.add(parcel);
  const ribbon=new THREE.Mesh(new THREE.BoxGeometry(.68,.08,.57),new THREE.MeshStandardMaterial({color:'#C94D45'}));ribbon.position.y=.05;prop.add(ribbon);
  prop.position.set(1.7,.3,-.5);
  const propsByWorld=Object.fromEntries(Object.entries(worlds).map(([key,w])=>{const item=prop.clone(true);w.scene.add(item);return [key,item];}));
  const cam=new THREE.PerspectiveCamera(38,1080/1920,.1,500);
  const lines=(T.lines||[]).filter(x=>Number.isFinite(+x.start)&&Number.isFinite(+x.end)&&+x.end>+x.start);
  if(!lines.length)throw new Error('Dynamic renderer: narration has no valid timed lines.');
  const cuesFor=(at,d,i)=>{CUES.push({t:Math.max(0,at+.08),type:'whoosh',gain:.28});CUES.push({t:Math.max(0,at+.22),type:i%3===0?'birds':i%3===1?'roomtone':'wind',dur:Math.max(.3,d-.2),gain:.22});};
  lines.forEach((line,i)=>{
    const at=Math.max(0,+line.start),end=Math.min(T.dur,+line.end),duration=Math.max(.15,end-at);
    const text=String(line.text||''); const mood=moodFor(text), setting=settingFor(text), seed=hash(text+i);
    const active=cast[i%cast.length], other=cast[(i+1)%cast.length];
    const worldKey=setting==='interior'?(i%2?'warmInterior':'interior'):setting==='town'?(night?'nightTown':'town'):setting==='nature'?'nature':'open';
    const activeWorld=worlds[worldKey];
    const from=new THREE.Vector3(Math.sin(i*.7)*4,3.0,8.5+Math.cos(i*.4)*1.5);
    const to=new THREE.Vector3(Math.sin(i*.7+1)*2.8,2.15,6.2);
    const target=new THREE.Vector3((i%3-1)*.8,1.35,0);
    S.push({id:'D'+String(i+1).padStart(3,'0'),at,note:'Dynamic native 3D scene: '+text.slice(0,90),draw(lt,d,t,blit){
      const k=smooth(lt/Math.max(.1,d));
      // Each timed narration line gets a distinct camera move, pose, and stage treatment.
      cam.position.copy(from).lerp(to,k);cam.lookAt(target.x,target.y,target.z);
      const night=/रात|अंधेर|night|dark/i.test(text);
      if(activeWorld.sun?.key) activeWorld.sun.key.intensity=night?.55:1.25;
      const activeScene=activeWorld.scene;
      activeScene.background=new THREE.Color(night?'#18233E':setting==='interior'?'#D8B58C':setting==='nature'?'#A8D5E8':'#8CC8E8');
      const activeCast=actorsByWorld[worldKey];
      activeCast.forEach((actor,j)=>{
        const focus=j===i%cast.length;
        const phase=t*7+j*2.2;
        const p=cast[j];
        actor.visible=focus||j===(i+1)%cast.length;
        actor.position.x=(j-1)*1.55+(focus?Math.sin(k*Math.PI)*.65:0);
        actor.position.z=focus?0:-.35;
        actor.position.y=focus?Math.abs(Math.sin(t*5))*.12:0;
        actor.rotation.y=focus?Math.sin(k*Math.PI)*.18:0;
        p.set({mood:focus?mood:'neutral',talk:focus?.55+.45*Math.abs(Math.sin(t*10)):0,blink:(Math.sin(t*2.7+j*4)> .985)?1:0,legs:focus&&duration>1.2?'walk':'stand',phase,armL:focus?[25+Math.sin(t*4)*18,-18]:[8,4],armR:focus?[35+Math.cos(t*3)*20,12]:[8,4],bob:focus?Math.sin(t*5)*5:0,lean:focus?Math.sin(k*Math.PI)*4:0});
        const pivot=actor.children[0]; if(pivot) pivot.rotation.y=Math.atan2(cam.position.x-actor.position.x,cam.position.z-actor.position.z)-actor.rotation.y;
        const bob=focus?Math.sin(t*5)*.08:0; if(pivot)pivot.position.y=bob;
      });
      });
      const sceneProp=propsByWorld[worldKey];
      sceneProp.visible=/पत्र|चिट्ठी|डाक|पार्सल|खत|box|letter|mail|parcel|किताब|book|ticket|टिकट|पैसा|cash|सूटकेस|suitcase/i.test(text);
      sceneProp.position.y=.3+Math.abs(Math.sin(t*4))*.12;sceneProp.rotation.y=t*.35;
      E.render(activeScene,cam,{bloom:night?.22:.16,aperture:.0012,maxblur:.008,focus:cam.position.distanceTo(target)});
      blit();
    }});
    cuesFor(at,duration,i);
  });
  // Add a few timed accents so cue generation remains useful even for short narration.
  for(let i=0;i<Math.min(12,lines.length);i++){const at=+lines[i].start;CUES.push({t:Math.max(0,at+.4),type:'pop',gain:.18});}
  return {shots:S,cues:CUES};
}
