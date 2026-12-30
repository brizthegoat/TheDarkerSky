'use strict';
const $=id=>document.getElementById(id), TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- scene ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);document.body.prepend(renderer.domElement);
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b111a);scene.fog=new THREE.FogExp2(0x0b111a,0.022);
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
function collide(p,r){
  const y=p.y||0;
  for(const w of walls){
    if(y>=w.h-STEP||y+1.6<=w.y0)continue;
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
new THREE.GLTFLoader().load('assets/Soldier.glb',g=>{soldier=g;waiting.splice(0).forEach(dress)},undefined,e=>console.error('model failed to load',e));
function person(tint,unused,zombie){
  const root=new THREE.Group(),c={root,zombie,tint,phase:rnd(0,6),body:null};scene.add(root);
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
function zombieBody(c){
  const root=c.root,keep={p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone()};
  root.position.set(0,0,0);root.quaternion.identity();root.scale.set(1,1,1);root.updateWorldMatrix(true,true);
  const bone=n=>c.body.getObjectByName('mixamorig'+n),at=n=>bone(n).getWorldPosition(new THREE.Vector3()),V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const shirt=Z_MAT.shirts[Math.random()*3|0],bare=Math.random()<0.5?-1:1;
  function part(geo,m,pos,scale,on,quat,shadow){const o=new THREE.Mesh(geo,m);o.position.copy(pos);o.scale.copy(scale);if(quat)o.quaternion.copy(quat);o.castShadow=!!shadow;o.frustumCulled=false;root.add(o);o.updateWorldMatrix(false,false);bone(on).attach(o);return o}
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
  part(skullGeo,Z_MAT.skin,mid,V(0.102,0.128,0.115),'Head',null,true);
  for(const s of[-1,1]){ball(Z_MAT.hole,mid.clone().add(V(s*0.038,0.012,-0.082)),0.026,0.019,0.012,'Head');ball(eyeMat,mid.clone().add(V(s*0.038,0.012,-0.094)),0.0085,0.0085,0.0085,'Head');
    ball(Z_MAT.skin,mid.clone().add(V(s*0.108,0,0.005)),0.014,0.032,0.022,'Head')}
  const mouth=mid.clone().add(V(0,-0.067,-0.085));ball(Z_MAT.hole,mouth,0.042,0.033,0.025,'Head');
  ball(Z_MAT.skin,mouth.clone().add(V(0,-0.05,0.012)),0.05,0.02,0.04,'Head');ball(Z_MAT.gore,mouth.clone().add(V(0.01,-0.04,-0.012)),0.02,0.016,0.01,'Head');
  for(let i=-2;i<=2;i++){part(unit.spike,Z_MAT.bone,mouth.clone().add(V(i*0.013,0.022,-0.02)),V(0.0055,0.019,0.0055),'Head',new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI,0,0)));
    part(unit.spike,Z_MAT.bone,mouth.clone().add(V(i*0.012,-0.03,-0.022)),V(0.005,0.015,0.005),'Head')}
  if(area===1&&Math.random()<.55){part(helmGeo,M.army,mid.clone().add(V(0,.035,.004)),V(.135,.12,.15),'Head',null,true);part(unit.tube,M.army,mid.clone().add(V(0,.035,.004)),V(.17,.012,.185),'Head')}
  for(let i=0;i<6;i++){const a=rnd(1.6,4.7),u=rnd(0.55,0.95);ball(Z_MAT.hair,mid.clone().add(V(Math.sin(a)*0.085*(1.3-u),u*0.128,-Math.cos(a)*0.09*(1.3-u))),rnd(0.012,0.024),0.006,rnd(0.02,0.04),'Head')}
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
  root.position.copy(keep.p);root.quaternion.copy(keep.q);root.scale.copy(keep.s);
}

function dress(c){
  const m=THREE.cloneSkinned(soldier.scene);c.body=m;c.root.add(m);
  m.traverse(o=>{if(o.isMesh){o.material=skin(o.material,c.tint,c.zombie);o.visible=!c.zombie;o.castShadow=true;o.frustumCulled=false}});
  c.mixer=new THREE.AnimationMixer(m);c.act={};
  for(const n of['Idle','Walk','Run']){const a=c.mixer.clipAction(soldier.animations.find(x=>x.name===n));a.play();a.weight=n==='Idle'?1:0;a.time=rnd(0,a.getClip().duration);c.act[n]=a}
  const bone=n=>m.getObjectByName('mixamorig'+n);
  c.b={spine:bone('Spine1'),head:bone('Head'),la:bone('LeftArm'),lf:bone('LeftForeArm'),lh:bone('LeftHand'),ra:bone('RightArm'),rf:bone('RightForeArm'),rh:bone('RightHand')};
  if(c.zombie)zombieBody(c);
}
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3();
/* swing a limb so it points along dir (given relative to the character, -z is forward) */
function aimLimb(c,bone,child,dx,dy,dz){
  bone.updateWorldMatrix(true,true);bone.getWorldPosition(va);child.getWorldPosition(vb);vb.sub(va).normalize();
  c.root.getWorldQuaternion(q1);vc.set(dx,dy,dz).normalize().applyQuaternion(q1);
  q2.setFromUnitVectors(vb,vc);bone.getWorldQuaternion(q1);q1.premultiply(q2);bone.parent.getWorldQuaternion(q2);bone.quaternion.copy(q2.invert().multiply(q1));
}
function animate(c,speed,dt,zombie){
  c.phase+=dt*Math.max(speed,1)*2.6;if(!c.body)return;
  const run=clamp((speed-2.2)/2,0,1),walk=clamp(speed/1.2,0,1)*(1-run);
  c.act.Run.weight=run;c.act.Walk.weight=walk;c.act.Idle.weight=Math.max(0,1-run-walk);
  c.act.Walk.timeScale=clamp(speed/1.7,0.55,1.4);c.mixer.update(dt);
  const b=c.b,s=Math.sin(c.phase*0.7);
  if(zombie){ /* reaching arms, lolling head */
    aimLimb(c,b.la,b.lf,-0.12,-0.16+s*0.14,-1);aimLimb(c,b.lf,b.lh,0.02,-0.3-s*0.1,-1);
    aimLimb(c,b.ra,b.rf,0.12,-0.34-s*0.14,-1);aimLimb(c,b.rf,b.rh,-0.02,-0.12+s*0.1,-1);
    b.head.rotation.z+=(c.tilt_||0)+s*0.08;b.head.rotation.x+=0.12;
  }else{aimLimb(c,b.ra,b.rf,0.25,-0.75,-0.55);aimLimb(c,b.rf,b.rh,-0.35,0.05,-1);aimLimb(c,b.la,b.lf,0.15,-0.55,-0.8);aimLimb(c,b.lf,b.lh,0.65,0.1,-0.75)}
}

/* ---------- effects ---------- */
const sparks=[],sparkGeo=new THREE.SphereGeometry(0.025,4,4),blood=new THREE.MeshBasicMaterial({color:0x7a0c08}),dust=new THREE.MeshBasicMaterial({color:0x8b8272}),dirt=new THREE.MeshBasicMaterial({color:0x2c2218});
function spray(at,m,n,force){for(let i=0;i<n&&sparks.length<220;i++){const s=new THREE.Mesh(sparkGeo,m);s.position.copy(at);scene.add(s);sparks.push({s,t:rnd(0.3,0.6),v:new THREE.Vector3(rnd(-1,1),rnd(0,1.6),rnd(-1,1)).multiplyScalar(force)})}}
const tracers=[],tracerMat=new THREE.LineBasicMaterial({color:0xffdf9a,transparent:true,opacity:0.7});
function tracer(a,b){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),tracerMat);scene.add(l);tracers.push({l,t:0.05})}
function effects(dt){
  for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.t-=dt;q.v.y-=9*dt;q.s.position.addScaledVector(q.v,dt);if(q.t<=0||q.s.position.y<0){scene.remove(q.s);sparks.splice(i,1)}}
  for(let i=tracers.length-1;i>=0;i--){const q=tracers[i];q.t-=dt;if(q.t<=0){scene.remove(q.l);q.l.geometry.dispose();tracers.splice(i,1)}}
}

/* ---------- weapons ---------- */
/* mag, reserve, seconds per shot, body and head damage, recoil, hip spread, reload, aim zoom, aim speed, move speed */
const GUNS={
 pistol:{name:'Sidearm',mag:12,res:96,rate:.17,body:35,head:90,kick:.014,spread:.012,reload:1.3,zoom:20,ads:16,move:1,auto:false,tone:180},
 smg:{name:'Ripper SMG',mag:32,res:192,rate:.068,body:28,head:62,kick:.009,spread:.028,reload:1.7,zoom:20,ads:15,move:1.05,auto:true,tone:240},
 rifle:{name:'Marauder rifle',mag:30,res:180,rate:.105,body:48,head:110,kick:.016,spread:.022,reload:2.2,zoom:26,ads:12,move:.96,auto:true,tone:150},
 shotgun:{name:'Boomstick',mag:6,res:42,rate:.75,body:32,head:48,kick:.075,spread:.075,reload:2.6,zoom:14,ads:11,move:.97,auto:false,tone:90,pellets:8,range:22},
 ballista:{name:'Ballista',mag:7,res:35,rate:1.15,body:350,head:900,kick:.085,spread:.07,reload:2.8,zoom:30,ads:10,move:.95,auto:false,tone:110,pierce:3},
 lmg:{name:'Hellcat LMG',mag:100,res:300,rate:.088,body:46,head:100,kick:.013,spread:.038,reload:4.2,zoom:22,ads:7,move:.83,auto:true,tone:130},
 ray:{name:'Ray pistol',mag:20,res:160,rate:.33,body:1100,head:1100,kick:.028,spread:.004,reload:2.4,zoom:18,ads:14,move:1,auto:false,tone:900,splash:2.6}
};
const pm=new THREE.PMREMGenerator(renderer),envTex=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture;
const gm=(color,metalness,roughness)=>std({color,metalness,roughness,envMap:envTex,envMapIntensity:0.55});
const metal=gm(0x3a3e44,0.85,0.35),dark=gm(0x1a1c20,0.7,0.42),grip=gm(0x4a3220,0,0.6),steel=gm(0x8a929b,0.95,0.28),olive=gm(0x4e5636,0.25,0.6),red=gm(0x8d2418,0.5,0.35),
 glove=gm(0x23211d,0,0.9),sleeve=std({map:M.army.map,roughness:1}),glow=new THREE.MeshBasicMaterial({color:0xffb04a}),zap=new THREE.MeshBasicMaterial({color:0x52ff6a});
function arm(g,x,y,z,tx,ty,tz){ /* sleeve from off screen to a gloved hand */
  const from=new THREE.Vector3(tx,ty,tz),to=new THREE.Vector3(x,y,z),dir=to.clone().sub(from),len=dir.length();
  const c=new THREE.Mesh(new THREE.CapsuleGeometry(0.042,len,4,10),sleeve);c.position.copy(from).addScaledVector(dir,0.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());g.add(c);
  soft(0.075,0.072,0.095,glove,x,y,z,g,0.03);
}
const flashTex=canvasTex(128,(g,s)=>{const r=g.createRadialGradient(64,64,2,64,64,62);r.addColorStop(0,'#fff');r.addColorStop(0.3,'rgba(255,220,150,.8)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s);
  g.strokeStyle='rgba(255,235,180,.9)';g.lineWidth=3;for(let i=0;i<9;i++){const a=i*0.7;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(a)*(30+i*3.5),64+Math.sin(a)*(30+i*3.5));g.stroke()}});
function makeGun(id){
  const g=new THREE.Group(),B=(w,h,d,m,x,y,z)=>soft(w,h,d,m,x,y,z,g,Math.min(w,h,d)*0.3);
  const tube=(r,len,m,y,z)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,20),m);c.rotation.x=Math.PI/2;c.position.set(0,y,z);g.add(c);return c};
  let sight=.062,muzzle=-.23;
  const irons=(front,back,y)=>{B(.008,.03,.012,glow,0,y,front);B(.01,.026,.012,metal,-.02,y-.003,back);B(.01,.026,.012,metal,.02,y-.003,back)};
  if(id==='pistol'){B(.06,.075,.3,metal,0,0,0);B(.055,.15,.075,grip,0,-.095,.1);irons(-.14,.135,.055)}
  else if(id==='smg'){B(.07,.09,.34,dark,0,0,0);tube(.018,.14,steel,.01,-.24);B(.035,.2,.06,metal,0,-.13,-.04);B(.05,.12,.06,dark,0,-.09,.12);B(.02,.02,.16,steel,0,0,.25);B(.04,.09,.02,steel,0,-.02,.33);irons(-.16,.14,.062);muzzle=-.32}
  else if(id==='rifle'){B(.07,.095,.4,metal,0,0,0);B(.075,.07,.2,olive,0,-.005,-.28);tube(.016,.2,dark,.01,-.46);const m=B(.04,.2,.085,dark,0,-.14,-.06);m.rotation.x=.3;B(.05,.12,.06,grip,0,-.095,.13);B(.055,.09,.2,olive,0,-.025,.29);irons(-.5,.13,.066);sight=.066;muzzle=-.57}
  else if(id==='shotgun'){B(.08,.09,.24,metal,0,0,.03);tube(.026,.46,dark,.022,-.3);tube(.022,.4,steel,-.028,-.27);B(.07,.065,.14,grip,0,-.03,-.3);const st=B(.06,.09,.24,grip,0,-.06,.26);st.rotation.x=.25;irons(-.52,.1,.064);sight=.064;muzzle=-.55}
  else if(id==='ballista'){B(.065,.085,.34,dark,0,0,.02);B(.07,.05,.34,olive,0,-.055,-.2);tube(.015,.5,dark,.008,-.42);tube(.022,.08,metal,.008,-.7);const st=B(.055,.11,.28,olive,0,-.05,.32);st.rotation.x=.12;B(.09,.018,.018,steel,.07,.015,.09);B(.025,.025,.025,steel,.12,.015,.09);irons(-.64,.14,.058);sight=.058;muzzle=-.76}
  else if(id==='lmg'){B(.1,.12,.42,dark,0,0,0);tube(.022,.34,metal,.015,-.38);B(.14,.13,.12,olive,-.02,-.13,-.04);B(.015,.015,.22,steel,0,.1,-.04);B(.05,.12,.06,grip,0,-.1,.15);B(.07,.1,.18,metal,0,-.01,.3);B(.012,.14,.012,steel,-.04,-.08,-.44);B(.012,.14,.012,steel,.04,-.08,-.44);irons(-.52,.16,.122);sight=.122;muzzle=-.57}
  else{tube(.038,.2,red,0,-.02);for(const z of[-.13,-.18,-.23])tube(.055-(-z-.13)*.2,.014,zap,0,z);tube(.014,.14,steel,0,-.19);tube(.026,.05,zap,0,-.29);B(.05,.14,.07,grip,0,-.09,.09);B(.016,.06,.12,red,0,.055,.05);irons(-.11,.1,.092);sight=.092;muzzle=-.32}
  arm(g,.012,-.11,.11,.14,-.3,.42);
  if(id!=='pistol'&&id!=='ray')arm(g,-.03,-.07,-.2,-.3,-.28,.25);else arm(g,-.028,-.13,.1,-.2,-.3,.4);
  const f=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,color:id==='ray'?0x9dffa8:0xffd27a,blending:THREE.AdditiveBlending,depthWrite:false}));f.scale.set(.22,.22,1);f.position.set(0,.01,muzzle-.05);f.visible=false;g.add(f);
  g.userData={flash:f,sight};g.visible=false;cam.add(g);return g;
}
const MODELS=Object.fromEntries(Object.keys(GUNS).map(k=>[k,makeGun(k)]));
cam.add(new THREE.PointLight(0xfff2dd,.35,2));/* lifts the gun out of the dark */
const knife=new THREE.Group();soft(0.01,0.055,0.27,steel,0,0,-0.13,knife,0.004);soft(0.035,0.045,0.11,grip,0,0,0.05,knife);arm(knife,0,0,0.06,0.16,-0.24,0.38);knife.visible=false;cam.add(knife);

/* mystery box */
const shown=Object.fromEntries(Object.keys(GUNS).map(k=>{const m=MODELS[k].clone();m.scale.setScalar(2);m.rotation.y=Math.PI/2;m.position.set(BOX.x,1.45,BOX.z);m.visible=false;scene.add(m);return[k,m]}));
areaHooks.push(()=>{for(const k in shown)shown[k].position.set(BOX.x,1.45,BOX.z);roll.gun=null});
const roll={t:0,gun:null,show:null,wait:false};

/* ---------- sound ---------- */
let ac=null;
function sound(freq,dur,type,vol,slide){
  if(!ac)return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(v).connect(ac.destination);o.start(t);o.stop(t+dur);
}

/* low wind under everything */
function wind(){const n=ac.sampleRate*4,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.98+(Math.random()*2-1)*.02;d[i]=v*6*Math.min(1,i/9000,(n-i)/9000)}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),k=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=420;k.gain.value=.05;l.frequency.value=.09;lg.gain.value=.025;l.connect(lg).connect(k.gain);s.connect(f).connect(k).connect(ac.destination);s.start();l.start()}

/* ---------- state ---------- */
const newPlayer=(x)=>({x:AREAS[area].spawn[0]+x*.8,y:0,z:AREAS[area].spawn[1],yaw:AREAS[area].spawn[2],pitch:0,hp:100,down:false,dead:false,points:500,revive:0,bleed:0,hurtT:0,on:false,safe:0,pose:0});
const P=[newPlayer(-1),newPlayer(1)];P[0].on=true;
let me=0,isHost=true,conn=null,peer=null,running=false,paused=true,third=false;
let round=0,toSpawn=0,between=3,over=false,overT=0,spawnT=0,nextId=1;
const Z=new Map();/* id -> zombie */
const avatars=[person(0xffffff),person(0xd9a48c)];
for(const a of avatars)soft(0.09,0.12,0.7,dark,0.12,1.25,-0.42,a.root,0.02);
const ammo=id=>({id,mag:GUNS[id].mag,res:GUNS[id].res});
let slots=[ammo('pistol')],slot=0,gunS=slots[0];
const W=()=>GUNS[gunS.id],fx={cool:0,reload:0,recoil:0};
function equip(i){slot=i;gunS=slots[i];fx.reload=0;fx.recoil=0;mv.swapT=0.35;sound(260,0.08,'triangle',0.08,140)}
function swapGun(){const p=my();if(paused||p.down||p.dead||slots.length<2)return;equip(1-slot)}
function takeGun(id){
  const have=slots.findIndex(g=>g.id===id);
  if(have>=0){slots[have]=ammo(id);return equip(have)}
  if(slots.length<2){slots.push(ammo(id));return equip(1)}
  slots[slot]=ammo(id);equip(slot);
}
const my=()=>P[me];
function msg(t,ms){const e=$('msg');e.textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>e.textContent='',ms||2500)}

/* ---------- host simulation ---------- */
function addZombie(id){const c=person(0xffffff,0,true);c.lean=rnd(-0.1,0.1);c.tilt_=rnd(-0.3,0.3);c.root.scale.setScalar(rnd(0.94,1.07));
  const z={id,c,rise:0,knock:0,down:false,kd:0,flinch:0,y:0,ty:0,x:0,z:0,yaw:0,hp:1,speed:1,atk:0,tx:0,tz:0,tyaw:0,stuck:0};Z.set(id,z);return z}
const corpses=[];
function dropZombie(id){const z=Z.get(id);if(z){Z.delete(id);dropCorpse(z.c.root)}}
function dropCorpse(root){scene.remove(root);root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()})}
function removeZombie(id){const z=Z.get(id);if(!z)return;Z.delete(id);corpses.push({root:z.c.root,base:z.y,t:0,side:rnd(-0.5,0.5),dir:Math.random()<0.7?1:-1})}
function startRound(n){
  round=n;const players=P.filter(p=>p.on).length;toSpawn=Math.round((5+n*2)*(players>1?1.5:1));spawnT=1;
  for(const p of P)if(p.on){if(p.dead||p.down){p.dead=p.down=false;p.hp=100;p.respawn=true}}
}
function spawnZombie(){
  const alive=P.filter(p=>p.on&&!p.dead);if(!alive.length)return false;
  flow(alive);
  /* any hole the players can be reached from: closed doors keep their side quiet */
  let spots=AREAS[area].spawns.filter(([x,z])=>{const d=dist[cellAt(x,z)];return d>=0&&alive.every(p=>Math.hypot(p.x-x,p.z-z)>5)});
  if(!spots.length)spots=AREAS[area].spawns.filter(([x,z])=>dist[cellAt(x,z)]>=0);
  if(!spots.length)return false;
  /* mostly the nearer holes, so rounds do not drag */
  spots.sort((a_,b_)=>dist[cellAt(a_[0],a_[1])]-dist[cellAt(b_[0],b_[1])]);
  const[x,z]=spots[Math.random()*Math.min(6,spots.length)|0];
  const zb=addZombie(nextId++);zb.x=zb.tx=x+rnd(-0.3,0.3);zb.z=zb.tz=z+rnd(-0.3,0.3);zb.rise=1.3;zb.hp=60+round*22;
  spray(new THREE.Vector3(x,0.1,z),dirt,14,1.6);
  const sprint=round>=4&&Math.random()<Math.min(0.08*(round-3),0.4);
  zb.speed=sprint?rnd(3.6,4.4):rnd(1.1,1.7)+Math.min(round*0.08,1);return true;
}
let flowT=0;
function hostStep(dt){
  if(trip>0){trip-=dt;if(trip<=0)arrive(tripTo);return}
  if(over){overT-=dt;if(overT<=0)restart();return}
  const live=P.filter(p=>p.on&&!p.dead);
  if(toSpawn===0&&Z.size===0){between-=dt;if(between<=0){startRound(round+1);between=8}}
  else{spawnT-=dt;if(toSpawn>0&&Z.size<24&&spawnT<=0){if(spawnZombie())toSpawn--;spawnT=Math.max(0.5,2-round*0.1)}}
  const up=live.filter(p=>!p.down);
  flowT-=dt;if(flowT<=0&&up.length){flowT=0.3;flow(up)}
  for(const z of Z.values()){
    let t=null,best=1e9;for(const p of up){const d=Math.hypot(p.x-z.x,p.z-z.z);if(d<best){best=d;t=p}}
    z.atk-=dt;if(z.rise>0){z.rise=Math.max(0,z.rise-dt);continue}if(z.knock>0){z.knock-=dt;z.down=z.knock>0;const gk=groundAt(z,0.3);z.y=Math.max(gk,z.y-8*dt);continue}z.down=false;if(!t)continue;
    const dx=t.x-z.x,dz=t.z-z.z;z.yaw=Math.atan2(-dx,-dz);
    const above=t.y-z.y;
    const ax=z.x+Math.cos(Math.atan2(dz,dx))*0.65,az=z.z+Math.sin(Math.atan2(dz,dx))*0.65,led=above>0.3?topAt(ax,az,z.y+1.6):null;
    if(led&&!led.noClimb&&led.h>z.y+STEP&&led.h-z.y<=6.5){z.y=Math.min(led.h,z.y+1.8*dt);if(z.y>=led.h-STEP){z.x=ax;z.z=az;z.y=led.h}continue}
    const gz=groundAt(z,0.3);z.y=z.y>gz?Math.max(gz,z.y-8*dt):gz;
    if(best>1.1||!clearLine(z,t)){
      const ox=z.x,oz=z.z;let a=heading(z,t);z.yaw=Math.atan2(-Math.cos(a),-Math.sin(a));if(z.stuck>0){z.stuck-=dt;a+=(z.id%2?1:-1)*1.4}
      z.x+=Math.cos(a)*z.speed*dt;z.z+=Math.sin(a)*z.speed*dt;
      for(const o of Z.values()){if(o===z)continue;const ex=z.x-o.x,ez=z.z-o.z,d=Math.hypot(ex,ez);if(d<0.7&&d>0.001){z.x+=ex/d*(0.7-d)*0.5;z.z+=ez/d*(0.7-d)*0.5}}
      collide(z,0.4);
      if(z.stuck<=0&&Math.hypot(z.x-ox,z.z-oz)<z.speed*dt*0.4)z.stuck=rnd(0.4,1.2);
    }else if(z.atk<=0&&t.safe<=0&&!t.god&&Math.abs(above)<1.3&&clearLine(z,t)){z.atk=1.3;t.hp-=25;t.hurtT=4;if(t.hp<=0){t.hp=0;t.down=true;t.bleed=30;t.revive=0}}
  }
  P.forEach((p,i)=>{
    if(!p.on)return;p.safe-=dt;p.hurtT-=dt;
    if(!p.down&&!p.dead&&p.hurtT<=0)p.hp=Math.min(100,p.hp+40*dt);
    if(p.down){
      const o=P[1-i];const helping=o.on&&!o.down&&!o.dead&&o.using&&Math.hypot(o.x-p.x,o.z-p.z)<2.2;
      if(helping){p.revive+=dt/3;if(p.revive>=1){p.down=false;p.hp=60;p.safe=2;o.points+=50}}else{p.revive=0;p.bleed-=dt;if(p.bleed<=0){p.down=false;p.dead=true}}
    }
  });
  if(!P.some(p=>p.on&&!p.down&&!p.dead)){over=true;overT=6}
}
function restart(){ /* checkpoint: replay the round the team died on */
  over=false;for(const id of [...Z.keys()])removeZombie(id);
  P.forEach(p=>{p.dead=p.down=false;p.hp=100;p.safe=3;p.respawn=true;p.points=Math.max(p.points,500)});
  between=4;toSpawn=0;round=Math.max(0,round-1);
}
function damage(pi,id,dmg,head){
  const z=Z.get(id),p=P[pi];if(!z||p.down||p.dead)return;
  z.hp-=dmg;p.points+=10;
  if(z.hp<=0){p.points+=head?90:50;removeZombie(id)}
}
function bump(pi,id,kind){
  const z=Z.get(id),p=P[pi];if(!z||!p.on||p.down||p.dead||Math.hypot(p.x-z.x,p.z-z.z)>4)return;
  if(kind==='slide'){z.knock=1.6;return}
  if(kind!=='melee'&&kind!=='dive')return;
  z.hp-=150;p.points+=10;
  if(z.hp<=0){p.points+=kind==='melee'?120:80;removeZombie(id)}else if(kind==='dive')z.knock=1.8;
}
const doBump=(z,kind)=>{if(isHost)bump(me,z.id,kind);else send({t:'bump',id:z.id,kind})};
function melee(){
  const p=my();if(paused||over||p.down||p.dead||mv.melee>0||mv.mantle)return;
  mv.melee=0.55;sound(500,0.12,'triangle',0.08,120);
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);let hit=null,best=2.2;
  for(const z of Z.values()){const dx=z.x-p.x,dz=z.z-p.z,d=Math.hypot(dx,dz);if(d<best&&Math.abs(z.y-p.y)<1.4&&(dx*fx+dz*fz)/(d||1)>0.55){best=d;hit=z}}
  if(hit){hit.flinch=1;sound(130,0.14,'square',0.16,50);$('hit').style.opacity=1;setTimeout(()=>$('hit').style.opacity=0,90);doBump(hit,'melee')}
}
/* sliding and sprint diving plow through; running only brushes past */
function contact(p,dt){
  if(p.down||p.dead||mv.mantle)return;
  for(const z of Z.values()){
    const dx=p.x-z.x,dz=p.z-z.z,d=Math.hypot(dx,dz);if(Math.abs(z.y-p.y)>1.2)continue;
    const kind=mv.slide>0?'slide':mv.dive>0&&mv.charge?'dive':null;
    if(kind){if(d<1.15&&!z.down&&!mv.bumped.has(z.id)){mv.bumped.add(z.id);z.flinch=1;sound(90,0.18,'square',0.14,40);doBump(z,kind)}}
    else if(!z.down&&d<0.6&&d>0.01){const push=(0.6-d)*Math.min(1,dt*4);p.x+=dx/d*push;p.z+=dz/d*push;collide(p,0.4)}
  }
}
function hurt(pi,d){const p=P[pi];if(!p.on||p.down||p.dead||p.god)return;p.hp-=d;p.hurtT=4;if(p.hp<=0){p.hp=0;p.down=true;p.bleed=30;p.revive=0}}
const doorNear=p=>DOORS.findIndex(d=>d.area===area&&!d.open&&Math.hypot(Math.max(0,Math.abs(p.x-d.x)-d.w/2),Math.max(0,Math.abs(p.z-d.z)-d.d/2))<1.7);
function buyDoor(pi){const p=P[pi],i=doorNear(p);if(i<0||p.points<DOORS[i].cost)return;p.points-=DOORS[i].cost;openDoor(i)}
/* the draft truck: one player pays, everyone rides */
let trip=0,tripTo=0,shade=0,shadeT=0;
const truckNear=p=>area===0&&Math.abs(p.x-TRUCK.x)<6&&Math.abs(p.z-TRUCK.z)<4;
function rideTruck(pi){const p=P[pi];if(trip>0||over||p.down||p.dead||!truckNear(p)||p.points<TRUCK.cost)return;p.points-=TRUCK.cost;startTrip(1)}
function startTrip(n){if(trip>0||n===area)return;tripTo=n;trip=3.2;sound(60,3,'sawtooth',.12,95)}
function arrive(n){ /* host only: the guest follows from the next snapshot */
  trip=0;toSpawn+=Z.size;for(const id of[...Z.keys()])dropZombie(id);
  for(const p of P)if(p.on){if(p.down){p.down=false;p.hp=60}p.safe=6;p.revive=0}
  enterArea(n);P[1].x=AREAS[n].spawn[0]+.8;P[1].z=AREAS[n].spawn[1];P[1].y=0;spawnT=8}
function enterArea(n){setArea(n);place();shadeT=n?5:2;if(n)msg('The front. No way back tonight.',6000)}
/* stand at the start of the area, keeping guns and points */
function place(){const p=my(),s=AREAS[area].spawn;mv.air=false;mv.mantle=null;jumpV=0;mv.vx=mv.vz=0;mv.stance=0;mv.slide=mv.dive=0;p.x=s[0]+(me?.8:-.8);p.z=s[1];p.y=0;p.yaw=s[2];p.pitch=0}
function buyAmmo(pi){const p=P[pi];if(p.points<250||Math.hypot(p.x-CRATE.x,p.z-CRATE.z)>2.8)return false;p.points-=250;return true}
function gotAmmo(){for(const g_ of slots){g_.mag=GUNS[g_.id].mag;g_.res=GUNS[g_.id].res}msg('Ammo refilled')}
function buyBox(pi,held){const p=P[pi];if(p.points<950||Math.hypot(p.x-BOX.x,p.z-BOX.z)>3)return null;p.points-=950;
  const pool=['smg','smg','rifle','rifle','shotgun','shotgun','ballista','ballista','lmg','lmg','ray'].filter(k=>!held.includes(k));return pool[Math.random()*pool.length|0]}
function startRoll(id){roll.wait=false;roll.gun=id;roll.t=11;sound(400,0.3,'triangle',0.1,900)}
function rollTick(dt){
  roll.wait=Math.max(0,(roll.wait||0)-dt);let show=null;
  if(roll.gun){roll.t-=dt;const keys_=Object.keys(GUNS);
    if(roll.t>8){show=keys_[(Math.pow(11-roll.t,0.6)*12|0)%keys_.length];if(show!==roll.show)sound(700,0.04,'square',0.04)}
    else show=roll.gun;
    if(roll.t<=0){roll.gun=null;show=null}}
  roll.show=show;for(const k in shown){shown[k].visible=k===show;if(k===show)shown[k].position.y=1.45+Math.sin(performance.now()/300)*0.06}
}
const nearBox=()=>Math.hypot(my().x-BOX.x,my().z-BOX.z)<3;

/* ---------- networking ---------- */
const send=o=>{if(conn&&conn.open)conn.send(o)};
const r2=v=>Math.round(v*100)/100;
function snapshot(){
  return{t:'s',round,over,area,trip:r2(trip),
    p:P.map(p=>({x:r2(p.x),y:r2(p.y),z:r2(p.z),yaw:r2(p.yaw),hp:p.hp|0,down:p.down,dead:p.dead,points:p.points,revive:r2(p.revive),bleed:p.bleed|0,on:p.on,pose:p.pose})),
    z:[...Z.values()].map(z=>[z.id,r2(z.x),r2(z.z),r2(z.yaw),r2(z.y),z.down?1:0,r2(z.rise)]),doors:DOORS.map(d=>d.open?1:0)};
}
function hostMessage(d){
  const p=P[1];if(!d||typeof d!=='object')return;
  if(d.t==='i'){if(d.area===area&&[d.x,d.y,d.z,d.yaw].every(Number.isFinite)){p.x=d.x;p.y=d.y;p.z=d.z;p.yaw=d.yaw;p.using=!!d.using;p.pose=d.pose|0}}
  else if(d.t==='hit'){if(Number.isFinite(d.dmg))damage(1,d.id,clamp(d.dmg,0,1200),!!d.head)}
  else if(d.t==='shot')shotFx(1);
  else if(d.t==='door')buyDoor(1);
  else if(d.t==='truck')rideTruck(1);
  else if(d.t==='box'){const id=buyBox(1,Array.isArray(d.held)?d.held:[]);if(id)send({t:'roll',gun:id})}
  else if(d.t==='bump')bump(1,d.id,d.kind);
  else if(d.t==='fall'){if(Number.isFinite(d.d))hurt(1,clamp(d.d,0,100))}
  else if(d.t==='buy'){if(buyAmmo(1))send({t:'ammo'})}
}
function guestMessage(d){
  if(d.t==='ammo')return gotAmmo();
  if(d.t==='roll')return GUNS[d.gun]&&startRoll(d.gun);
  if(d.t==='shot')return shotFx(0);
  if(d.t==='respawn')return respawn();
  if(d.t!=='s')return;
  if(Number.isInteger(d.area)&&AREAS[d.area]&&d.area!==area){for(const id of[...Z.keys()])dropZombie(id);enterArea(d.area)}
  if(d.trip>0&&!(trip>0))sound(60,3,'sawtooth',.12,95);trip=+d.trip||0;
  if(d.round!==round){round=d.round;if(round)msg('Round '+round)}
  over=d.over;if(Array.isArray(d.doors))d.doors.forEach((o,i)=>o&&openDoor(i));
  d.p.forEach((s,i)=>{const p=P[i];if(i===me){const{x,y,z,yaw,pose,...rest}=s;Object.assign(p,rest)}else Object.assign(p,s)});
  const seen=new Set();
  for(const[id,x,z,yaw,y,dn,rise]of d.z){seen.add(id);let zb=Z.get(id);if(!zb){zb=addZombie(id);zb.x=x;zb.z=z;zb.y=y}zb.rise=rise;zb.down=!!dn;zb.ty=y;zb.tx=x;zb.tz=z;zb.tyaw=yaw}
  for(const id of [...Z.keys()])if(!seen.has(id))removeZombie(id);
}
function shotFx(i){const p=P[i];const d=Math.hypot(p.x-my().x,p.z-my().z);sound(150,0.12,'square',Math.max(0.01,0.12-d*0.002),50)}
function respawn(){const p=my();mv.air=false;mv.mantle=null;jumpV=0;mv.stance=0;mv.stam=100;mv.tired=false;place();slots=[ammo('pistol')];slot=0;gunS=slots[0];fx.reload=0;roll.gun=null}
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
    c.on('open',()=>{Object.assign(P[1],newPlayer(1),{on:true,safe:3});msg('Your friend joined',4000)});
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
    conn.on('open',()=>{clearTimeout(timer);isHost=false;P[0].on=P[1].on=true;begin(1);$('code').textContent='Joined room '+code;status('Connected. Click Resume to play.')});
    conn.on('close',()=>{if(running){running=false;document.exitPointerLock();$('menu').hidden=false;$('resume').hidden=true;status('The host left. Reload the page to play again.')}});
  });
  peer.on('error',()=>{if(!running){clearTimeout(timer);fail('No room with that code. Check it and try again.')}});
}
function begin(i){
  me=i;running=true;respawn();$('lobby').hidden=true;$('resume').hidden=false;$('hud').hidden=false;
}
function resume(){
  if(!ac){ac=new AudioContext();wind()}ac.resume();paused=false;$('menu').hidden=true;
  const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{});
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
function mod(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{fn(b);$('modnote').textContent=label+': done';};$('modlist').appendChild(b)}
for(const id in GUNS)mod(GUNS[id].name,()=>takeGun(id));
mod('+1,000 points',()=>P[me].points+=1000);mod('+10,000 points',()=>P[me].points+=10000);mod('Max ammo',gotAmmo);
mod('God mode on/off',()=>{const p=P[me];p.god=!p.god;msg(p.god?'God mode on':'God mode off')});
mod('Open all doors',()=>DOORS.forEach((d,i)=>d.area===area&&openDoor(i)));mod('Kill all zombies',()=>{for(const id of[...Z.keys()])removeZombie(id)});
mod('Go to the front',()=>startTrip(1));mod('Go back home',()=>startTrip(0));mod('Skip to next round',()=>{for(const id of[...Z.keys()])removeZombie(id);toSpawn=0;between=0.1});
$('modclose').onclick=closeMods;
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
    const v=Math.hypot(mv.vx,mv.vz);mv.dx=v?mv.vx/v:0;mv.dz=v?mv.vz/v:0;mv.dive=0.9;mv.slam=true;mv.charge=false;mv.stance=0;jumpV=-16;spend(15);sound(300,0.25,'sawtooth',0.1,60);return}
  if(landing)mv.cool=0;
  mv.charge=type==='dive'&&mv.sprint;if(paused||p.down||p.dead||mv.cool>0||mv.slide>0||mv.dive>0)return;
  const speed=Math.hypot(mv.vx,mv.vz);if(speed<(type==='slide'&&!landing?5:2)||mv.air||mv.tired||mv.stance===2)return;
  mv.bumped.clear();spend(type==='slide'?15:22);mv.stance=type==='slide'?1:0;
  mv.dx=mv.vx/speed;mv.dz=mv.vz/speed;
  if(type==='slide'){mv.slide=0.75;sound(90,0.5,'sawtooth',0.07,40)}else{mv.dive=0.9;jumpV=4.8;sound(120,0.2,'triangle',0.1,60)}
}
/* rebindable controls, saved per browser */
const ACTIONS=[['forward','Move forward','KeyW',-1],['back','Move back','KeyS',-1],['left','Move left','KeyA',-1],['right','Move right','KeyD',-1],
['fire','Shoot','Mouse0',7],['aim','Aim down sights','Mouse2',6],['jump','Jump / double jump','Space',0],['sprint','Sprint','ShiftLeft',10],
['crouch','Crouch / slide','KeyC',1],['dive','Tap: dive. Hold: lie down','KeyQ',4],['swap','Switch gun','Digit1',3],['melee','Melee','KeyF',11],
['reload','Reload','KeyR',2],['use','Use / revive','KeyE',2],['view','First / third person','KeyV',8],['mods','Host mod menu','KeyM',-1]];
const defaults=()=>({key:Object.fromEntries(ACTIONS.map(a=>[a[0],a[2]])),pad:Object.fromEntries(ACTIONS.map(a=>[a[0],a[3]])),mouse:1,stick:1,invert:false});
let cfg=defaults(),binding=null;
try{const c=JSON.parse(localStorage.getItem('dn-controls'));if(c){Object.assign(cfg.key,c.key);Object.assign(cfg.pad,c.pad);for(const k of['mouse','stick','invert'])if(k in c)cfg[k]=c[k]}}catch(e){}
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
    if(act==='view')third=!third;else if(act==='reload')reload();else if(act==='use')useOnce();else if(act==='melee')melee();
    else if(act==='crouch')crouch();else if(act==='swap')swapGun();else if(act==='mods')openMods();else if(act==='jump')mv.wantJump=true;
  }
  return used;
}
addEventListener('keydown',e=>{if(modOpen){if(e.code==='Escape'||e.code===cfg.key.mods)closeMods();return}if(e.code==='Escape')return pause();if(paused)return;if(press(e.code,true,e.repeat))e.preventDefault()});
addEventListener('keyup',e=>press(e.code,false));
addEventListener('mousedown',e=>{if(paused)return;e.preventDefault();press('Mouse'+e.button,true)});
addEventListener('mouseup',e=>{if(e.button>2)e.preventDefault();press('Mouse'+e.button,false)});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',()=>{if(!paused&&mv.swapT<=0)swapGun()},{passive:true});
addEventListener('mousemove',e=>{if(paused||!document.pointerLockElement)return;const k=0.0022*cfg.mouse*(1-mv.ads*0.45);look(e.movementX*k,e.movementY*k*(cfg.invert?-1:1));
  mv.swayX=clamp(mv.swayX-e.movementX*0.0004,-0.05,0.05);mv.swayY=clamp(mv.swayY+e.movementY*0.0004,-0.05,0.05)});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)pause()});
function look(dx,dy){const p=my();p.yaw-=dx;p.pitch=clamp(p.pitch-dy,-1.4,1.4)}
function reload(){if(!fx.reload&&gunS.mag<W().mag&&gunS.res>0){fx.reload=W().reload;sound(320,0.08,'triangle',0.1)}}
const nearCrate=()=>Math.hypot(my().x-CRATE.x,my().z-CRATE.z)<2.8;
function useOnce(){const p=my();if(p.down||p.dead)return;
  const di=doorNear(p);if(di>=0){if(p.points<DOORS[di].cost)return msg('You need '+DOORS[di].cost+' points');if(isHost)buyDoor(me);else send({t:'door'});return}
  if(truckNear(p)){if(p.points<TRUCK.cost)return msg('You need '+TRUCK.cost+' points for the truck');if(isHost)rideTruck(me);else send({t:'truck'});return}
  if(nearBox()){
    if(roll.gun){if(roll.t<=8){takeGun(roll.gun);roll.gun=null}return}
    if(roll.wait)return;if(p.points<950)return msg('You need 950 points');
    const held=slots.map(g_=>g_.id);
    if(isHost){const id=buyBox(me,held);if(id)startRoll(id)}else{roll.wait=2;send({t:'box',held})}return}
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
  if(once(B.jump))mv.wantJump=true;if(once(B.melee))melee();if(once(B.view))third=!third;
  if(B.use===B.reload){if(once(B.use)){if(nearCrate()||nearBox()||truckNear(my())||doorNear(my())>=0)useOnce();else reload()}}else{if(once(B.use))useOnce();if(once(B.reload))reload()}
  padPrev=gp.buttons.map(x=>x.pressed);return out;
}

/* ---------- shooting ---------- */
const ray=new THREE.Ray(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),sph=new THREE.Sphere(),bx=new THREE.Box3();
function dealt(z,dmg,head){z.flinch=1;if(isHost)damage(me,z.id,dmg,head);else send({t:'hit',id:z.id,dmg,head})}
const tmpDir=new THREE.Vector3();
function shoot(){
  const g_=W();fx.cool=g_.rate;if(gunS.mag<=0){sound(900,0.03,'square',0.05);if(gunS.res>0)reload();return}
  gunS.mag--;fx.recoil=1;sound(g_.tone,g_.rate>0.5?0.3:0.12,g_.splash?'sine':'sawtooth',0.18,g_.splash?120:45);send({t:'shot'});
  const p=my(),moving=Math.min(Math.hypot(mv.vx,mv.vz)/6,1),steady=(p.pose===3||p.pose===4)?0.6:1;
  const spread=g_.spread*(1-mv.ads*0.93)*(1+moving*0.8+(mv.air?1:0))*steady+(g_.pellets?g_.spread*0.6*mv.ads:0);
  cam.getWorldPosition(ray.origin);cam.getWorldDirection(tmpDir);
  const total=new Map();let impact=null;
  const muzzle=new THREE.Vector3(0.16,-0.13,-0.8).applyQuaternion(cam.quaternion).add(cam.position);
  for(let n=0;n<(g_.pellets||1);n++){
    ray.direction.copy(tmpDir);ray.direction.x+=rnd(-spread,spread);ray.direction.y+=rnd(-spread,spread);ray.direction.z+=rnd(-spread,spread);ray.direction.normalize();
    let wall=g_.range||90;
    for(const w of walls){const top=w.shot===undefined?w.h:w.shot;if(top<=w.y0)continue;bx.min.set(w.x0,w.y0,w.z0);bx.max.set(w.x1,top,w.z1);if(ray.intersectBox(bx,v1))wall=Math.min(wall,v1.distanceTo(ray.origin))}
    if(ray.direction.y<0)wall=Math.min(wall,-ray.origin.y/ray.direction.y);
    const hits=[];
    for(const z of Z.values()){let best=wall,head=false;
      for(const[y,r,h]of[[1.72,0.27,true],[1.2,0.42,false],[0.55,0.34,false]]){
        sph.center.set(z.x,z.y+y*(z.down?0.2:1),z.z);sph.radius=r;
        if(ray.intersectSphere(sph,v2)){const d=v2.distanceTo(ray.origin);if(d<best){best=d;head=h}}}
      if(best<wall)hits.push({z,d:best,head})}
    hits.sort((a_,b_)=>a_.d-b_.d);
    const end=ray.at(hits.length?hits[0].d:wall,new THREE.Vector3());
    if(n<4){tracer(muzzle,end);spray(end,hits.length?blood:dust,hits.length?7:3,hits.length?1.3:0.7)}
    for(const h of hits.slice(0,g_.pierce||1)){const t=total.get(h.z)||{dmg:0,head:false};t.dmg+=h.head?g_.head:g_.body;t.head=t.head||h.head;total.set(h.z,t)}
    if(g_.splash)impact=ray.at(hits.length?hits[0].d:wall,new THREE.Vector3());
  }
  if(impact){
    for(const z of Z.values())if(Math.hypot(z.x-impact.x,z.z-impact.z)<g_.splash&&Math.abs(z.y+1-impact.y)<g_.splash&&!total.has(z))total.set(z,{dmg:g_.body*0.7,head:false});
    boom(impact);
  }
  /* recoil: the view climbs and drifts, then settles part of the way back */
  const kick=g_.kick*(1-mv.ads*0.35)*steady;p.pitch=clamp(p.pitch+kick,-1.4,1.4);p.yaw+=rnd(-kick,kick)*0.45;mv.recover+=kick*0.6;
  if(!total.size)return;
  let head=false;for(const[z,t]of total){head=head||t.head;dealt(z,t.dmg,t.head)}
  sound(head?700:260,0.07,'triangle',0.12);$('hit').style.opacity=1;setTimeout(()=>$('hit').style.opacity=0,90);
}
const blasts=[];
function boom(at){const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshBasicMaterial({color:0x6dff7a,transparent:true,opacity:0.7}));
  m.position.copy(at);scene.add(m);blasts.push({m,t:0});sound(200,0.3,'square',0.1,40)}

/* ---------- frame ---------- */
let last=performance.now(),netT=0,simT=0,frames=0,fpsT=0,groanT=3;
const prevPos=[{x:0,z:0},{x:0,z:0}];
function startMantle(p,x,y,z){
  mv.mantle={t:0,dur:0.28+Math.max(0,y-p.y)*0.09,x0:p.x,y0:p.y,z0:p.z,x,y,z};
  mv.vx=mv.vz=0;jumpV=0;mv.dive=mv.slide=0;mv.slam=false;mv.stance=0;sound(110,0.18,'triangle',0.12,70);
}
function tryMantle(p){
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);
  for(const d of[0.6,0.9,1.2]){
    const x=p.x+fx*d,z=p.z+fz*d,w=topAt(x,z,p.y+3.6);
    if(!w||w.noClimb||w.h<=p.y+STEP)continue;
    if(w.h>p.y+2.3)return false;
    const spot={x:x+fx*0.15,y:w.h,z:z+fz*0.15},sx=spot.x,sz=spot.z;collide(spot,0.35);
    if(Math.hypot(spot.x-sx,spot.z-sz)>0.3)continue;
    startMantle(p,spot.x,w.h,spot.z);return true;
  }
  return false;
}
function land(p){
  const v=-jumpV;
  if(v>3)mv.dip=Math.min(0.25,v*0.03);
  if(mv.dive>0){mv.dive=0;mv.stance=2;mv.cool=0.6;mv.dip=0.25;sound(70,0.25,'square',0.14,35)}
  if(mv.slam){mv.slam=false;mv.dip=0.45;sound(55,0.5,'sawtooth',0.22,28)}
  else if(v>9.5){const d=Math.round((v-9.5)*9);mv.dip=0.4;sound(80,0.3,'sawtooth',0.2,40);if(isHost)hurt(me,d);else send({t:'fall',d})}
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
  const p=my();
  if(p.respawn){p.respawn=false;respawn()}
  if(isHost&&P[1].respawn){P[1].respawn=false;send({t:'respawn'})}
  const g_=pad(dt);
  const up=!p.down&&!p.dead;
  let mx=0,mz=0;
  if(!paused){mx=(keys.right?1:0)-(keys.left?1:0)+g_.x;mz=(keys.back?1:0)-(keys.forward?1:0)+g_.y}
  const len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len}
  mv.strafe=mx;
  const wantRun=up&&len>0.2&&!keys.aim&&!g_.aim&&!!(keys.sprint||g_.sprint);
  mv.sprint=wantRun&&!mv.tired;if(mv.sprint&&mv.dive<=0&&mv.slide<=0){if(mv.cool<=0)mv.stance=0;spend(14*dt)}
  mv.rest-=dt;if(mv.rest<=0)mv.stam=Math.min(100,mv.stam+30*dt);if(mv.tired&&mv.stam>=25)mv.tired=false;
  if(!up){mv.stance=0;mv.jumps=0;mv.queued=mv.slam=false}
  const sp=p.down?0.8:p.dead?9:(mv.stance===2?1.3:mv.stance===1?2.6:(keys.aim||g_.aim)?2.8:mv.sprint?7.2:4.8)*(p.down||p.dead?1:W().move),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  let tx=(mx*c+mz*s)*sp,tz=(mz*c-mx*s)*sp,accel=mv.air?3.5:12;
  if(!up){mv.slide=mv.dive=0}
  if(mv.slide>0){mv.slide-=dt;const v=5+mv.slide*8;tx=mv.dx*v;tz=mv.dz*v;accel=20;if(mv.slide<=0)mv.cool=0.25}
  if(mv.dive>0){mv.dive-=dt;const v=mv.air?(mv.slam?4:8.5):1.5;tx=mv.dx*v;tz=mv.dz*v;accel=18;if(mv.dive<=0)mv.cool=0.35}
  mv.cool-=dt;
  const a=1-Math.exp(-accel*dt);mv.vx+=(tx-mv.vx)*a;mv.vz+=(tz-mv.vz)*a;
  const ox=p.x,oz=p.z;p.x+=mv.vx*dt;p.z+=mv.vz*dt;collide(p,0.4);
  if(dt>0){mv.vx=(p.x-ox)/dt;mv.vz=(p.z-oz)/dt}
  if(mv.wantJump&&!paused&&up&&mv.dive<=0){
    if(mv.stance===2)mv.stance=0;
    else if(!mv.air){mv.air=true;jumpV=5.6;mv.jumps=1;mv.slide=0;mv.stance=0}
    else if(mv.jumps<2&&mv.stam>=10){jumpV=5.2;mv.jumps=2;if(len>0.2){mv.vx=tx;mv.vz=tz}/* double jump can turn you around */
     spend(10);sound(200,0.12,'triangle',0.08,420)}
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
  if(fx.reload){fx.reload-=dt;if(fx.reload<=0){const n=Math.min(W().mag-gunS.mag,gunS.res);gunS.mag+=n;gunS.res-=n;fx.reload=0}}
  const trigger=!!(keys.fire||g_.fire);if(!trigger)mv.shotHeld=false;
  if(!paused&&up&&!over&&trigger&&fx.cool<=0&&!fx.reload&&!mv.swapT&&mv.melee<=0.3&&(W().auto||!mv.shotHeld)){mv.shotHeld=true;shoot()}
}
function render(dt){
  effects(dt);
  shadeT-=dt;shade=clamp(shade+(trip>0||shadeT>1.2?dt*1.1:-dt*.9),0,1);$('shade').style.opacity=shade;$('shadetext').textContent=trip>0||!area?'The truck pulls away into the dark':'The front. Three days later.';
  const p=my(),speed=Math.hypot(mv.vx,mv.vz),walking=!mv.air&&p.pose!==1&&p.pose!==2&&!p.down&&!p.dead?Math.min(speed/7,1):0;
  mv.bob+=dt*speed*1.7;mv.dip*=Math.exp(-dt*9);mv.swayX*=Math.exp(-dt*10);mv.swayY*=Math.exp(-dt*10);
  const height=p.dead?6:p.down?0.6:p.pose===2?0.6:p.pose===4?0.45:p.pose===1?0.95:p.pose===3?1.15:1.65;mv.eye+=(height-mv.eye)*Math.min(1,dt*12);
  const calm=1-mv.ads*0.85,bobY=Math.abs(Math.sin(mv.bob))*0.07*walking*calm,bobX=Math.cos(mv.bob)*0.035*walking*calm;
  mv.step*=Math.exp(-dt*12);
  const eye=mv.eye+p.y+bobY-mv.dip+mv.step;
  mv.roll+=((p.pose===1?0.07:-mv.strafe*0.025)-mv.roll)*Math.min(1,dt*9);
  cam.rotation.set(p.pitch,p.yaw,mv.roll);
  cam.position.set(p.x+Math.cos(p.yaw)*bobX,eye,p.z-Math.sin(p.yaw)*bobX);
  const fov=75+(mv.sprint?7:0)+(p.pose===1||p.pose===2?11:0)-mv.ads*W().zoom;
  if(Math.abs(cam.fov-fov)>0.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*10);cam.updateProjectionMatrix()}
  if(third&&!p.dead){
    v1.set(0.7,0.35,3.2).applyQuaternion(cam.quaternion);
    let t=1;for(;t>0.1;t-=0.1){const x=p.x+v1.x*t,z=p.z+v1.z*t;if(!walls.some(w=>x>w.x0-0.2&&x<w.x1+0.2&&z>w.z0-0.2&&z<w.z1+0.2&&cam.position.y+v1.y*t<(w.shot===undefined?w.h:w.shot)+0.2&&cam.position.y+v1.y*t>w.y0-0.2))break}
    cam.position.addScaledVector(v1,t);cam.position.y=Math.max(p.y+0.3,cam.position.y);
  }
  for(const k in MODELS)MODELS[k].visible=false;
  const gun=MODELS[gunS.id],sight=gun.userData.sight;gun.visible=!third&&!p.dead&&!(mv.melee>0.2);
  knife.visible=!third&&!p.dead&&mv.melee>0.2;if(knife.visible){const k=(0.55-mv.melee)/0.35;knife.position.set(0.28-k*0.5,-0.12-k*0.05,-0.4-Math.sin(k*Math.PI)*0.22);knife.rotation.set(0,-0.5+k*1.3,-0.4)}
  const hip=1-mv.ads,run=mv.sprint&&!fx.recoil?1:0;mv.run=(mv.run||0)+(run-(mv.run||0))*Math.min(1,dt*10);
  const down=(fx.reload?0.18:0)+mv.swapT*0.7,heavy=W().kick>0.05?2:1;
  gun.position.set(0.2*hip+mv.swayX*(1-mv.ads*0.8)+bobX*0.4,-0.19*hip-sight*mv.ads+mv.swayY*hip-bobY*0.35-down-mv.run*0.05,-0.42+fx.recoil*0.07*heavy);
  gun.rotation.set(fx.recoil*0.12*heavy*(1-mv.ads*0.7)+(fx.reload?-0.7:0)-mv.run*0.25,mv.swayX*1.5*hip+mv.run*0.5,(p.pose===1?0.25:0)+mv.swayX*2*hip);
  gun.userData.flash.visible=fx.recoil>0.6;$('cross').style.opacity=1-mv.ads;
  for(let i=blasts.length-1;i>=0;i--){const q=blasts[i];q.t+=dt;q.m.scale.setScalar(0.3+q.t*9);q.m.material.opacity=0.7-q.t*2.4;if(q.t>0.28){scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();blasts.splice(i,1)}}
  ambience(dt,cam.position);
  torch.position.set(p.x,eye,p.z);v2.set(0,0,-1).applyEuler(cam.rotation);torch.target.position.copy(torch.position).add(v2);
  avatars.forEach((a,i)=>{
    const q=P[i];a.root.visible=q.on&&!q.dead&&(i!==me||third);
    const sp=Math.hypot(q.x-prevPos[i].x,q.z-prevPos[i].z)/Math.max(dt,0.001);prevPos[i]={x:q.x,z:q.z};
    animate(a,q.down?0:Math.min(sp,7),dt);
    const t=i===me?1:Math.min(1,dt*15),r=a.root.position;
    if(Math.hypot(q.x-r.x,q.z-r.z)>4){r.x=q.x;r.z=q.z}
    r.x+=(q.x-r.x)*t;r.z+=(q.z-r.z)*t;r.y+=((q.down?0.3:q.pose===2||q.pose===4?q.y+0.25:q.y)-r.y)*t;
    const tilt=q.down?1.4:q.pose===2||q.pose===4?-1.45:q.pose===1?0.9:0;a.root.scale.y+=((q.pose===3?0.72:1)-a.root.scale.y)*Math.min(1,dt*12);a.tilt=(a.tilt||0)+(tilt-(a.tilt||0))*Math.min(1,dt*12);
    a.root.rotation.set(a.tilt,q.yaw,0,'YXZ');
  });
  const k=Math.min(1,dt*12);
  for(const z of Z.values()){
    if(!isHost){z.y+=(z.ty-z.y)*k;z.x+=(z.tx-z.x)*k;z.z+=(z.tz-z.z)*k;z.yaw=z.tyaw}
    z.flinch=Math.max(0,z.flinch-dt*4);z.face=z.face===undefined?z.yaw:z.face+Math.atan2(Math.sin(z.yaw-z.face),Math.cos(z.yaw-z.face))*Math.min(1,dt*8);
    animate(z.c,z.speed>3?z.speed:1.6,dt,true);
    const sway=Math.sin(z.c.phase*0.5);z.rise=Math.max(0,(z.rise||0)-dt);z.c.root.position.set(z.x,z.y-z.rise*1.3,z.z);
    z.kd+=((z.down?1:0)-z.kd)*Math.min(1,dt*9);
    z.c.root.rotation.set(z.flinch*0.35-(z.speed>3?0.22:0.06)+z.kd*1.55,z.face,(z.c.lean*sway+z.c.lean)*(1-z.kd),'YXZ');z.c.root.position.y+=z.kd*0.18;
  }
  for(let i=corpses.length-1;i>=0;i--){const d=corpses[i];d.t+=dt;const f=Math.min(1,d.t/0.55);
    d.root.rotation.x=d.dir*1.52*f*f;d.root.rotation.z=d.side*f;d.root.position.y=d.base+0.18*f-Math.max(0,d.t-2)*0.35;
    if(d.t>3.2){dropCorpse(d.root);corpses.splice(i,1)}}
  renderer.render(scene,cam);
}
function hud(){
  $('stam').style.width=mv.stam+'%';$('stam').style.background=mv.tired?'#c0392b':'#e8e2c8';
  const p=my(),o=P[1-me];
  $('round').textContent=round?'Round '+round:'Get ready';
  $('points').textContent=p.points+' points';
  $('ammo').textContent=W().name+'  '+(fx.reload?'Reloading':gunS.mag+' / '+gunS.res);
  $('hurt').style.opacity=p.down?0.8:(100-p.hp)/110;
  $('mate').textContent=o.on?'Friend: '+(o.dead?'dead until next round':o.down?'DOWN, go revive':o.hp+' health, '+o.points+' points'):'';
  $('goal').textContent=area?'Fight through the trenches and reach the dig':p.points>=TRUCK.cost?'Get to the draft truck at the end of the street':'Save up '+TRUCK.cost+' points for the draft truck';
  let t='';
  if(over)t='Everyone went down. Restarting at round '+Math.max(1,round)+'...';
  else if(p.dead)t='You bled out. You come back next round.';
  else if(p.down)t=p.revive>0?'Being revived '+Math.round(p.revive*100)+'%':'You are down: '+Math.ceil(p.bleed)+'s';
  else if(o.on&&o.down&&Math.hypot(o.x-p.x,o.z-p.z)<2.2)t=o.revive>0?'Reviving '+Math.round(o.revive*100)+'%':'Hold '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to revive';
  else if(doorNear(p)>=0){const d=DOORS[doorNear(p)];t='Press '+keyName(cfg.key.use)+' to open the '+d.name+': '+d.cost+' points'}
  else if(truckNear(p))t='Press '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to take the draft truck to the front: '+TRUCK.cost+' points';
  else if(area===1&&Math.hypot(p.x,p.z+48)<7)t='The gate is sealed. Something is still missing.';
  else if(nearBox())t=roll.gun?(roll.t<=8?'Press '+keyName(cfg.key.use)+' to take the '+GUNS[roll.gun].name:''):'Press '+keyName(cfg.key.use)+' for the mystery box: 950 points';
  else if(nearCrate())t='Press '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') for ammo: 250 points';
  $('prompt').textContent=t;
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
  if(isHost)send(snapshot());else send({t:'i',x:r2(p.x),y:r2(p.y),z:r2(p.z),yaw:r2(p.yaw),using:p.using,pose:p.pose,area})},50);
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);last=now;
  frames++;fpsT+=dt;if(fpsT>=0.5){$('fps').textContent=Math.round(frames/fpsT)+' fps';frames=0;fpsT=0}
  if(running){update(dt);render(dt);hud();
    groanT-=dt;if(groanT<0&&Z.size){groanT=rnd(1.5,4);sound(rnd(70,120),0.9,'sawtooth',0.04,45)}}
  else{cam.position.set(4+Math.sin(now/9000)*9,3.6,-29);cam.lookAt(1+Math.sin(now/9000)*3,2.2,0);ambience(dt,cam.position);for(const k in MODELS)MODELS[k].visible=false;knife.visible=false;avatars.forEach(a=>a.root.visible=false);renderer.render(scene,cam)}
}
requestAnimationFrame(frame);
window.__t={startTrip,setArea,DOORS,openMods,closeMods,clearLine,takeGun,roll,GUNS,get slots(){return slots},get gun(){return gunS},get cfg(){return cfg},keys,melee,mv,P,Z,state:()=>({round,me,running,over}),damage};
