// Aakhri Kuan: revised cinematic Tall Tale 3D sequence with corrected framing.
import * as THREE from 'three';
import { clamp, lerp, eio } from './core/lib.js';
import { L } from './core/timing.js';
import { camera } from './core/engine.js';
import * as WD from './core/world.js';
import * as PR from './core/props.js';
import { Toon } from './core/toon.js';

const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const mix=(a,b,k)=>a.clone().lerp(b,k);
const blink=(t,o=0)=>((t+o)%3.1)<0.12?1:0;

function makeWell(scene){
  const g=new THREE.Group();
  const stone=new THREE.MeshStandardMaterial({color:'#77736C',roughness:0.95});
  const waterMat=new THREE.MeshStandardMaterial({color:'#10263C',roughness:0.2,metalness:0.1,emissive:'#17415A',emissiveIntensity:0.35});
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(0.86,0.92,0.72,24,1,true),stone);
  wall.position.y=0.43;wall.castShadow=true;wall.receiveShadow=true;g.add(wall);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.86,0.11,10,28),stone);
  rim.rotation.x=Math.PI/2;rim.position.y=0.82;rim.castShadow=true;g.add(rim);
  const water=new THREE.Mesh(new THREE.CircleGeometry(0.75,32),waterMat);
  water.rotation.x=-Math.PI/2;water.position.y=0.72;g.add(water);
  for(let i=0;i<16;i++){
    const a=i*Math.PI*2/16,b=new THREE.Mesh(new THREE.DodecahedronGeometry(0.14,0),stone);
    b.position.set(Math.cos(a)*0.87,0.78,Math.sin(a)*0.87);b.scale.set(1.3,0.7,0.85);b.rotation.y=a;b.castShadow=true;g.add(b);
  }
  g.position.set(0,0,-7);scene.add(g);
  const glow=new THREE.PointLight('#64C8FF',0,7,2);glow.position.set(0,1.0,-7);scene.add(glow);
  return {group:g,water,glow};
}
function makeHand(scene){
  const g=new THREE.Group(),skin=new THREE.MeshStandardMaterial({color:'#A9B8C5',roughness:0.7,emissive:'#35566C',emissiveIntensity:0.18});
  const palm=new THREE.Mesh(new THREE.SphereGeometry(0.19,14,10),skin);palm.scale.set(1,1.2,0.48);g.add(palm);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,0.32,8),skin);f.position.set(-0.13+i*0.085,0.24,0);f.rotation.z=(i-1.5)*-0.1;g.add(f);}
  const th=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.23,8),skin);th.position.set(-0.2,0.02,0.01);th.rotation.z=-0.8;g.add(th);
  g.scale.setScalar(0.72);g.position.set(0,0.58,-6.25);g.rotation.x=-0.35;g.visible=false;scene.add(g);return g;
}
export function buildShots(E){
  const S=[],CUES=[],add=o=>(S.push(o),o),cue=(t,type,o={})=>CUES.push({t:+t.toFixed(3),type,...o});
  const cut=i=>i===0?0:L(i)-0.06,cam=camera(42);
  const MD=WD.meadow(E,{sunset:true,fenceOn:false});
  MD.sun.key.position.set(-7,11,5);MD.sun.key.target.position.set(0,0,-7);
  for(const [x,z,s] of [[-9,-8,1.4],[7,-10,1.7],[-7,-17,1.8],[9,-20,2],[4,2,1.2],[-10,3,1.3]]){
    const tr=WD.tree(s,'#315B3C');tr.position.set(x,0,z);MD.scene.add(tr);
  }
  const villageHouse=PR.house({wall:'#C99A70',roof:'#754638',door:'#355A78'});
  villageHouse.position.set(-7,0,-12);villageHouse.scale.setScalar(1.25);MD.scene.add(villageHouse);
  const lamp=WD.lamp();lamp.position.set(3,0,-4);MD.scene.add(lamp);
  const lampLight=new THREE.PointLight('#FFC77A',1.5,8,2);lampLight.position.set(3,3,-4);MD.scene.add(lampLight);
  const well=makeWell(MD.scene),hand=makeHand(MD.scene);
  const LOOK={
    aarav:{body:'#E5A34A',hat:'none',neck:'collar',neckCol:'#F2E6CF',kid:true,extra:['freckles'],pattern:'plain'},
    dada:{body:'#91A6A0',hat:'cap',hatCol:'#6C756E',neck:'scarf',neckCol:'#D5C4A1',extra:['mustache'],pattern:'vest',patCol:'#52635B'},
    villager:{body:'#6F9C77',hat:'boater',hatCol:'#C7A46A',pattern:'vest',patCol:'#455B4D'},
    villager2:{body:'#9C7EB5',hat:'bun',hatCol:'#634B4B',pattern:'apron'}
  };
  const boy=new Toon(LOOK.aarav,{height:1.42}),dada=new Toon(LOOK.dada,{height:1.65});
  const elder1=new Toon(LOOK.villager,{height:1.72}),elder2=new Toon(LOOK.villager2,{height:1.68});
  MD.scene.add(boy.group,dada.group,elder1.group,elder2.group);dada.group.visible=elder1.group.visible=elder2.group.visible=false;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(0.17,18,14),new THREE.MeshStandardMaterial({color:'#D83C32',roughness:0.45}));
  ball.position.set(-3.4,0.18,-4.0);ball.castShadow=true;MD.scene.add(ball);
  const shoot=(from,to,lookFrom,lookTo,k,focus=6)=>{
    cam.position.copy(mix(from,to,k));cam.lookAt(mix(lookFrom,lookTo,k));
    [boy,dada,elder1,elder2].forEach(p=>p.face(cam));
    E.render(MD.scene,cam,{bloom:0.24,aperture:0.0011,maxblur:0.007,focus});
  };
  const placeBoy=(x,z,t,state={})=>{boy.at(x,0,z);boy.set({mood:'neutral',blink:blink(t),...state});};
  const hideElders=()=>{elder1.group.visible=false;elder2.group.visible=false;};
  // 1. Wide village establishing shot: house, trees, lamp and Aarav on the path.
  {const st=cut(0);add({id:'S01',at:st,note:'Wide dusk village, house and Aarav walking toward the old well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(lerp(-4.4,-2.7,k),-3.8,t,{legs:'walk',phase:t*7,mood:'happy'});
    hideElders();shoot(V3(-8,6,5),V3(-5,3.8,1),V3(-1,1,-7),V3(-1,1,-7),k,9);blit();
  }});cue(st,'whoosh');}
  // 2. Villagers warn Aarav about the old well.
  {const st=cut(1);add({id:'S02',at:st,note:'Two villagers whisper beside the old well while Aarav listens',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.4,-4.7,t,{mood:'curious',look:[0.5,0]});
    elder1.group.visible=elder2.group.visible=true;elder1.at(2.2,0,-5.0);elder2.at(3.1,0,-5.4);
    elder1.set({mood:'worried',talk:0.3+0.7*Math.abs(Math.sin(t*5)),armR:[55,-20]});
    elder2.set({mood:'worried',look:[-0.5,0],armL:[45,-20]});
    shoot(V3(-6,4,1),V3(-4,3,-1),V3(0,1,-7),V3(0,1,-7),k,7);blit();
  }});cue(st,'slide',{dur:1.1,gain:0.45});}
  // 3. The well whispers; medium reaction shot keeps Aarav fully in frame.
  {const st=cut(2);add({id:'S03',at:st,note:'Aarav hears a whisper and turns toward the softly glowing well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));hideElders();placeBoy(-2.0,-4.7,t,{mood:'worried',look:[0.7,0],armR:[35,-30]});
    well.glow.intensity=0.8+0.6*Math.sin(t*4);well.water.material.emissiveIntensity=0.45+0.12*Math.sin(t*3);
    shoot(V3(-5,2.8,-0.5),V3(-4.2,2.5,-1.2),V3(-1,1,-5),V3(-1,1,-6),k,5);blit();
  }});cue(st+0.35,'pop',{gain:0.55});}
  // 4. Low tracking view of the red ball rolling to the well.
  {const st=cut(3);add({id:'S04',at:st,note:'Red ball rolls along the path and stops near the well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));ball.position.set(lerp(-3.5,-0.9,k),0.18,lerp(-3.5,-5.1,k));ball.rotation.x=t*4;
    placeBoy(-2.7,-4.2,t,{mood:'shock',look:[0.8,0],armL:[45,-20]});hideElders();
    shoot(V3(-5,1.5,-1),V3(-4,1.45,-2),V3(-1,0.5,-5),V3(-0.5,0.5,-6),k,4);blit();
  }});cue(st,'plop',{gain:0.65});}
  // 5. Aarav bends toward the rim; balanced two-subject framing.
  {const st=cut(4);add({id:'S05',at:st,note:'Aarav leans over the stone rim to peer into the water',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-1.55,-5.0,t,{mood:'curious',lean:-0.22,armR:[75,-30],look:[0,-0.6]});hideElders();
    shoot(V3(-5,2.8,-1),V3(-4.2,2.45,-1.6),V3(-0.8,1,-6),V3(-0.5,1,-6.5),k,4.5);blit();
  }});cue(st,'whoosh');}
  // 6. The well answers. Cut to Aarav recoiling, not an empty well.
  {const st=cut(5);add({id:'S06',at:st,note:'Aarav recoils as blue light ripples from the well',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.0,-4.8,t,{mood:'shock',lean:0.12,armL:[95,-20],armR:[80,20]});hideElders();
    well.glow.intensity=2.0+Math.sin(t*8)*0.45;well.water.material.emissiveIntensity=0.85;
    shoot(V3(-5,2.8,-0.5),V3(-5.6,3.0,0.1),V3(-1,1,-6),V3(-1,1,-6),k,4.5);blit();
  }});cue(st,'thud',{gain:0.7});cue(st+0.4,'slide',{dur:0.8,gain:0.5});}
  // 7. Grandfather's memory appears as a blue-lit figure beyond the well.
  {const st=cut(7);add({id:'S07',at:st,note:'Grandfather memory appears behind the well as Aarav watches',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.1,-4.8,t,{mood:'worried',look:[0.2,0]});hideElders();
    dada.group.visible=true;dada.at(0.4,0,-9.3);dada.tint('#8CCDE8');dada.set({mood:'sad',blink:blink(t,1),armL:[15,5],armR:[15,5]});
    well.glow.intensity=1.8;well.water.material.emissiveIntensity=0.75;
    shoot(V3(-5,3.2,-1),V3(-4.4,2.8,-1.5),V3(-0.8,1,-7),V3(-0.8,1,-7),k,5);blit();
  }});cue(st,'pop',{gain:0.55});}
  // 8. The coming danger: village house and sky remain visible behind the warning.
  {const st=cut(9);add({id:'S08',at:st,note:'Aarav sees the village threatened by an approaching dark storm',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.0,-4.7,t,{mood:'worried',armR:[65,-20],look:[-0.5,0]});dada.group.visible=false;hideElders();
    well.glow.intensity=2.4;well.water.material.emissiveIntensity=0.9;MD.scene.fog=new THREE.Fog('#24334B',12,36);
    shoot(V3(2,5,3),V3(-4,3.2,0),V3(-1,1,-8),V3(-2,1,-9),k,7);blit();
  }});cue(st,'slide',{dur:1.3,gain:0.5});}
  // 9. The reflection turns into a dark silhouette.
  {const st=cut(10);add({id:'S09',at:st,note:'Dark silhouette replaces Aarav reflection in the water',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.0,-4.8,t,{mood:'shock',look:[0,-0.7],armL:[90,-10]});hideElders();
    well.glow.intensity=2.8;well.water.material.emissiveIntensity=1.1;
    shoot(V3(-4,2.8,-1),V3(-2.8,2.4,-2),V3(-0.2,0.8,-7),V3(-0.2,0.8,-7),k,4);blit();
  }});cue(st,'thud',{gain:0.65});}
  // 10. Smaller hand rises from the well; wide enough to show Aarav's reaction.
  {const st=cut(11);add({id:'S10',at:st,note:'A pale hand emerges from the well toward Aarav',draw(lt,d,t,blit){
    const k=eio(clamp(lt/d));placeBoy(-2.0,-4.7,t,{mood:'shock',lean:0.16,armL:[120,-15],armR:[90,20]});hideElders();
    hand.visible=true;hand.position.y=lerp(0.58,1.5,k);hand.position.x=lerp(0.05,-0.55,k);hand.rotation.z=lerp(0,-0.25,k);
    well.glow.intensity=3.0;well.water.material.emissiveIntensity=1.2;
    shoot(V3(-5,2.8,-0.5),V3(-4.2,2.5,-1.2),V3(-0.7,1,-6.5),V3(-0.7,1,-6.5),k,4.5);blit();
  }});cue(st,'whoosh',{gain:0.8});cue(st+Math.max(0.2,L(11)-st-0.25),'slam',{gain:0.9});}
  return {shots:S,cues:CUES};
}