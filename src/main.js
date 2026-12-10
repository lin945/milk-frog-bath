import * as T from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { createFrog } from './frog.js';
import { makeRoom, PEDESTAL_Y } from './room.js';
import { clamp, insideBath, washMarks, percentClean } from './wash.js';
import './style.css';

const $=id=>document.getElementById(id), game=$('game'), viewport=$('viewport');
const isTouch=matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(hover: none)').matches);
game.classList.toggle('touch-on',isTouch);
const engineOptions={antialias:true,powerPreference:'high-performance',alpha:false};
try{startGame(new T.WebGLRenderer(engineOptions))}catch(e){
 console.error(e);game.classList.add('fallback');$('start').querySelector('strong').textContent='无法开启 3D';$('introHelp').textContent='请用支持 WebGL 2 的浏览器，并打开硬件加速。';
}
function startGame(renderer){
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.045,42);
 camera.rotation.order='YXZ';scene.add(camera);viewport.append(renderer.domElement);
 renderer.domElement.setAttribute('aria-label','第一人称 3D 浴室');
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 renderer.shadowMap.type=T.PCFShadowMap;
 const {sun}=makeRoom(scene,renderer);
 const modes=['流畅','标准','精细'];
 let quality=isTouch?1:2;
 try{const q=localStorage.getItem('frog-quality');if(q!==null&&[0,1,2].includes(Number(q)))quality=Number(q)}catch{}
 let state='intro', yaw=0,pitch=0,progress=0,lastAnnounce=0,down=false,touchSpray=false,padSpray=false;
 let drag=null,moveId=null,sprayId=null,stickX=0,stickY=0,shootTimer=0,washStarted=0,completed=0;
 let previousPad={a:false,b:false},sound=false,audio=null,noiseGain=null,wet=0;
 const keys=new Set(), ray=new T.Raycaster(), sampleRay=new T.Raycaster(), dummy=new T.Object3D();
 const v=new T.Vector3(), normal=new T.Vector3(), aim=new T.Vector3(), from=new T.Vector3(), to=new T.Vector3();
 const up=new T.Vector3(0,1,0), forward=new T.Vector3(0,0,1), q=new T.Quaternion(), orient=new T.Euler();
 const frog=createFrog();
 frog.position.set(0,PEDESTAL_Y,0);
 frog.traverse(o=>{if(o.isMesh&&!/iris|mouth/.test(o.name)){o.castShadow=true;o.receiveShadow=true}});
 scene.add(frog);scene.updateMatrixWorld(true);
 const targets=[];
 frog.traverse(o=>{if(o.isMesh&&o.geometry&&o.visible)targets.push(o)});
 const marks=[], grime=makeGrime();
 const viewpoints=[];
 for(const radius of [2.12,2.72,3.31,4.09])for(let a=-1.08;a<1.09;a+=.18)viewpoints.push(new T.Vector3(radius*Math.sin(a),2.08,radius*Math.cos(a)));
 const visibilityDir=new T.Vector3();
 function canSee(point,eye,reach){
  sampleRay.set(eye,visibilityDir.copy(point).sub(eye).normalize());
  const h=sampleRay.intersectObjects(targets,false)[0];
  return !!h&&h.distance<6&&h.point.distanceTo(point)<reach*.78;
 }
 seedMarks();

 const gun=new T.Group(), gunMuzzle=new T.Object3D();camera.add(gun);
 function gmat(color,roughness,metalness=0){return new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.38,clearcoatRoughness:.21})}
 const body=gmat(0x507d67,.28), ivory=gmat(0xf0dca8,.32), rib=gmat(0x303e33,.54), bronze=gmat(0xcba362,.27,.62), water=gmat(0x7dbbbb,.18);
 function gunMesh(geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);gun.add(m);return m}
 function capsule(color,r,l,x,y,z,rx=0){return gunMesh(new T.CapsuleGeometry(r,l,8,20),color,x,y,z,rx)}
 capsule(body,.072,.265,0,0,-.072,Math.PI/2);
 const grip=capsule(rib,.046,.16,0,-.105,.045,-.27);grip.scale.x=.82;
 capsule(ivory,.047,.125,0,.058,-.042,Math.PI/2);
 capsule(water,.032,.15,.054,.017,.01,Math.PI/2);
 for(let j=0;j<5;j++) gunMesh(new T.TorusGeometry(.041,.005,8,28),ivory,0,-j*.024-.054,.065+j*.006,Math.PI/2);
 function collar(r,h,z,mat){return gunMesh(new T.CylinderGeometry(r,r,h,32),mat,0,0,z,Math.PI/2)}
 collar(.076,.025,-.185,ivory);collar(.058,.085,-.233,rib);collar(.064,.022,-.274,bronze);
 collar(.047,.024,-.295,ivory);collar(.026,.007,-.310,rib);
 gunMuzzle.position.set(0,0,-.315);gun.add(gunMuzzle);gun.visible=false;

 const drops=[],poolCount=210;
 for(let i=0;i<poolCount;i++)drops.push({life:0,total:0,p:new T.Vector3(),dv:new T.Vector3(),s:0,splash:false});
 const dropsMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshPhysicalMaterial({color:0xb7e9ef,roughness:.16,metalness:.28,clearcoat:1,transparent:true,opacity:.83}),poolCount);
 dropsMesh.frustumCulled=false;dropsMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(dropsMesh);
 const ripples=[];
 for(let i=0;i<8;i++){
  const m=new T.Mesh(new T.RingGeometry(.93,1,32),new T.MeshBasicMaterial({color:0xe8fff0,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);ripples.push({m,life:0});
 }
 let nextDrop=0,nextRipple=0;
 function drop(pos,vel,life,size,splash=false){
  const d=drops[nextDrop++%poolCount];d.life=d.total=life;d.p.copy(pos);d.dv.copy(vel);d.s=size;d.splash=splash;
 }
 function rippleAt(x,z){const r=ripples[nextRipple++%ripples.length];r.life=.42;r.m.position.set(x,.919,z);r.m.visible=true}
 const splashVel=new T.Vector3();
 function updateDrops(dt){
  for(let i=0;i<drops.length;i++){
   const d=drops[i];d.life-=dt;
   if(d.life>0){
    d.dv.y-=dt*(d.splash?3.5:2.5);d.p.addScaledVector(d.dv,dt);
    if(d.p.y<.925&&Math.hypot(d.p.x,d.p.z*1.25)<1.27){d.life=0;if(i%6===0)rippleAt(d.p.x,d.p.z);}
    dummy.position.copy(d.p);dummy.quaternion.setFromUnitVectors(up,splashVel.copy(d.dv).normalize());dummy.scale.set(d.s,d.s*(d.splash?1.7:4.1),d.s);
   }else dummy.scale.set(0,0,0);
   dummy.updateMatrix();dropsMesh.setMatrixAt(i,dummy.matrix);
  }
  dropsMesh.instanceMatrix.needsUpdate=true;
  for(const r of ripples){
   if(r.life<=0)continue;
   r.life-=dt;r.m.visible=r.life>0;
   const spread=.016+(1-r.life/.42)*.118;r.m.scale.setScalar(spread);r.m.material.opacity=clamp(r.life/.42,0,1)*.32;
  }
 }
 function makeGrime(){
  const c=document.createElement('canvas');c.width=c.height=256;const p=c.getContext('2d'),d=p.createImageData(256,256);
  let seed=413;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const a=(x-128)/128,b=(y-128)/128,ang=Math.atan2(b,a),r=Math.hypot(a,b)/(1+.13*Math.sin(7*ang+.7)+.09*Math.sin(13*ang));
   const grain=rnd(), edge=clamp((.92-r)*6+(grain-.4)*.43,0,1);
   const tint=(Math.sin(x*.085+y*.13)+Math.cos(y*.15-x*.093))*9;
   const i=(x+y*256)*4;d.data[i]=103+tint+grain*40;d.data[i+1]=64+tint+grain*28;d.data[i+2]=35+tint+grain*14;d.data[i+3]=Math.round(edge*(220+grain*30));
  }
  p.putImageData(d,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
 }
 function seedMarks(){
  // Cast at the actual skin from angles that are reachable with the controls.
  for(const [x,h,angle,size] of [[.015,.98,0,.22],[-.20,1.04,-.13,.18],[.20,1.15,.13,.185],[-.13,.79,0,.17],[.145,.76,0,.18],[0,1.29,0,.16],[-.36,1.05,-.20,.18],[.36,.89,.22,.18],[-.44,.76,-.39,.16],[.43,1.10,.43,.16],[-.225,.42,-.12,.15],[.25,.50,.14,.15],[-.28,.22,-.15,.14],[.271,.23,.15,.14],[-.30,1.22,-.60,.15],[.295,.66,.61,.17]]){
   const point=new T.Vector3(x,PEDESTAL_Y+h,0), origin=point.clone().add(new T.Vector3(Math.sin(angle)*2,.20,Math.cos(angle)*2));
   sampleRay.set(origin,point.clone().sub(origin).normalize());
   const hit=sampleRay.intersectObjects(targets,false).find(hh=>hh.face&&hh.distance<2.6);
   if(!hit||!/skin|core|forelegs|rear legs/.test(hit.object.name)||marks.some(m=>m.point.distanceTo(hit.point)<.155))continue;
   const reach=size*.82;
   const spots=viewpoints.filter(eye=>canSee(hit.point,eye,reach));
   if(!spots.length)continue;
   normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
   orient.setFromQuaternion(q.setFromUnitVectors(forward,normal));
   const geo=new DecalGeometry(hit.object,hit.point,orient,new T.Vector3(size,size*.76,.15));
   if(geo.getAttribute('position').count<3){geo.dispose();continue;}
   const mat=new T.MeshStandardMaterial({map:grime,transparent:true,roughness:.93,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-4,depthWrite:false});
   const mesh=new T.Mesh(geo,mat);mesh.renderOrder=3;mesh.visible=false;scene.add(mesh);marks.push({mesh,point:hit.point.clone(),left:1,reach,spots});
  }
  if(marks.length===0)throw Error('No wash targets found on frog model');
 }
 function setQuality(){
  const cap=[.85,1.35,2][quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio,cap));
  const cast=quality!==0;
  renderer.shadowMap.enabled=cast;sun.castShadow=cast;
  if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
  sun.shadow.mapSize.set(quality===2?2048:1024,quality===2?2048:1024);
  $('quality').textContent='画质 '+modes[quality];$('quality').setAttribute('aria-label','画质 '+modes[quality]+'；点击切换');
  resize();
 }
 function resize(){
  camera.aspect=innerWidth/Math.max(1,innerHeight);
  camera.fov=state==='intro'?(camera.aspect<.85?61:46):(camera.aspect<.85?64:50);
  camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);
 }
 addEventListener('resize',resize);
 addEventListener('orientationchange',resize);
 $('quality').onclick=()=>{quality=(quality+1)%3;try{localStorage.setItem('frog-quality',String(quality))}catch{}setQuality()};
 setQuality();
 $('start').disabled=false;$('start').querySelector('strong').textContent='开始洗澡';
 $('introHelp').textContent=isTouch?'左摇杆移动 · 滑动瞄准 · 按住喷水':'键鼠 / 触屏 / 手柄';
 $('footHelp').innerHTML=isTouch?'左摇杆移动 · 滑动瞄准':'<b>W A S D</b> 移动 <b>鼠标</b> 瞄准 <b>左键</b> 喷水 <b>F</b> 找泥点 <b>Esc</b> 暂停';
 $('start').onclick=()=>begin();
 $('pause').onclick=()=>pause();
 $('guide').onclick=()=>findMud();
 $('resume').onclick=()=>state==='won'?begin():resume();
 $('restart').onclick=()=>begin();
 $('sound').onclick=()=>{
  sound=!sound;$('sound').textContent=sound?'声音开':'声音关';$('sound').setAttribute('aria-pressed',String(sound));
  if(sound)setupSound(); else noiseGain?.gain.setTargetAtTime(0,audio.currentTime,.03);
 };
 function setupSound(){
  try{
   if(audio){audio.resume().catch(()=>{});return;}
   const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
   audio=new A();audio.resume().catch(()=>{});
   const n=audio.sampleRate,buffer=audio.createBuffer(1,n,audio.sampleRate),samples=buffer.getChannelData(0);
   let brown=0;for(let k=0;k<n;k++){brown=(brown+(Math.random()*2-1)*.03)/1.026;samples[k]=brown*3.2}
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter();src.buffer=buffer;src.loop=true;filter.type='bandpass';filter.frequency.value=2920;filter.Q.value=.44;
   noiseGain=audio.createGain();noiseGain.gain.value=0;src.connect(filter).connect(noiseGain).connect(audio.destination);src.start();
  }catch(e){console.warn('Audio unavailable',e)}
 }
 function chime(){
  if(!sound||!audio)return;
  [523,659,784,1046].forEach((f,i)=>{const t=audio.currentTime+i*.095,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.36)});
 }
 function requestLock(){
  if(isTouch||!renderer.domElement.requestPointerLock)return;
  try{renderer.domElement.requestPointerLock()?.catch?.(()=>{});}catch{}
 }
 function setPlaying(){
  state='play';game.classList.add('playing');$('intro').hidden=true;$('sceneLabel').hidden=true;$('hud').hidden=false;$('pause').hidden=false;$('modal').hidden=true;gun.visible=true;resize();
 }
 function begin(lock=true){
  for(const m of marks){m.left=1;m.mesh.visible=true;m.mesh.material.opacity=1}
  for(const d of drops)d.life=0;
  wet=0;completed=0;progress=0;lastAnnounce=0;washStarted=performance.now();shootTimer=0;clearInputs();updateProgress(0);
  camera.position.set(0,2.08,camera.aspect<.85?3.02:2.87);
  camera.lookAt(0,PEDESTAL_Y+.94,.22);yaw=camera.rotation.y;pitch=camera.rotation.x;
  setPlaying();$('announce').textContent='洗澡开始';if(lock)requestLock();
 }
 function resume(lock=true){if(state!=='pause')return;clearInputs();setPlaying();if(lock)requestLock();}
 function clearInputs(){down=touchSpray=padSpray=false;drag=null;moveId=null;sprayId=null;stickX=stickY=0;keys.clear();$('stick').firstElementChild.style.transform='';$('spray').classList.remove('active')}
 function modal(type){
  state=type;clearInputs();$('pause').hidden=true;$('modal').hidden=false;
  if(document.pointerLockElement===renderer.domElement) document.exitPointerLock();
  const win=type==='won';$('modalLabel').textContent=win?'洗澡完成 · 100%':'浴室休息中';$('modalTitle').textContent=win?'奶蛙亮晶晶！':'歇一会儿';
  $('modalText').textContent=win?'身上的泥点都洗掉啦。用时 '+Math.max(1,Math.round((performance.now()-washStarted)/1000))+' 秒。':'奶蛙在原地等你。';
  $('resume').textContent=win?'再洗一次 ↗':'继续洗澡 →';$('restart').hidden=win;$('announce').textContent=$('modalTitle').textContent;
  $('resume').focus({preventScroll:true});
  if(win)chime();
 }
 function pause(){if(state==='play')modal('pause')}
 function findMud(){
  if(state!=='play')return;
  const pending=marks.filter(m=>m.left>0).sort((a,b)=>a.point.distanceToSquared(camera.position)-b.point.distanceToSquared(camera.position));
  if(!pending.length)return;
  let mark=pending.find(m=>canSee(m.point,camera.position,m.reach));
  if(!mark){
   mark=pending[0];
   const eye=mark.spots.reduce((best,candidate)=>camera.position.distanceToSquared(candidate)<camera.position.distanceToSquared(best)?candidate:best);
   camera.position.copy(eye);$('hint').textContent='已移到能看见剩余泥点的位置';
  }
  camera.lookAt(mark.point);yaw=camera.rotation.y;pitch=camera.rotation.x;
 }
 function updateProgress(p){$('bar').value=p;$('percent').textContent=p+'%';$('hint').textContent=p>=95?'再冲掉最后一点泥':completed===0?'瞄准奶蛙身上的棕色泥点':'已洗掉 '+completed+' / '+marks.length+' 处泥点';}
 function rotate(dx,dy,f=.0032){yaw-=dx*f;pitch=clamp(pitch-dy*f,-1.12,.77);}
 const canvas=renderer.domElement;
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&canvas.dataset.locked==='yes')pause();canvas.dataset.locked=document.pointerLockElement===canvas?'yes':'no'});
 document.addEventListener('mousemove',e=>{if(state==='play'&&document.pointerLockElement===canvas)rotate(e.movementX,e.movementY)});
 canvas.addEventListener('pointerdown',e=>{
  if(state!=='play'||(e.pointerType!=='touch'&&e.button!==0))return;
  if(document.pointerLockElement===canvas){down=true;return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};canvas.setPointerCapture(e.pointerId);
  if(!drag.touch)down=true;
  e.preventDefault();
 });
 canvas.addEventListener('pointermove',e=>{
  if(state!=='play'||drag?.id!==e.pointerId||document.pointerLockElement===canvas)return;
  rotate(e.clientX-drag.x,e.clientY-drag.y,drag.touch?.0064:.0042);drag.x=e.clientX;drag.y=e.clientY;
 });
 function end(e){if(drag?.id===e.pointerId)drag=null;if(e.pointerType!=='touch')down=false;}
 addEventListener('pointerup',end);addEventListener('pointercancel',end);
 const stick=$('stick'), spray=$('spray');
 function stickAt(e){
  const r=stick.getBoundingClientRect(),rad=r.width*.39,x=(e.clientX-r.left-r.width/2)/rad,y=(e.clientY-r.top-r.height/2)/rad,n=Math.max(1,Math.hypot(x,y));
  stickX=x/n;stickY=y/n;stick.firstElementChild.style.transform='translate('+stickX*rad*.80+'px,'+stickY*rad*.80+'px)';
 }
 stick.addEventListener('pointerdown',e=>{if(state!=='play'||moveId!==null)return;moveId=e.pointerId;stick.setPointerCapture(moveId);stickAt(e);e.preventDefault()});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId)stickAt(e)});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(evt,e=>{if(e.pointerId===moveId){moveId=null;stickX=stickY=0;stick.firstElementChild.style.transform=''}});
 spray.addEventListener('pointerdown',e=>{if(state!=='play'||sprayId!==null)return;sprayId=e.pointerId;spray.setPointerCapture(e.pointerId);touchSpray=true;spray.classList.add('active');e.preventDefault()});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])spray.addEventListener(evt,e=>{if(sprayId!==e.pointerId)return;sprayId=null;touchSpray=false;spray.classList.remove('active')});
 addEventListener('keydown',e=>{
  if(state==='play'&&['Escape','KeyP'].includes(e.code)){e.preventDefault();pause();return;}
  if(state!=='play')return;
  if(e.code==='KeyF'){findMud();return;}
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',()=>{if(state==='play')pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('modalText').textContent='浏览器暂停了 3D 渲染，重新载入可恢复。';$('resume').onclick=()=>location.reload()});
 function axis(n){return Math.abs(n??0)<.16?0:n}
 function pad(dt){
  const gp=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);
  padSpray=false;
  if(!gp){previousPad={a:false,b:false};return [0,0]}
  const a=gp.buttons[0]?.pressed,b=gp.buttons[9]?.pressed||gp.buttons[1]?.pressed;
  if(a&&!previousPad.a){if(['intro','won'].includes(state))begin(false);else if(state==='pause')resume(false);}
  if(b&&!previousPad.b&&state==='play')pause();
  previousPad={a,b};
  if(state==='play'){rotate(axis(gp.axes[2])*dt,axis(gp.axes[3])*dt,1.9);padSpray=!!(gp.buttons[7]?.pressed||gp.buttons[5]?.pressed);}
  return [axis(gp.axes[0]),axis(gp.axes[1])];
 }
 const origins=new T.Vector3(), trajectory=new T.Vector3();
 function waterStep(dt, time, firing){
  const hit=ray.intersectObjects(targets,false)[0];
  aim.copy(hit?.point??ray.ray.at(6,to));
  const distances=marks.map(m=>hit&&hit.distance<6?m.point.distanceTo(aim):Infinity);
  const onMark=marks.some((m,i)=>m.left>0&&distances[i]<m.reach);
  game.querySelector('.crosshair').classList.toggle('hot',onMark);
  if(!firing){shootTimer=0;return}
  completed+=washMarks(marks,dt,true,distances);
  for(const m of marks){m.mesh.visible=m.left>0;m.mesh.material.opacity=clamp(m.left*1.5,0,1)}
  const newPercent=percentClean(marks);
  if(newPercent!==progress){progress=newPercent;updateProgress(progress);if(progress>=lastAnnounce+20){lastAnnounce=progress;$('announce').textContent='已清洁 '+progress+'%'}}
  if(progress===100){modal('won');return}
  shootTimer+=dt;
  if(shootTimer>.014){
   gunMuzzle.getWorldPosition(from);origins.copy(from);
   const speed=8.4, range=origins.distanceTo(aim), travel=Math.min(.75,range/speed);
   for(let i=0;i<(quality===0?2:4);i++){
    trajectory.copy(aim).sub(origins).normalize().multiplyScalar(speed+(Math.random()-.5)*2);
    trajectory.x+=(Math.random()-.5)*.58;trajectory.y+=(Math.random()-.5)*.50+1.25*travel;trajectory.z+=(Math.random()-.5)*.52;
    drop(origins,trajectory,travel,.007+Math.random()*.006);
   }
   if(hit&&Math.random()>.29){
    wet=Math.min(1,wet+.011);normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    for(let i=0;i<3;i++){splashVel.copy(normal).multiplyScalar(.2+Math.random()*.3);splashVel.x+=(Math.random()-.5)*.72;splashVel.y+=Math.random()*.65;splashVel.z+=(Math.random()-.5)*.72;drop(aim,splashVel,.20+Math.random()*.13,.008+Math.random()*.004,true)}
   }
   shootTimer%=.014;
  }
 }
 let last=performance.now();const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 renderer.setAnimationLoop((t)=>{
  const dt=clamp((t-last)/1000,0,.045);
  if(state!=='play'&&t-last<31)return;
  last=t;
  const [gx,gy]=pad(dt);
  let firing=false;
  if(state==='intro'){
   const narrow=camera.aspect<.85;
   const sway=reduced?0:Math.sin(t*.00043)*.12;
   camera.position.set(narrow?-.14+sway:-.88+sway,narrow?2.46:2.43,narrow?3.55:3.71);
   camera.lookAt(narrow?0:-.87,narrow?1.78:2.04,-.02);
  }else if(state==='play'){
   const mx=clamp(Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stickX+gx,-1,1);
   const mz=clamp(Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+stickY+gy,-1,1);
   const rate=1.55*dt/Math.max(1,Math.hypot(mx,mz));
   const [x,z]=insideBath(camera.position.x+(mx*Math.cos(yaw)+mz*Math.sin(yaw))*rate,camera.position.z+(-mx*Math.sin(yaw)+mz*Math.cos(yaw))*rate);
   camera.position.x=x;camera.position.z=z;
   camera.position.y=2.08+(reduced?0:Math.sin(t*.009)*.014*Math.min(1,Math.hypot(mx,mz)));
   camera.rotation.set(pitch,yaw,0,'YXZ');
   firing=down||touchSpray||padSpray||keys.has('Space');
   const sway=reduced?0:Math.sin(t*.009)*.006;
   gun.position.set((camera.aspect<.85?.145:.238)+sway,-.205+sway*.3,-.49+(firing?.011*Math.sin(t*.037):0));
   gun.rotation.set(-.06,.12,.036);
   camera.updateMatrixWorld(true);ray.setFromCamera({x:0,y:0},camera);
   waterStep(dt,t,firing);
  }
  if(noiseGain&&audio)noiseGain.gain.setTargetAtTime(firing&&sound&&state==='play'?.16:0,audio.currentTime,.038);
  if(typeof frog.userData.animate==='function')frog.userData.animate(reduced?0:t/1000,wet);
  updateDrops(dt);renderer.render(scene,camera);
 });
}
