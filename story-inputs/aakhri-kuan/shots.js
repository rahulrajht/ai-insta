// Aakhri Kuan: original Tall Tale 3D shot sequence for the Hindi mystery story.
import * as THREE from 'three';
import { clamp, lerp, eio, eo, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import * as WD from './core/world.js';
import { Toon } from './core/toon.js';

const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
const mix = (a,b,k) => a.clone().lerp(b,k);
const blink = (t,o=0) => ((t+o)%3.1)<0.12 ? 1 : 0;
const talk = t => 0.2 + 0.8*Math.abs(Math.sin(t*12));

function makeWell(scene) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color:'#77736C', roughness:0.95 });
  const dark = new THREE.MeshStandardMaterial({ color:'#101C2B', roughness:0.22, metalness:0.15, emissive:'#12334A', emissiveIntensity:0.45 });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.12,0.88,24,1,true), stone);
  wall.position.y=0.52; wall.castShadow=true; wall.receiveShadow=true; group.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02,0.14,10,28), stone);
  rim.rotation.x=Math.PI/2; rim.position.y=1.0; rim.castShadow=true; group.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.91,32), dark);
  water.rotation.x=-Math.PI/2; water.position.y=0.82; group.add(water);
  for(let i=0;i<18;i++){
    const a=i*Math.PI*2/18, b=new THREE.Mesh(new THREE.DodecahedronGeometry(0.19,0),stone);
    b.position.set(Math.cos(a)*1.04,0.95,Math.sin(a)*1.04); b.scale.set(1.25,0.72,0.8); b.rotation.y=a; b.castShadow=true; group.add(b);
  }
  group.position.set(0,0,-7); scene.add(group);
  const glow = new THREE.PointLight('#64C8FF',0,8,2); glow.position.set(0,1.2,-7); scene.add(glow);
  return { group, water, glow };
}
function makeHand(scene){
  const g=new THREE.Group(), skin=new THREE.MeshStandardMaterial({color:'#A9B8C5',roughness:0.7,emissive:'#35566C',emissiveIntensity:0.18});
  const palm=new THREE.Mesh(new THREE.SphereGeometry(0.22,14,10),skin); palm.scale.set(1.0,1.25,0.48); g.add(palm);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.055,0.42,8),skin);f.position.set(-0.15+i*0.1,0.29,0);f.rotation.z=(i-1.5)*-0.12;g.add(f);}
  const thumb=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.06,0.3,8),skin);thumb.position.set(-0.25,0.03,0.02);thumb.rotation.z=-0.8;g.add(thumb);
  g.position.set(0,0.65,-6.0);g.rotation.x=-0.35;g.visible=false;scene.add(g);return g;
}
export function buildShots(E){
  const S=[],CUES=[],add=o=>(S.push(o),o),cue=(t,type,o={})=>CUES.push({t:+t.toFixed(3),type,...o});
  const cut=i=>i===0?0:L(i)-0.06, cam=camera(42);
  const MD=WD.meadow(E,{sunset:true,fenceOn:true});
  MD.sun.key.position.set(-7,10,5);MD.sun.key.target.position.set(0,0,-7);
  const trees=[];
  for(const [x,z,s] of [[-8,-8,1.5],[7,-10,1.8],[-6,-17,2],[9,-20,2.2],[4,2,1.3],[-10,3,1.4]]){
    const tr=WD.tree(s,'#315B3C');tr.position.set(x,0,z);MD.scene.add(tr);trees.push(tr);
  }
  const house=WD.house ? WD.house() : null;
  if(house){house.position.set(-7,0,-14);MD.scene.add(house);}
  const well=makeWell(MD.scene),hand=makeHand(MD.scene);
  const LOOK={
    aarav:{body:'#E5A34A',hat:'none',neck:'collar',neckCol:'#F2E6CF',kid:true,extra:['freckles'],pattern:'plain'},
    dada:{body:'#91A6A0',hat:'cap',hatCol:'#6C756E',neck:'scarf',neckCol:'#D5C4A1',extra:['mustache'],pattern:'vest',patCol:'#52635B'}
  };
  const boy=new Toon(LOOK.aarav,{height:1.42}),dada=new Toon(LOOK.dada,{height:1.65});
  MD.scene.add(boy.group,dada.group);dada.group.visible=false;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(0.22,18,14),new THREE.MeshStandardMaterial({color:'#D83C32',roughness:0.45}));
  ball.position.set(-3.4,0.22,-4.0);ball.castShadow=true;MD.scene.add(ball);
  const shoot=(from,to,lookFrom,lookTo,k,focus=5)=>{
    cam.position.copy(mix(from,to,k));cam.lookAt(mix(lookFrom,lookTo,k));boy.face(cam);dada.face(cam);
    E.render(MD.scene,cam,{bloom:0.28,aperture:0.0012,maxblur:0.008,focus});
  };
  const placeBoy=(x,z,t,state={})=>{boy.at(x,0,z);boy.set({mood:'neutral',blink:blink(t),...state});};
  // 1. Establishing village at dusk.
  {const st=cut(0);add({id:'S01',at:st,note:'Dusk village, Aarav walks along the dusty path',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(lerp(-5,-3.1,k),-3.6,t,{legs:'walk',phase:t*7,mood:'happy',look:[0.2,0]});
    shoot(V3(-1,5,5),V3(-2,2.2,1),V3(0,1,-9),V3(-1,1,-7),k,7);blit();
  }});cue(st,'whoosh');}
  // 2. The old well and village warning.
  {const st=cut(1);add({id:'S02',at:st,note:'Camera reveals the ancient stone well beneath the trees',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.8,-4.0,t,{mood:'curious',look:[0.4,0]});
    shoot(V3(-4,3,0),V3(-1.9,2.1,-3.2),V3(0,1,-7),V3(0,1,-7),k,6);blit();
  }});cue(st,'slide',{dur:1.1,gain:0.45});}
  // 3. The whisper in the dark.
  {const st=cut(2);add({id:'S03',at:st,note:'Aarav hears a whisper; the well glows faintly',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.0,-4.7,t,{mood:'worried',look:[0.7,0],armR:[35,-30]});
    well.glow.intensity=1.0+0.7*Math.sin(t*4);well.water.material.emissiveIntensity=0.55+0.2*Math.sin(t*3);
    shoot(V3(-2.4,2.3,-1.5),V3(-1.3,1.8,-3.1),V3(0,1,-7),V3(0,1,-7),k,3.5);blit();
  }});cue(st+0.35,'pop',{gain:0.55});}
  // 4. The ball rolls toward the well.
  {const st=cut(3);add({id:'S04',at:st,note:'Red ball rolls across the path and stops at the well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));ball.position.set(lerp(-3.4,-0.55,k),0.22,-4.0);ball.rotation.x=t*4;
    placeBoy(-3.0,-4.3,t,{mood:'shock',look:[0.8,0],armL:[45,-20]});
    shoot(V3(-4,1.7,-1.8),V3(-1.8,1.5,-2.8),V3(-0.8,0.8,-6),V3(-0.2,0.8,-7),k,3);blit();
  }});cue(st,'plop',{gain:0.65});}
  // 5. Aarav leans over the rim.
  {const st=cut(4);add({id:'S05',at:st,note:'Aarav leans over the stone rim and peers into the water',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.35,-5.25,t,{mood:'curious',lean:-0.25,armR:[75,-30],look:[0,-0.7]});
    shoot(V3(-2.8,2.2,-3.0),V3(-1.8,1.65,-4.4),V3(0,0.9,-7),V3(0,0.8,-7),k,2.2);blit();
  }});cue(st,'whoosh');}
  // 6. The well speaks.
  {const st=cut(5);add({id:'S06',at:st,note:'Aarav recoils as the water glows and ripples',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.65,-4.9,t,{mood:'shock',lean:0.12,armL:[95,-20],armR:[80,20]});
    well.glow.intensity=2.4+Math.sin(t*8)*0.7;well.water.material.emissiveIntensity=0.9;
    shoot(V3(-1.7,1.9,-3.1),V3(-2.6,2.1,-2.0),V3(0,1,-7),V3(0,1,-7),k,2.5);blit();
  }});cue(st,'thud',{gain:0.7});cue(st+0.4,'slide',{dur:0.8,gain:0.5});}
  // 7. Grandfather's memory appears in the water.
  {const st=cut(7);add({id:'S07',at:st,note:'The grandfather appears as a blue-lit memory behind the well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.8,-4.7,t,{mood:'worried',look:[0.2,0]});
    dada.group.visible=true;dada.at(0.1,0,-8.9);dada.tint('#8CCDE8');dada.set({mood:'sad',blink:blink(t,1),armL:[15,5],armR:[15,5]});
    well.glow.intensity=2.0;well.water.material.emissiveIntensity=0.8;
    shoot(V3(-3,2.4,-2.8),V3(-1.4,2.0,-3.6),V3(0,1,-7),V3(0,1,-7),k,3);blit();
  }});cue(st,'pop',{gain:0.55});}
  // 8. Warning: danger is coming.
  {const st=cut(9);add({id:'S08',at:st,note:'Aarav sees a vision of the village under a stormy shadow',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.8,-4.8,t,{mood:'worried',armR:[65,-20],look:[-0.5,0]});
    dada.group.visible=false;well.glow.intensity=2.8;well.water.material.emissiveIntensity=1.0;
    MD.scene.fog=new THREE.Fog('#24334B',8,28);
    shoot(V3(1,4,1),V3(-2,2.2,-2),V3(0,1,-7),V3(-2,1,-9),k,5);blit();
  }});cue(st,'slide',{dur:1.3,gain:0.5});}
  // 9. The shadow in the water.
  {const st=cut(10);add({id:'S09',at:st,note:'A dark silhouette moves in the glowing water',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.5,-4.8,t,{mood:'shock',look:[0,-0.8],armL:[90,-10]});
    well.glow.intensity=3.2;well.water.material.emissiveIntensity=1.25;
    shoot(V3(-1.8,2.0,-3.3),V3(-0.6,1.55,-4.5),V3(0,0.8,-7),V3(0,0.8,-7),k,1.9);blit();
  }});cue(st,'thud',{gain:0.65});}
  // 10. A hand rises out of the well: cliffhanger.
  {const st=cut(11);add({id:'S10',at:st,note:'A pale hand slowly emerges from the well toward Aarav',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.65,-4.7,t,{mood:'shock',lean:0.2,armL:[120,-15],armR:[90,20]});
    hand.visible=true;hand.position.y=lerp(0.62,1.9,k);hand.position.x=lerp(0.1,-0.7,k);hand.rotation.z=lerp(0,-0.35,k);
    well.glow.intensity=3.4;well.water.material.emissiveIntensity=1.35;
    shoot(V3(-2.3,2.0,-2.6),V3(-1.0,1.75,-3.8),V3(0,1,-7),V3(-0.6,1.1,-7),k,2.2);blit();
  }});cue(st,'whoosh',{gain:0.8});cue(st+Math.max(0.2,L(11)-st-0.25),'slam',{gain:0.9});}
  return {shots:S,cues:CUES};
}