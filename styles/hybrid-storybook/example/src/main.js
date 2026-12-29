import { loadCharacterRig, drawCharacterRig } from './character-rig.js';
// Hybrid Storybook 2D: painterly layered backgrounds + animated 2D cartoon character.
// Every frame is deterministic from film time. Canvas 2D only: no WebGL, GPU, libraries or remote assets.
const W=1080,H=1920,cv=document.getElementById('cv'),ctx=cv.getContext('2d',{alpha:false});
const OP=window.OP={ready:false};
let film, characterRig=null, rigLoadError='', characterSprite=null, sceneImages={};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function path(points,fill,stroke='#49392f',sw=9){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.lineJoin='round';ctx.stroke();}}
function blob(x,y,rx,ry,fill,seed=1){ctx.save();ctx.translate(x,y);ctx.beginPath();for(let i=0;i<=32;i++){const a=i/32*Math.PI*2,r=1+(hash(seed+i)*.12-.06);const px=Math.cos(a)*rx*r,py=Math.sin(a)*ry*r;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore();}
function stroke(points,color,width=8){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
function cloud(x,y,s,a=1){ctx.save();ctx.globalAlpha=a;ctx.fillStyle='#fff4dc';blob(x,y,90*s,34*s,'#fff4dc',Math.round(x));blob(x-55*s,y+8*s,52*s,27*s,'#fff4dc',2);blob(x+45*s,y+4*s,62*s,32*s,'#fff4dc',3);ctx.restore();}
function tree(x,y,s,phase=0){ctx.save();ctx.translate(x,y);ctx.scale(s,s);stroke([[0,0],[4,-180],[18,-320]],'#72503b',34);stroke([[4,-190],[-75,-270],[-110,-340]],'#72503b',22);stroke([[10,-230],[95,-300],[130,-375]],'#72503b',20);for(let i=0;i<9;i++){const a=i*2.4+phase*.08;blob(Math.cos(a)*80, -310+Math.sin(a)*72,72,85,['#557b50','#6f955b','#8aa96a'][i%3],i+4)}ctx.restore();}
function house(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);path([[-160,0],[-160,-220],[0,-350],[165,-220],[165,0]],'#e9b77b','#654638',12);ctx.fillStyle='#bd694c';ctx.beginPath();ctx.moveTo(-190,-210);ctx.lineTo(0,-410);ctx.lineTo(195,-210);ctx.closePath();ctx.fill();ctx.strokeStyle='#654638';ctx.lineWidth=15;ctx.stroke();ctx.fillStyle='#6c4939';ctx.fillRect(-38,-130,76,130);ctx.fillStyle='#b9d4cb';ctx.fillRect(75,-180,48,55);ctx.restore();}
function background(place,t,sceneId){
 const plate=sceneImages[sceneId];
 if(plate){ctx.save();const z=1.025+Math.sin(t*.12)*.006;ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-W/2,-H/2);ctx.drawImage(plate,0,0,W,H);ctx.restore();return true;}
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,place==='forest'?'#a8c7b0':'#b9d8d1');g.addColorStop(.52,'#f0d7a8');g.addColorStop(1,'#d5a875');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // distant hills
 blob(210,1040,520,310,'#9ab58a',11);blob(850,1020,560,340,'#789b75',12);blob(540,1130,700,250,'#c2c98c',13);
 // sun haze and cloud drift
 const sun=ctx.createRadialGradient(780,360,10,780,360,390);sun.addColorStop(0,'rgba(255,246,202,.8)');sun.addColorStop(1,'rgba(255,246,202,0)');ctx.fillStyle=sun;ctx.fillRect(350,0,730,850);
 cloud(230+(t*8)%1250,340,1.05,.8);cloud(790-(t*5)%900,510,.72,.6);
 // ground
 ctx.fillStyle=place==='forest'?'#65865a':'#8fa66a';ctx.fillRect(0,1270,W,650);
 for(let i=0;i<55;i++){const x=hash(i+3)*W,y=1300+hash(i+99)*600;stroke([[x,y],[x-10,y-18-hash(i)*20],[x+2,y-34]],i%2?'#c4bd79':'#54784f',4)}
 // background layers
 ctx.save();ctx.globalAlpha=.75;tree(-40,1390,1.35,t);tree(1110,1400,1.2,t+1);ctx.restore();
 if(place==='village'){house(220,1390,1.08);house(850,1410,.78);tree(530,1410,.9,t)}
 if(place==='market'){house(160,1400,.9);house(910,1400,.92);for(let i=0;i<5;i++){ctx.fillStyle=['#c86d50','#e5b45e','#668b73'][i%3];ctx.fillRect(350+i*90,1320,55,85)}}
 if(place==='forest'){for(let i=0;i<7;i++)tree(i*190-60,1450,.85+(i%3)*.12,t+i)}
 // paper grain and painterly dry-brush flecks
 for(let i=0;i<190;i++){const x=hash(i+Math.floor(t*2))*W,y=hash(i+400)*H;ctx.fillStyle=i%2?'rgba(255,247,218,.07)':'rgba(64,67,45,.045)';ctx.fillRect(x,y,2+hash(i)*9,2)}
}
function character(t,action,x=540,y=1330,scale=1){
 ctx.save();ctx.translate(x,y+Math.sin(t*5)*5);ctx.scale(scale,scale);
 const walk=action==='intro'||action==='listen'?Math.sin(t*7):0,arm=action==='surprise'?-.8:action==='listen'?.55:Math.sin(t*4)*.18;
 // shadow
 ctx.fillStyle='rgba(57,48,35,.22)';ctx.beginPath();ctx.ellipse(0,20,145,30,0,0,Math.PI*2);ctx.fill();
 // legs
 stroke([[-42,-120],[-55+walk*15,-30],[-72+walk*20,0]],'#48382f',25);
 stroke([[42,-120],[55-walk*15,-30],[72-walk*20,0]],'#48382f',25);
 // shoes
 blob(-80+walk*20,0,48,22,'#513b32',41);blob(80-walk*20,0,48,22,'#513b32',42);
 // body / kurta
 path([[-88,-390],[-105,-150],[-80,-105],[80,-105],[105,-150],[88,-390],[0,-430]],'#d98b55','#49382f',12);
 ctx.fillStyle='#f2c98f';ctx.fillRect(-8,-390,16,245);
 // arms
 stroke([[-85,-350],[-135,-250],[-130+Math.sin(t*4)*8,-180+arm*50]],'#b97855',28);
 stroke([[85,-350],[135,-255],[130+Math.sin(t*4)*8,-180-arm*35]],'#b97855',28);
 // neck + head
 ctx.fillStyle='#b97855';ctx.fillRect(-24,-455,48,65);
 blob(0,-545,112,125,'#d99a70',44);
 // hair cap
 ctx.fillStyle='#49382f';ctx.beginPath();ctx.arc(0,-585,112,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-112,-590,224,36);
 // ears
 blob(-108,-535,25,35,'#d99a70',45);blob(108,-535,25,35,'#d99a70',46);
 // eyes blink
 const blink=(Math.sin(t*1.7)>0.985)|| (action==='wink'&&t%3<.25);
 for(const ex of [-42,42]){ctx.fillStyle='#fff4dc';ctx.beginPath();ctx.ellipse(ex,-555,23,blink?3:29,0,0,Math.PI*2);ctx.fill();if(!blink){blob(ex+5,-552,9,17,'#342e2a',47);blob(ex+8,-560,4,6,'#fff',48)}}
 // brows + smile / reaction
 stroke([[-67,-600],[-35,-610]],'#49382f',10);stroke([[35,-610],[67,-600]],'#49382f',10);
 ctx.beginPath();if(action==='surprise'){ctx.ellipse(0,-490,17,25,0,0,Math.PI*2)}else{ctx.arc(0,-510,35,.15,Math.PI-.15)}ctx.strokeStyle='#704438';ctx.lineWidth=9;ctx.stroke();
 // turban
 blob(0,-665,115,34,'#e2b65e',50);ctx.fillStyle='#d7a64e';ctx.beginPath();ctx.arc(0,-678,82,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle='#654638';ctx.lineWidth=9;ctx.stroke();
 ctx.restore();
}
function caption(text,t){ctx.save();ctx.font='800 61px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';const y=1630;ctx.lineWidth=15;ctx.lineJoin='round';ctx.strokeStyle='rgba(56,43,34,.82)';ctx.strokeText(text,540,y);ctx.fillStyle='#fff4db';ctx.fillText(text,540,y);ctx.restore();}
function drawCharacterSprite(t,action){
 if(!characterSprite)return false;
 // One shared character asset is reused in every scene. Motion is deliberately
 // subtle so the cut-out reads as a character, not a floating sticker.
 const walk=action==='intro'?Math.sin(t*7):0;
 const listen=action==='listen'?Math.sin(t*2.4)*.35:0;
 const surprise=action==='surprise'||action==='shock';
 const bob=Math.sin(t*(action==='intro'?7:3.2))*(action==='intro'?13:5);
 const turn=Math.sin(t*1.15)*.018+(surprise?-.035:listen*.025);
 const sway=action==='intro'?walk*12:action==='listen'?Math.sin(t*2.4)*4:0;
 const squash=1+Math.sin(t*(action==='intro'?14:3.2))*(action==='intro'?.012:.004);
 ctx.save();ctx.translate(540+sway,1490+bob);ctx.rotate(turn);ctx.scale(1/squash,squash);
 const w=650,h=1156;ctx.drawImage(characterSprite,-w/2,-h,w,h);
 ctx.restore();
 return true;
}
function missingArtwork(){ctx.save();ctx.fillStyle='rgba(35,29,27,.82)';ctx.fillRect(70,650,940,430);ctx.textAlign='center';ctx.fillStyle='#fff4dc';ctx.font='700 48px system-ui';ctx.fillText('CHARACTER ARTWORK REQUIRED',540,820);ctx.font='28px system-ui';ctx.fillText('Add registered transparent PNG layers to assets/characters/',540,885);ctx.fillText('See assets/characters/raja-sher-singh/README.md',540,935);ctx.restore();}
function draw(t){
 const scene=film.scenes.find(s=>t>=s.start&&t<s.end)||film.scenes[film.scenes.length-1],local=t-scene.start,dur=scene.end-scene.start,p=ease(local/dur);
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
 // gentle 2D camera move with parallax offsets
 const pan=scene.camera==='pan'?p*85:scene.camera==='pull'?-p*38:p*28,zoom=scene.camera==='reveal'?1+p*.035:1+p*.018;
 ctx.save();ctx.translate(540,960);ctx.scale(zoom,zoom);ctx.translate(-540+pan,-960);
 background(scene.place,t,scene.id);
 if(scene.action==='reveal'){// mysterious bicycle silhouette behind hero
   ctx.save();ctx.translate(770,1350);ctx.strokeStyle='#49382f';ctx.lineWidth=17;ctx.beginPath();ctx.arc(-70,0,68,0,Math.PI*2);ctx.arc(90,0,68,0,Math.PI*2);ctx.stroke();stroke([[-70,0],[0,-105],[90,0],[-5,0],[0,-105],[35,-115]],'#49382f',16);ctx.restore();
 }
 if(characterRig) drawCharacterRig(ctx,characterRig,{x:540,y:1480,scale:1.05,time:t,action:scene.action==='intro'?'walk':(scene.action==='surprise'||scene.action==='shock')?'surprised':scene.action==='wink'?'wave':scene.action==='talk'?'talk':scene.action==='intro'?'walk':'idle'}); else if(!drawCharacterSprite(t,scene.action)) character(t,scene.action);
 ctx.restore();
 const fadeIn=ease(local/.35),fadeOut=ease((dur-local)/.3);ctx.globalAlpha=Math.min(fadeIn,fadeOut);caption(scene.caption,t);ctx.globalAlpha=1;
}
(async()=>{try{film=await(await fetch('script.json',{cache:'no-store'})).json();
 const loadOptional=src=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src;});
 const ids=['S01','S02','S03','S04','S05'];
 const plates=await Promise.all(ids.map(id=>loadOptional('assets/scenes/'+id+'.jpg')));
 sceneImages=Object.fromEntries(ids.map((id,i)=>[id,plates[i]]));
 characterSprite=await loadOptional('assets/characters/raja-sher-singh.png');
 try{characterRig=await loadCharacterRig()}catch(e){rigLoadError=String(e.message||e);console.warn(rigLoadError)}
 OP.generatedBackgrounds=Object.values(sceneImages).filter(Boolean).length;OP.characterSpriteReady=!!characterSprite;OP.duration=()=>film.duration;OP.draw=draw;OP.frame=(t,q=.92)=>{draw(t);return cv.toDataURL('image/jpeg',q)};OP.shots=()=>film.scenes.map(s=>({id:s.id,at:s.start,end:s.end,note:s.caption}));OP.captions=()=>film.scenes.map(s=>({s:s.start,e:s.end,text:s.caption}));OP.cues=()=>[];OP.characterRigReady=!!characterRig;OP.characterRigError=rigLoadError;OP.ready=true;
const q=new URLSearchParams(location.search);if(!q.has('capture')){let start=null;const btn=document.getElementById('play');btn.hidden=false;btn.onclick=()=>{btn.hidden=true;start=performance.now()};const loop=now=>{const t=start===null?0:(now-start)/1000;draw(t);if(t>film.duration){start=null;btn.hidden=false}requestAnimationFrame(loop)};requestAnimationFrame(loop)}
}catch(e){OP.bootError=String(e.stack||e);console.error(e)}})();
