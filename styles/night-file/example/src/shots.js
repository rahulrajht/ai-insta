// THE TEMPLE THAT RANG AT 3 AM — fictional cinematic horror short.
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets3d.js';
import * as K from './core/kit.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z), mix=(a,b,k)=>a.clone().lerp(b,k);
const LOOK={exposure:0.92,bloom:0.32,bloomThreshold:0.72,vignette:0.72,grain:0.045,warm:-0.025};
export function buildShots(E){
 const S=[],CUES=[],add=o=>(S.push(o),o),cue=(t,type,o={})=>CUES.push({t:+t.toFixed(3),type,...o});
 const cut=i=>i===0?0:L(i)-0.12,cam=camera(42),room=SETS.darkRoom(),forest=SETS.forestTemple();
 const girl=new Human({face:true,skin:'#9B705C',shirt:'#211B26',pants:'#151923',shoes:'#090B10',hair:'#171216',iris:'#3B241B',scale:1.02});
 
 girl.group.position.set(-0.8,0,-7.4);girl.group.rotation.y=Math.PI*.9;forest.scene.add(girl.group);
 // Separate tapered locks: each lock is a real 3D strand, animated with delayed wind follow-through.
 const hair=new THREE.Group();hair.position.set(0,0.17,-0.015);girl.head.add(hair);
 const locks=[];
 for(let i=0;i<9;i++){
   const x=(i-4)*.018, len=.30+(i%4)*.055;
   const curve=new THREE.CatmullRomCurve3([V(x,.12,-.01),V(x*1.5,.04,-.07),V(x*2.2,-.06-len*.45,-.13),V(x*2.5,-.13-len,-.2)]);
   const strand=new THREE.Mesh(new THREE.TubeGeometry(curve,12,.009+(i%3)*.001,5,false),new THREE.MeshPhysicalMaterial({color:i%2?'#211923':'#38252A',roughness:.28,metalness:.02,clearcoat:.32,sheen:.5}));
   strand.castShadow=true;hair.add(strand);locks.push(strand);
 }
 const setCam=(a,b,k,target)=>{cam.position.copy(mix(V(...a),V(...b),eio(k)));cam.lookAt(V(...target));};
 const render=(set,focus,extra={})=>E.render(set.scene,cam,{...LOOK,focus:cam.position.distanceTo(focus),aperture:.0022,maxblur:.012,...extra});
 const wind=(t,amount=1)=>{hair.rotation.z=Math.sin(t*2.1)*.22*amount;hair.rotation.y=Math.sin(t*1.55)*.28*amount;locks.forEach((q,i)=>{q.rotation.z=Math.sin(t*2.6-i*.31)*.22*amount;q.rotation.y=Math.sin(t*1.8-i*.22)*.14*amount;});};
 const reset=()=>{girl.group.visible=true;girl.pose({head:[0,0,0],spine:[0,0,0]});};
 // 1: a quiet bedroom, 3 AM. The curtain is the only thing moving.
 {const st=cut(0);add({id:'H01',at:st,note:'dark bedroom, moonlight and moving curtain',draw(lt,d,t,blit){room.update(t);setCam([2.7,1.7,2.4],[1.6,1.55,.8],lt/d,[0,1.3,-3.5]);render(room,V(1.1,1.8,-5.5),{bloom:.18,exposure:.78});blit();K.dateStamp('3:07 AM','SOMEWHERE OUTSIDE THE CITY',clamp(lt/1.3),70,250);}});cue(st,'tock',{gain:.3});}
 // 2: something brushes the window from outside.
 {const st=cut(1);add({id:'H02',at:st,note:'slow push toward the trembling curtain',draw(lt,d,t,blit){room.update(t*1.7);setCam([-.4,1.6,-1.0],[.55,2.0,-4.2],lt/d,[1.25,2.1,-5.6]);render(room,V(1.25,2.1,-5.7),{bloom:.28,exposure:.86});blit();}});cue(st,'wind',{gain:.45});}
 // 3: forest path, layered silhouettes and drifting leaves.
 {const st=cut(2);add({id:'H03',at:st,note:'wide forest reveal, temple deep in the fog',draw(lt,d,t,blit){forest.update(t);girl.group.visible=false;setCam([5.4,2.3,3.4],[2.1,2.0,.5],lt/d,[0,2.0,-10]);render(forest,V(0,2,-12),{bloom:.25,exposure:.8,aperture:.003});blit();}});cue(st,'wind',{gain:.55});cue(st+.8,'owl',{gain:.35});}
 // 4: a lone figure approaches; long hair and cloth catch a gust.
 {const st=cut(3);add({id:'H04',at:st,note:'backlit girl walking, wind pushes hair',draw(lt,d,t,blit){forest.update(t);reset();girl.group.visible=true;girl.group.position.z=-7.4-lt*.16;girl.group.position.x=-.8+Math.sin(lt*.7)*.06;girl.group.rotation.y=Math.PI*.9;girl.walk(t*1.2,.16);wind(t,1.8);setCam([1.8,1.8,-3.2],[.8,1.7,-5.1],lt/d,[-.7,1.4,-7.5]);render(forest,V(-.8,1.4,-7.4),{exposure:.74,bloom:.34,aperture:.002});blit();}});cue(st,'footstep',{gain:.45});cue(st+1.1,'footstep',{gain:.4});cue(st+2.1,'wind',{gain:.65});}
 // 5: temple details, wet stone and a single diya.
 {const st=cut(4);add({id:'H05',at:st,note:'ancient temple steps and trembling diya',draw(lt,d,t,blit){forest.update(t);girl.group.visible=false;setCam([3.8,1.8,-7.4],[1.25,1.45,-9.8],lt/d,[0,1.7,-12]);render(forest,V(0,1.5,-13),{exposure:.86,bloom:.42,aperture:.003});blit();}});cue(st,'bell',{gain:.28});}
 // 6: bell swings though no one touched it.
 {const st=cut(5);add({id:'H06',at:st,note:'bell and dark sanctum, ominous slow orbit',draw(lt,d,t,blit){forest.update(t);setCam([1.7,2.9,-10.0],[.5,2.8,-11.4],lt/d,[1.3,2.6,-13.2]);render(forest,V(1.3,2.7,-13),{bloom:.48,exposure:.9});blit();}});cue(st+.45,'bell',{gain:.75});}
 // 7: the figure is suddenly at the temple entrance.
 {const st=cut(6);add({id:'H07',at:st,note:'silent silhouette appears at temple entrance',draw(lt,d,t,blit){forest.update(t);reset();girl.group.visible=true;girl.group.position.set(.15,0,-10.3);girl.group.rotation.y=Math.PI;wind(t,2.2);setCam([-.5,2.1,-6.5],[-.15,1.9,-8.1],lt/d,[.1,1.7,-11.5]);render(forest,V(0,1.6,-12),{exposure:.68,bloom:.38});blit();}});cue(st,'slam',{gain:.45});}
 // 8: a final retreat into the darkness; one last bell.
 {const st=cut(7);add({id:'H08',at:st,note:'temple swallowed by darkness, final bell',draw(lt,d,t,blit){forest.update(t);girl.group.visible=false;setCam([-.2,2.2,-6.8],[0,2.1,-3.8],lt/d,[0,2,-12]);render(forest,V(0,2,-12),{exposure:lerp(.75,.28,seg(lt, d*.55,d)),bloom:.24});blit();K.dateStamp('DON’T LOOK BACK','THE BELL RANG AGAIN',eob(seg(lt,d*.58,d*.82)),75,270);}});cue(st+.25,'bell',{gain:.8});cue(st+1.1,'wind',{gain:.4});}
 return {shots:S,cues:CUES};
}
