import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export const PEDESTAL_Y = 1.03;
const palette = {salvia:0x61705a, grouting:0x878570, moss:0x3b5345};
function tex(draw,size=512){
 const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');draw(x,size);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
function rng(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
function ceramic(grout, rgb, columns, rows){
 return tex((x,s)=>{const r=rng(311);x.fillStyle=grout;x.fillRect(0,0,s,s);
 const w=s/columns,h=s/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const d=r()*16-8;const tint=(k)=>'rgb('+rgb.map(v=>Math.round(Math.max(0,Math.min(255,v+d+k)))).join(',')+')';
  const px=i*w+2,py=j*h+2,g=x.createLinearGradient(px,py,px+w,py+h);g.addColorStop(0,tint(11));g.addColorStop(.32,tint(2));g.addColorStop(.95,tint(-8));x.fillStyle=g;x.beginPath();x.roundRect(px,py,w-4,h-4,3);x.fill();
  x.strokeStyle='#fff6d329';x.beginPath();x.moveTo(px+3,py+h-7);x.lineTo(px+3,py+4);x.lineTo(px+w-8,py+4);x.stroke();
  for(let n=0;n<60;n++){x.fillStyle=r()>.45?'#ffffff0c':'#2a341d0d';x.fillRect(px+4+r()*(w-10),py+4+r()*(h-10),r()*2+.3,r()*2+.3);}
 }});
}
function pebble(){
 return tex((x,s)=>{const r=rng(998); x.fillStyle='#c0ad85';x.fillRect(0,0,s,s);
 for(let i=0;i<6000;i++){x.fillStyle=['#fff5d54a','#633c201c','#725a3c34','#f0d8a65d'][i%4];x.beginPath();x.ellipse(r()*s,r()*s,r()*1.9+.3,r()*1.3+.3,r()*6.28,0,6.28);x.fill();}
 });
}
export function makeRoom(scene,renderer){
 const env = new RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer);
 const envTarget=pmrem.fromScene(env,.025);scene.environment=envTarget.texture;scene.environmentIntensity=.65;scene.environmentRotation.y=.6;pmrem.dispose();env.dispose();
 scene.background=new T.Color(0x8a9878);scene.fog=new T.Fog(0x79816c,12,25);
 const ambient=new T.HemisphereLight(0xfff3d1,0x47604a,2.05);scene.add(ambient);
 const sun=new T.DirectionalLight(0xffe6b7,3.2);sun.position.set(-2.6,4,-3.1);sun.target.position.set(.3,1.15,0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-4;sun.shadow.camera.right=4;sun.shadow.camera.top=4;sun.shadow.camera.bottom=-4;sun.shadow.camera.far=14;sun.shadow.normalBias=.022;sun.shadow.bias=-.0004;sun.shadow.radius=2.8;scene.add(sun,sun.target);
 const bounce=new T.DirectionalLight(0xffead0,1.06);bounce.position.set(1.5,2.4,4);scene.add(bounce);
 const soft=new T.PointLight(0xffd89b,11,8,2);soft.position.set(2.6,2.55,-1.2);scene.add(soft);
 const s=scene;
 const mat=(color,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const add=(geo,m,x,y,z,parent=s)=>{const ob=new T.Mesh(geo,m);ob.position.set(x,y,z);ob.receiveShadow=true;ob.castShadow=true;parent.add(ob);return ob;};
 const box=(w,h,d,m,x,y,z,parent=s)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
 const cyl=(r1,r2,h,m,x,y,z, seg=64)=>add(new T.CylinderGeometry(r1,r2,h,seg),m,x,y,z);
 const floorMap=ceramic('#4b5046',[105,121,105],4,4);floorMap.repeat.set(5,5);
 const floor = add(new T.PlaneGeometry(24,24),new T.MeshStandardMaterial({map:floorMap,roughness:.72}),0,0,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
 const wallMap=ceramic('#777361',[145,157,132],7,7);wallMap.repeat.set(2.6,1.58);
 const wall=new T.MeshStandardMaterial({map:wallMap,roughness:.53,metalness:.02});
 const plank=mat(0x79634a,.62), brass=mat(0xad8550,.28,.68), black=mat(0x38483b,.8);
 // Build an actual opening through the back wall so the sun can illuminate the sink.
 const backBox=(w,h,d,x,y,z)=>{const m=box(w,h,d,wall,x,y,z),p=m.geometry.getAttribute("position"),uv=m.geometry.getAttribute("uv");for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+x)/10.4,(p.getY(i)+y)/4.6);return m;};
 const windowX=-1.53, windowY=2.69, wallZ=-3.49, radius=1.35;
 backBox(5.82,4.6,.2,2.74,2.3,wallZ);backBox(1.98,4.6,.2,-3.87,2.3,wallZ);
 backBox(2.68,1.34,.2,windowX,.67,wallZ);backBox(2.68,.56,.2,windowX,4.32,wallZ);
 for(let i=0;i<42;i++){
  const dx=(i-20.5)*.064,dy=Math.sqrt(Math.max(0,radius**2-dx**2));
  const h=radius-dy;if(h<.005)continue;
  const a=backBox(.068,h+.015,.2,windowX+dx,windowY+dy+h/2,wallZ);a.castShadow=true;
  backBox(.068,h+.015,.2,windowX+dx,windowY-dy-h/2,wallZ);
 }
 const border=add(new T.TorusGeometry(radius,.083,16,96),plank,windowX,windowY,wallZ+.13);
 const inner=add(new T.TorusGeometry(radius-.084,.022,12,96),brass,windowX,windowY,wallZ+.16);
 const look=tex((ctx,size)=>{
  const g=ctx.createLinearGradient(0,0,0,size);g.addColorStop(0,'#f9e3ac');g.addColorStop(.45,'#d4ddad');g.addColorStop(1,'#728768');ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
  const rnd=rng(3366);
  for(let i=0;i<200;i++){const xx=rnd()*size,yy=size*(.33+rnd()*.8),r=7+rnd()*44;const t=ctx.createRadialGradient(xx,yy,0,xx,yy,r);t.addColorStop(0,['#f5f4b14f','#56765358','#9aaa6b72','#4363474e'][i%4]);t.addColorStop(1,'#64785400');ctx.fillStyle=t;ctx.fillRect(xx-r,yy-r,2*r,2*r);}
 },1024);
 const pane=add(new T.CircleGeometry(radius-.085,96),new T.MeshBasicMaterial({map:look}),windowX,windowY,wallZ-.36);
 pane.castShadow=false;pane.receiveShadow=false;
 box(.05,radius*1.95,.1,plank,windowX,windowY,wallZ+.14);box(radius*1.95,.045,.1,plank,windowX,windowY-.12,wallZ+.14);
 box(.16,5,10.0,wall,-4.88,2.5,.65);box(.16,5,10.0,wall,5.66,2.5,.65);
 box(10.4,.1,.19,plank,.35,.12,-3.36);box(10.4,.09,.22,plank,.35,4.56,-3.35);
 // Travertine sink with recessed softly rounded bowl, rotating-profile geometry.
 const stoneMap=pebble();const stone=new T.MeshStandardMaterial({map:stoneMap,roughness:.58,color:0xead5ae});
 const stoneLight=new T.MeshStandardMaterial({map:stoneMap,color:0xffebc7,roughness:.41});
 const profile=[[0,.63],[.57,.63],[1.17,.68],[1.42,.79],[1.54,.99],[1.54,1.10],[1.49,1.15],[1.42,1.13],[1.35,1.01],[1.23,.90],[1.05,.86],[0,.86]].map(([x,y])=>new T.Vector2(x,y));
 const sink=add(new T.LatheGeometry(profile,128),stoneLight,0,0,0);sink.scale.z=.79;sink.material.side=T.DoubleSide;
 cyl(.63,.84,.65,stone,0,.34,0);
 cyl(.864,.866,.045,stone,0,.028,0);
 const platform=cyl(1.02,1,.19,stone,0,.936,.04,96);platform.scale.z=.76;
 const pool=add(new T.CircleGeometry(1.27,72),new T.MeshPhysicalMaterial({color:0x9eac85,roughness:.18,metalness:.25,clearcoat:1,transparent:true,opacity:.63}),0,.907,0);
 pool.rotation.x=-Math.PI/2;pool.scale.y=.79;pool.castShadow=false;
 const drain=add(new T.RingGeometry(.046,.092,30),brass,0,.918,.83);drain.rotation.x=-Math.PI/2;drain.castShadow=false;
 // Tap, hand knobs and terrazzo accents.
 cyl(.075,.09,.17,brass,-.89,1.05,-.81);
 const faucet=new T.CatmullRomCurve3([[-.89,1.09,-.81],[-.89,1.42,-.81],[-.89,1.63,-.75],[-.89,1.65,-.60],[-.89,1.56,-.48]].map(p=>new T.Vector3(...p)));
 add(new T.TubeGeometry(faucet,32,.028,14,false),brass,0,0,0);
 cyl(.055,.065,.055,brass,-.89,1.57,-.49);
 [-1.05,-.72].forEach(x=>{cyl(.042,.060,.073,brass,x,1.06,-.85);const h=box(.103,.023,.030,brass,x,1.108,-.85);h.rotation.y=.3});
 // Floating shelf, amber glass, towels, and tropical foliage.
 box(2.52,.081,.47,plank,2.72,1.54,-3.14);
 for(const x of [1.84,3.61])box(.055,.27,.30,brass,x,1.40,-3.28);
 const glass=new T.MeshPhysicalMaterial({color:0x865b35,roughness:.18,metalness:.04,clearcoat:1});
 for(const [x,r,h] of [[2.0,.10,.31],[2.25,.075,.24],[2.48,.056,.16]]){
  cyl(r,r,h,glass,x,1.59+h/2,-3.12);cyl(r*.52,r*.64,h*.16,brass,x,1.59+h*1.06,-3.12);
  const label=cyl(r+.001,r+.001,h*.38,mat(0xcdbd8f),x,1.59+h*.45,-3.12,32);label.castShadow=false;
 }
 for(let i=0;i<3;i++){let o=box(.62,.075,.37,mat([0xd5bd8c,0xe0c59b,0x9ca58b][i],.95),3.42,1.62+i*.08,-3.10);o.rotation.y=.055-i*.085}
 const leafMats=[0x3e6b48,0x648759,0x42694a,0x7c9759].map(color=>new T.MeshPhysicalMaterial({color,roughness:.45,clearcoat:.3,side:T.DoubleSide}));
 const potMat=mat(0xa97153,.78);
 function plant(x,z,y,scale,seed){
  const rand=rng(seed);
  cyl(.31*scale,.23*scale,.46*scale,potMat,x,y+.23*scale,z);
  cyl(.315*scale,.318*scale,.055*scale,potMat,x,y+.425*scale,z);
  cyl(.285*scale,.28*scale,.025*scale,black,x,y+.453*scale,z);
  for(let i=0;i<16;i++){
   const angle=i*2.4, length=(.48+rand()*.55)*scale, high=(.37+rand()*.62)*scale;
   const dir=new T.Vector3(Math.cos(angle),0,Math.sin(angle)), side=new T.Vector3(-dir.z,0,dir.x);
   const base=new T.Vector3(x,y+.45*scale,z), a=base.clone().addScaledVector(dir,length*.33).add(new T.Vector3(0,high,0));
   add(new T.TubeGeometry(new T.CatmullRomCurve3([base,base.clone().lerp(a,.55).add(new T.Vector3(0,.10*scale,0)),a]),9,.012*scale,6,false),leafMats[2],0,0,0);
   const pos=[],indices=[];const steps=14;
   for(let j=0;j<=steps;j++){const t=j/steps, width=Math.pow(Math.sin(t*Math.PI),.74)*(.13+rand()*.02)*scale;
    for(const f of [-1,0,1]){const v=a.clone().addScaledVector(dir,t*length*.88).addScaledVector(side,width*f);v.y+=Math.sin(t*Math.PI)*.18*scale-t*t*.37*scale-Math.abs(f)*width*.22;pos.push(v.x,v.y,v.z);}
   }
   for(let j=0;j<steps;j++) for(let k=0;k<2;k++){const n=j*3+k;indices.push(n,n+3,n+1,n+1,n+3,n+4);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();
   add(geo,leafMats[i%4],0,0,0);
  }
 }
 plant(3.5,-1.74,0,1.35,111);plant(-2.84,-2.17,0,.96,227);plant(2.88,-3.11,1.60,.61,271);
 // A few soap bars and contrasting trim on the near side of the bath.
 const soap=mat(0xe0bb70,.58);
 const dish=cyl(.18,.156,.035,mat(0x587c70),.92,1.08,-.57,48);dish.scale.z=.67;
 const bar=box(.22,.08,.13,soap,.92,1.128,-.57);bar.rotation.y=-.2;
 return {sun,pool};
}
