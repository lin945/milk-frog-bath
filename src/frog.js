import * as T from 'three';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const yellow=new T.Color(0xf5bc20), belly=new T.Color(0xf1d59c), amber=new T.Color(0xdf9b28);
const dark=new T.Color(0x504725), warm=new T.Color(0xaa8539);
const ring=new T.Color(0x87a653), rim=new T.Color(0x537d3c), inner=new T.Color(0x477749);
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);

// Y, transverse width, front depth, rear depth, center (Z). The single
// sculpt runs from the hips to the top of the head, with no neck joint.
const profile=[
 [.447,.003,.006,.006,-.046],
 [.465,.115,.136,.122,-.043],
 [.508,.223,.262,.211,-.052],
 [.587,.311,.330,.257,-.060],
 [.711,.371,.369,.297,-.059],
 [.853,.402,.376,.309,-.047],
 [.989,.401,.343,.304,-.058],
 [1.114,.368,.295,.277,-.069],
 [1.243,.303,.220,.250,-.070],
 [1.355,.244,.152,.209,-.066],
 [1.460,.203,.128,.174,-.043],
 [1.543,.184,.160,.162,-.019],
 [1.626,.184,.193,.158,-.009],
 [1.700,.174,.174,.152,-.006],
 [1.762,.145,.140,.134,-.008],
 [1.808,.100,.094,.094,-.011],
 [1.840,.048,.048,.044,-.015],
 [1.850,.001,.001,.001,-.015],
];
function shape(y){
 let i=0;while(i<profile.length-2&&profile[i+1][0]<y)i++;
 const a=profile[i], b=profile[i+1], p=profile[Math.max(0,i-1)], q=profile[Math.min(profile.length-1,i+2)];
 const span=b[0]-a[0], t=T.MathUtils.clamp((y-a[0])/span,0,1), t2=t*t,t3=t2*t;
 return a.slice(1).map((_,j)=>{
  const k=j+1, adj=(b[k]-p[k])/(b[0]-p[0]), next=(q[k]-a[k])/(q[0]-a[0]);
  return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*adj*span+(-2*t3+3*t2)*b[k]+(t3-t2)*next*span;
 });
}
function skinAt(x,y){
 const [rx,front,,zc]=shape(y);
 const az=Math.asin(T.MathUtils.clamp(x/Math.max(rx,.001),-.998,.998));
 return zc+front*Math.cos(az);
}
function geometry(pos,colors,indices){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function sculpt(){
 const pos=[],col=[],idx=[],slices=128,segments=192,paint=new T.Color();
 for(let i=0;i<=segments;i++){
  const y=T.MathUtils.lerp(profile[0][0],profile.at(-1)[0],i/segments);
  const [rx,front,rear,z0]=shape(y);
  for(let j=0;j<=slices;j++){
   const theta=2*Math.PI*j/slices, cos=Math.cos(theta), x=rx*Math.sin(theta), z=z0+(cos>0?front:rear)*cos;
   pos.push(x,y,z);
   paint.copy(yellow).lerp(amber,(1-smooth(.48,1.24,y))*.31);
   // The cream shape belongs to the body surface, not a floating oval.
   const span=Math.hypot(x/(.347+.025*smooth(.7,1.16,y)),(y-.951)/.285);
   const cream=cos>.25?(1-smooth(.96,1.022,span))*smooth(.28,.51,cos):0;
   paint.lerp(belly,cream*.995);col.push(paint.r,paint.g,paint.b);
   if(i<segments&&j<slices){const a=i*(slices+1)+j,b=a+slices+1;idx.push(a,a+1,b,b,a+1,b+1);}
  }
 }
 const g=geometry(pos,col,idx);
 const n=g.getAttribute('normal');
 for(let i=0;i<=segments;i++){
  const a=i*(slices+1),b=a+slices;
  const normal=v(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
  for(const j of [a,b])n.setXYZ(j,normal.x,normal.y,normal.z);
 }
 return g;
}
function appendage(points,thickness,width,part){
 const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
 const pos=[],col=[],idx=[],paint=new T.Color(),N=56,S=36;
 for(let i=0;i<=N;i++){
  const t=i/N,p=path.getPoint(t),axis=path.getTangent(t);
  const b=v(0,0,1).addScaledVector(axis,-axis.z).normalize(),a=v(0,0,0).crossVectors(b,axis).normalize();
  const segment=t*(thickness.length-1),k=Math.min(thickness.length-2,Math.floor(segment)), f=segment-k;
  const radius=T.MathUtils.lerp(thickness[k],thickness[k+1],f);
  const shade=part==='arm'?smooth(.78,.95,t):smooth(.67,1,t);
  for(let j=0;j<=S;j++){
   const phi=2*Math.PI*j/S, s=p.clone().addScaledVector(a,Math.cos(phi)*radius).addScaledVector(b,Math.sin(phi)*radius*width);
   pos.push(s.x,s.y,s.z);
   paint.copy(yellow).lerp(amber,.24+t*.18).lerp(warm,shade).lerp(dark,shade*(part==='arm'?.79:.43));
   col.push(paint.r,paint.g,paint.b);
   if(i<N&&j<S){const k=i*(S+1)+j,l=k+S+1;idx.push(k,k+1,l,l,k+1,l+1);}
  }
 }
 let g=geometry(pos,col,idx);
 // Ensure front-facing normals regardless of curve direction.
 const at=Math.floor(N*.4)*(S+1)+Math.floor(S*.25),a=g.getAttribute('position'),n=g.getAttribute('normal'),center=path.getPoint(.4);
 if(v(a.getX(at),a.getY(at),a.getZ(at)).sub(center).dot(v(n.getX(at),n.getY(at),n.getZ(at)))<0){
  for(let j=0;j<idx.length;j+=3)[idx[j+1],idx[j+2]]=[idx[j+2],idx[j+1]];
  g=geometry(pos,col,idx);
 }
 return g;
}
function softColors(g,from,to,attr='z'){
 const p=g.getAttribute('position'),values=[],c=new T.Color();
 for(let i=0;i<p.count;i++){
  const t=attr==='z'?smooth(-.9,.75,p.getZ(i)):smooth(-.9,.8,p.getY(i));
  c.copy(from).lerp(to,t);values.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(values,3));return g;
}
function irisGeometry(cx,cy){
 const pos=[],colors=[],idx=[],c=new T.Color(),sides=80,steps=44;
 for(let i=0;i<=steps;i++){
  const r=Math.max(.0001,i/steps);
  for(let j=0;j<=sides;j++){
   const a=j*2*Math.PI/sides, x=cx+Math.cos(a)*.050*r, y=cy+Math.sin(a)*.052*r;
   const lift=.0016+(1-r*r)*.017;
   pos.push(x,y,skinAt(x,y)+lift);
   const fiber=Math.sin(a*25+.42*r)*.029+Math.sin(a*13)*.023;
   c.copy(inner).lerp(ring,smooth(.49,.78,r)).lerp(rim,smooth(.88,1,r));
   c.multiplyScalar(1+.13*Math.sin(a)+fiber);
   c.lerp(new T.Color(0x101610),1-smooth(.492,.515,r));
   colors.push(c.r,c.g,c.b);
   if(i<steps&&j<sides){const k=i*(sides+1)+j,l=k+sides+1;idx.push(k,l,k+1,l,l+1,k+1);}
  }
 }
 return geometry(pos,colors,idx);
}
export function createFrog(){
 const frog=new T.Group(), eyes=[];
 frog.name='奶蛙 · yellow pear-shaped character';
 const skin=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.58,clearcoat:.19,clearcoatRoughness:.32,envMapIntensity:.65});
 const eyeMat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.47,clearcoat:.13,clearcoatRoughness:.44,envMapIntensity:.23,specularIntensity:.43});
 const mouthMat=new T.MeshStandardMaterial({color:0x63421e,roughness:.73});
 const put=(name,g,m,parent=frog)=>{
  const mesh=new T.Mesh(g,m);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 put('continuous pear body skin',sculpt(),skin);
 for(const s of [-1,1]){
  const mirror=points=>points.map(([x,y,z])=>[s*x,y,z]);
  put('arm skin',appendage(mirror([[.182,1.302,-.040],[.243,1.256,-.045],[.322,1.172,-.036],[.408,1.016,-.007],[.454,.823,.060],[.450,.693,.105],[.433,.618,.124]]),[.036,.065,.100,.099,.080,.053,.027],.82,'arm'),skin);
  put('leg skin',appendage(mirror([[.181,.684,-.048],[.217,.567,-.034],[.236,.448,-.035],[.253,.298,-.033],[.266,.160,-.003],[.280,.059,.062]]),[.085,.118,.116,.084,.059,.042],.87,'leg'),skin);
  const palm=put('olive hand',softColors(new T.SphereGeometry(1,32,24),dark,warm,'y'),skin);
  palm.position.set(s*.441,.639,.125);palm.scale.set(.043,.073,.044);palm.rotation.z=-s*.25;
  for(let f=0;f<3;f++){
   const hand=put('rounded fingers',softColors(new T.SphereGeometry(1,20,14),dark,warm,'y'),skin);
   hand.position.set(s*(.415+f*.017),.602+f*.004,.150+f*.004);hand.scale.set(.013,.033-f*.004,.018);hand.rotation.z=-s*(.39+f*.02);
  }
  const foot=put('olive foot',softColors(new T.SphereGeometry(1,48,30),warm,dark),skin);
  foot.position.set(s*.287,.046,.117);foot.scale.set(.091,.045,.135);foot.rotation.y=s*.18;
  for(let f=0;f<3;f++){
   const toe=put('rounded toes',softColors(new T.SphereGeometry(1,26,16),warm,dark),skin);
   toe.position.set(s*(.241+f*.041),.031,.213+(.028-f*.010));toe.scale.set(.031,.029,.051-f*.004);toe.rotation.y=s*.15;
  }
  const cx=.109*s,cy=1.704;
  const eyeGeom=irisGeometry(cx,cy);
  const eye=put('flat green iris and black pupil',eyeGeom,eyeMat);
  const anchor=v(cx,cy,skinAt(cx,cy));
  eyeGeom.translate(-anchor.x,-anchor.y,-anchor.z);eye.position.copy(anchor);
  eye.castShadow=false;eyes.push(eye);
 }
 const mouthPoints=[];
 for(let i=0;i<13;i++){
  const x=(i/12-.5)*.120,y=1.609+(.0045*Math.pow(x/.06,2));
  mouthPoints.push(v(x,y,skinAt(x,y)+.0033));
 }
 put('tiny warm mouth line',new T.TubeGeometry(new T.CatmullRomCurve3(mouthPoints),36,.0034,8,false),mouthMat).castShadow=false;
 frog.userData.animate=(t,wet=0)=>{
  skin.roughness=.58-wet*.22;skin.clearcoat=.19+wet*.36;skin.clearcoatRoughness=.32-wet*.14;
  const phase=(t+.12)%8.2,blink=Math.max(0,1-Math.abs(phase-7.6)/.115);
  for(const e of eyes)e.scale.y=1-blink*.88;
 };
 return frog;
}
