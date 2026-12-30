'use strict';
const $=id=>document.getElementById(id), TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- scene ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
/* a lamp that does not reach a spot, or sits behind it, adds nothing: skip the maths instead of adding zero */
THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\( directLight, geometry, material, reflectedLight \);/g,'if(directLight.visible&&dot(geometry.normal,directLight.direction)>0.){RE_Direct( directLight, geometry, material, reflectedLight );}').replace(/directLight\.visible && receiveShadow/g,'directLight.visible && receiveShadow && dot(geometry.normal,directLight.direction)>0.').replace(/all\( bvec2\( directLight\.visible, receiveShadow \) \)/g,'(directLight.visible&&receiveShadow&&dot(geometry.normal,directLight.direction)>0.)');
const scene=new THREE.Scene();scene.matrixAutoUpdate=false;scene.background=new THREE.Color(0x0b111a);scene.fog=new THREE.FogExp2(0x0b111a,0.022);
const cam=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.05,300);cam.rotation.order='YXZ';scene.add(cam);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
const hemi=new THREE.HemisphereLight(0x8ea6cc,0x2a2018,0.55);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xaec4ee,1.1);moon.position.set(-18,32,-34);moon.target.position.set(0,0,-10);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:100});moon.shadow.bias=-0.0006;scene.add(moon,moon.target);
const torch=new THREE.SpotLight(0xfff0d0,1.1,30,0.5,0.7,1.4);scene.add(torch,torch.target);

/* ---------- materials ---------- */
let seed=7;const sr=()=>(seed=(seed*16807)%2147483647)/2147483647;
function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
/* smooth random hills that repeat at the edges, several sizes on top of each other. 0..1 */
function octaves(s,list){const o=new Float32Array(s*s);let sum=0;for(const[n,a]of list){sum+=a;const v=new Float32Array(n*n);for(let i=0;i<v.length;i++)v[i]=sr();const xi=new Int32Array(s),xj=new Int32Array(s),xf=new Float32Array(s);for(let x=0;x<s;x++){const f=x/s*n,i=f|0,t=f-i;xi[x]=i;xj[x]=(i+1)%n;xf[x]=t*t*(3-2*t)}
  for(let y=0;y<s;y++){const r0=xi[y]*n,r1=xj[y]*n,ty=xf[y];for(let x=0;x<s;x++){const a0=v[r0+xi[x]],b0=v[r0+xj[x]],a1=v[r1+xi[x]],b1=v[r1+xj[x]],tx=xf[x],p=a0+(b0-a0)*tx,q=a1+(b1-a1)*tx;o[y*s+x]+=(p+(q-p)*ty)*a}}}for(let i=0;i<o.length;i++)o[i]/=sum;return o}
/* reads light and dark in a picture as high and low and turns that into a surface the light can catch on */
function normalFrom(c,k){const s=c.width,g=c.getContext('2d'),d=g.getImageData(0,0,s,s).data,h=new Float32Array(s*s);for(let i=0;i<h.length;i++)h[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;const o=document.createElement('canvas');o.width=o.height=s;const q=o.getContext('2d'),m=q.createImageData(s,s),e=m.data,M1=s-1,f=k*s/128;
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const l=h[y*s+(x-1&M1)],r=h[y*s+(x+1&M1)],u=h[(y-1&M1)*s+x],b=h[(y+1&M1)*s+x],nx=(l-r)*f,ny=(b-u)*f,z=1/Math.sqrt(nx*nx+ny*ny+1),i=(y*s+x)*4;e[i]=(nx*z*.5+.5)*255;e[i+1]=(ny*z*.5+.5)*255;e[i+2]=(z*.5+.5)*255;e[i+3]=255}
  q.putImageData(m,0,0);const t=new THREE.CanvasTexture(o);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
/* years of weather over a clean pattern: patches of damp and fade, fine grit */
const aged=new Map();function weather(t){if(aged.has(t))return aged.get(t);const src=t.image;if(!src||!src.getContext)return t;const s=512,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,s,s);const a=octaves(s,[[4,.55],[11,.35],[37,.3],[170,.34]]),b=octaves(s,[[3,.6],[9,.4]]),d=g.getImageData(0,0,s,s),e=d.data;for(let i=0;i<a.length;i++){const k=.66+a[i]*.66,w=(b[i]-.5)*20;e[i*4]=e[i*4]*k+w;e[i*4+1]=e[i*4+1]*k+w*.55;e[i*4+2]=e[i*4+2]*k-w*.5}g.putImageData(d,0,0);const n=t.clone();n.image=c;n.source=new THREE.Source(c);n.needsUpdate=true;aged.set(t,n);return n}
const speckle=(base,dots,n,r)=>canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);for(let i=0;i<n;i++){g.fillStyle=dots[i%dots.length];g.globalAlpha=sr()*0.5;const d=1+sr()*r;g.fillRect(sr()*s,sr()*s,d,d)}g.globalAlpha=1});
const loader=new THREE.TextureLoader();
function file(name,color,rx,ry){const t=loader.load('assets/'+name);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.encoding=THREE.sRGBEncoding;t.repeat.set(rx||1,ry||1);return t}
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:0.85,metalness:0},o));
const mat=(c,extra)=>std(Object.assign({color:c},extra));
const wallpaper=canvasTex(256,(g,s)=>{g.fillStyle='#6d6a55';g.fillRect(0,0,s,s);for(let x=0;x<s;x+=32){g.fillStyle='#625f4b';g.fillRect(x,0,14,s);g.fillStyle='#7c775e';g.fillRect(x+22,0,2,s)}
  for(let i=0;i<900;i++){g.fillStyle='rgba(30,22,10,'+sr()*0.12+')';g.beginPath();g.arc(sr()*s,sr()*s,sr()*7,0,TAU);g.fill()}});
//@include world.js
const STEP=0.45;
function groundAt(p,r){let g=0;for(const w of walls){if(w.h<=g||w.h>p.y+STEP)continue;const dx=p.x-clamp(p.x,w.x0,w.x1),dz=p.z-clamp(p.z,w.z0,w.z1);if(dx*dx+dz*dz<r*r)g=w.h}return g}
function topAt(x,z,under){let t=null;for(const w of walls)if(x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1&&w.y0<under&&(!t||w.h>t.h))t=w;return t}
/* tall: for players. Anything over head height counts as endless, so nobody ends up on a roof or over the edge of the map */
const TOO_HIGH=2.45;
function collide(p,r,tall){
  const y=p.y||0;
  for(const w of walls){
    if(y>=w.h-STEP&&!(tall&&w.h>TOO_HIGH)||y+1.6<=w.y0)continue;
    const nx=clamp(p.x,w.x0,w.x1),nz=clamp(p.z,w.z0,w.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;
    if(d2>=r*r)continue;
    if(d2>1e-6){const d=Math.sqrt(d2);p.x=nx+dx/d*r;p.z=nz+dz/d*r}
    else{const o=[p.x-w.x0+r,w.x1-p.x+r,p.z-w.z0+r,w.z1-p.z+r],m=Math.min(...o),k=o.indexOf(m);
      if(k===0)p.x-=m;else if(k===1)p.x+=m;else if(k===2)p.z-=m;else p.z+=m}
  }
  const b=AREAS[area].bounds;p.x=clamp(p.x,b[0]+1,b[1]-1);p.z=clamp(p.z,b[2]+1,b[3]-1);
}

/* ---------- characters: one rigged soldier model, rotted for the zombies ---------- */
let soldier=null;const waiting=[];
const ready_=()=>{if(soldier||!ready_.s||!headGeo||!lightIdx||lightIdx.head&&!headLow||!(faceTex.image&&faceTex.image.width))return;soldier=ready_.s;soldier.scene.traverse(o=>{if(o.isMesh&&o.material.map&&(!bodyImg||o.geometry.attributes.position.count>1000)){bodyImg=o.material.map.image;bodyNor=o.material.normalMap}});waiting.splice(0).forEach(dress);setTimeout(warmUp,200)};setTimeout(function again(){ready_();if(!soldier)setTimeout(again,60)},60);
new THREE.GLTFLoader().load('assets/Soldier.glb',g=>{ready_.s=g},undefined,e=>console.error('model failed to load',e));new THREE.GLTFLoader().load('assets/Head.glb',g=>{g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh){headGeo=trimHead(o.geometry);const w=()=>{if(!lightIdx)return setTimeout(w,40);if(lightIdx.head){const q=o.geometry.clone();q.setIndex(lightIdx.head);headLow=trimHead(q)}};w()}})},undefined,e=>console.error('head failed to load',e));
function person(tint,unused,zombie,kind){
  const root=new THREE.Group(),c={root,zombie,kind:kind||0,tint,phase0:rnd(0,6),phase:rnd(0,6),body:null};scene.add(root);
  if(soldier)dress(c);else waiting.push(c);return c;
}
const skins=new Map();
function skin(src,tint,zombie){const key=src.uuid+tint;if(!skins.has(key)){const m=src.clone();m.color=new THREE.Color(tint);m.roughness=0.9;
  skins.set(key,m)}return skins.get(key)}
const eyeMat=new THREE.MeshBasicMaterial({color:0xffa21a}),eyeGeo=new THREE.SphereGeometry(0.022,6,6);
/* a rotting body built over the soldier's skeleton, so it keeps his walk and run */
function hide(base,marks){return canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);
  for(const[color,n,r,alpha]of marks)for(let i=0;i<n;i++){g.fillStyle=color;g.globalAlpha=alpha*(0.4+Math.random()*0.6);g.beginPath();g.ellipse(Math.random()*s,Math.random()*s,r*Math.random()+1,r*Math.random()*0.7+1,Math.random()*3,0,TAU);g.fill()}g.globalAlpha=1})}
const flesh=hide('#8c9178',[['#6a7058',140,30,.3],['#a7a48c',60,20,.25],['#514450',40,8,.35],['#4e0c08',7,9,.7]]);
const Z_MAT={
 skin:std({map:flesh,bumpMap:flesh,bumpScale:0.012,roughness:0.75}),
 shirts:['#4b4a38','#55483a','#3c4446'].map(c=>std({map:hide(c,[['#1c160f',90,34,.35],['#4c0a06',8,26,.85],['#2a2015',500,3,.5]]),roughness:1})),
 pants:std({map:hide('#2e2c28',[['#141210',140,18,.7],['#4a3a24',60,16,.5],['#4e0a06',14,18,.9]]),roughness:1}),
 gore:std({color:0x4a0604,roughness:0.35}),bone:std({color:0xb5a98a,roughness:0.6}),hole:std({color:0x0b0503,roughness:1}),
 boot:std({color:0x17120d,roughness:0.8}),hair:std({color:0x1d1710,roughness:1})};
const helmGeo=new THREE.SphereGeometry(1,14,7,0,TAU,0,Math.PI/2);
const unit={ball:new THREE.SphereGeometry(1,12,9),tube:new THREE.CylinderGeometry(1,0.78,1,10,1),spike:new THREE.ConeGeometry(1,1,6)};
function skull(){const g=new THREE.SphereGeometry(1,28,22),p=g.attributes.position,v=new THREE.Vector3();
  const dent=(x,y,z,r,d)=>Math.max(0,1-Math.hypot(v.x-x,v.y-y,v.z-z)/r)*d;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
    let k=1-dent(-0.38,0.08,-0.92,0.42,0.34)-dent(0.38,0.08,-0.92,0.42,0.34)-dent(-0.7,-0.3,-0.65,0.45,0.2)-dent(0.7,-0.3,-0.65,0.45,0.2)+dent(0,0.3,-0.95,0.5,0.12)+dent(0,-0.12,-1,0.22,0.16);
    const chin=v.y<-0.2?1+(v.y+0.2)*0.45:1;p.setXYZ(i,v.x*k*chin,v.y*k,v.z*k*(v.y<-0.55?0.8:1))}
  g.computeVertexNormals();return g}
const skullGeo=skull();
/* builds the pieces on the skeleton, then bakes them into one mesh. A handful of bodies are shared by the whole horde */
function zombieParts(c){
  const made=[];
  const root=c.root,keep={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone()};
  root.position.set(0,0,0);root.quaternion.identity();root.scale.set(1,1,1);root.updateWorldMatrix(true,true);
  const bone=n=>c.body.getObjectByName('mixamorig'+n),at=n=>bone(n).getWorldPosition(new THREE.Vector3()),V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const shirt=Z_MAT.shirts[Math.random()*3|0],bare=Math.random()<0.5?-1:1;
  function part(geo,m,pos,scale,on,quat,shadow){const o=new THREE.Mesh(geo,m);o.position.copy(pos);o.scale.copy(scale);if(quat)o.quaternion.copy(quat);o.castShadow=!!shadow;o.updateMatrix();made.push([o,on]);return o}
  const ball=(m,pos,x,y,z,on,shadow)=>part(unit.ball,m,pos,V(x,y,z),on,null,shadow);
  const limb=(m,a,b,r,on)=>{const d=b.clone().sub(a),len=d.length(),q=new THREE.Quaternion().setFromUnitVectors(V(0,-1,0),d.normalize());
    part(unit.tube,m,a.clone().add(b).multiplyScalar(0.5),V(r,len,r),on,q,true);ball(m,b,r*0.8,r*0.8,r*0.8,on)};
  const hips=at('Hips'),s1=at('Spine1'),s2=at('Spine2'),neck=at('Neck'),head=at('Head');
  /* torso: thin waist, hunched ribcage, torn open on one side */
  ball(Z_MAT.pants,hips,0.145,0.11,0.1,'Hips',true);
  ball(Z_MAT.skin,at('Spine').add(V(0,0.04,0)),0.125,0.15,0.09,'Spine');
  ball(shirt,s1.clone().add(V(0,0.06,0)),0.15,0.17,0.1,'Spine1',true);
  ball(shirt,s2.clone().add(V(0,0.07,0.015)),0.18,0.16,0.11,'Spine2',true);
  limb(Z_MAT.skin,s2.clone().add(V(0,0.16,0)),head.clone(),0.052,'Neck');
  /* head */
  const mid=head.clone().add(V(0,0.085,-0.015));
  part(headGeo,face('z1',ROT[1]),mid,V(1.06,1,1.06),'Head',null,true);for(const s of[-1,1])ball(eyeMat,mid.clone().add(V(s*.047,-.006,-.106)),.014,.0095,.009,'Head');
  ball(Z_MAT.gore,mid.clone().add(V(0,-.082,-.106)),.034,.017,.018,'Head');for(let i=-2;i<=2;i++)part(unit.spike,Z_MAT.bone,mid.clone().add(V(i*.011,-.078,-.122)),V(.005,.015,.005),'Head',new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI,0,0)));
  for(const[side,s]of[['Left',1],['Right',-1]]){
    /* arms: one sleeve torn off */
    const a=at(side+'Arm'),e=at(side+'ForeArm'),h=at(side+'Hand'),torn=(a.x<0?-1:1)===bare;
    ball(shirt,a,0.066,0.06,0.06,'Spine2');
    limb(torn?Z_MAT.skin:shirt,a,e,0.05,side+'Arm');limb(Z_MAT.skin,e,h,0.036,side+'ForeArm');
    const out=h.clone().sub(e).normalize(),across=V(0,0,1);
    ball(Z_MAT.skin,h.clone().addScaledVector(out,0.035),0.04,0.028,0.045,side+'Hand');
    for(let f=-1.5;f<=1.5;f++){const from=h.clone().addScaledVector(out,0.06).addScaledVector(across,f*0.022),tip=from.clone().addScaledVector(out,0.075).add(V(0,-0.035,0));
      limb(Z_MAT.skin,from,tip,0.011,side+'Hand')}
    /* legs */
    const u=at(side+'UpLeg'),k=at(side+'Leg'),ft=at(side+'Foot');
    limb(Z_MAT.pants,u,k,0.092,side+'UpLeg');limb(Z_MAT.pants,k,ft,0.068,side+'Leg');
    ball(Z_MAT.boot,ft.clone().add(V(0,-0.045,-0.055)),0.065,0.055,0.135,side+'Foot',true);
  }
  root.position.copy(keep.p);root.quaternion.copy(keep.q);root.scale.copy(keep.s);return made;
}
const flatM=std({vertexColors:true,roughness:.65}),plateM=std({color:0x3a3c3e,metalness:.7}),fatM=std({color:0x5d5540}),woundM=std({color:0x5a0a06});
/* brutes wear whatever they could bolt on */
function armor(c,made){if(c.kind<BRUTE)return;if(c.kind===BRUTE)return bloat(c,made);const at=n=>c.body.getObjectByName('mixamorig'+n).getWorldPosition(new THREE.Vector3()),add=(geo,n,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,plateM);o.position.copy(at(n)).add(new THREE.Vector3(x,y,z));o.scale.set(sx,sy,sz);o.updateMatrix();made.push([o,n])},b=new THREE.BoxGeometry(1,1,1);
  /* curved plates, so nothing on them reads as a box. half shells face front or back */
  const curve=(f,t)=>new THREE.CylinderGeometry(1,t||.9,1,14,1,false,f?Math.PI/2:-Math.PI/2,Math.PI),F=curve(1),B=curve(0),T=curve(1,.72),big=c.kind===KEEPER,cone=new THREE.ConeGeometry(1,1,9),ring=new THREE.TorusGeometry(1,.07,7,20);
  add(F,'Spine2',0,.05,-.02,.215,.3,.165);add(B,'Spine2',0,.05,.02,.215,.34,.15);for(let k=0;k<3;k++)add(F,'Spine1',0,.06-k*.075,-.01,.19-k*.008,.07,.15-k*.004);
  for(const s of['Left','Right']){for(let k=0;k<3;k++)add(unit.ball,s+'Arm',0,.045-k*.05,0,.125-k*.012,.05,.125-k*.012);add(T,s+'Leg',0,-.18,-.01,.082,.3,.092);add(unit.ball,s+'Leg',0,.0,-.045,.075,.075,.06);add(T,s+'UpLeg',0,-.19,-.01,.108,.3,.118);add(T,s+'ForeArm',0,0,-.0,.06,.12,.07)}
  add(helmGeo,'Head',0,.1,-.01,.155,.17,.17);add(b,'Head',0,.075,-.135,.17,.025,.03);add(b,'Head',0,.0,-.14,.03,.13,.025);for(const s of[-1,1])add(b,'Head',s*.095,-.01,-.09,.03,.13,.09);
  if(big){for(const s of['Left','Right'])for(let k=0;k<3;k++)add(cone,s+'Arm',0,.13,-.06+k*.06,.022,.16-Math.abs(k-1)*.04,.022);for(let k=0;k<7;k++){const a=k/7*Math.PI*2;add(cone,'Head',Math.cos(a)*.125,.27,Math.sin(a)*.14-.01,.018,.13,.018)}for(let k=0;k<4;k++)add(cone,'Spine2',0,.2-k*.1,.18,.026,.1,.04)}}
/* a brute is a butcher's yard on legs: huge gut hanging out, hump, no neck, tusks, a hook for one hand and rusty scrap nailed on */
function bloat(c,made){const at=n=>c.body.getObjectByName('mixamorig'+n).getWorldPosition(new THREE.Vector3()),add=(geo,m,n,x,y,z,sx,sy,sz,rx,rz)=>{const o=new THREE.Mesh(geo,m);o.position.copy(at(n)).add(new THREE.Vector3(x,y,z));o.scale.set(sx,sy,sz);o.rotation.set(rx||0,0,rz||0);o.updateMatrix();made.push([o,n])},b=new THREE.BoxGeometry(1,1,1),u=unit.ball,k=new THREE.ConeGeometry(1,1,8),t=new THREE.TorusGeometry(1,.16,7,18),h=new THREE.TorusGeometry(1,.2,7,16,4.1),bone=Z_MAT.bone;
  add(u,fatM,'Spine',0,.02,-.09,.235,.225,.215);add(u,fatM,'Hips',0,.02,-.07,.215,.13,.17);add(u,fatM,'Spine1',0,.06,-.06,.225,.17,.17);add(u,fatM,'Spine2',0,.1,.06,.25,.19,.17);add(u,fatM,'Neck',0,.03,.02,.14,.12,.13);
  add(u,woundM,'Spine',.05,.02,-.2,.12,.1,.1);for(let i=0;i<5;i++)add(t,woundM,'Spine',.02+(i%2)*.07,-.02-i*.035,-.29+Math.abs(i-2)*.012,.045,.03,.045,1.3,i);for(let i=0;i<4;i++)add(k,bone,'Spine',-.02+i*.045,.1,-.27,.011,.09,.011,2.7,.2-i*.15);
  for(const s of['Left','Right']){const q=s==='Left'?-1:1;add(u,fatM,s+'Arm',0,0,0,.115,.1,.11);add(u,fatM,s+'ForeArm',0,0,0,.085,.075,.085);add(u,fatM,s+'UpLeg',0,-.12,0,.135,.2,.14);add(u,fatM,s+'Leg',0,-.1,.02,.095,.16,.1);for(let i=0;i<3;i++)add(k,bone,s+'Arm',q*0+(i-1)*.05,.12,.02,.017,.13,.017,0,(i-1)*-.35)}
  add(b,plateM,'Spine2',.12,.12,-.12,.16,.2,.02,0,.2);for(let i=0;i<3;i++)add(u,plateM,'Spine2',.07+i*.05,.18-i*.05,-.135,.014,.014,.014);add(t,plateM,'Spine1',0,.02,-.03,.235,.235,.22,1.5);
  add(u,fatM,'Head',0,.0,-.05,.11,.055,.09);add(u,fatM,'Head',0,.02,-.02,.125,.07,.1);for(const s of[-1,1]){add(k,bone,'Head',s*.055,.045,-.13,.014,.1,.014,.25,s*-.3);add(b,fatM,'Head',s*.045,.125,-.095,.07,.022,.04,0,s*.45)}for(let i=0;i<4;i++)add(b,plateM,'Head',-.03+i*.02,.2-i*.012,-.03+i*.02,.004,.05,.05);
  add(u,plateM,'RightHand',0,0,0,.055,.055,.055);add(h,plateM,'RightHand',-.08,-.02,0,.075,.105,.075,0,2.2);add(b,plateM,'LeftHand',.06,0,-.02,.14,.012,.1);add(u,woundM,'LeftHand',.02,0,0,.06,.05,.06)}
const BONES=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'],bodies={};let boneInv=null;
function bakeBody(c){
  const made=zombieParts(c);armor(c,made);const col=new Map([[Z_MAT.gore,0x4a0604],[Z_MAT.bone,0x4a4230],[Z_MAT.hole,0x0b0503],[Z_MAT.boot,0x17120d],[Z_MAT.hair,0x1d1710],[M.army,0x3a412c],[plateM,0x100d0a],[fatM,0x171408],[woundM,0x120101]]),colr=[],cc=new THREE.Color();for(const q of made)if(col.has(q[0].material)){q[2]=col.get(q[0].material);q[0].material=flatM}
  const mats=[...new Set(made.map(q=>q[0].material))],v=new THREE.Vector3(),nm=new THREE.Matrix3(),pos=[],nor=[],uv=[],si=[],sw=[],idx=[],geo=new THREE.BufferGeometry();
  for(const[mi,m]of mats.entries()){const start=idx.length;for(const[o,on,tone]of made){if(o.material!==m)continue;cc.set(tone===undefined?0xffffff:tone);const a=o.geometry,p=a.attributes.position,n=a.attributes.normal,u=a.attributes.uv,base=pos.length/3,b=BONES.indexOf(on);nm.getNormalMatrix(o.matrix);
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);uv.push(u.getX(i),u.getY(i));colr.push(cc.r,cc.g,cc.b);si.push(b,0,0,0);sw.push(1,0,0,0)}
    for(let i=0;i<a.index.count;i++)idx.push(a.index.getX(i)+base)}geo.addGroup(start,idx.length-start,mi)}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));geo.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));geo.setIndex(idx);geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);
  return{geo,mats}}
function zombieBody(c){
  const root=c.root,k={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone()};root.position.set(0,0,0);root.quaternion.identity();root.scale.set(1,1,1);root.updateWorldMatrix(true,true);
  const bones=BONES.map(n=>c.body.getObjectByName('mixamorig'+n));if(!boneInv)boneInv=bones.map(b=>b.matrixWorld.clone().invert());
  const key=c.kind===KEEPER?'k':c.kind>=BRUTE?'b':area?'w':'h',cap=key==='b'?2:key==='k'?1:6,set=bodies[key]=bodies[key]||[];if(set.length<cap)set.push(bakeBody(c));const b=set[set.length<cap?set.length-1:Math.random()*set.length|0];
  const m=new THREE.SkinnedMesh(b.geo,b.mats);m.castShadow=true;root.add(m);m.updateWorldMatrix(false,false);m.bind(new THREE.Skeleton(bones,boneInv),m.matrixWorld);
  c.body.traverse(o=>{if(o.isMesh)o.visible=false});root.position.copy(k.p);root.quaternion.copy(k.q);root.scale.copy(k.s)}


//@include people.js
function dress(c){
  const m=THREE.cloneSkinned(soldier.scene);c.body=m;c.root.add(m);
  m.traverse(o=>{if(o.isMesh){o.material=skin(o.material,c.tint,c.zombie);o.visible=!c.zombie;o.castShadow=true;o.frustumCulled=false}});
  c.mixer=new THREE.AnimationMixer(m);c.act={};
  for(const n of['Idle','Walk','Run']){const a=c.mixer.clipAction(soldier.animations.find(x=>x.name===n));a.play();a.weight=n==='Idle'?1:0;a.time=rnd(0,a.getClip().duration);c.act[n]=a}
  const bone=n=>m.getObjectByName('mixamorig'+n);
  c.b={spine:bone('Spine1'),head:bone('Head'),la:bone('LeftArm'),lf:bone('LeftForeArm'),lh:bone('LeftHand'),ra:bone('RightArm'),rf:bone('RightForeArm'),rh:bone('RightHand')};
  Object.assign(c.b,{lu:bone('LeftUpLeg'),ll:bone('LeftLeg'),lt:bone('LeftFoot'),ru:bone('RightUpLeg'),rl:bone('RightLeg'),rt:bone('RightFoot'),hips:bone('Hips')});
  if(c.zombie&&c.kind===KEEPER)zombieBody(c);else wear(c,c.tint===0xffffff?0:1);
}
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3();
/* swing a limb so it points along dir (given relative to the character, -z is forward) */
function aimLimb(c,bone,child,dx,dy,dz,w){if(w===0)return;
  bone.updateWorldMatrix(true,true);bone.getWorldPosition(va);child.getWorldPosition(vb);vb.sub(va).normalize();
  c.root.getWorldQuaternion(q1);vc.set(dx,dy,dz).normalize().applyQuaternion(q1);
  q2.setFromUnitVectors(vb,vc);bone.getWorldQuaternion(q1);q1.premultiply(q2);bone.parent.getWorldQuaternion(q2);q2.invert().multiply(q1);w===undefined||w>=1?bone.quaternion.copy(q2):bone.quaternion.slerp(q2,w);
}
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},wob=(t,s)=>Math.sin(t+s)*.6+Math.sin(t*1.73+s*2.1)*.3+Math.sin(t*.61+s*3.7)*.35;
/* speed is what the body really does over the ground, smoothed, so feet and floor agree */
function animate(c,speed,dt,zombie,act){
  if(!c.body)return;const sp=c.s2=(c.s2===undefined?speed:c.s2+(speed-c.s2)*Math.min(1,dt*7));c.phase+=dt*(1.5+sp*1.15);
  const run=ease((sp-1.9)/1.7),walk=ease(sp/.75)*(1-run),b=c.b,ph=c.phase,back=c.back?-1:1;
  c.act.Run.weight=run;c.act.Walk.weight=walk;c.act.Idle.weight=Math.max(0,1-run-walk);
  /* a bad leg drags: the step on that side takes longer */
  const limp=zombie?(c.limp===undefined?(c.limp=Math.random()<.45?rnd(.25,.5):rnd(0,.12)):c.limp):0,w0=c.act.Walk.time/c.act.Walk.getClip().duration*TAU;
  c.act.Walk.timeScale=back*clamp(sp/1.45,.45,1.7)*(1+limp*Math.sin(w0));c.act.Run.timeScale=back*clamp(sp/(zombie?4.3:4.9),.72,1.45);c.mixer.update(dt);
  if(zombie){
    c.claw=(c.claw||0)+((act===1?1:0)-(c.claw||0))*Math.min(1,dt*7);c.haul=(c.haul||0)+((act===2?1:0)-(c.haul||0))*Math.min(1,dt*7);if(c.style===undefined)c.style=Math.random()*4|0;
    const w=c.claw,h=c.haul,s=c.phase0,t=worldT*1.1+s,loose=1-run*.6;
    /* the whole trunk rolls with the walk, the head follows a moment later */
    b.spine.rotation.x+=.1+run*.16+wob(t*1.3,s)*.045+w*.12;b.spine.rotation.z+=Math.sin(ph*.9)*.075*loose+wob(t*.7,s+2)*.05;b.spine.rotation.y+=Math.sin(ph*.9+.8)*.1*loose;
    b.head.rotation.x+=.06+wob(t,s+4)*.1-run*.18;b.head.rotation.z+=(c.tilt_||0)*.9+wob(t*.8,s+1)*.13;b.head.rotation.y+=wob(t*.6,s+6)*.16*(1-w);
    /* each one carries its arms its own way: both up, one dead, both hanging. Runners let theirs swing */
    const L=[.95,.85,.18,.4][c.style]*(1-run*.72),Q=[.9,.15,.9,.35][c.style]*(1-run*.72),wl=Math.max(L,w,h),wr=Math.max(Q,w,h);
    /* a blow: slow wind up over the shoulder, fast rip down across */
    const blow=o=>{const u=(worldT*.92+s*.37+o)%1;return u<.55?ease(u/.55):1-ease((u-.55)/.17)},kl=blow(0)*w,kr=blow(.46)*w;if(w>.05)b.spine.rotation.y+=(kl-kr)*.42*w;
    aimLimb(c,b.la,b.lf,-.16+kl*.25,-.22+wob(t*1.2,s)*.13+kl*1.35-w*.25-h*.5,-1+kl*.25,wl);aimLimb(c,b.lf,b.lh,.1+w*.3,-.24+wob(t*1.5,s+1)*.16+kl*1.5-w*.45-h*.6,-1,wl);
    aimLimb(c,b.ra,b.rf,.16-kr*.25,-.3+wob(t*1.1,s+3)*.13+kr*1.35-w*.25-h*.3,-1+kr*.25,wr);aimLimb(c,b.rf,b.rh,-.1-w*.3,-.16+wob(t*1.4,s+5)*.16+kr*1.5-w*.45-h*.6,-1,wr);
    if(c.lost)for(const n of c.lost)c.b[n].scale.setScalar(.01);
  }else{/* rifle at the ready, lower at a run, legs folded in a crouch */
    const cr=c.crouch=(c.crouch||0)+((c.low?1:0)-(c.crouch||0))*Math.min(1,dt*10),tw=c.twist||0,r=run*.8;b.spine.rotation.x+=.05+run*.14+cr*.22;b.spine.rotation.y-=tw*.9;b.head.rotation.x-=run*.1+cr*.2;
    aimLimb(c,b.ra,b.rf,.3+r*.12,-.8,-.42+r*.2);aimLimb(c,b.rf,b.rh,-.36-r*.3,.02+r*.16,-1);aimLimb(c,b.la,b.lf,.12,-.62-r*.06,-.8);aimLimb(c,b.lf,b.lh,.6,.12+r*.24,-.78);
    if(cr>.01){const st=Math.sin(w0)*.3*Math.min(1,sp);aimLimb(c,b.lu,b.ll,-.18,-.5,-.85+st,cr);aimLimb(c,b.ll,b.lt,-.02,-.86,.62+st,cr);aimLimb(c,b.ru,b.rl,.2,-.72,-.5-st,cr);aimLimb(c,b.rl,b.rt,.02,-.62,.86-st,cr)}}
}

/* ---------- effects ---------- */
const sparks=[],sparkGeo=new THREE.SphereGeometry(0.028,4,4),blood=new THREE.MeshBasicMaterial({color:0x2e0302}),dust=new THREE.MeshBasicMaterial({color:0x8b8272}),dirt=new THREE.MeshBasicMaterial({color:0x2c2218});
function spray(at,m,n,force){for(let i=0;i<n&&sparks.length<220;i++){const s=new THREE.Mesh(sparkGeo,m);s.position.copy(at);scene.add(s);sparks.push({s,t:rnd(0.3,0.6),v:new THREE.Vector3(rnd(-1,1),rnd(0,1.6),rnd(-1,1)).multiplyScalar(force)})}}
const tracers=[],tracerMat=new THREE.LineBasicMaterial({color:0xffdf9a,transparent:true,opacity:0.7});
function tracer(a,b){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),tracerMat);scene.add(l);tracers.push({l,t:0.05})}
//@include gore.js
function effects(dt){
  goreTick(dt);boltTick(dt);
  for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.t-=dt;q.v.y-=9*dt;q.s.position.addScaledVector(q.v,dt);if(q.t<=0||q.s.position.y<0){scene.remove(q.s);sparks.splice(i,1)}}
  for(let i=tracers.length-1;i>=0;i--){const q=tracers[i];q.t-=dt;if(q.t<=0){scene.remove(q.l);q.l.geometry.dispose();tracers.splice(i,1)}}
}

/* ---------- weapons ---------- */
/* mag, reserve, seconds per shot, body and head damage, recoil, hip spread, reload, aim zoom, aim speed, move speed */
const GUNS={
 pistol:{name:'Sidearm',mag:12,res:96,rate:.17,body:35,head:90,kick:.014,spread:.012,reload:1.3,zoom:24,ads:16,move:1,auto:false,tone:180},
 smg:{name:'Ripper SMG',mag:32,res:192,rate:.068,body:28,head:62,kick:.009,spread:.028,reload:1.7,zoom:25,ads:15,move:1.05,auto:true,tone:240},
 rifle:{name:'Marauder rifle',mag:30,res:180,rate:.105,body:48,head:110,kick:.016,spread:.022,reload:2.2,zoom:30,ads:12,move:.96,auto:true,tone:150},
 shotgun:{name:'Boomstick',mag:6,res:42,rate:.75,body:32,head:48,kick:.075,spread:.075,reload:2.6,zoom:19,ads:11,move:.97,auto:false,tone:90,pellets:8,range:22},
 ballista:{name:'Ballista',mag:7,res:35,rate:1.15,body:350,head:900,kick:.085,spread:.07,reload:2.8,zoom:36,ads:10,move:.95,auto:false,tone:110,pierce:3},
 lmg:{name:'Hellcat LMG',mag:100,res:300,rate:.088,body:46,head:100,kick:.013,spread:.038,reload:4.2,zoom:26,ads:7,move:.83,auto:true,tone:130},
 ray:{name:'Ray pistol',mag:20,res:160,rate:.33,body:1100,head:1100,kick:.028,spread:.004,reload:2.4,zoom:22,ads:14,move:1,auto:false,tone:900,splash:2.6}
};
//@include guns.js

//@include combat.js

/* mystery box */
const boxNade=nadeModel('monkey');boxNade.scale.setScalar(1.7);boxNade.visible=false;scene.add(boxNade);
const shown=Object.fromEntries(Object.keys(GUNS).map(k=>{const m=cloneGun(MODELS[k]);for(let i=m.children.length;i--;)if(m.children[i].name==='arm')m.remove(m.children[i]);m.scale.setScalar(2);m.rotation.y=Math.PI/2;m.position.set(BOX.x,1.45,BOX.z);m.visible=false;scene.add(m);return[k,m]}));shown.monkey=boxNade;
areaHooks.push(()=>{for(const k in shown)shown[k].position.set(BOX.x,1.45,BOX.z);roll.gun=null});
const roll={t:0,gun:null,show:null,wait:false};

//@include audio.js

/* ---------- state ---------- */
const newPlayer=(x)=>({x:AREAS[area].spawn[0]+x*.8,y:0,z:AREAS[area].spawn[1],yaw:AREAS[area].spawn[2],pitch:0,hp:100,down:false,dead:false,points:500,revive:0,bleed:0,hurtT:0,on:false,safe:0,enlisted:false,pose:0,kills:0,heads:0,downs:0,revs:0,name:'',perks:0,order:[],hitT:0,selfUp:0});
const P=[newPlayer(-1),newPlayer(1)];P[0].on=true;
let me=0,isHost=true,conn=null,peer=null,running=false,paused=true,third=false;
let brutes=0,round=0,toSpawn=0,between=3,over=false,overT=0,spawnT=0,nextId=1;
const Z=new Map();/* id -> zombie */
const avatars=[person(0xffffff),person(0xd9a48c)];
/* what a player really carries, in their hands, pointing where their hands point */
const holdA=new THREE.Vector3(),holdB=new THREE.Vector3(),holdM=new THREE.Matrix4(),holdU=new THREE.Vector3(0,1,0),holdO=new THREE.Vector3();
function holdGun(a,q){const id=MODELS[q.gun]?q.gun:'pistol',k=id+(q.gunUp?1:0);if(a.gunK!==k){if(a.gun)a.root.remove(a.gun);const g=cloneGun(MODELS[id]);for(let i=g.children.length;i--;)if(g.children[i].name==='arm'||g.children[i].isSprite)g.remove(g.children[i]);g.traverse(o=>{if(o.isMesh){o.castShadow=true;if(q.gunUp&&SKIN.has(o.material))o.material=upM;else if(!q.gunUp&&o.material===upM)o.material=metal}});g.scale.setScalar(1.08);a.root.add(g);a.gun=g;a.gunK=k}
  const g=a.gun;g.visible=!!a.b&&!(q.sh&&q.shield>0)&&!q.down;if(!g.visible)return;a.root.updateWorldMatrix(true,true);a.root.worldToLocal(a.b.rh.getWorldPosition(holdA));a.root.worldToLocal(a.b.lh.getWorldPosition(holdB));const short=id==='pistol'||id==='revolver'||id==='ray';holdO.copy(holdB).sub(holdA);if(short||holdO.length()<.08)holdO.set(.05,.02,-1);holdO.normalize();holdO.lerp(holdU.set(0,0,-1),.35).normalize();holdU.set(0,1,0);holdM.lookAt(holdB.set(0,0,0),holdO,holdU);g.quaternion.setFromRotationMatrix(holdM);holdB.set(0,.085,-.1).applyQuaternion(g.quaternion);g.position.copy(holdA).add(holdB)}
const ammo=(id,up)=>{const q=(up?UPG:GUNS)[id];return{id,up:!!up,mag:q.mag,res:q.res}};
let slots=[ammo('pistol')],slot=0,gunS=slots[0];
const W=()=>(gunS.up?UPG:GUNS)[gunS.id],fx={cool:0,reload:0,recoil:0,since:9,len:1,empty:false,n:1,last:0};
let use_=null,hadPerks=0;
function equip(i){slot=i;gunS=slots[i];fx.reload=0;fx.recoil=0;mv.swapT=0.35;fx.burst=0;setSkin(gunS);S.equip()}
function swapGun(){const p=my();if(paused||p.down||p.dead||slots.length<2)return;equip((slot+1)%slots.length)}
const gunCap=()=>has(MULE)?3:2;
function takeGun(id){
  if(id==='monkey'){bag.monkey=3;S.equip();return msg('Monkey bombs: '+keyName(cfg.key.monkey)+' to throw',4000)}
  const have=slots.findIndex(g=>g.id===id);
  if(have>=0){slots[have]=ammo(id,slots[have].up);return equip(have)}
  if(slots.length<gunCap()){slots.push(ammo(id));return equip(slots.length-1)}
  slots[slot]=ammo(id);equip(slot);
}
const my=()=>P[me];
const maxHp=p=>p.perks&WHISKEY?200:100,has=b=>!!(my().perks&b);
const pw={double:0,insta:0,sale:0};let drops=[],perkRule='last';
const gain=(p,n)=>{p.points+=n*(pw.double>0?2:1)};
function msg(t,ms){const e=$('msg');e.textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>e.textContent='',ms||2500)}

/* ---------- host simulation ---------- */
function addZombie(id,kind){const c=person(0xffffff,0,true,kind);c.lean=rnd(-0.1,0.1);c.tilt_=rnd(-0.3,0.3);if(kind===BRUTE)c.root.scale.set(1.34,1.13,1.3);else c.root.scale.setScalar(kind===RINGER?1.75:kind===KEEPER?2.05:rnd(0.94,1.07));if(kind===RINGER)dressRinger(c);if(kind===BRUTE)for(const s of[-1,1]){const h=new THREE.Sprite(haloMat(0xff2a12));h.position.set(s*.047,1.66,-.15);h.scale.set(.13,.19,1);c.root.add(h)}
  if(kind===KEEPER){/* the same blue fire as the lanterns burns inside him */for(const[y,zz,s]of[[1.36,-.34,.8],[1.36,.32,.8],[1.73,-.24,.3]]){const h=new THREE.Sprite(haloMat(0x5fd0ff));h.position.set(0,y,zz);h.scale.set(s,s,1);c.root.add(h)}}
  const z={id,c,kind:0,st:0,ei:0,act:0,lift:0,rise:0,knock:0,down:false,kd:0,flinch:0,y:0,ty:0,x:0,z:0,yaw:0,hp:1,speed:1,atk:0,tx:0,tz:0,tyaw:0,stuck:0};z.kind=kind||0;Z.set(id,z);return z}
const corpses=[];
function dropZombie(id){const z=Z.get(id);if(z){Z.delete(id);dropCorpse(z.c.root)}}
function dropCorpse(root){scene.remove(root);root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()})}
function removeZombie(id){const z=Z.get(id);if(!z)return;Z.delete(id);if(z.gib)gore(z,z.gib);if(corpses.length<9)S.die(z.x,z.z);corpses.push({neck:z.neck||0,root:z.c.root,base:Math.max(0,z.y),t:0,side:rnd(-0.5,0.5),dir:Math.random()<0.7?1:-1})}
function startRound(n){
  round=n;const players=P.filter(p=>p.on).length;toSpawn=Math.round((5+n*2)*(players>1?1.5:1)*DIFF[diff].count);brutes=n>=5&&n%3===2?(n>=11?2:1):0;for(const p of P)if(p.on&&n>1)p.nades=1;send({t:'nades'});if(n>1)bag.nade=Math.min(4,bag.nade+2);spawnT=1;dropLeft=3;
  for(const p of P)if(p.on){p.paid=0;if(p.dead||p.down&&!(p.selfUp>0)){p.dead=p.down=false;p.hp=100;p.respawn=true}}
}
const pathAt=(x,z)=>dist[cellAt(x,z)];
/* everywhere they can come from right now: only spots near the players' path are live, far ones switch off */
function liveSpots(alive){const a=AREAS[area],s=[],seen=(x,z)=>alive.every(p=>Math.hypot(p.x-x,p.z-z)>6);
  a.entries.forEach((e,i)=>{const d=pathAt(e.x+e.nx*.95,e.z+e.nz*.95);if(d>=0)s.push({how:e.look==='rubble'?'hole':'window',e,i,d:d*.85})});
  for(const[x,z]of a.spawns){const d=pathAt(x,z);if(d>=0&&seen(x,z))s.push({how:'ground',x,z,d:d+6})}
  for(const[x,z]of a.perches||[]){const d=pathAt(x,z);if(d>=0&&seen(x,z))s.push({how:'tree',x,z,d:d+4})}
  for(const c of a.cars||[]){const x=c.x+c.nx*c.r,z=c.z+c.nz*c.r,d=pathAt(x,z);if(d>=0&&alive.every(p=>Math.hypot(p.x-x,p.z-z)>3))s.push({how:'car',c,x,z,d:d+4})}
  s.sort((p,q)=>p.d-q.d);const near=s.filter(q=>q.d<68);return near.length>=3?near:s.slice(0,4)}
/* how often each way in is picked, when it is close enough to use */
const WAYS={window:5,hole:3,ground:1.5,tree:2,car:2.5};
function spawnZombie(){
  const alive=P.filter(p=>p.on&&!p.dead);if(!alive.length)return false;
  const spots=liveSpots(alive);if(!spots.length)return false;
  const kinds=[...new Set(spots.map(q=>q.how))];let pick=Math.random()*kinds.reduce((n,k)=>n+WAYS[k],0),how=kinds[0];for(const k of kinds){pick-=WAYS[k];if(pick<=0){how=k;break}}
  const D=DIFF[diff];let kind=NORMAL;if(brutes>0&&round>=5){const h=spots.filter(q=>q.how==='ground'||q.how==='tree');if(h.length){kind=BRUTE;brutes--;how=h[Math.random()*h.length|0].how}}
  if(kind!==BRUTE){const r=Math.random();if(round>=3&&r<Math.min(.05+round*.012,.16))kind=CRAWLER;else if(round>=10&&r>1-Math.min(.03+round*.012,.17))kind=SCREAMER}
  const list=spots.filter(q=>q.how===how).slice(0,5),s=list[Math.random()*list.length|0],zb=addZombie(nextId++,kind),at=(x,z)=>{zb.x=zb.tx=x;zb.z=zb.tz=z};zb.rise=0;
  if(how==='window'){const e=s.e,o=e.out+rnd(-.2,.5),k=rnd(-.8,.8)*(e.look==='dugout'?.4:1);zb.st=1;zb.ei=s.i;at(e.x-e.nx*o+e.nz*k,e.z-e.nz*o-e.nx*k);zb.rise=e.look==='dugout'?.1:1.3}
  else if(how==='hole'){zb.st=1;zb.ei=s.i;at(s.e.x,s.e.z);zb.y=-2.4}
  else if(how==='tree'){zb.st=3;zb.vy=0;at(s.x,s.z);zb.y=kind===BRUTE?5:6.4;zb.yaw=rnd(0,6)}
  else if(how==='car'){zb.st=4;zb.ct=0;zb.car=s.c;at(s.c.x,s.c.z);zb.yaw=Math.atan2(-s.c.nx,-s.c.nz)}
  else{at(s.x+rnd(-.3,.3),s.z+rnd(-.3,.3));zb.rise=1.3}
  zb.hp=(60+round*22)*D.hp*(kind===BRUTE?9+round*.4:kind===CRAWLER?.7:kind===SCREAMER?.8:1);if(how==='ground'||how==='window'&&s.e.look!=='dugout')spray(new THREE.Vector3(zb.x,.1,zb.z),dirt,14,1.6);
  /* the crowd is always mixed: shamblers, walkers, from round 5 some that run and from round 10 some that sprint */
  const r_=Math.random(),fast=round>=10?Math.min(.12+.04*(round-10),.42):0,run=round>=5?Math.min(.14+.07*(round-5),.42):0,pace=r_<fast?rnd(4.4,5.2):r_<fast+run?rnd(2.6,3.5):r_>.82?rnd(.65,.85):rnd(.9,1.3)+Math.min(round*.045,.55);
  zb.speed=(kind===BRUTE?1.05+Math.min(round*.05,1.1):kind===CRAWLER?rnd(1,1.4)+Math.min(round*.05,.7):kind===SCREAMER?rnd(4.7,5.4):pace)*D.speed;if(kind===SCREAMER||kind===BRUTE){S.roar(zb.x,zb.z,kind);send({t:'roar',x:r2(zb.x),z:r2(zb.z),k:kind})}return true;
}
/* outside a window: walk up, rip the boards off one by one, climb in */
function arriving(z,dt){z.act=0;
  if(z.st===3){/* drops out of a tree, lands hard, takes a second to get up */if(z.land>0){z.land-=dt;z.act=3;if(z.land<=0)z.st=0;return}z.vy-=15*dt;z.y+=z.vy*dt;if(z.y<=0){z.y=0;z.land=.75}return}
  /* drags itself out from under a car */z.act=3;z.ct+=dt/(z.kind===SCREAMER?.9:1.9);const k=Math.min(1,z.ct),c=z.car;z.x=c.x+c.nx*c.r*k;z.z=c.z+c.nz*c.r*k;z.y=0;if(k>=1)z.st=0}
/* under the rubble: throw the pieces off one at a time, then climb out */
function digging(z,dt,up,e){
  if(z.st===1){const first=![...Z.values()].some(o=>o!==z&&o.ei===z.ei&&(o.st===1||o.st===2)&&o.id<z.id);z.x=e.x;z.z=e.z;const want=first?-1.02+(e.boards<3?.2:0):-2.4;z.y+=(want-z.y)*Math.min(1,dt*2.5);if(!first)return;z.act=1;
    const prey=up.find(p=>Math.hypot(p.x-e.x,p.z-e.z)<1.05&&p.y<.6);if(prey){z.yaw=Math.atan2(-(prey.x-z.x),-(prey.z-z.z));if(z.atk<=0){z.atk=1.5;strike(prey,z)}}
    if(e.boards>0){z.tear=(z.tear===undefined?rnd(.8,1.5):z.tear)-dt;if(z.tear<=0){z.tear=rnd(1.1,1.9);e.boards--}}else if(e.climb<=0){z.st=2;z.ct=0;z.y0_=z.y;e.climb=.9}
  }else{z.act=2;z.ct+=dt/(z.speed>3?.7:1.1);const k=Math.min(1,z.ct),u=k*k*(3-2*k);z.y=z.y0_*(1-Math.min(1,u*1.5));z.x=e.x+e.nx*Math.max(0,k-.45)*1.7;z.z=e.z+e.nz*Math.max(0,k-.45)*1.7;z.yaw=Math.atan2(-e.nx,-e.nz);if(k>=1){z.st=0;z.y=0;z.act=0}}}
function atEntry(z,dt,up){
  const e=AREAS[area].entries[z.ei];z.act=0;if(e.look==='rubble')return digging(z,dt,up,e);
  if(z.st===1){
    const n=[...Z.values()].filter(o=>o!==z&&o.st===1&&o.ei===z.ei&&o.id<z.id).length,row=Math.floor(n/2),k=n?(n%2?.42:-.42)*Math.min(e.w,1.6)*.7:0,gx=e.x-e.nx*(.62+row*.34)+e.nz*k,gz=e.z-e.nz*(.62+row*.34)-e.nx*k,dx=gx-z.x,dz=gz-z.z,d=Math.hypot(dx,dz);
    if(d>.12){const s=Math.min(1,z.speed*dt/d);z.x+=dx*s;z.z+=dz*s}
    z.yaw=Math.atan2(-e.nx,-e.nz);z.y=0;
    if(d<.5&&row===0){const prey=up.find(p=>Math.hypot(p.x-e.x,p.z-e.z)<1.15&&(p.x-e.x)*e.nx+(p.z-e.z)*e.nz>0);
      if(prey){z.act=1;if(z.atk<=0){z.atk=1.3;strike(prey,z)}}
      if(e.boards>0){z.act=1;z.tear=(z.tear===undefined?rnd(.8,1.6):z.tear)-dt;if(z.tear<=0){z.tear=rnd(1.1,1.9);e.boards--}}
      else if(e.climb<=0&&!prey){z.st=2;z.ct=0;e.climb=.75}}
    /* a player outside with it: forget the window */
    if(up.some(p=>Math.hypot(p.x-z.x,p.z-z.z)<4&&(p.x-e.x)*e.nx+(p.z-e.z)*e.nz<-.3)&&pathAt(z.x,z.z)>=0)z.st=0;
  }else{z.act=2;z.ct+=dt/(z.speed>3?.75:1.15);const k=Math.min(1,z.ct),s=-.62+k*1.6;z.x=e.x+e.nx*s;z.z=e.z+e.nz*s;z.y=Math.sin(Math.min(1,k*1.15)*Math.PI)*e.y0*1.02;z.y=k<.5?Math.max(z.y,k*2*e.y0*.9):z.y;z.yaw=Math.atan2(-e.nx,-e.nz);if(k>=1){z.st=0;z.y=0;z.act=0}}
}
/* getting swarmed hurts, but a pile of ten cannot delete you in one frame */
/* perk powers that live on the host */
function slamBlast(pi){const p=P[pi];if(!(p.perks&BLAST)||(p.slamT||0)>performance.now())return;p.slamT=performance.now()+700;const at=new THREE.Vector3(p.x,p.y+.2,p.z);explode(at,4.4,260+round*50,pi);send({t:'boom',x:r2(p.x),y:r2(p.y),z:r2(p.z),r:4.4})}
function shock(pi,k){const p=P[pi];if(!(p.perks&LIVE)||(p.shockT||0)>performance.now())return;p.shockT=performance.now()+1500;const r=2.6+k*2.4;sparkRing(p.x,p.y,p.z,r);send({t:'spark',x:r2(p.x),y:r2(p.y),z:r2(p.z),r:r2(r)});for(const z of[...Z.values()])if(Math.hypot(z.x-p.x,z.z-p.z)<r){if(z.kind<BRUTE)z.web=Math.max(z.web||0,1.6);hitZ(z,(90+round*16)*(.4+k),p,60)}}
const ringM=[];function sparkRing(x,y,z,r){S.crackle(x,z);for(let i=0;i<9;i++){const a=rnd(0,TAU),o=new THREE.Vector3(x,y+.9,z);arcTo(o,new THREE.Vector3(x+Math.cos(a)*r,y+rnd(.2,1.4),z+Math.sin(a)*r))}}
function strike(t,z){if(t.hitT>0||t.safe>0||t.god||t.down||t.dead)return;t.hitT=.42;if(z&&shieldStops(t,z))return;t.hp-=DIFF[diff].hit*(z&&z.kind>=BRUTE?2:z&&z.kind===CRAWLER?.7:1);t.hurtT=4;if(t.perks&WINE)for(const o of Z.values())if(o.kind<KEEPER&&Math.hypot(o.x-t.x,o.z-t.z)<4)o.web=6;if(t.perks&HOOKAH&&t.hp<45&&(t.burnT||0)<performance.now()){t.burnT=performance.now()+50000;slowBurn=7}if(t.hp<=0)goDown(t)}
let slowBurn=0;
let flowT=0;
function hostStep(dt){
  if(!draft)return;
  questTick(dt);slowBurn-=dt;if(!builds)rollBuilds();deepTick(dt);showTick(dt);
  if(trip>0){trip-=dt;if(trip<=0)arrive(tripTo);return}
  if(over){overT-=dt;if(overT<=0)restart();return}
  dropsTick(dt);for(const e of AREAS[area].entries)e.climb-=dt;
  const live=P.filter(p=>p.on&&!p.dead);
  if(toSpawn===0&&Z.size===0){between-=dt;if(between<=0){startRound(round+1);between=8}}
  else{spawnT-=dt;if(toSpawn>0&&Z.size<Math.min(28,8+round*2)&&spawnT<=0){if(spawnZombie())toSpawn--;spawnT=Math.max(.5,3.5-round*.3)}}
  const up=live.filter(p=>!p.down);
  const bait=lures().map(l=>({x:l.p.x,z:l.p.z,y:l.p.y,lure:true}));if((bait.length>0)!==hostStep.bait){hostStep.bait=bait.length>0;flowT=0}
  flowT-=dt;if(flowT<=0&&(up.length||bait.length)){flowT=0.3;flow(bait.length?bait:up)}
  for(const z of Z.values()){
    let t=null,best=1e9;for(const p of bait.length?bait:up){const d=Math.hypot(p.x-z.x,p.z-z.z);if(d<best){best=d;t=p}}
    if(z.burn>0){z.burn-=dt;z.bt=(z.bt||0)-dt;if(z.bt<=0){z.bt=.45;hitZ(z,(26+round*9)*(z.kind===KEEPER?.2:1),P[z.by|0],50,false,'fire');if(!Z.has(z.id))continue}}
    z.web=(z.web||0)-dt;const wade=(z.web>0?.22:1)*(slowBurn>0&&z.kind!==KEEPER?.35:1);z.atk-=dt*(wade<1?.45:1);z.act=0;if(z.rise>0){z.rise=Math.max(0,z.rise-dt);continue}if(z.knock>0){z.knock-=dt;z.down=z.knock>0;const gk=groundAt(z,0.3);z.y=Math.max(gk,z.y-8*dt);continue}z.down=false;if(!t)continue;
    if(z.st>=3){arriving(z,dt);continue}
    /* left far behind: go back under and come up closer */
    z.far=(z.st===1?pathAt(AREAS[area].entries[z.ei].x+AREAS[area].entries[z.ei].nx*.95,AREAS[area].entries[z.ei].z+AREAS[area].entries[z.ei].nz*.95):pathAt(z.x,z.z))>95&&best>32&&!bait.length&&z.kind<KEEPER||!z.st&&best>24&&z.kind<KEEPER&&pathAt(z.x,z.z)<0?(z.far||0)+dt:0;if(z.far>5){Z.delete(z.id);dropCorpse(z.c.root);toSpawn++;continue}
    if(z.st){atEntry(z,dt,up);continue}
    const dx=t.x-z.x,dz=t.z-z.z;z.yaw=Math.atan2(-dx,-dz);
    const above=t.y-z.y;
    const ax=z.x+Math.cos(Math.atan2(dz,dx))*0.65,az=z.z+Math.sin(Math.atan2(dz,dx))*0.65,led=above>0.3?topAt(ax,az,z.y+1.6):null;
    if(led&&!led.noClimb&&led.h>z.y+STEP&&led.h-z.y<=6.5){z.y=Math.min(led.h,z.y+1.8*dt);if(z.y>=led.h-STEP){z.x=ax;z.z=az;z.y=led.h}continue}
    const gz=groundAt(z,0.3);z.y=z.y>gz?Math.max(gz,z.y-8*dt):gz;
    const stop=t.lure?.9+(z.id%5)*.16:z.kind>=KEEPER?1.35:z.kind===BRUTE?.95:.62,sees=clearLine(z,t),reach=z.kind>=KEEPER?2.5:z.kind===BRUTE?1.7:1.2;
    if(best>stop||!sees){
      const ox=z.x,oz=z.z,v=z.speed*wade*(best<reach&&sees?.75:1);let a=heading(z,t);z.yaw=Math.atan2(-Math.cos(a),-Math.sin(a));if(z.stuck>0){z.stuck-=dt;a+=(z.id%2?1:-1)*1.4}
      z.x+=Math.cos(a)*v*dt;z.z+=Math.sin(a)*v*dt;crowd(z,t,dt);collide(z,0.3);
      if(z.stuck<=0&&best>1.6&&Math.hypot(z.x-ox,z.z-oz)<v*dt*0.4)z.stuck=rnd(0.4,1.2);
    }else{crowd(z,t,dt);collide(z,.3)}
    if(best<reach&&sees){z.act=1;if(z.atk<=0&&Math.abs(above)<1.5){z.atk=z.kind>=BRUTE?1.9:1.3;if(!t.lure)strike(t,z)}}
  }
  P.forEach((p,i)=>{
    if(!p.on)return;p.safe-=dt;p.hurtT-=dt;p.hitT-=dt;if(p.hitT<-1)p.hitT=0;
    if(!p.down&&!p.dead&&p.hurtT<=0)p.hp=Math.min(maxHp(p),p.hp+40*dt);
    if(p.down&&p.selfUp>0){p.selfUp-=dt;p.revive=1-p.selfUp/6;if(p.selfUp<=0){p.down=false;p.hp=60;p.safe=3;p.selfUp=0;p.revive=0}return}
    boardUp(p,dt);
    if(p.down){
      const o=P[1-i];const helping=o.on&&!o.down&&!o.dead&&o.using&&Math.hypot(o.x-p.x,o.z-p.z)<2.2;
      if(helping){p.revive+=dt/(o.perks&BEER?1.5:3);if(p.revive>=1){o.revs=(o.revs|0)+1;p.down=false;p.hp=60;p.safe=2;gain(o,50)}}else{p.revive=0;p.bleed-=dt;if(p.bleed<=0){p.down=false;p.dead=true}}
    }
  });
  if(!P.some(p=>p.on&&!p.dead&&(!p.down||p.selfUp>0))){over=true;overT=10}
}
/* bodies barely push each other, so a crowd packs into a doorway. The ones behind climb up on the ones in front */
function crowd(z,t,dt){let ahead=0;const me_=Math.hypot(t.x-z.x,t.z-z.z);
  for(const o of Z.values()){if(o===z||o.st)continue;const ex=z.x-o.x,ez=z.z-o.z,d=Math.hypot(ex,ez);const gap=z.kind>=BRUTE||o.kind>=BRUTE?1:.7;if(d>gap+.1)continue;if(d<gap){const k=d>.001?(gap-d)*.42/d:0;z.x+=d>.001?ex*k:rnd(-.02,.02);z.z+=d>.001?ez*k:rnd(-.02,.02)}if(d<.66&&Math.hypot(t.x-o.x,t.z-o.z)<me_-.04)ahead++}
  const want=z.kind?0:Math.min(.34,ahead*.12);z.lift=(z.lift||0)+(want-(z.lift||0))*Math.min(1,dt*3.5)}
/* hold use at a broken window to nail boards back */
const entryNear=p=>AREAS[area].entries.find(e=>e.boards<BOARDS&&Math.hypot(p.x-e.x,p.z-e.z)<1.9&&(e.look==='rubble'||(p.x-e.x)*e.nx+(p.z-e.z)*e.nz>0));
function boardUp(p,dt){const e=!p.down&&!p.dead&&p.using&&entryNear(p);if(!e||[...Z.values()].some(z=>z.st===2&&AREAS[area].entries[z.ei]===e)){p.nail=.45;return}p.nail=(p.nail===undefined?.45:p.nail)-dt;if(p.nail<=0){p.nail=.75;e.boards++;if((p.paid||0)<20){p.paid=(p.paid||0)+1;gain(p,50)}}}
function restart(){ /* checkpoint: replay the round the team died on */
  over=false;questReset();for(const id of [...Z.keys()])removeZombie(id);
  P.forEach(p=>{p.dead=p.down=false;p.selfUp=0;p.hp=maxHp(p);p.safe=3;p.respawn=true;p.points=Math.max(p.points,500)});
  drops=[];for(const k in pw)pw[k]=0;between=4;toSpawn=0;round=Math.max(0,round-1);
}
function damage(pi,id,dmg,head,gun){
  const z=Z.get(id),p=P[pi];if(!z||p.down||p.dead)return;
  const G_=GUNS[gun]||{};if(G_.flame){z.burn=4;z.by=pi}
  hitZ(z,(pw.insta>0&&z.kind<KEEPER?1e6:dmg)*(z.kind===RINGER?(gun==='jester'?1:.3):z.kind===KEEPER?(gun==='lamp'?1:.15):z.kind===BRUTE&&!head&&dmg<900?.6:1),p,head?90:50,head,G_.flame?'fire':G_.bolt?'bolt':G_.splash?'blast':'');
}
/* all damage ends up here. Brutes always leave a power up */
function hitZ(z,dmg,p,reward,head,how){if(!Z.has(z.id))return;if(z.kind>=KEEPER)dmg=Math.min(dmg,z.max*.09);z.hp-=dmg;if(how!=='fire'||Math.random()<.14)gain(p,10);if(z.hp<=0){z.gib=how||(head?'head':'body');send({t:'gib',id:z.id,k:z.gib});p.kills=(p.kills|0)+1;if(p.perks&BRANDY)p.hp=Math.min(maxHp(p),p.hp+14);if(p.perks&CHEW&&Math.random()<.16){const i=P.indexOf(p);i===me?scav():send({t:'scav'})}if(head)p.heads=(p.heads|0)+1;gain(p,z.kind===BRUTE?reward+400:reward);if(z.kind===BRUTE){dropLeft++;addDrop(z.x,z.z)}slain(z)}}
function bump(pi,id,kind){
  const z=Z.get(id),p=P[pi];if(!z||!p.on||p.down||p.dead||Math.hypot(p.x-z.x,p.z-z.z)>4)return;
  if(z.kind>=BRUTE&&kind!=='melee')return;
  if(kind==='bash'){if(!(p.shield>0))return;p.shield=Math.max(0,p.shield-2.5);if(z.kind<BRUTE)z.knock=1.3;hitZ(z,240+round*30,p,90);return}
  if(kind==='slide'){z.knock=1.6;return}
  if(kind!=='melee'&&kind!=='dive')return;
  hitZ(z,pw.insta>0?1e6:150,p,kind==='melee'?120:80);if(!Z.has(z.id))return;else if(kind==='dive')z.knock=1.8;
}
const doBump=(z,kind)=>{if(isHost)bump(me,z.id,kind);else send({t:'bump',id:z.id,kind})};
function melee(){
  const p=my();if(p.sh&&p.shield>0)return bash();if(!draft||paused||over||p.down||p.dead||mv.melee>0||mv.mantle||use_)return;
  mv.melee=0.55;S.swing();
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);let hit=null,best=2.2;
  for(const z of Z.values()){const dx=z.x-p.x,dz=z.z-p.z,d=Math.hypot(dx,dz);if(d<best&&Math.abs(z.y-p.y)<1.4&&(dx*fx+dz*fz)/(d||1)>0.55){best=d;hit=z}}
  if(hit){hit.flinch=1;S.stab();$('hit').style.opacity=1;setTimeout(()=>$('hit').style.opacity=0,90);doBump(hit,'melee')}
}
/* sliding and sprint diving plow through; running only brushes past */
function contact(p,dt){
  if(p.down||p.dead||mv.mantle){mv.kx=mv.kz=0;return}let sx=0,sz=0;
  for(const z of Z.values()){
    const dx=p.x-z.x,dz=p.z-z.z,d=Math.hypot(dx,dz);if(Math.abs(z.y-p.y)>1.2)continue;
    const kind=mv.slide>0?'slide':mv.dive>0&&mv.charge?'dive':null;
    if(kind){if(d<1.15&&!z.down&&!mv.bumped.has(z.id)){mv.bumped.add(z.id);z.flinch=1;S.ram();doBump(z,kind)}}
    else if(!z.down&&!z.st&&d<.86&&d>.01){const w=(z.kind>=BRUTE?3:z.kind===CRAWLER?.35:1)*(.86-d)/.86;sx+=dx/d*w;sz+=dz/d*w}
  }
  /* bodies lean on you: one is a nudge, a crowd walks you backwards */
  const f=Math.hypot(sx,sz);if(f>.01){const v=Math.min(2.2,f*2.7)*dt/f;p.x+=sx*v;p.z+=sz*v;collide(p,.4)}
  if(Math.abs(mv.kx||0)+Math.abs(mv.kz||0)>.05){p.x+=mv.kx*dt;p.z+=mv.kz*dt;mv.kx*=Math.exp(-dt*7);mv.kz*=Math.exp(-dt*7);collide(p,.4)}
}
function hurt(pi,d){const p=P[pi];if(!p.on||p.down||p.dead||p.god)return;p.hp-=d;p.hurtT=4;if(p.hp<=0)goDown(p)}
/* the host picks what happens to perks: lose all, lose the newest, or keep them */
function goDown(p){p.downs=(p.downs|0)+1;p.hp=0;p.down=true;p.bleed=30;p.revive=0;
  if(p.perks&BEER&&P.filter(q=>q.on).length===1){p.selfUp=6;dropPerk(p,3)}
  if(perkRule==='all'){p.perks=0;p.order=[]}else if(perkRule==='last'&&p.order.length)dropPerk(p,p.order[p.order.length-1])}
function dropPerk(p,i){p.perks&=~(1<<i);p.order=p.order.filter(q=>q!==i)}
const perkNear=p=>AREAS[area].perks.find(k=>Math.hypot(p.x-k.x,p.z-k.z)<1.5);
function buyPerk(pi){const p=P[pi],k=perkNear(p);if(!k||p.down||p.dead||p.perks&1<<k.i||p.points<PERKS[k.i].cost)return;p.points-=PERKS[k.i].cost;p.perks|=1<<k.i;p.order.push(k.i);if(k.i===0)p.hp=200}
/* ---------- power ups: dropped where a zombie dies ---------- */
let dropLeft=3;
/* chewing carrion turns up a spare magazine now and then */
function scav(){const w=W();gunS.res=Math.min(w.res,gunS.res+w.mag);msg('Found a spare magazine',1200)}
function slain(z){if(dropLeft>0&&!z.st&&Math.random()<(P.some(p=>p.on&&p.perks&CHEW)?.06:.035))addDrop(z.x,z.z);removeZombie(z.id)}
function addDrop(x,z,t){if(dist[cellAt(x,z)]<0)return;dropLeft--;const k=Object.keys(POWERS);drops.push({id:nextId++,t:t||k[Math.random()*k.length|0],x,z,left:26})}
function dropsTick(dt){for(const k in pw)pw[k]=Math.max(0,pw[k]-dt);
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.left-=dt;if(d.left<=0){drops.splice(i,1);continue}if(P.some(p=>p.on&&!p.down&&!p.dead&&Math.hypot(p.x-d.x,p.z-d.z)<1.3)){drops.splice(i,1);takePower(d.t)}}}
function takePower(t){if(TIMED[t])pw[t]=TIMED[t];const up=P.filter(p=>p.on);
  if(t==='carp'){for(const e of AREAS[area].entries)e.boards=BOARDS;up.forEach(p=>gain(p,200))}
  if(t==='nuke'){for(const z of[...Z.values()])if(z.kind<KEEPER)removeZombie(z.id);up.forEach(p=>gain(p,400))}
  send({t:'power',k:t});gotPower(t)}
function gotPower(t){msg(POWERS[t],3000);S.power();if(t==='ammo')gotAmmo(true);if(t==='nuke'){flashT=.8;S.blast()}}
let flashT=0;const dropM=new Map();
function dropTick(dt){const seen=new Set();for(const d of drops){seen.add(d.id);let m=dropM.get(d.id);if(!m){m=powerModel(d.t);scene.add(m);dropM.set(d.id,m);S.drop(d.x,d.z)}m.position.set(d.x,1.05+Math.sin(worldT*2.4+d.id)*.09,d.z);m.rotation.y=worldT*1.7;m.visible=d.left>7||Math.sin(d.left*(d.left<3?16:9))>-.2}
  for(const[id,m]of dropM)if(!seen.has(id)){scene.remove(m);dropM.delete(id)}}
const doorNear=p=>DOORS.findIndex(d=>d.area===area&&!d.open&&Math.hypot(Math.max(0,Math.abs(p.x-d.x)-d.w/2),Math.max(0,Math.abs(p.z-d.z)-d.d/2))<1.7);
function buyDoor(pi){const p=P[pi],i=doorNear(p);if(i<0||DOORS[i].quest||p.points<DOORS[i].cost)return;p.points-=DOORS[i].cost;openDoor(i)}
/* the draft truck: one player pays, everyone rides */
let trip=0,tripTo=0,shade=0,shadeT=0;
const truckNear=p=>area===0&&draft===2&&Math.abs(p.x-TRUCK.x)<6&&Math.abs(p.z-TRUCK.z)<4;
function rideTruck(pi){const p=P[pi];if(draft===1||rigDone||trip>0||over||p.down||p.dead||!truckNear(p)||p.points<TRUCK.cost)return;p.points-=TRUCK.cost;draft=1;startTrip(2,'truck');P.forEach((q,i)=>q.on&&enlist(i))}
function startTrip(n,via){if(trip>0||n===area||!AREAS[n])return;tripTo=n;tripVia=via||'truck';trip=3.2;tripSound()}
function tripSound(){tripVia==='truck'?S.truck():tripVia==='teleport'?S.zap():tripVia==='tunnel'?S.crawl():S.step(true)}
function arrive(n){ /* host only: the guest follows from the next snapshot */
  trip=0;drops=[];questReset();if(n!==0)goalText.away=true;toSpawn+=Z.size;for(const id of[...Z.keys()])dropZombie(id);
  for(const p of P)if(p.on){if(p.down){p.down=false;p.hp=60}p.safe=6;p.revive=0}
  for(const t of thrown)t.fuse=0;enterArea(n);const s=arrivalSpot();P[1].x=s[0]+.8;P[1].z=s[1];P[1].y=0;spawnT=8;if(n)lastWar=n}
function enterArea(n){track[0].length=track[1].length=0;cameFrom=area;setArea(n);place();shadeT=4;msg(TITLES[n],4000)}
/* come out next to the way you came in */
function arrivalSpot(){const l=AREAS[area].links.find(q=>q.via===tripVia&&(q.to===cameFrom||q.to<0));return l?l.arr:AREAS[area].spawn}
/* stand at the start of the area, keeping guns and points */
function place(){const p=my(),s=arrivalSpot();mv.air=false;mv.mantle=null;jumpV=0;mv.vx=mv.vz=0;mv.stance=0;mv.slide=mv.dive=0;p.x=s[0]+(me?.8:-.8);p.z=s[1];p.y=0;p.yaw=s[2];p.pitch=0}
function buyAmmo(pi){const p=P[pi];if(p.points<250||Math.hypot(p.x-CRATE.x,p.z-CRATE.z)>2.8)return false;p.points-=250;return true}
function gotAmmo(quiet_){bag.nade=4;if(bag.monkey)bag.monkey=3;for(const g_ of slots){const q=(g_.up?UPG:GUNS)[g_.id];g_.mag=q.mag;g_.res=q.res}if(!quiet_){msg('Ammo refilled');S.magIn()}}
const boxName=k=>k==='monkey'?'monkey bombs':GUNS[k].name;
const boxCost=()=>pw.sale>0?0:950;
function buyBox(pi,held){const p=P[pi];if(roll.gun||p.points<boxCost()||Math.hypot(p.x-BOX.x,p.z-BOX.z)>3)return null;p.points-=boxCost();
  /* every gun can come out, rarer ones less often */
  const pool=[...Object.keys(GUNS).filter(k=>GUNS[k].w).map(k=>[k,GUNS[k].w]),['monkey',2.4]].filter(([k])=>!held.includes(k));let r=Math.random()*pool.reduce((n,q)=>n+q[1],0);for(const[k,w]of pool){r-=w;if(r<=0)return k}return pool[0][0]}
function startRoll(id,by){roll.wait=false;roll.gun=id;roll.by=by;roll.t=11;S.crate(BOX.x,BOX.z)}
function rollTick(dt){
  roll.wait=Math.max(0,(roll.wait||0)-dt);let show=null;
  if(roll.gun){roll.t-=dt;const keys_=Object.keys(shown);
    if(roll.t>8){show=keys_[(Math.pow(11-roll.t,0.6)*12|0)%keys_.length];if(show!==roll.show)S.tumble(BOX.x,BOX.z)}
    else show=roll.gun;
    if(roll.t<=0){roll.gun=null;show=null}}
  roll.show=show;for(const k in shown){shown[k].visible=k===show;if(k===show){const u=11-roll.t,up=Math.min(1,u/3),sink=roll.t<8?(8-roll.t)/8:0;shown[k].position.y=.72+up*(2-up)*.85-sink*sink*.7+Math.sin(performance.now()/420)*.03;shown[k].rotation.y=Math.PI/2+Math.sin(performance.now()/900)*.25}}
}
const nearBox=()=>Math.hypot(my().x-BOX.x,my().z-BOX.z)<3;

//@include story.js
//@include workshop.js
//@include board.js
//@include builds.js
//@include deep.js
//@include fun.js
//@include hud.js

/* ---------- networking ---------- */
/* Remote players and zombies are drawn a tenth of a second in the past, gliding between the positions we were sent.
   Send times travel with each message, so uneven delivery does not show up as stutter. */
const LAG=110,track=[[],[]];let clockOff=null;
function sentAt(n){const now=performance.now();if(!Number.isFinite(n))return now;const o=now-n;clockOff=clockOff===null||o<clockOff||o>clockOff+400?o:clockOff+(o-clockOff)*.01;return n+clockOff}
function heard(b,t,x,y,z,yaw){const l=b[b.length-1];if(l&&(t<=l.t))return;if(l&&Math.hypot(l.x-x,l.z-z)>5)b.length=0;b.push({t,x,y,z,yaw});if(b.length>24)b.shift()}
const at_={x:0,y:0,z:0,yaw:0};
function glide(b){const t=performance.now()-LAG,n=b.length;if(!n)return null;let i=n-1;while(i>0&&b[i].t>t)i--;const p=b[i],q=b[i+1];
  if(!q||t<p.t){/* message late: coast a moment on the last known motion */const o=b[n-2],k=q||!o||p.t-o.t<1?0:clamp((t-p.t)/(p.t-o.t),0,2);at_.x=p.x+(o?(p.x-o.x)*k:0);at_.z=p.z+(o?(p.z-o.z)*k:0);at_.y=p.y;at_.yaw=p.yaw;return at_}
  const k=(t-p.t)/(q.t-p.t);at_.x=p.x+(q.x-p.x)*k;at_.y=p.y+(q.y-p.y)*k;at_.z=p.z+(q.z-p.z)*k;at_.yaw=p.yaw+Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw))*k;return at_}
const send=o=>{if(conn&&conn.open)conn.send(o)};
const r2=v=>Math.round(v*100)/100;
function snapshot(){
  return{t:'s',n:r2(performance.now()),round,over,v:VERSION,area,trip:r2(trip),via:tripVia,draft,parts:parts.map(q=>[q.i,q.s,q.got]),rig:rigDone?1:0,sr:stashRoll,q:Object.assign({},quest,{lan:quest.lan.map(r2),hp:r2(quest.hp),wake:r2(quest.wake)}),hz:haze.on>0?1:0,aw:goalText.away?1:0,tn:tunnelOpen?1:0,lw:lastWar,df:diff,sk:skipped,bl:builds,fn:fun,dp:Object.assign({},deep,{t:r2(deep.t),c:r2(deep.c)}),run:runId,
    p:P.map(p=>({x:r2(p.x),y:r2(p.y),z:r2(p.z),yaw:r2(p.yaw),hp:p.hp|0,down:p.down,dead:p.dead,points:p.points,revive:r2(p.revive),bleed:p.bleed|0,on:p.on,pose:p.pose,perks:p.perks,selfUp:r2(p.selfUp),kills:p.kills|0,heads:p.heads|0,downs:p.downs|0,revs:p.revs|0,name:p.name,shield:Math.ceil(p.shield||0),sh:p.sh?1:0,gun:p===P[me]?gunS.id:p.gun,gunUp:p===P[me]?(gunS.up?1:0):p.gunUp?1:0})),
    z:[...Z.values()].map(z=>[z.id,r2(z.x),r2(z.z),r2(z.yaw),r2(z.y+(z.lift||0)),(z.down?1:0)|z.act<<1|(z.web>0?8:0)|(z.burn>0?16:0),r2(z.rise),z.kind]),b:AREAS[area].entries.map(e=>e.boards).join(''),dr:drops.map(d=>[d.id,d.t,r2(d.x),r2(d.z),r2(d.left)]),pw:[r2(pw.double),r2(pw.insta),r2(pw.sale)],doors:DOORS.map(d=>d.open?1:0)};
}
const cleanName=n=>String(n||'').replace(/\s+/g,' ').trim().slice(0,16);
function hostMessage(d){
  const p=P[1];if(!d||typeof d!=='object')return;
  if(d.t==='i'){if(d.v!==VERSION&&!hostMessage.old){hostMessage.old=true;msg('You and your friend have different versions. Both press Ctrl+Shift+R',9000)}if(d.area===area&&[d.x,d.y,d.z,d.yaw].every(Number.isFinite)){p.x=d.x;p.y=d.y;p.z=d.z;p.yaw=d.yaw;p.using=!!d.using;p.sh=!!d.sh;p.gun=String(d.g||'pistol').slice(0,12);p.gunUp=!!d.u;p.pose=d.pose|0;heard(track[1],sentAt(d.n),d.x,d.y,d.z,d.yaw)}}
  else if(d.t==='hit'){if(Number.isFinite(d.dmg))damage(1,d.id,clamp(d.dmg,0,4000),!!d.head,d.g)}
  else if(d.t==='shot')shotFx(1,d.gun);
  else if(d.t==='bolt')heardBolt(d);
  else if(d.t==='door')buyDoor(1);
  else if(d.t==='truck')rideTruck(1);
  else if(d.t==='perk')buyPerk(1);
  else if(d.t==='throw'){d.by=1;launch(d)}
  else if(d.t==='wall')buyWall(1,!!d.half);
  else if(d.t==='link')rideLink(1);
  else if(d.t==='part')takePart(1);
  else if(d.t==='rig')useRig(1);
  else if(d.t==='quest')useQuest(1);
  else if(d.t==='slam')slamBlast(1);
  else if(d.t==='build')useBuild(1);
  else if(d.t==='deep')useDeep(1);
  else if(d.t==='fun')useFun(1);
  else if(d.t==='ticket')takeTicket(d.i|0,1);
  else if(d.t==='duck')hitDuck(d.i|0,1);
  else if(d.t==='pied')hurt(1,18);
  else if(d.t==='up')workshopPay(1,!!d.re);
  else if(d.t==='shock')shock(1,clamp(+d.k||0,0,1));
  else if(d.t==='name')P[1].name=cleanName(d.n);
  else if(d.t==='box'){const id=buyBox(1,Array.isArray(d.held)?d.held:[]);if(id){startRoll(id,1);send({t:'roll',gun:id,by:1})}}
  else if(d.t==='took'){if(roll.by===1)roll.gun=null}
  else if(d.t==='bump')bump(1,d.id,d.kind);
  else if(d.t==='fall'){if(Number.isFinite(d.d))hurt(1,clamp(d.d,0,100))}
  else if(d.t==='buy'){if(buyAmmo(1))send({t:'ammo'})}
}
function guestMessage(d){
  if(d.t==='ammo')return gotAmmo();
  if(d.t==='roll')return shown[d.gun]&&startRoll(d.gun,d.by|0);
  if(d.t==='up')return workshopGo(!!d.re);
  if(d.t==='ride')return startRide(d.k|0);
  if(d.t==='pied')return pied();
  if(d.t==='warp')return Array.isArray(d.g)&&d.g.every(Number.isFinite)&&warp(d.g);
  if(d.t==='gib'){const z=Z.get(d.id);if(z)z.gib=String(d.k);return}
  if(d.t==='bolt')return heardBolt(d);
  if(d.t==='nades'){bag.nade=Math.min(4,bag.nade+2);return}
  if(d.t==='gift')return GUNS[d.gun]?takeGun(d.gun):d.gun==='monkey'?void(bag.monkey=3):0;
  if(d.t==='throw')return launch(d);
  if(d.t==='sfx')return['lighter','stone','bell','zap','scrap','clang','equip','zap','bell'].includes(d.k)&&S[d.k](my().x+1,my().z+1);
  if(d.t==='boom'){fireball(new THREE.Vector3(+d.x||0,+d.y||0,+d.z||0),4);S.blast(+d.x||0,+d.z||0);return}
  if(d.t==='spark')return sparkRing(+d.x||0,+d.y||0,+d.z||0,clamp(+d.r||3,1,6));
  if(d.t==='scav')return scav();
  if(d.t==='scrap'){const q=parts.find(q=>q.i===d.i);if(q){const s=PARTS[q.i].spots[q.s];S.scrap(s[0],s[1])}return}
  if(d.t==='roar')return S.roar(+d.x||0,+d.z||0,d.k|0);
  if(d.t==='say')return msg(String(d.m).slice(0,120),4000);
  if(d.t==='took'){roll.gun=null;return}
  if(d.t==='shot')return shotFx(0,d.gun);
  if(d.t==='respawn')return respawn();
  if(d.t==='power')return POWERS[d.k]&&gotPower(d.k);
  if(d.t!=='s')return;
  if(d.v!==VERSION&&!guestMessage.old){guestMessage.old=true;msg('You and your friend have different versions. Both press Ctrl+Shift+R',9000)}
  if(VIA[d.via])tripVia=d.via;draft=d.draft|0;if(Array.isArray(d.parts))setParts(d.parts.filter(q=>PARTS[q[0]]&&PARTS[q[0]].spots[q[1]]).map(q=>({i:q[0],s:q[1],got:q[2]})));if(Array.isArray(d.sr))stashRoll=d.sr.map(n=>n|0);if(d.q&&Array.isArray(d.q.lan)&&Array.isArray(d.q.st)&&Array.isArray(d.q.w)){const w=d.q.w.filter(q=>WPARTS[q.i]&&WPARTS[q.i].spots[q.s]);quest=d.q;setW(w)}haze.on=d.hz?1:0;goalText.away=!!d.aw;rigDone=!!d.rig;tunnelOpen=!!d.tn;lastWar=d.lw|0;if(DIFF[d.df])diff=d.df;skipped=d.sk|0;if(d.fn&&Array.isArray(d.fn.t))fun=d.fn;if(d.dp&&Array.isArray(d.dp.f)&&Array.isArray(d.dp.s))deep=d.dp;if(Array.isArray(d.bl)&&d.bl.length===BUILDS.length)builds=d.bl;if(typeof d.run==='string')runId=d.run.slice(0,20);
  if(Number.isInteger(d.area)&&AREAS[d.area]&&d.area!==area){for(const id of[...Z.keys()])dropZombie(id);enterArea(d.area)}
  if(d.trip>0&&!(trip>0))tripSound();trip=+d.trip||0;
  if(d.round!==round){round=d.round;if(round)msg('Round '+round)}
  const when=sentAt(d.n);over=d.over;if(Array.isArray(d.doors))d.doors.forEach((o,i)=>o&&openDoor(i));
  d.p.forEach((s,i)=>{const p=P[i];if(i===me){const{x,y,z,yaw,pose,sh,gun,gunUp,...rest}=s;Object.assign(p,rest)}else{Object.assign(p,s);heard(track[i],when,s.x,s.y,s.z,s.yaw)}});
  if(typeof d.b==='string'&&d.area===area)AREAS[area].entries.forEach((e,i)=>{const n=+d.b[i];if(n>=0)e.boards=n});
  if(Array.isArray(d.dr))drops=d.dr.filter(q=>POWERS[q[1]]).map(q=>({id:q[0],t:q[1],x:q[2],z:q[3],left:q[4]}));if(Array.isArray(d.pw))[pw.double,pw.insta,pw.sale]=d.pw.map(Number);
  const seen=new Set();
  for(const[id,x,z,yaw,y,dn,rise,kind]of d.z){seen.add(id);let zb=Z.get(id);if(!zb){zb=addZombie(id,kind);zb.x=x;zb.z=z;zb.y=y}zb.rise=rise;zb.down=!!(dn&1);zb.act=dn>>1&3;zb.webbed=!!(dn&8);zb.lit=!!(dn&16);zb.ty=y;zb.tx=x;zb.tz=z;zb.tyaw=yaw;heard(zb.buf=zb.buf||[],when,x,y,z,yaw)}
  for(const id of [...Z.keys()])if(!seen.has(id))removeZombie(id);
}
function heardBolt(d){const v=[d.a,d.b].map(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)?new THREE.Vector3(...q):null);if(v[0]&&v[1])bigBolt(...v)}
function shotFx(i,id){const p=P[i];if(id==='cinder'){const a=p.yaw;flameAt(new THREE.Vector3(p.x-Math.sin(a)*.9,p.y+1.35,p.z-Math.cos(a)*.9),new THREE.Vector3(-Math.sin(a),0,-Math.cos(a)))}S.shot(GUNS[id]?id:'pistol',from(p.x,p.z,14))}
function respawn(){cameFrom=-9;const p=my();if(!bag.nade)bag.nade=2;mv.air=false;mv.mantle=null;jumpV=0;mv.stance=0;mv.stam=100;mv.tired=false;use_=null;place();slots=[ammo('pistol')];slot=0;gunS=slots[0];fx.reload=0;roll.gun=null}
const PEER_OPTS=()=>window.PEER_OPTS||{};
const PREFIX='zgdraft-';
function status(t){$('status').textContent=t}
function host(){
  const code=Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');
  status('Creating a room...');$('host').disabled=$('join').disabled=true;
  peer=new Peer(PREFIX+code,PEER_OPTS());
  peer.on('open',()=>{begin(0);$('code').textContent='Room code: '+code;status('Send your friend the code, then click Resume to play. They can join any time.')});
  peer.on('connection',c=>{
    if(conn&&conn.open){c.on('open',()=>c.close());return}
    conn=c;c.on('data',hostMessage);
    c.on('open',()=>{Object.assign(P[1],newPlayer(1),{on:true,safe:3});msg('Your friend joined',4000);if(draft===1)enlist(1)});
    c.on('close',()=>{if(conn!==c)return;P[1].on=false;msg('Your friend left',4000)});
  });
  peer.on('error',e=>{status('Connection problem: '+e.type+'. Reload the page and try again.')});
}
function join(){
  const code=$('joincode').value.trim().toUpperCase();if(code.length!==5)return status('Type the 5-character room code first.');
  status('Joining...');$('join').disabled=$('host').disabled=true;
  const fail=t=>{status(t);$('join').disabled=$('host').disabled=false;if(peer){peer.destroy();peer=null}};
  peer=new Peer(PEER_OPTS());
  const timer=setTimeout(()=>fail('Could not connect. Check the code. Your network may also be blocking it.'),15000);
  peer.on('open',()=>{conn=peer.connect(PREFIX+code,{serialization:'json'});
    conn.on('data',guestMessage);
    conn.on('open',()=>{clearTimeout(timer);isHost=false;P[0].on=P[1].on=true;begin(1);send({t:'name',n:myName()});$('code').textContent='Joined room '+code;status('Connected. Click Resume to play.')});
    conn.on('close',()=>{if(running){running=false;document.exitPointerLock();$('menu').hidden=false;$('resume').hidden=true;status('The host left. Reload the page to play again.')}});
  });
  peer.on('error',()=>{if(!running){clearTimeout(timer);fail('No room with that code. Check it and try again.')}});
}
const myName=()=>cleanName($('pname').value);
function begin(i){
  me=i;P[i].name=myName();try{localStorage.setItem('dn-name',P[i].name)}catch(e){}running=true;respawn();$('lobby').hidden=true;$('resume').hidden=false;$('hud').hidden=false;
}
function resume(){
  if(!ac)audioStart();ac.resume();paused=false;$('menu').hidden=true;
  const el_=renderer.domElement;let r;try{r=el_.requestPointerLock({unadjustedMovement:true})}catch(e){}if(r&&r.catch)r.catch(()=>{const q=el_.requestPointerLock();if(q&&q.catch)q.catch(()=>{})});mPrev=0;
}
function pause(){if(!running||modOpen)return;paused=true;$('menu').hidden=false;for(const k in keys)keys[k]=false}
function drawSettings(){
  const list=$('binds');list.textContent='';
  const add=(t,x,p)=>{const n=document.createElement(t);if(x)n.textContent=x;p.appendChild(n);return n};
  for(const t of['Action','Keyboard / mouse','Controller'])add('b',t,list);
  for(const[act,label]of ACTIONS){
    add('span',label,list);
    for(const kind of['key','pad']){
      if(kind==='pad'&&['forward','back','left','right'].includes(act)){add('span','Left stick',list);continue}
      const waiting=binding&&binding.act===act&&binding.kind===kind;
      const btn=add('button',waiting?(kind==='key'?'Press a key...':'Press a button...'):kind==='key'?keyName(cfg.key[act]):padName(cfg.pad[act]),list);
      btn.type='button';btn.onclick=()=>{binding={act,kind};$('note').textContent='Esc cancels.';drawSettings();if(kind==='pad')waitPad(binding)};
    }
  }
  $('mouse').value=cfg.mouse;$('stick').value=cfg.stick;$('invert').checked=cfg.invert;
}
function assign(kind,act,value){
  const old=cfg[kind][act];
  for(const[other]of ACTIONS){
    const sharing=kind==='pad'&&[act,other].sort().join()==='reload,use';
    if(other!==act&&cfg[kind][other]===value&&!sharing)cfg[kind][other]=old;
  }
  cfg[kind][act]=value;binding=null;saveCfg();drawSettings();
  $('note').textContent=String(value).startsWith('Control')?'Careful: Ctrl plus W closes the browser tab.':'Saved.';
}
function waitPad(job){
  const held=new Set();let first=true;
  (function poll(){
    if(binding!==job)return;
    const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean);
    if(gp){const i=gp.buttons.findIndex((x,i)=>x.pressed&&!held.has(i));
      if(first)gp.buttons.forEach((x,i)=>x.pressed&&held.add(i));else{if(i>=0)return assign('pad',job.act,i);held.forEach(i=>{if(!gp.buttons[i].pressed)held.delete(i)})}
      first=false}
    requestAnimationFrame(poll);
  })();
}
function capture(e,code){
  if(!binding)return;
  if(e.code==='Escape'){binding=null;$('note').textContent='';drawSettings()}
  else if(binding.kind==='key')assign('key',binding.act,code);
  else return;
  e.preventDefault();e.stopImmediatePropagation();
}
addEventListener('keydown',e=>capture(e,e.code),true);
addEventListener('mousedown',e=>{if(!binding||binding.kind!=='key')return;capture(e,'Mouse'+e.button);
  if(e.button===0){const eat=c=>{c.stopImmediatePropagation();c.preventDefault()};addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>removeEventListener('click',eat,true),300)}},true);
function showSettings(on){binding=null;$('settings').hidden=!on;$('main').hidden=on;$('note').textContent='';if(on)drawSettings()}
$('gear').onclick=()=>showSettings(true);$('done').onclick=()=>showSettings(false);
$('defaults').onclick=()=>{cfg=defaults();binding=null;saveCfg();drawSettings();$('note').textContent='Back to the default controls.'};
$('mouse').oninput=e=>{cfg.mouse=+e.target.value;saveCfg()};$('stick').oninput=e=>{cfg.stick=+e.target.value;saveCfg()};$('invert').onchange=e=>{cfg.invert=e.target.checked;saveCfg()};
let modOpen=false;
function openMods(){if(!isHost)return msg('Only the host has the mod menu');modOpen=true;paused=true;for(const k in keys)keys[k]=false;$('mods').hidden=false;document.exitPointerLock()}
function closeMods(){modOpen=false;$('mods').hidden=true;resume()}
/* one click acts on you, a double click on you and your friend. fn gets each player's number */
function mod(label,fn,shared){const b=document.createElement('button');b.type='button';b.textContent=label;let t=null;b.onclick=()=>{if(shared){fn(0);$('modnote').textContent=label+': done';return}
  if(t){clearTimeout(t);t=null;fn(0);if(P[1].on){fn(1);send({t:'say',m:'The host gave you: '+label})}$('modnote').textContent=label+(P[1].on?': done for both of you':': done for you. Nobody has joined yet')}else t=setTimeout(()=>{t=null;fn(0);$('modnote').textContent=label+': done for you'},260)};$('modlist').appendChild(b)}
const giveGun=(i,id)=>i?send({t:'gift',gun:id}):takeGun(id);
for(const id in GUNS)mod(GUNS[id].name,i=>giveGun(i,id));mod('Monkey bombs',i=>giveGun(i,'monkey'));
mod('+1,000 points',i=>P[i].points+=1000);mod('+10,000 points',i=>P[i].points+=10000);mod('Max ammo',i=>i?send({t:'ammo'}):gotAmmo());
mod('God mode on/off',i=>{const p=P[i];p.god=!p.god;if(!i)msg(p.god?'God mode on':'God mode off')});
mod('Every perk',i=>{const p=P[i];for(let k=0;k<PERKS.length;k++)if(!(p.perks&1<<k)){p.perks|=1<<k;p.order.push(k)}});
mod('Get back up',i=>{const p=P[i];if(p.down){p.down=false;p.hp=maxHp(p);p.selfUp=0;p.revive=0}});
mod('Open all doors',()=>DOORS.forEach((d,i)=>d.area===area&&!d.quest&&openDoor(i)),true);mod('Open the way to the front',()=>openDoor(DOORS.findIndex(d=>d.quest)),true);mod('Build the Lamplighter',()=>{quest.w.forEach(q=>q.got=1);quest.built=1},true);mod('Fog now',()=>{haze.on=40},true);mod('Kill all zombies',()=>{for(const id of[...Z.keys()])removeZombie(id)},true);
mod('Go home',()=>startTrip(0,'tunnel'),true);mod('Go to the war woods',()=>{draft=draft||1;startTrip(2,'truck')},true);mod('Go to the front',()=>{draft=draft||1;startTrip(1,'walk')},true);mod('Find all parts',()=>parts.forEach(q=>q.got=1),true);mod('Get all three stones',()=>{quest.st=[2,2,2]},true);
for(const k in POWERS)mod('Drop: '+POWERS[k].split(':')[0],()=>{const p=P[me];dropLeft=9;flow([p]);addDrop(p.x-Math.sin(p.yaw)*3,p.z-Math.cos(p.yaw)*3,k)},true);
mod('Spawn a brute',()=>{brutes=1;const k=round;round=Math.max(5,round);flow([P[0]]);for(let i=0;i<12&&brutes;i++)if(spawnZombie()&&brutes)void 0;round=k},true);
mod('Skip to next round',()=>{skipped++;for(const id of[...Z.keys()])removeZombie(id);toSpawn=0;between=0.1},true);
for(const id of['diff','diff2']){try{const d=localStorage.getItem('dn-diff');if(DIFF[d])diff=d}catch(e){}$(id).value=diff;$(id).onchange=e=>{diff=e.target.value;$('diff').value=$('diff2').value=diff;try{localStorage.setItem('dn-diff',diff)}catch(x){}}}
$('modclose').onclick=closeMods;
try{perkRule=localStorage.getItem('dn-perkrule')||'last'}catch(e){}
if(!['all','last','keep'].includes(perkRule))perkRule='last';
for(const id of['perkrule','perkrule2']){$(id).value=perkRule;$(id).onchange=e=>{perkRule=e.target.value;$('perkrule').value=$('perkrule2').value=perkRule;try{localStorage.setItem('dn-perkrule',perkRule)}catch(x){}}}
$('host').onclick=host;$('join').onclick=join;$('resume').onclick=resume;

/* ---------- input ---------- */
const keys={};let jumpV=0;
const mv={vx:0,vz:0,slide:0,dive:0,cool:0,dx:0,dz:0,bob:0,dip:0,roll:0,ads:0,eye:1.65,swayX:0,swayY:0,sprint:false,strafe:0,stance:0,stam:100,rest:0,tired:false,jumps:0,wantJump:false,padB:0,queued:false,slam:false,air:false,mantle:null,step:0,melee:0,charge:false,hold:-1,recover:0,shotHeld:false,swapT:0,bumped:new Set()};
const spend=n=>{mv.stam=Math.max(0,mv.stam-n);mv.rest=0.8;if(!mv.stam)mv.tired=true};
/* crouch (C): slides if sprinting. lie down (Z): toggles prone */
function crouch(){const p=my();if(paused||p.down||p.dead||mv.slide>0||mv.dive>0)return;
  if(mv.air){mv.queued=true;return} /* slide the moment we land */
  if(mv.sprint&&p.y===0&&Math.hypot(mv.vx,mv.vz)>=5)return startMove('slide');
  mv.stance=mv.stance===1?0:1}
function diveDown(){if(paused)return;if(mv.air){startMove('dive');mv.hold=-1;return}mv.hold=0}
function diveUp(){if(mv.hold>=0&&mv.hold<0.25){if(mv.stance===2)mv.stance=0;else if(Math.hypot(mv.vx,mv.vz)>=2)startMove('dive');else prone()}mv.hold=-1}
function diveTick(dt){if(paused){mv.hold=-1;return}if(mv.hold>=0){mv.hold+=dt;if(mv.hold>=0.25){mv.hold=-1;mv.slide=0;prone()}}}
function prone(){const p=my();if(paused||p.down||p.dead||mv.slide>0||mv.dive>0||mv.air)return;mv.stance=mv.stance===2?0:2}
function startMove(type,landing){
  const p=my();
  if(type==='dive'&&mv.air&&mv.jumps===2&&mv.dive<=0&&!paused&&!p.down&&!p.dead){ /* slam: dive out of a double jump */
    const v=Math.hypot(mv.vx,mv.vz);mv.dx=v?mv.vx/v:0;mv.dz=v?mv.vz/v:0;mv.dive=0.9;mv.slam=true;mv.charge=false;mv.stance=0;jumpV=-16;spend(15);S.swing();return}
  if(landing)mv.cool=0;
  mv.charge=type==='dive'&&mv.sprint;if(paused||p.down||p.dead||mv.cool>0||mv.slide>0||mv.dive>0)return;
  const speed=Math.hypot(mv.vx,mv.vz);if(speed<(type==='slide'&&!landing?5:2)||mv.air||mv.tired||mv.stance===2)return;
  mv.bumped.clear();spend(type==='slide'?15:22);mv.stance=type==='slide'?1:0;
  mv.dx=mv.vx/speed;mv.dz=mv.vz/speed;
  if(type==='slide'){mv.slide=0.75;S.slide()}else{mv.dive=0.9;jumpV=4.8;S.jump()}
}
/* rebindable controls, saved per browser */
const ACTIONS=[['forward','Move forward','KeyW',-1],['back','Move back','KeyS',-1],['left','Move left','KeyA',-1],['right','Move right','KeyD',-1],
['fire','Shoot','Mouse0',7],['aim','Aim down sights','Mouse2',6],['jump','Jump / double jump','Space',0],['sprint','Sprint','ShiftLeft',10],
['crouch','Crouch / slide','KeyC',1],['dive','Tap: dive. Hold: lie down','KeyQ',4],['swap','Switch gun','Digit1',3],['melee','Melee','KeyF',11],
['reload','Reload','KeyR',2],['use','Use / revive','KeyE',2],['nade','Grenade','KeyG',5],['monkey','Monkey bomb','KeyT',14],['score','Score and objective (hold)','Tab',12],['shield','Raise or lower the shield','KeyX',15],['view','First / third person','KeyV',8],['map','Map','KeyM',13],['mods','Host mod menu','KeyN',-1]];
const defaults=()=>({key:Object.fromEntries(ACTIONS.map(a=>[a[0],a[2]])),pad:Object.fromEntries(ACTIONS.map(a=>[a[0],a[3]])),mouse:1,stick:1,invert:false});
let cfg=defaults(),binding=null;
try{const c=JSON.parse(localStorage.getItem('dn-controls'));if(c){if(c.key&&c.key.mods==='KeyM'&&!c.key.map)c.key.mods='KeyN';Object.assign(cfg.key,c.key);Object.assign(cfg.pad,c.pad);for(const k of['mouse','stick','invert'])if(k in c)cfg[k]=c[k]}}catch(e){}
const saveCfg=()=>{try{localStorage.setItem('dn-controls',JSON.stringify(cfg))}catch(e){}};
const keyName=c=>!c?'none':({Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',Mouse3:'Mouse back',Mouse4:'Mouse forward',Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt'})[c]||c.replace(/^Key|^Digit/,'').replace('Arrow','Arrow ');
const PADNAMES=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2','Back / Share','Start / Options','L3','R3','D-pad up','D-pad down','D-pad left','D-pad right'];
const padName=i=>i<0?'none':PADNAMES[i]||'Button '+i;
function press(code,down,repeat){
  let used=false;
  for(const[act]of ACTIONS){
    if(cfg.key[act]!==code)continue;used=true;keys[act]=down;
    if(act==='dive'){if(down&&!repeat)diveDown();else if(!down)diveUp();continue}
    if(!down||repeat)continue;
    if(act==='view')third=!third;else if(act==='reload')reload();else if(act==='use')useOnce();else if(act==='melee')melee();else if(act==='nade'||act==='monkey')throwIt(act);
    else if(act==='crouch')crouch();else if(act==='swap')swapGun();else if(act==='mods')openMods();else if(act==='map')toggleMap();else if(act==='shield')raiseShield();else if(act==='jump')mv.wantJump=true;
  }
  return used;
}
addEventListener('keydown',e=>{if(modOpen){if(e.code==='Escape'||e.code===cfg.key.mods)closeMods();return}if(e.code==='Escape')return pause();if(paused)return;if(press(e.code,true,e.repeat))e.preventDefault()});
addEventListener('keyup',e=>press(e.code,false));addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
addEventListener('mousedown',e=>{if(paused)return;e.preventDefault();press('Mouse'+e.button,true)});
addEventListener('mouseup',e=>{if(e.button>2)e.preventDefault();press('Mouse'+e.button,false)});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',()=>{if(!paused&&mv.swapT<=0)swapGun()},{passive:true});
/* browsers sometimes report one giant mouse jump out of nowhere. Real flicks build up over several events, so a lone spike is dropped */
let mPrev=0;
addEventListener('mousemove',e=>{if(paused||!document.pointerLockElement)return;const mag=Math.hypot(e.movementX,e.movementY);if(mag>140&&mag>mPrev*6+90){mPrev=mag*.3;return}mPrev=mPrev*.6+mag*.4;const k=0.0022*cfg.mouse*(1-mv.ads*0.45);look(e.movementX*k,e.movementY*k*(cfg.invert?-1:1));
  mv.swayX=clamp(mv.swayX-e.movementX*0.0004,-0.05,0.05);mv.swayY=clamp(mv.swayY+e.movementY*0.0004,-0.05,0.05)});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause()});
function look(dx,dy){const p=my();p.yaw-=dx;p.pitch=clamp(p.pitch-dy,-1.4,1.4)}
function reload(){if(!fx.reload&&!use_&&gunS.mag<W().mag&&gunS.res>0){fx.empty=gunS.mag<=0;fx.n=Math.min(W().mag-gunS.mag,gunS.res);if(has(LIVE)&&performance.now()>(fx.shock||0)){fx.shock=performance.now()+1800;const k=1-gunS.mag/W().mag;if(isHost)shock(me,k);else send({t:'shock',k:r2(k)})}fx.reload=fx.len=W().reload*(has(SMOKES)?.5:1);fx.last=0}}
const nearCrate=()=>Math.hypot(my().x-CRATE.x,my().z-CRATE.z)<2.8;
/* metal sounds timed to the hands */
function reloadCues(){const k=clamp(1-fx.reload/fx.len,0,1),kind=MODELS[gunS.id].userData.kind;for(const[t,s,e]of CUES[kind])if(fx.last<t&&k>=t&&(!e||fx.empty))S[s]();
  if(kind==='shell'){const a=clamp((fx.last-.1)/.72,0,1)*fx.n+.5|0,b=clamp((k-.1)/.72,0,1)*fx.n+.5|0;if(b>a)S.shell()}fx.last=k}
/* spent brass hops out of the gun */
const casings=[],caseGeo=new THREE.CylinderGeometry(.0055,.0055,.026,7),shellGeo=new THREE.CylinderGeometry(.011,.011,.05,8);
function shellOut(){const k=MODELS[gunS.id].userData;if(['ray','coil','lamp','revolver','double','thumper','cinder','widow','hammer','rivet','jester'].includes(gunS.id))return;casings.push({t:k.kind==='bolt'?-.42:k.kind==='shell'?-.2:0,id:gunS.id,m:null,v:null})}
function casingTick(dt){for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.t+=dt;if(c.t<0)continue;if(!c.m){if(c.t>.5||casings.length>40){casings.splice(i,1);continue}c.m=new THREE.Mesh(GUNS[c.id].pellets?shellGeo:caseGeo,GUNS[c.id].pellets?red:brass);const q=third?.3:.2;c.m.position.set(q,-.12,-.42).applyQuaternion(cam.quaternion).add(cam.position);c.v=V3(rnd(1.2,1.9),rnd(1.2,1.9),rnd(-.2,.4)).applyQuaternion(cam.quaternion).add(V3(mv.vx,0,mv.vz));c.r=rnd(8,22);scene.add(c.m)}
  c.v.y-=9*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=c.r*dt;c.m.rotation.z+=c.r*.7*dt;const f=my().y+.012;if(c.m.position.y<f){c.m.position.y=f;c.v.y*=-.35;c.v.x*=.5;c.v.z*=.5;c.r*=.5}if(c.t>2.4){scene.remove(c.m);casings.splice(i,1)}}}
/* drinking or smoking what you bought */
const ITEMS=PERKS.map((q,i)=>{const g=new THREE.Group(),h=new THREE.Group();perkItem(i,h);if(i===1||i===5){h.clear();cyl(.0045,.0045,.075,M.white2,0,0,0,h,10);cyl(.0047,.0047,.022,M.cheese,0,-.045,0,h,10);const e=cyl(.005,.0047,.008,M.ember,0,.041,0,h,10);h.rotation.x=1.35;h.position.set(-.005,.045,-.03)}g.add(h);h.traverse(o=>{o.castShadow=false});
  hand(g,.012,-.05,.03,.2,-.36,.34,1);g.visible=false;cam.add(g);return g});
const puffs=[];function puff(n,back){for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color:0xc4c0b8,transparent:true,opacity:.3,depthWrite:false}));s.position.set(rnd(-.03,.03),-.12+rnd(-.02,.02),-.3).applyQuaternion(cam.quaternion).add(cam.position);const v=V3(rnd(-.25,.25),rnd(-.05,.3),-rnd(.5,1.5)*(back||1)).applyQuaternion(cam.quaternion);scene.add(s);puffs.push({s,v,t:-i*.04})}}
function useTick(dt){const p=my(),fresh=p.perks&~hadPerks;hadPerks=p.perks;if(!has(MULE)&&slots.length>2){slots.length=2;if(slot>1)equip(0)}if(fresh&&running)for(let i=0;i<PERKS.length;i++)if(fresh&1<<i){use_={i,t:0,c:0};fx.reload=0;mv.ads=0;msg(PERKS[i].name+': '+PERKS[i].what,3500)}
  for(const g of ITEMS)g.visible=false;
  if(use_){const u=use_,drink=PERKS[u.i].act==='drink',len=drink?2:2.5;u.t+=dt;const k=u.t/len,g=ITEMS[u.i];if(p.down||p.dead||k>=1){use_=null;mv.swapT=.35;S.equip()}
   else{g.visible=!third;const up=kf(k,drink?[[0,0],[.16,.35],[.3,1],[.74,1],[.9,0]]:[[0,0],[.14,.55],[.34,.6],[.44,1],[.64,1],[.78,.1],[.9,0]]),tip=drink?kf(k,[[.24,0],[.38,1],[.7,1.25],[.8,0]]):0;
    g.position.set(.2-up*.17,-.42+up*(drink?.27:.3),-.42+up*.17);g.rotation.set(tip*1.15,-.3+up*.25,-.12*up);
    const cue=(t,n,f)=>{if(k>=t&&u.c===n){u.c=n+1;f()}};if(drink){cue(.12,0,S.cork);cue(.34,1,S.gulp)}else{cue(.14,0,[1,5,11].includes(u.i)?S.lighter:S.equip);cue(.42,1,S.inhale);cue(.72,2,()=>{S.exhale();if(u.i!==10)puff(u.i===2||u.i===11?26:14)})}}}
  for(let i=puffs.length-1;i>=0;i--){const q=puffs[i];q.t+=dt;const k=Math.max(0,q.t/1.7);if(k>=1){scene.remove(q.s);q.s.material.dispose();puffs.splice(i,1);continue}if(q.t<0){q.s.visible=false;continue}q.s.visible=true;q.v.multiplyScalar(Math.exp(-dt*1.9));q.s.position.addScaledVector(q.v,dt);const z=.08+k*.75;q.s.scale.set(z,z,1);q.s.material.opacity=.32*(1-k)}}
function useOnce(){const p=my();if(p.down||p.dead||!draft)return;
  const di=doorNear(p);if(di>=0&&!DOORS[di].quest){if(p.points<DOORS[di].cost){S.deny();return msg('You need '+DOORS[di].cost+' points')}S.pay();if(isHost)buyDoor(me);else send({t:'door'});return}
  const pk=perkNear(p);if(pk){const q=PERKS[pk.i];if(p.perks&1<<pk.i)return msg('You already had one');if(p.points<q.cost){S.deny();return msg('You need '+q.cost+' points')}S.vend(pk.x,pk.z);if(isHost)buyPerk(me);else send({t:'perk'});return}
  if(partNear(p))return isHost?takePart(me):send({t:'part'});
  const sg=stashNear(p);if(sg>=0){if(!stashOpen.has(sg)){stashOpen.add(sg);S.crate(p.x,p.z);return}stashTaken.add(sg);return takeGun(stashGun(sg))}
  if(funNear(p))return isHost?useFun(me):send({t:'fun'});
  if(deepNear(p))return isHost?useDeep(me):send({t:'deep'});
  if(buildNear(p))return isHost?useBuild(me):send({t:'build'});
  if(upNear(p))return useWorkshop();
  if(questNear(p))return isHost?useQuest(me):send({t:'quest'});
  if(rigNear(p)){if(partsLeft())return msg(partsLeft()+' parts still missing');return isHost?useRig(me):send({t:'rig'})}
  if(linkNear(p)>=0)return isHost?rideLink(me):send({t:'link'});
  const wg=AREAS[area].guns[wallNear(p)];if(wg){const half=slots.some(s=>s.id===wg.id),c=wallCost(wg);if(p.points<c){S.deny();return msg('You need '+c+' points')}S.pay();if(isHost)buyWall(me,half);else send({t:'wall',half});return}
  if(truckNear(p)){if(rigDone)return msg('You are on the deserter list now. The machine is your only way');if(p.points<TRUCK.cost)return msg('You need '+TRUCK.cost+' points for the truck');if(isHost)rideTruck(me);else send({t:'truck'});return}
  if(nearBox()){
    if(roll.gun){if(roll.by===me&&roll.t<=8){takeGun(roll.gun);roll.gun=null;send({t:'took'})}return}
    if(roll.wait)return;if(p.points<boxCost()){S.deny();return msg('You need 950 points')};
    const held=slots.map(g_=>g_.id);
    if(isHost){const id=buyBox(me,held);if(id){startRoll(id,me);send({t:'roll',gun:id,by:me})}}else{roll.wait=2;send({t:'box',held})}return}
  if(!nearCrate())return;
  if(p.points<250)return msg('You need 250 points');
  if(isHost){if(buyAmmo(me))gotAmmo()}else send({t:'buy'})}
let padPrev=[];
function pad(dt){
  const out={x:0,y:0,sprint:false,fire:false,use:false,jump:false,aim:false};
  const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean);if(!gp||paused)return out;
  const dz=v=>Math.abs(v)<0.15?0:v,B=cfg.pad,b=i=>i>=0&&!!(gp.buttons[i]&&gp.buttons[i].pressed),once=i=>b(i)&&!padPrev[i];
  out.x=dz(gp.axes[0]||0);out.y=dz(gp.axes[1]||0);look(dz(gp.axes[2]||0)*2.8*cfg.stick*dt,dz(gp.axes[3]||0)*2.2*cfg.stick*(cfg.invert?-1:1)*dt);
  out.fire=b(B.fire);out.aim=b(B.aim);out.sprint=b(B.sprint);out.use=b(B.use);out.jump=b(B.jump);
  if(once(B.crouch))crouch();if(once(B.dive))diveDown();if(!b(B.dive)&&padPrev[B.dive])diveUp();if(once(B.swap))swapGun();
  if(once(B.jump))mv.wantJump=true;padHold.use=b(B.use);padHold.score=b(B.score);padHold.melee=b(B.melee);if(once(B.map))toggleMap();if(once(B.shield))raiseShield();if(once(B.nade))throwIt('nade');if(once(B.monkey))throwIt('monkey');if(once(B.melee))melee();if(once(B.view))third=!third;
  if(B.use===B.reload){if(once(B.use)){if(nearCrate()||nearBox()||buildNear(my())||deepNear(my())||funNear(my())||upNear(my())||truckNear(my())||perkNear(my())||partNear(my())||questNear(my())||stashNear(my())>=0||rigNear(my())||linkNear(my())>=0||wallNear(my())>=0||entryNear(my())||doorNear(my())>=0)useOnce();else reload()}}else{if(once(B.use))useOnce();if(once(B.reload))reload()}
  padPrev=gp.buttons.map(x=>x.pressed);return out;
}

/* ---------- shooting ---------- */
const ray=new THREE.Ray(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),sph=new THREE.Sphere(),bx=new THREE.Box3();
function dealt(z,dmg,head){z.flinch=1;if(!W().flame)wound(z,dmg,head);if(isHost)damage(me,z.id,dmg,head,gunS.id);else send({t:'hit',id:z.id,dmg,head,g:gunS.id})}
const tmpDir=new THREE.Vector3();
/* the launcher throws a real shell instead of firing a line */
function lob(){const kind=W().launcher===true?'shell':W().launcher,fast=kind==='shell'?32:kind==='rocket'?38:30,v=new THREE.Vector3(0,kind==='shell'?.045:kind==='pie'?.05:.012,-1).applyQuaternion(cam.quaternion).normalize(),o=new THREE.Vector3(.12,-.1,-.7).applyQuaternion(cam.quaternion).add(cam.position),m={k:kind,up:gunS.up?1:0,x:o.x,y:o.y,z:o.z,vx:v.x*fast,vy:v.y*fast,vz:v.z*fast,by:me};launch(m);send(Object.assign({t:'throw'},m));const p=my();p.pitch=clamp(p.pitch+W().kick,-1.4,1.4);mv.recover+=W().kick*.6}
/* lightning walks from the first body to the ones around it */
const arcMat=new THREE.LineBasicMaterial({color:0x9fdcff,toneMapped:false});
function arcTo(a,b){const pts=[];for(let i=0;i<=8;i++){const q=a.clone().lerp(b,i/8);if(i&&i<8)q.add(new THREE.Vector3(rnd(-.22,.22),rnd(-.22,.22),rnd(-.22,.22)));pts.push(q)}const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),arcMat);scene.add(l);tracers.push({l,t:.13})}
function shoot(){
  const g_=W();fx.cool=g_.rate*(has(SHINE)?.75:1);if(gunS.mag<=0){S.dry();if(gunS.res>0)reload();return}
  gunS.mag--;fx.recoil=1;fx.since=0;fx.roll=rnd(0,6);shellOut();S.shot(gunS.id);if(gunS.up)S.charged();send({t:'shot',gun:gunS.id});if(g_.launcher)return lob();
  const p=my(),moving=Math.min(Math.hypot(mv.vx,mv.vz)/6,1),steady=(p.pose===3||p.pose===4)?0.6:1;
  const spread=(has(CIGAR)?.55:1)*g_.spread*(1-mv.ads*0.93)*(1+moving*0.8+(mv.air?1:0))*steady+(g_.pellets?g_.spread*0.6*mv.ads:0);
  cam.getWorldPosition(ray.origin);cam.getWorldDirection(tmpDir);duckShot(ray.origin,tmpDir);
  const total=new Map();let impact=null;
  const muzzle=new THREE.Vector3(0.16,-0.13,-0.8).applyQuaternion(cam.quaternion).add(cam.position);
  for(let n=0;n<(g_.pellets||1);n++){
    ray.direction.copy(tmpDir);ray.direction.x+=rnd(-spread,spread);ray.direction.y+=rnd(-spread,spread);ray.direction.z+=rnd(-spread,spread);ray.direction.normalize();
    let wall=g_.range||90;
    for(const w of walls){const top=w.shot===undefined?w.h:w.shot;if(top<=w.y0)continue;bx.min.set(w.x0,w.y0,w.z0);bx.max.set(w.x1,top,w.z1);if(ray.intersectBox(bx,v1))wall=Math.min(wall,v1.distanceTo(ray.origin))}
    /* a shot through a window or dugout reaches whoever is standing behind it */
    for(const e of AREAS[area].entries){if(e.look==='rubble')continue;const dn=ray.direction.x*e.nx+ray.direction.z*e.nz;if(Math.abs(dn)<.05)continue;const q=((e.x-ray.origin.x)*e.nx+(e.z-ray.origin.z)*e.nz)/dn;if(q<0||q>wall+.35||q<wall-2.5)continue;const hx=ray.origin.x+ray.direction.x*q-e.x,hz=ray.origin.z+ray.direction.z*q-e.z,hy=ray.origin.y+ray.direction.y*q;if(Math.abs(hx*e.nz-hz*e.nx)<e.w/2&&hy>e.y0-.1&&hy<e.y1+.1)wall=Math.max(wall,q+2)}
    if(ray.direction.y<0)wall=Math.min(wall,-ray.origin.y/ray.direction.y);
    const hits=[];
    for(const z of Z.values()){let best=wall,head=false;
      const S_=zScale(z),flat=z.kind===CRAWLER||z.act===3,fx_=-Math.sin(z.yaw),fz_=-Math.cos(z.yaw);for(const[y0,r0,h]of[[1.72,0.27,true],[1.2,0.42,false],[0.55,0.34,false]]){const y=y0*S_,r=r0*zWide(z)+(g_.wide||0);
        sph.center.set(z.x+(flat?fx_*(y0-.75):0),z.y+(z.lift||0)+(flat?(h?.5:.32):y*(z.down?0.2:1)),z.z+(flat?fz_*(y0-.75):0));sph.radius=r;
        if(ray.intersectSphere(sph,v2)){const d=v2.distanceTo(ray.origin);if(d<best){best=d;head=h}}}
      if(best<wall)hits.push({z,d:best,head})}
    hits.sort((a_,b_)=>a_.d-b_.d);
    const end=ray.at(hits.length?hits[0].d:wall,new THREE.Vector3());
    if(g_.flame){if(n===0)flameAt(muzzle,ray.direction)}else if(g_.bolt){const far=ray.at(hits.length>=g_.pierce?hits[g_.pierce-1].d+.6:Math.min(wall,60),new THREE.Vector3());bigBolt(muzzle,far,hits.slice(0,g_.pierce));send({t:'bolt',a:muzzle.toArray().map(r2),b:far.toArray().map(r2)})}else if(n<4){tracer(muzzle,end);spray(end,hits.length?blood:dust,hits.length?12:3,hits.length?2:0.7)}
    for(const h of hits.slice(0,g_.pierce||1)){const t=total.get(h.z)||{dmg:0,head:false};t.dmg+=h.head?g_.head*(has(CIGAR)?1.4:1):g_.body;t.head=t.head||h.head;total.set(h.z,t)}
    if(g_.splash)impact=ray.at(hits.length?hits[0].d:wall,new THREE.Vector3());
  }
  if(g_.bolt)for(const[z,t]of total)if(z.kind>=BRUTE)t.dmg*=2.6;
  if(impact){
    for(const z of Z.values())if(Math.hypot(z.x-impact.x,z.z-impact.z)<g_.splash&&Math.abs(z.y+1-impact.y)<g_.splash&&!total.has(z))total.set(z,{dmg:g_.body*0.7,head:false});
    boom(impact);
  }
  /* recoil: the view climbs and drifts, then settles part of the way back */
  const kick=g_.kick*(1-mv.ads*0.35)*steady;p.pitch=clamp(p.pitch+kick,-1.4,1.4);p.yaw+=rnd(-kick,kick)*0.45;mv.recover+=kick*0.6;
  if(!total.size)return;
  let head=false;for(const[z,t]of total){head=head||t.head;dealt(z,t.dmg,t.head)}
  S.flesh(head);$('hit').style.opacity=1;setTimeout(()=>$('hit').style.opacity=0,90);
}
const blasts=[];
function boom(at){if(gunS.id==='widow'){fireball(at,2);S.blast(at.x,at.z);return}const blue=gunS.id==='lamp';const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshBasicMaterial({color:blue?0x5fb8ff:0x6dff7a,transparent:true,opacity:0.7}));
  m.position.copy(at);scene.add(m);blasts.push({m,t:0});blue?S.wisp(at.x,at.z):S.alien(at.x,at.z)}

//@include post.js
//@include notes.js

/* ---------- frame ---------- */
let last=performance.now(),netT=0,simT=0,frames=0,fpsT=0,groanT=3;
const prevPos=[{x:0,z:0},{x:0,z:0}];
function startMantle(p,x,y,z){
  mv.mantle={t:0,dur:0.28+Math.max(0,y-p.y)*0.09,x0:p.x,y0:p.y,z0:p.z,x,y,z};
  mv.vx=mv.vz=0;jumpV=0;mv.dive=mv.slide=0;mv.slam=false;mv.stance=0;S.step(true);
}
function tryMantle(p){
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);
  for(const d of[0.6,0.9,1.2]){
    const x=p.x+fx*d,z=p.z+fz*d,w=topAt(x,z,p.y+3.6);
    if(!w||w.noClimb||w.h>TOO_HIGH||w.h<=p.y+STEP)continue;
    if(w.h>p.y+2.3)return false;
    const spot={x:x+fx*0.15,y:w.h,z:z+fz*0.15},sx=spot.x,sz=spot.z;collide(spot,0.35);
    if(Math.hypot(spot.x-sx,spot.z-sz)>0.3)continue;
    startMantle(p,spot.x,w.h,spot.z);return true;
  }
  return false;
}
function land(p){
  const v=-jumpV,boomLand=mv.slam||mv.dive>0&&v>4;
  if(v>3){mv.dip=Math.min(0.25,v*0.03);S.land(.5)}
  if(mv.dive>0){mv.dive=0;mv.stance=2;mv.cool=0.6;mv.dip=0.25;S.land(1)}
  if(mv.slam){mv.slam=false;mv.dip=0.45;S.slam()}
  else if(v>9.5&&!has(BLAST)){const d=Math.round((v-9.5)*9);mv.dip=0.4;S.land(1.6);if(isHost)hurt(me,d);else send({t:'fall',d})}
  if(boomLand&&has(BLAST)){send({t:'slam'});if(isHost)slamBlast(me)}
  jumpV=0;mv.jumps=0;mv.air=false;
  if(mv.queued){mv.queued=false;startMove('slide',true)}
}
/* everything vertical: ladders, mantling, gravity, stairs */
function climb(p,dt,up,mz,len){
  if(!up){mv.mantle=null}
  const m=mv.mantle;
  if(m){
    m.t+=dt;const k=Math.min(1,m.t/m.dur),ky=Math.min(1,k/0.7),kf=clamp((k-0.45)/0.55,0,1);
    p.y=m.y0+(m.y-m.y0)*ky*(2-ky);p.x=m.x0+(m.x-m.x0)*kf;p.z=m.z0+(m.z-m.z0)*kf;mv.vx=mv.vz=0;mv.air=true;
    if(k>=1){mv.mantle=null;mv.air=false;mv.jumps=0;if(mz<-0.3){mv.vx=-Math.sin(p.yaw)*6;mv.vz=-Math.cos(p.yaw)*6}
      if(mv.queued){mv.queued=false;startMove('slide',true)}}
    return;
  }
  const lad=up&&!paused&&LADDERS.find(l=>Math.hypot(p.x-l.x,p.z-l.z)<0.75&&p.y<l.top);
  if(lad&&jumpV<=0){
    const facing=Math.sin(p.yaw)*lad.nx+Math.cos(p.yaw)*lad.nz>0.3;
    if(facing&&(mz<-0.3||(p.y>0.05&&len<0.2)||(p.y>0.05&&mz>0.3))){
      p.y=Math.max(0,p.y+(mz<-0.3?3.2:mz>0.3?-3.2:0)*dt);jumpV=0;mv.vx=mv.vz=0;mv.air=p.y>0.05;mv.jumps=1;p.x=lad.x;p.z=lad.z;
      if(p.y>=lad.top-0.3){p.y=lad.top-0.3;startMantle(p,lad.x-lad.nx*0.9,lad.top,lad.z-lad.nz*0.9)}
      return;
    }
  }
  if(mv.air&&up&&!paused&&jumpV<4&&(mz<-0.3||keys.jump)&&!mv.slam&&tryMantle(p))return;
  const g=groundAt(p,0.32);
  if(!mv.air&&jumpV<=0&&p.y-g<=STEP){if(g>p.y)mv.step-=g-p.y;p.y=g;jumpV=0;return}
  mv.air=true;jumpV-=16*dt;p.y+=jumpV*dt;
  if(jumpV>0){for(const w of walls)if(w.y0>0&&p.y+1.7>w.y0&&p.y+1.7<w.y0+0.6&&p.x>w.x0&&p.x<w.x1&&p.z>w.z0&&p.z<w.z1){p.y=w.y0-1.7;jumpV=0}}
  else{const floor=groundAt(p,0.32);if(p.y<=floor){p.y=floor;land(p)}}
}
function update(dt){
  const p=my();if(ride&&rideTick(p,dt))return;
  if(p.respawn){p.respawn=false;respawn()}
  if(isHost&&P[1].respawn){P[1].respawn=false;send({t:'respawn'})}
  const g_=pad(dt);
  const up=!p.down&&!p.dead;
  let mx=0,mz=0;
  if(!paused){mx=(keys.right?1:0)-(keys.left?1:0)+g_.x;mz=(keys.back?1:0)-(keys.forward?1:0)+g_.y}
  const len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len}
  mv.strafe=mx;
  const wantRun=up&&len>0.2&&!keys.aim&&!g_.aim&&!!(keys.sprint||g_.sprint);
  mv.sprint=wantRun&&!mv.tired;if(mv.sprint&&mv.dive<=0&&mv.slide<=0){if(mv.cool<=0)mv.stance=0;spend((has(VAPE)?5:14)*dt)}
  mv.rest-=dt;if(mv.rest<=0)mv.stam=Math.min(100,mv.stam+(has(VAPE)?55:30)*dt);if(mv.tired&&mv.stam>=25)mv.tired=false;
  if(!up){mv.stance=0;mv.jumps=0;mv.queued=mv.slam=false}
  const sp=p.down?0.8:p.dead?9:(mv.stance===2?1.3:mv.stance===1?2.6:(keys.aim||g_.aim)?2.8:mv.sprint?7.2:4.8)*(p.down||p.dead?1:W().move*(has(VAPE)?1.09:1)),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  let tx=(mx*c+mz*s)*sp,tz=(mz*c-mx*s)*sp,accel=mv.air?3.5:12;
  if(!up){mv.slide=mv.dive=0}
  if(mv.slide>0){mv.slide-=dt;const v=5+mv.slide*8;tx=mv.dx*v;tz=mv.dz*v;accel=20;if(mv.slide<=0)mv.cool=0.25}
  if(mv.dive>0){mv.dive-=dt;const v=mv.air?(mv.slam?4:8.5):1.5;tx=mv.dx*v;tz=mv.dz*v;accel=18;if(mv.dive<=0)mv.cool=0.35}
  mv.cool-=dt;
  const a=1-Math.exp(-accel*dt);mv.vx+=(tx-mv.vx)*a;mv.vz+=(tz-mv.vz)*a;
  const ox=p.x,oz=p.z;p.x+=mv.vx*dt;p.z+=mv.vz*dt;collide(p,0.4,true);
  /* being pushed out of a wall may stop you or turn you, never speed you up */
  if(dt>0){const nx=(p.x-ox)/dt,nz=(p.z-oz)/dt,was=Math.hypot(mv.vx,mv.vz),now_=Math.hypot(nx,nz),k=now_>was?was/(now_||1):1;mv.vx=nx*k;mv.vz=nz*k;
    const far=Math.hypot(p.x-ox,p.z-oz),cap=was*dt+.06;if(far>cap){p.x=ox+(p.x-ox)*cap/far;p.z=oz+(p.z-oz)*cap/far}}
  if(mv.wantJump&&!paused&&up&&mv.dive<=0){
    if(mv.stance===2)mv.stance=0;
    else if(!mv.air){mv.air=true;jumpV=5.6;mv.jumps=1;mv.slide=0;mv.stance=0}
    else if(mv.jumps<2&&mv.stam>=10){jumpV=5.2;mv.jumps=2;if(len>0.2){mv.vx=tx;mv.vz=tz}/* double jump can turn you around */
     spend(10);S.jump()}
  }
  mv.wantJump=false;
  climb(p,dt,up,mz,len);
  mv.melee-=dt;if(!paused)contact(p,dt);
  p.pose=mv.dive>0?2:mv.slide>0?1:mv.stance===2?4:mv.stance===1?3:0;
  mv.ads+=(((!paused&&up&&(keys.aim||g_.aim)&&!fx.reload&&!mv.swapT)?1:0)-mv.ads)*Math.min(1,dt*W().ads);
  p.using=!paused&&(!!keys.use||g_.use);
  diveTick(dt);rollTick(dt);mv.swapT=Math.max(0,mv.swapT-dt);
  fx.cool-=dt;fx.recoil=Math.max(0,fx.recoil-dt*8);
  if(mv.recover>0){const back=Math.min(mv.recover,mv.recover*dt*9+0.02*dt);p.pitch=clamp(p.pitch-back,-1.4,1.4);mv.recover-=back}
  if(mv.dive<0)mv.dive=0;
  fx.since+=dt;if(fx.reload){fx.reload-=dt;reloadCues();if(fx.reload<=0){const n=Math.min(W().mag-gunS.mag,gunS.res);gunS.mag+=n;gunS.res-=n;fx.reload=0}}
  if(p.sh&&!(p.shield>0))p.sh=false;if(p.sh&&(keys.fire||g_.fire)&&!mv.shotHeld){mv.shotHeld=true;bash()}
  const trigger=!!(keys.fire||g_.fire);if(!trigger)mv.shotHeld=false;
  if(!paused&&up&&!over&&trigger&&fx.cool<=0&&!fx.reload&&!use_&&!(upT>0)&&!p.sh&&!mv.swapT&&mv.melee<=0.3&&(W().auto||!mv.shotHeld)){mv.shotHeld=true;shoot();if(W().burst&&gunS.mag>0)fx.burst=W().burst-1}
  else if(fx.burst>0){if(!up||paused||fx.reload||mv.swapT)fx.burst=0;else if(fx.cool<=W().rate-W().gap){fx.burst--;shoot();if(gunS.mag<=0)fx.burst=0}}
}
let zf=0,shN=0;
function render(dt){
  effects(dt);
  shadeT-=dt;shade=clamp(shade+(trip>0||shadeT>1.2?dt*1.1:-dt*.9),0,1);$('shade').style.opacity=shade;$('shadetext').textContent=VIA[tripVia][trip>0?0:1]||TITLES[area];
  const p=my(),speed=Math.hypot(mv.vx,mv.vz),walking=!mv.air&&p.pose!==1&&p.pose!==2&&!p.down&&!p.dead?Math.min(speed/7,1):0;
  mv.bob+=dt*speed*1.7;mv.dip*=Math.exp(-dt*9);mv.swayX*=Math.exp(-dt*10);mv.swayY*=Math.exp(-dt*10);
  const height=p.dead?6:p.down?0.6:p.pose===2?0.6:p.pose===4?0.45:p.pose===1?0.95:p.pose===3?1.15:1.65;mv.eye+=(height-mv.eye)*Math.min(1,dt*12);
  const calm=1-mv.ads*0.85,bobY=(.5-.5*Math.cos(mv.bob*2))*(.045+.03*(mv.run||0))*walking*calm,bobX=Math.sin(mv.bob)*(.03+.025*(mv.run||0))*walking*calm;
  mv.step*=Math.exp(-dt*12);
  const eye=mv.eye+p.y+bobY-mv.dip+mv.step;
  mv.roll+=((p.pose===1?0.07:-mv.strafe*0.025+Math.sin(mv.bob)*.012*(mv.run||0))-mv.roll)*Math.min(1,dt*9);
  cam.rotation.set(p.pitch,p.yaw,mv.roll);
  cam.position.set(p.x+Math.cos(p.yaw)*bobX,eye,p.z-Math.sin(p.yaw)*bobX);
  const fov=75+(mv.sprint?7:0)+(p.pose===1||p.pose===2?11:0)-mv.ads*W().zoom;
  if(Math.abs(cam.fov-fov)>0.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*(mv.ads>.02?16:10));cam.updateProjectionMatrix()}
  if(third&&!p.dead){
    v1.set(0.7,0.35,3.2).applyQuaternion(cam.quaternion);
    let t=1;for(;t>0.1;t-=0.1){const x=p.x+v1.x*t,z=p.z+v1.z*t;if(!walls.some(w=>x>w.x0-0.2&&x<w.x1+0.2&&z>w.z0-0.2&&z<w.z1+0.2&&cam.position.y+v1.y*t<(w.shot===undefined?w.h:w.shot)+0.2&&cam.position.y+v1.y*t>w.y0-0.2))break}
    cam.position.addScaledVector(v1,t);cam.position.y=Math.max(p.y+0.3,cam.position.y);
  }
  for(const k in MODELS)MODELS[k].visible=false;
  const gun=MODELS[gunS.id],sight=gun.userData.sight;gun.visible=!third&&!p.dead&&!(mv.melee>0.2);
  knife.visible=!third&&!p.dead&&mv.melee>0.2;if(knife.visible){const k=(0.55-mv.melee)/0.35;const w=k*k*(3-2*k);knife.position.set(.34-w*.52,-.05-w*.12,-.36-Math.sin(k*Math.PI)*.2);knife.rotation.set(-.15+w*.25,-.75+w*1.75,-.9+w*.55)}
  const hip=1-mv.ads,run=mv.sprint&&!fx.recoil?1:0;mv.run=(mv.run||0)+(run-(mv.run||0))*Math.min(1,dt*10);
  const heavy=W().kick>0.05?2:1;
  const breath=Math.sin(worldT*1.7)*.0035*hip,swap=mv.swapT/.35,a_=animGun(gun,fx.reload?clamp(1-fx.reload/fx.len,0,1):-1,fx.since,gunS.mag<=0,fx.n||1),jolt=fx.recoil*fx.recoil;
  gun.position.set(.2*hip+mv.swayX*(1-mv.ads*.8)+bobX*.4+a_.x-mv.run*.05,-.19*hip-sight*mv.ads+mv.swayY*hip-bobY*.35+a_.y+breath-swap*.34-mv.run*.035-(mv.air?clamp(jumpV*.006,-.04,.04):0),-.42+jolt*.075*heavy+a_.z);
  gun.rotation.set(jolt*.11*heavy*(1-mv.ads*.7)+a_.rx-mv.run*.3-swap*.9+Math.sin(mv.bob*2)*.012*walking,mv.swayX*1.5*hip+mv.run*.62+a_.ry,(p.pose===1?.25:0)+mv.swayX*2*hip+a_.rz+swap*.5+Math.sin(mv.bob+.5)*(.02+.05*mv.run)*walking+mv.run*.12);gun.position.x+=Math.sin(mv.bob+.4)*.035*mv.run;gun.position.y+=Math.sin(mv.bob*2+.9)*.016*mv.run;gun.rotation.y+=Math.sin(mv.bob+.2)*.07*mv.run;
  gun.visible=gun.visible&&!use_&&!(upT>0)&&!p.sh;shieldView(dt);{const sc=W().scope&&mv.ads>.86&&!third;$('scope').hidden=!sc;if(sc)gun.visible=false}const fl=gun.userData.flash;fl.visible=fx.since<.045;fl.material.rotation=fx.roll||0;const fs=(W().pellets||W().launcher?.55:.34)*(1-mv.ads*.35);fl.scale.set(fs,fs,1);gunLight.intensity=fx.since<.06&&gunS.id!=='ray'?2.4:.1;gunLight.distance=fx.since<.06?9:2;$('cross').style.opacity=use_?0:1-mv.ads;
  mv.throwT=Math.max(0,(mv.throwT||0)-dt);if(mv.throwT>0){const q=Math.sin(clamp(mv.throwT/.55,0,1)*Math.PI);gun.position.y-=q*.16;gun.rotation.z-=q*.35;gun.userData.lh.position.y-=q*.5}
  if(mv.shake>0){cam.rotation.x+=rnd(-.02,.02)*mv.shake;cam.rotation.z+=rnd(-.025,.025)*mv.shake;cam.position.y+=rnd(-.03,.03)*mv.shake}
  thrownTick(dt);bitsTick(dt);storyTick(dt);questDraw();boardTick();hudTick(dt);workshopTick(dt);boardWatch();deepDraw(dt);funDraw(dt);useTick(dt);casingTick(dt);boardTick(dt);doorTick(dt);dropTick(dt);flashT=Math.max(0,flashT-dt);$('flash').style.opacity=Math.min(1,flashT*1.6);
  {const l=AREAS[area].lid,b=AREAS[area].beam;if(l)l.rotation.x+=((roll.gun?-1.85:0)-l.rotation.x)*Math.min(1,dt*(roll.gun?6:9));if(b)b.material.opacity+=((pw.sale>0?.2:roll.gun?.13:.06)-b.material.opacity)*Math.min(1,dt*4)}
  /* footsteps, heartbeat and the far guns */
  mv.foot=(mv.foot||0)+(walking?speed*dt:0);if(mv.foot>(mv.sprint?2.3:1.75)){mv.foot=0;if(p.pose!==4)S.step(mv.sprint)}
  if(p.hp<(hud.hp||0)-8){S.ouch();/* a hit knocks you away from whoever landed it */let n=null,b=2.4;for(const z of Z.values()){const d=Math.hypot(z.x-p.x,z.z-p.z);if(d<b&&d>.01){b=d;n=z}}if(n){const k=(n.kind>=BRUTE?9:3.4)/b;mv.kx=clamp((p.x-n.x)*k,-7,7);mv.kz=clamp((p.z-n.z)*k,-7,7);mv.shake=Math.max(mv.shake||0,n.kind>=BRUTE?.7:.28)}}hud.hp=p.hp;mv.beat=(mv.beat||0)-dt;if(p.hp<45&&!p.dead&&mv.beat<=0){mv.beat=.85;S.heart()}
  mv.war=(mv.war||4)-dt;if(mv.war<=0){mv.war=area===3?99:area?rnd(3,9):rnd(16,34);S.guns()}
  for(let i=blasts.length-1;i>=0;i--){const q=blasts[i];q.t+=dt;q.m.scale.setScalar(0.3+q.t*9);q.m.material.opacity=0.7-q.t*2.4;if(q.t>0.28){scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();blasts.splice(i,1)}}
  ambience(dt,cam.position);
  v2.set(0,0,-1).applyEuler(cam.rotation);torch.position.set(p.x,eye,p.z);torch.target.position.copy(torch.position).add(v2);torch.position.addScaledVector(v2,-.7);
  avatars.forEach((a,i)=>{
    const q=P[i];a.root.visible=q.on&&!q.dead&&(i!==me||third);
    const s=i===me?q:glide(track[i])||q,r=a.root.position,raw=Math.hypot(s.x-prevPos[i].x,s.z-prevPos[i].z)/Math.max(dt,.001);prevPos[i]={x:s.x,z:s.z};
    a.sp=(a.sp||0)+(Math.min(raw,8)-(a.sp||0))*Math.min(1,dt*9);r.x=s.x;r.z=s.z;a.yaw=s.yaw;
    {const mx=s.x-(a.ox===undefined?s.x:a.ox),mz=s.z-(a.oz===undefined?s.z:a.oz);a.ox=s.x;a.oz=s.z;const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),f=-(mx*sy+mz*cy),l=mx*cy-mz*sy,n=Math.hypot(f,l);a.back=n>.002&&f<-Math.abs(l)*.6;const tw=n>.002?clamp(Math.atan2(-l,Math.abs(f)+1e-6),-1,1)*(a.back?-.7:.7):0;a.twist=(a.twist||0)+(tw-(a.twist||0))*Math.min(1,dt*9);a.low=q.pose===3||q.down}
    animate(a,q.down?0:Math.min(a.sp,7),dt);
    const lift=(q.down?.3:q.pose===2||q.pose===4?s.y+.25:s.y);r.y+=(lift-r.y)*Math.min(1,dt*(i===me?18:16));
    const tilt=q.down?1.4:q.pose===2||q.pose===4?-1.45:q.pose===1?0.9:0;a.tilt=(a.tilt||0)+(tilt-(a.tilt||0))*Math.min(1,dt*12);
    a.root.rotation.set(a.tilt,a.yaw+(a.twist||0),0,'YXZ');r.y-=0;a.body&&(a.body.position.y=-(a.crouch||0)*.42);if(i===me){q.gun=gunS.id;q.gunUp=gunS.up}if(a.root.visible)holdGun(a,q);wearShield(a,q);
  });
  const k=Math.min(1,dt*12);let i_=0;zf++;
  for(const z of Z.values()){
    if(!isHost&&z.buf){const q=glide(z.buf);if(q){z.x=q.x;z.y=q.y;z.z=q.z;z.yaw=q.yaw}}
    z.flinch=Math.max(0,z.flinch-dt*4);z.face=z.face===undefined?z.yaw:z.face+Math.atan2(Math.sin(z.yaw-z.face),Math.cos(z.yaw-z.face))*Math.min(1,dt*5.5);
    {const v=Math.min(8,Math.hypot(z.x-(z.ox===undefined?z.x:z.ox),z.z-(z.oz===undefined?z.z:z.oz))/Math.max(dt,.001));z.ox=z.x;z.oz=z.z;z.gs=(z.gs===undefined?1:z.gs)+(v-(z.gs===undefined?1:z.gs))*Math.min(1,dt*5)}
    if(GFX.view>100||i_++%2===zf%2||Math.hypot(z.x-p.x,z.z-p.z)<14)animate(z.c,z.act===1?.15:z.kind===CRAWLER?.9:z.kind>=BRUTE?Math.min(z.gs,1.6):z.gs,dt*(GFX.view>100||Math.hypot(z.x-p.x,z.z-p.z)<14?1:2),true,z.kind===CRAWLER&&!z.act||z.act===3?1:z.act);
    {const q=z.c.skin;if(q){const dx=z.x-p.x,dz=z.z-p.z,d=Math.hypot(dx,dz);q.castShadow=d<GFX.far;q.visible=third||d<6||(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/d>.12}}
    const sway=Math.sin(z.c.phase*0.5);z.rise=Math.max(0,(z.rise||0)-dt);z.c.root.position.set(z.x,z.y+(isHost?z.lift||0:0)-z.rise*1.3,z.z);z.climb=(z.climb||0)+((z.act===2?1:0)-(z.climb||0))*Math.min(1,dt*9);
    z.kd+=((z.down?1:0)-z.kd)*Math.min(1,dt*9);
    z.c.root.rotation.set(z.flinch*0.35-(z.speed>3?0.22:0.06)-z.climb*.85+z.kd*1.55,z.face,(z.c.lean*sway+z.c.lean)*(1-z.kd),'YXZ');z.c.root.position.y+=z.kd*0.18;webTick(z);burnTick(z);z.prone=(z.prone===undefined?(z.act===3||z.st===4?1:0):z.prone)+((z.act===3||z.kind===CRAWLER?1:0)-(z.prone||0))*Math.min(1,dt*6);if(z.prone>.01){const q=z.prone*(1-(z.climb||0));z.c.root.rotation.x=z.c.root.rotation.x*(1-q)+(-1.32*q-z.climb*.85+z.flinch*.2)*(z.prone>.5?1:q);z.c.root.rotation.z=Math.sin(z.c.phase*.6)*.12*q;z.c.root.position.x+=Math.sin(z.face)*.75*q;z.c.root.position.z+=Math.cos(z.face)*.75*q;z.c.root.position.y+=.2*q}
  }
  for(const z of Z.values()){const high=z.y>2;if(high&&!z.wasHigh)S.leaves(z.x,z.z);if(!high&&z.wasHigh){S.thud(z.x,z.z);spray(new THREE.Vector3(z.x,.1,z.z),dirt,10,1.4)}z.wasHigh=high}
  for(let i=corpses.length-1;i>=0;i--){const d=corpses[i];d.t+=dt;const f=Math.min(1,d.t/0.55);
    d.root.rotation.x=d.dir*1.52*f*f;d.root.rotation.z=d.side*f;d.root.position.y=d.base+0.18*f-Math.max(0,d.t-2)*0.35;
    if(d.t>3.2){dropCorpse(d.root);corpses.splice(i,1)}}
  renderer.shadowMap.needsUpdate=shN++%GFX.every===0;draw();
}
/* strands around whatever got caught */
const webMat=new THREE.MeshBasicMaterial({color:0xd8dcd8,transparent:true,opacity:.55,wireframe:true}),webGeo=new THREE.SphereGeometry(.62,9,7);
function burnTick(z){const on=z.lit||isHost&&z.burn>0;if(on&&!z.fireM)z.fireM=[0,1].map(i=>{const s=new THREE.Sprite(flameMat);s.position.set(i?.12:-.1,i?1.25:.75,-.05);z.c.root.add(s);return s});if(z.fireM)z.fireM.forEach((s,i)=>{s.visible=!!on;const k=1+Math.sin(worldT*17+i*2+z.id)*.14;s.scale.set(.75*k,1.25*k,1)})}
function webTick(z){const on=z.webbed||z.web>0&&isHost;if(on&&!z.webM){z.webM=new THREE.Mesh(webGeo,webMat);z.webM.scale.y=1.5;z.webM.position.y=.9;z.c.root.add(z.webM)}if(z.webM)z.webM.visible=!!on}
function hud(){
  $('stam').style.width=mv.stam+'%';$('stam').style.background=mv.tired?'#c0392b':'#e8e2c8';
  const p=my(),o=P[1-me];
  tally(round,dt_());
  $('points').textContent=p.points;
  $('gunname').textContent=W().name;$('mag').textContent=gunS.mag;$('res').textContent=gunS.res;$('mag').style.color=gunS.mag<=W().mag*.25?'#e0502e':'';$('gunslots').textContent=slots.length>1?slots.map((s,i)=>i===slot?'\u25cf':'\u25cb').join(' '):'';
  $('hurt').style.opacity=p.down?0.8:clamp((100-p.hp)/110,0,1);
  if(hud.perks!==p.perks){hud.perks=p.perks;$('perks').innerHTML=PERKS.map((q,i)=>p.perks&1<<i?'<img alt="'+q.name.replace('"','')+'" src="'+(q.icon=q.icon||perkIcon(i))+'">':'').join('')}
  $('powers').textContent=[['double','2x points'],['insta','One hit kills'],['sale','Free box']].filter(q=>pw[q[0]]>0).map(q=>q[1]+' '+Math.ceil(pw[q[0]])).join('   ');
  $('goal').textContent=goalText(p);bagIcons(p);
  let t='';
  if(over)t='Everyone went down. Restarting at round '+Math.max(1,round)+'...';
  else if(p.dead)t='You bled out. You come back next round.';
  else if(p.down)t=p.selfUp>0?'The lager kicks in. Getting up in '+Math.ceil(p.selfUp)+'...':p.revive>0?'Being revived '+Math.round(p.revive*100)+'%':'You are down: '+Math.ceil(p.bleed)+'s';
  else if(o.on&&o.down&&Math.hypot(o.x-p.x,o.z-p.z)<2.2)t=o.revive>0?'Reviving '+Math.round(o.revive*100)+'%':'Hold '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to revive';
  else if(doorNear(p)>=0){const d=DOORS[doorNear(p)];t=d.quest?'Black roots, thick as a leg. They answer to something in the graveyard':'Press '+keyName(cfg.key.use)+' to open the '+d.name+': '+d.cost+' points'}
  else if(partNear(p))t='Press '+keyName(cfg.key.use)+' to '+PARTS[partNear(p).i].verb;
  else if(stashNear(p)>=0)t=stashOpen.has(stashNear(p))?'Press '+keyName(cfg.key.use)+' to take the '+GUNS[stashGun(stashNear(p))].name+(slots.length>=gunCap()?' (replaces your '+W().name+')':''):'Press '+keyName(cfg.key.use)+' to open the gun case';
  else if(ride)t='';
  else if(funNear(p))t=funPrompt(p);
  else if(deepNear(p))t=deepPrompt(p);
  else if(buildNear(p))t=buildPrompt(p);
  else if(upNear(p))t=upPrompt();
  else if(questNear(p))t=questPrompt(p);
  else if(rigNear(p))t=partsLeft()?'A half built machine. '+partsLeft()+' parts missing':rigDone?'Press '+keyName(cfg.key.use)+' to step in':'Press '+keyName(cfg.key.use)+' to put it together';
  else if(linkNear(p)>=0){const l=AREAS[area].links[linkNear(p)];t=l.via==='walk'||l.via==='gate'?'Press '+keyName(cfg.key.use)+' to '+l.name:!tunnelOpen?(area?'Press '+keyName(cfg.key.use)+' to clear the tunnel home: 1000 points':'A storm cellar, bolted from the other side'):'Press '+keyName(cfg.key.use)+' to take the tunnel '+(area?'home':'back to '+(lastWar===1?'the front':'the war woods'))}
  else if(wallNear(p)>=0){const w=AREAS[area].guns[wallNear(p)],h=slots.some(s=>s.id===w.id);t='Press '+keyName(cfg.key.use)+(h?' for '+GUNS[w.id].name+' ammo: ':' to buy the '+GUNS[w.id].name+': ')+wallCost(w)+' points'}
  else if(truckNear(p)&&rigDone)t='The army gave up on you. Take the machine in the backyard';
  else if(truckNear(p))t='Press '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to turn yourself in and take the truck: '+TRUCK.cost+' points';
  else if(perkNear(p)){const q=PERKS[perkNear(p).i];t=p.perks&1<<perkNear(p).i?'':'Press '+keyName(cfg.key.use)+' for '+q.name+' ('+q.what+'): '+q.cost+' points'}
  else if(entryNear(p))t='Hold '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to '+(entryNear(p).look==='rubble'?'pile rubble on the hole':'board it up')+': 50 points each';
  else if(nearBox())t=roll.gun?(roll.by!==me?(roll.t<=8?(P[1-me].name||'Your friend')+' got the '+boxName(roll.gun):(P[1-me].name||'Your friend')+' is using the box'):roll.t<=8?'Press '+keyName(cfg.key.use)+' to take the '+boxName(roll.gun):''):'Press '+keyName(cfg.key.use)+' for the mystery box: '+(boxCost()?'950 points':'free');
  else if(nearCrate())t='Press '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') for ammo: 250 points';
  $('prompt').textContent=mapOpen||over?'':t;
}
/* the host keeps simulating from a timer, so the game does not freeze for the friend if the host tabs out */
let simLast=performance.now();
setInterval(()=>{
  const now=performance.now();let dt=Math.min(1,(now-simLast)/1000);simLast=now;
  if(!running||!isHost)return;
  if(paused&&!P[1].on)return;/* solo: the menu really pauses */
  while(dt>0){const s=Math.min(0.05,dt);hostStep(s);dt-=s}
  if(hostStep.round!==round){hostStep.round=round;if(round)msg('Round '+round)}
},16);
setInterval(()=>{if(!running)return;const p=my();
  if(isHost)send(snapshot());else send({t:'i',v:VERSION,n:r2(performance.now()),x:r2(p.x),y:r2(p.y),z:r2(p.z),yaw:r2(p.yaw),using:p.using,pose:p.pose,sh:p.sh?1:0,g:gunS.id,u:gunS.up?1:0,area})},33);
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);last=now;
  frames++;fpsT+=dt;if(fpsT>=0.5){$('fps').textContent=Math.round(frames/fpsT)+' fps';if(running&&!paused)autoQuality(frames/fpsT);frames=0;fpsT=0}
  if(running){update(dt);render(dt);hud();
    groanT-=dt;if(groanT<0&&Z.size){groanT=rnd(.5,2.2)/Math.min(2,.6+Z.size/12);const l=[...Z.values()].sort((a,b)=>Math.hypot(a.x-my().x,a.z-my().z)-Math.hypot(b.x-my().x,b.z-my().z)),z=l[Math.random()*Math.min(6,l.length)|0];z.act===1&&Math.random()<.7?S.snarl(z.x,z.z):S.groan(z.x,z.z,z.speed>3)}
    if(round!==frame.round){frame.round=round;if(round)S.round()}}
  else{cam.position.set(4+Math.sin(now/9000)*9,3.6,-29);cam.lookAt(1+Math.sin(now/9000)*3,2.2,0);ambience(dt,cam.position);for(const k in MODELS)MODELS[k].visible=false;knife.visible=false;avatars.forEach(a=>a.root.visible=false);renderer.shadowMap.needsUpdate=shN++%4===0;draw()}
}
requestAnimationFrame(frame);
setArea(area);window.__t={startTrip,setArea,DOORS,openMods,closeMods,clearLine,takeGun,roll,GUNS,get slots(){return slots},get gun(){return gunS},get cfg(){return cfg},keys,melee,mv,P,Z,state:()=>({round,me,running,over}),damage};
