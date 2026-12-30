/* ---------- first person models ---------- */
const pm=new THREE.PMREMGenerator(renderer),envTex=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture;
const scuff=canvasTex(128,(g,s)=>{g.fillStyle='#d6d6d6';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){g.strokeStyle=sr()<.5?'#ffffff':'#8d8d8d';g.globalAlpha=sr()*.35;g.beginPath();const x=sr()*s,y=sr()*s;g.moveTo(x,y);g.lineTo(x+sr()*22-6,y+sr()*8-4);g.stroke()}g.globalAlpha=1});
const gm=(color,metalness,roughness,e)=>std({color,metalness,roughness,envMap:envTex,envMapIntensity:e||0.3,map:scuff});
const metal=gm(0x23262b,.75,.42),dark=gm(0x15171a,.55,.5),steel=gm(0x6f767d,.9,.32,.4),worn=gm(0x3f444a,.85,.36,.35),olive=gm(0x262c1c,.15,.7),red=gm(0x6d1c14,.5,.4),brass=gm(0xa87a2c,.9,.3,.5),
 grip=std({map:plank,color:0xa87452,roughness:.55,envMap:envTex,envMapIntensity:.15}),glove=std({color:0x1b1712,roughness:1}),skinM=std({color:0x8d6a52,roughness:.8}),sleeve=std({map:M.army.map,color:0x7c7666,roughness:1}),
 glow=new THREE.MeshBasicMaterial({color:0xffb04a}),zap=new THREE.MeshBasicMaterial({color:0x3fe85a,toneMapped:false});
const arcM=new THREE.MeshBasicMaterial({color:0x59b8ff,toneMapped:false});
const flashTex=canvasTex(128,(g,s)=>{const r=g.createRadialGradient(64,64,2,64,64,62);r.addColorStop(0,'#fff');r.addColorStop(0.25,'rgba(255,214,140,.85)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s);
  for(let i=0;i<7;i++){const a=i*.9+sr(),l=30+sr()*32;g.fillStyle='rgba(255,226,160,.75)';g.beginPath();g.moveTo(64+Math.cos(a+1.57)*6,64+Math.sin(a+1.57)*6);g.lineTo(64+Math.cos(a)*l,64+Math.sin(a)*l);g.lineTo(64-Math.cos(a+1.57)*6,64-Math.sin(a+1.57)*6);g.fill()}});
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
/* a gloved fist with curled fingers, and the sleeve running off screen. s: which side the thumb is on */
function hand(parent,x,y,z,ex,ey,ez,s){const g=new THREE.Group();g.name='arm';g.position.set(x,y,z);parent.add(g);const d=V3(ex-x,ey-y,ez-z),l=d.length();d.normalize();
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.036,.058,l,12),sleeve);c.position.copy(d).multiplyScalar(l/2+.045);c.quaternion.setFromUnitVectors(V3(0,-1,0),d);g.add(c);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.041,.043,.035,12),glove);cuff.position.copy(d).multiplyScalar(.055);cuff.quaternion.copy(c.quaternion);g.add(cuff);
  soft(.062,.05,.085,glove,0,-.012,0,g,.022);for(let i=0;i<4;i++){const f=soft(.03,.021,.02,glove,-s*.03,.006+(i===3?-.004:0),-.032+i*.021,g,.009);f.rotation.z=s*.35;const t=soft(.021,.036,.019,glove,-s*.041,.028,-.032+i*.021,g,.009);t.rotation.z=s*-.15}
  const th=soft(.021,.05,.022,glove,s*.034,.022,-.012,g,.009);th.rotation.set(-.35,0,s*.25);return g}
/* side view outline pushed out to a width. pts are [forward, up] */
function slab3(pts,w,m,parent,b){const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const e=b===undefined?.004:b,g=new THREE.ExtrudeGeometry(s,{depth:w-2*e,bevelEnabled:e>0,bevelSize:e,bevelThickness:e,bevelSegments:2});g.translate(0,0,-(w-2*e)/2);g.rotateY(Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*8);const o=new THREE.Mesh(g,m);parent.add(o);return o}
//@include arsenal.js
function makeGun(id){
  const g=new THREE.Group(),part=n=>{const p=new THREE.Group();p.name=n;g.add(p);return p},mag=part('mag'),slide=part('slide'),pump=part('pump'),cover=part('cover');
  const B=(w,h,d,m,x,y,z,p)=>soft(w,h,d,m,x,y,z,p||g,Math.min(w,h,d)*.25);
  const tube=(r,len,m,y,z,p,x,r2)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r2===undefined?r:r2,r,len,18),m);c.rotation.x=-Math.PI/2;c.position.set(x||0,y,z);(p||g).add(c);return c};
  const bore=(r,y,z)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.004,14),M.black);c.rotation.x=Math.PI/2;c.position.set(0,y,z);g.add(c)};
  const guard=(z,y,r)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(r||.026,.0045,6,14,Math.PI),dark);t.rotation.set(0,Math.PI/2,Math.PI);t.position.set(0,y,z);g.add(t);const k=B(.007,.026,.007,steel,0,y-.008,z);k.rotation.x=.25};
  const screw=(x,y,z)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.004,8),steel);c.rotation.z=Math.PI/2;c.position.set(x,y,z);g.add(c)};
  const irons=(front,back,y,p)=>{B(.0045,.024,.008,metal,0,y-.004,front,p);B(.003,.005,.003,glow,0,y+.008,front+.005,p);for(const s of[-1,1])B(.009,.02,.01,metal,s*.012,y-.002,back,p);B(.034,.008,.01,metal,0,y-.012,back,p)};
  const u={kind:'mag',sight:.062,muzzle:-.23,rest:V3(-.03,-.07,-.2),elbow:V3(-.28,-.3,.25),magAt:V3(0,-.16,-.05),charge:V3(.03,.02,.02),travel:.05,flash:null};
  if(id==='revolver')buildRevolver(g,u,{B,tube,bore,guard,irons,mag});else if(SPECS[id])buildSpec(SPECS[id],g,u,{B,tube,bore,guard,screw,irons,mag,slide,pump,cover});
  else if(id==='pistol'){
    slab3([[-.135,.012],[-.135,.045],[-.128,.052],[.15,.052],[.158,.044],[.158,.012]],.05,metal,slide);for(let i=0;i<7;i++)B(.052,.03,.004,dark,0,.032,.075+i*.009,slide);B(.03,.004,.05,steel,.008,.052,-.01,slide);irons(-.14,.118,.063,slide);
    tube(.011,.03,steel,.03,-.165);bore(.007,.03,-.181);slab3([[-.13,.012],[.15,.012],[.15,-.006],[.05,-.012],[-.03,-.012],[-.05,-.03],[-.13,-.012]],.044,worn,g);
    slab3([[-.04,-.01],[-.075,-.15],[-.128,-.14],[-.098,-.01]],.042,worn,g,.007);for(const s of[-1,1]){const p=slab3([[-.045,-.025],[-.074,-.138],[-.117,-.13],[-.092,-.025]],.007,grip,g,.003);p.position.x=s*.022}const h=B(.012,.028,.014,steel,0,.045,.135);h.rotation.x=-.5;guard(-.01,-.012);
    const m=B(.026,.125,.036,steel,0,-.075,.082,mag);m.rotation.x=.24;B(.036,.012,.05,dark,0,-.14,.1,mag).rotation.x=.24;u.sight=.069;u.muzzle=-.19;u.rest.set(-.022,-.1,.06);u.elbow.set(-.24,-.33,.4);u.magAt.set(-.005,-.15,.1);u.charge.set(0,.05,.1);u.travel=.045}
  else if(id==='smg'){
    tube(.029,.36,metal,.012,.0);tube(.021,.17,dark,.012,-.26);for(let i=0;i<5;i++)for(const a of[0,1.05,2.1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.046,8),M.black);c.position.set(0,.012,-.2-i*.03);c.rotation.z=a;g.add(c)}tube(.01,.06,steel,.012,-.36);bore(.006,.012,-.391);
    slab3([[-.17,-.012],[.1,-.012],[.1,-.035],[-.17,-.04]],.05,worn,g);B(.036,.07,.05,worn,0,-.05,-.07);B(.028,.2,.036,metal,0,-.14,-.07,mag);for(let i=0;i<4;i++)B(.031,.005,.038,dark,0,-.09-i*.035,-.07,mag);
    slab3([[-.11,-.03],[-.135,-.15],[-.18,-.145],[-.155,-.03]],.036,grip,g,.007);guard(.085,-.035);for(const s of[-.018,.018])tube(.006,.2,steel,-.0,.28,g,s);B(.05,.1,.016,steel,0,-.03,.385);B(.012,.016,.05,steel,.034,.02,-.02,slide);B(.02,.002,.07,M.black,.0,.0,0);irons(-.33,.14,.06);u.sight=.066;u.muzzle=-.4;u.magAt.set(-.005,-.2,-.07);u.rest.set(-.02,-.16,-.07);u.charge.set(.045,.03,-.02);u.travel=.09}
  else if(id==='rifle'){
    slab3([[-.17,-.03],[-.17,.034],[-.15,.044],[.13,.044],[.15,.03],[.15,-.035]],.052,metal,g);slab3([[-.16,.044],[-.14,.058],[.05,.058],[.07,.044]],.036,worn,g);slab3([[.15,.03],[.17,.036],[.38,.03],[.38,-.022],[.17,-.034],[.15,-.03]],.054,grip,g,.008);for(let i=0;i<4;i++)B(.056,.006,.024,M.black,0,.014,-.19-i*.045);tube(.013,.22,dark,.036,-.3);tube(.0115,.26,metal,.008,-.5);tube(.018,.06,worn,.008,-.63);bore(.008,.008,-.661);B(.012,.05,.03,metal,0,.036,-.55);
    for(let i=0;i<4;i++){const m=B(.03,.062,.066,worn,0,-.065-i*.05,-.055-i*i*.009,mag);m.rotation.x=.1+i*.13}slab3([[-.1,-.03],[-.13,-.15],[-.175,-.14],[-.145,-.03]],.036,grip,g,.008);guard(.07,-.035);
    slab3([[-.15,.034],[-.4,.02],[-.41,-.11],[-.38,-.115],[-.2,-.045],[-.15,-.03]],.042,grip,g,.008);B(.044,.135,.014,dark,0,-.044,.412);tube(.006,.035,steel,.024,-.03,slide,.04).rotation.set(0,0,Math.PI/2);B(.004,.028,.1,steel,.027,.024,-.02,slide);screw(.028,-.01,.08);screw(.028,-.01,-.1);irons(-.55,.07,.074);u.sight=.08;u.muzzle=-.68;u.magAt.set(-.005,-.2,-.1);u.rest.set(-.025,-.05,-.28);u.charge.set(.05,.03,-.03);u.travel=.09}
  else if(id==='shotgun'){u.kind='shell';
    slab3([[-.16,-.04],[-.16,.03],[-.13,.046],[.1,.046],[.12,.03],[.12,-.04]],.056,worn,g);tube(.0155,.56,metal,.03,-.38);tube(.0145,.44,dark,-.008,-.33);bore(.0115,.03,-.661);for(const z of[-.52,-.3])B(.036,.06,.012,dark,0,.012,z);
    const p=tube(.029,.15,grip,-.008,-.32,pump);for(let i=0;i<7;i++)tube(.0305,.006,dark,-.008,-.26-i*.02,pump);B(.003,.026,.08,steel,.029,.016,-.0,slide);B(.026,.003,.07,M.black,0,-.041,-.04);guard(.05,-.042);
    slab3([[-.12,.03],[-.2,.0],[-.4,-.025],[-.41,-.15],[-.37,-.15],[-.21,-.075],[-.16,-.12],[-.12,-.1],[-.12,-.04]],.042,grip,g,.009);B(.044,.13,.016,red,0,-.088,.412);const sh=tube(.0105,.05,red,-.06,-.04,mag);tube(.0112,.014,brass,-.06,-.01,mag);irons(-.62,.06,.062);u.sight=.068;u.muzzle=-.68;u.magAt.set(0,-.07,-.03);u.rest.set(-.012,-.045,-.32);u.charge.copy(u.rest);u.travel=.1}
  else if(id==='ballista'){u.kind='bolt';
    slab3([[-.16,-.02],[-.16,.03],[.14,.036],[.16,.02],[.16,-.02]],.044,metal,g);tube(.015,.34,dark,.014,-.32,g,0,.0115);tube(.0112,.22,metal,.014,-.58);tube(.018,.08,worn,.014,-.71);bore(.007,.014,-.751);
    slab3([[.44,-.004],[.44,-.03],[.1,-.05],[-.06,-.045],[-.12,-.1],[-.17,-.095],[-.19,-.04],[-.4,-.12],[-.42,-.12],[-.42,.008],[-.24,.012],[-.16,-.006],[.1,-.004]],.05,grip,g,.01);B(.052,.13,.014,dark,0,-.055,.425);for(const z of[-.25,-.4])B(.054,.03,.012,dark,0,-.008,z);guard(.06,-.05);
    tube(.009,.15,steel,.024,.06,slide);const k=B(.05,.009,.009,steel,.034,.018,.1,slide);k.rotation.z=-.5;const kn=new THREE.Mesh(new THREE.SphereGeometry(.011,12,9),steel);kn.position.set(.06,.004,.1);slide.add(kn);for(let i=0;i<5;i++){tube(.0055,.055,brass,.075,-.03,mag,0).position.y=.06+i*.013}B(.012,.07,.004,steel,0,.085,.0,mag);mag.visible=false;irons(-.7,.0,.064);u.sight=.07;u.muzzle=-.77;u.magAt.set(-.01,.09,-.02);u.rest.set(-.015,-.06,-.27);u.charge.set(.06,.005,.1);u.travel=.09}
  else if(id==='lmg'){
    slab3([[-.2,-.05],[-.2,.03],[.17,.03],[.19,.01],[.19,-.05]],.07,metal,g);const cv=slab3([[-.19,.0],[-.18,.022],[.1,.022],[.12,.0]],.066,worn,cover);cover.position.set(0,.032,-.11);cv.position.z=.11;B(.02,.01,.12,dark,0,.026,.09,cover);
    tube(.022,.2,dark,.0,-.28);tube(.014,.3,metal,.0,-.5);tube(.02,.06,worn,0,-.67);bore(.009,0,-.701);tube(.009,.26,dark,-.03,-.4);for(let i=0;i<8;i++)tube(.026,.006,metal,0,-.21-i*.02);for(const s of[-1,1]){const l=B(.008,.2,.01,steel,s*.05,-.1,-.5);l.rotation.z=s*.5}
    B(.1,.13,.13,olive,-.045,-.12,-.03,mag);B(.104,.012,.134,dark,-.045,-.06,-.03,mag);for(let i=0;i<6;i++)tube(.0055,.055,brass,.02-Math.abs(i-2)*.007,-.02,mag,-.075+i*.014);const h=B(.016,.016,.13,grip,0,.112,-.07);for(const z of[-.02,-.12])B(.01,.06,.01,dark,0,.08,z);
    slab3([[-.13,-.045],[-.155,-.16],[-.2,-.15],[-.18,-.045]],.04,grip,g,.008);guard(.105,-.052);slab3([[-.19,.02],[-.4,.0],[-.41,-.13],[-.37,-.13],[-.26,-.05],[-.19,-.045]],.05,grip,g,.009);B(.03,.014,.03,steel,.048,0,.02,slide);irons(-.62,.16,.126);u.kind='belt';u.sight=.132;u.muzzle=-.71;u.magAt.set(-.05,-.2,-.03);u.rest.set(-.03,-.06,-.27);u.charge.set(.06,.0,.02);u.travel=.1}
  else{
    slab3([[-.1,-.02],[-.13,.02],[-.09,.055],[.06,.05],[.1,.02],[.08,-.02]],.056,red,g,.012);for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.036-i*.007,.0065,8,20),brass);t.position.set(0,.015,-.12-i*.045);g.add(t)}tube(.012,.19,steel,.015,-.17);tube(.02,.026,zap,.015,-.27,g,0,.012);
    for(const s of[-1,1]){const f=slab3([[-.08,.04],[-.13,.1],[-.05,.052]],.006,brass,g,.002);f.position.x=s*.024}slab3([[-.03,-.01],[-.07,-.14],[-.12,-.13],[-.09,-.01]],.038,grip,g,.009);guard(-.0,-.02);tube(.014,.07,zap,-.045,-.06,mag);tube(.018,.012,steel,-.045,-.022,mag);tube(.018,.012,steel,-.045,-.098,mag);B(.03,.02,.03,dark,0,.055,.07,slide);irons(-.1,.08,.082);u.sight=.088;u.muzzle=-.31;u.magAt.set(0,-.06,-.06);u.rest.set(-.022,-.1,.05);u.elbow.set(-.24,-.33,.4);u.charge.set(0,.06,.07);u.travel=.02}
  const gripZ={pistol:.09,smg:.145,rifle:.135,shotgun:.16,ballista:.14,lmg:.165,ray:.08}[id]||u.gz;
  const rh=hand(g,.008,-.085,gripZ,.15,-.32,gripZ+.36,1),lh=hand(g,u.rest.x,u.rest.y,u.rest.z,u.elbow.x,u.elbow.y,u.elbow.z,-1);rh.rotation.x=.25;
  const f=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,color:id==='ray'?0x9dffa8:id==='coil'||id==='lamp'?0x9fd8ff:0xffd27a,blending:THREE.AdditiveBlending,depthWrite:false}));f.scale.set(.3,.3,1);f.position.set(0,.01,u.muzzle-.05);f.visible=false;g.add(f);u.flash=f;
  Object.assign(u,{mag,slide,pump,cover,rh,lh,rh0:rh.position.clone(),cover0:cover.position.clone()});g.userData=u;g.visible=false;cam.add(g);return g;
}
const MODELS=Object.fromEntries(Object.keys(GUNS).map(k=>[k,makeGun(k)]));
const gunLight=new THREE.PointLight(0xfff2dd,.1,2);gunLight.position.set(-.25,.45,.15);cam.add(gunLight);/* lifts the gun out of the dark */
const knife=new THREE.Group();slab3([[0,-.018],[0,.02],[.2,.018],[.27,-.004],[.22,-.02]],.009,steel,knife,.003);B2(.05,.014,.018,brass,0,0,0);B2(.032,.04,.11,grip,0,0,.06);function B2(w,h,d,m,x,y,z){soft(w,h,d,m,x,y,z,knife)}hand(knife,0,-.005,.06,.16,-.24,.4,1);knife.visible=false;cam.add(knife);

/* ---------- animation curves ---------- */
/* value at k along [time, value] pairs, eased between them */
function kf(k,t){if(k<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(k<=t[i][0]){const a=t[i-1],b=t[i];let u=(k-a[0])/(b[0]-a[0]||1);u=u*u*(3-2*u);return a[1]+(b[1]-a[1])*u}return t[t.length-1][1]}
const pose={rx:0,ry:0,rz:0,x:0,y:0,z:0};
const tv=new THREE.Vector3();
/* sets every moving piece for this frame. k: reload 0..1 or -1. since: seconds since the last shot */
function animGun(g,k,since,empty,n){
  const u=g.userData,o=pose,b=u.slide;o.rx=o.ry=o.rz=o.x=o.y=o.z=0;
  u.mag.position.set(0,0,0);u.mag.rotation.set(0,0,0);u.mag.visible=u.kind==='mag'||u.kind==='belt';b.position.set(0,0,0);b.rotation.set(0,0,0);u.pump.position.set(0,0,0);u.pump.rotation.x=0;u.cover.rotation.x=0;u.lh.position.copy(u.rest);u.lh.rotation.set(0,0,0);u.rh.position.copy(u.rh0);
  if(k<0){
    if(u.still){b.position.z=.04*Math.max(0,1-since*9)}
    else if(u.lever){const p=kf(since,[[.12,0],[.24,1],[.3,1],[.44,0]]);u.pump.rotation.x=p*.75;u.rh.position.y-=p*.05;u.rh.position.z-=p*.02;o.rx=p*.1;o.rz=p*.06}
    else if(u.kind==='shell'){const p=kf(since,[[.16,0],[.3,1],[.36,1],[.52,0]]);u.pump.position.z=p*u.travel;u.lh.position.z+=p*u.travel;b.position.z=p*.06;o.rx=p*.05;o.y=-p*.012;o.rz=p*.07}
    else if(u.kind==='bolt'){const t=kf(since,[[.25,0],[.34,1],[.84,1],[.94,0]]),p=kf(since,[[.36,0],[.52,1],[.6,1],[.8,0]]);b.rotation.z=t*.8;b.position.z=p*u.travel;if(t>0){tv.copy(u.charge);tv.z+=p*u.travel;u.rh.position.lerp(tv,t)}o.rz=t*.16;o.rx=t*.05;o.y=-t*.02;o.x=-t*.03}
    else{b.position.z=u.travel*Math.max(0,1-since*18);if(empty&&u.travel<.05)b.position.z=u.travel}
    return o}
  const hold=(at,w)=>u.lh.position.lerp(at,w);
  if(u.kind==='mag'||u.kind==='belt'){const belt=u.kind==='belt';
    const my=belt?kf(k,[[.24,0],[.36,-.45],[.46,-.45],[.6,0]]):kf(k,[[.15,0],[.28,-.42],[.4,-.42],[.56,-.02],[.6,0]]);u.mag.position.set(my*.25,my,-my*.12);u.mag.rotation.x=my*.5;u.mag.rotation.z=my*-.6;
    tv.copy(u.magAt).add(u.mag.position);hold(tv,belt?kf(k,[[.15,0],[.23,1],[.6,1],[.7,0]]):kf(k,[[0,0],[.14,1],[.6,1],[.69,0]]));
    if(belt){u.cover.rotation.x=kf(k,[[.08,0],[.16,1.15],[.66,1.15],[.73,0]]);tv.set(-.02,.09,-.02);hold(tv,kf(k,[[.02,0],[.08,1],[.15,1],[.2,0]])+kf(k,[[.62,0],[.67,1],[.74,1],[.79,0]]))}
    if(empty||belt){const p=kf(k,[[.78,0],[.85,1],[.88,1],[.91,0]]);b.position.z=(empty&&u.travel<.05&&k<.78?1:p)*u.travel;tv.copy(u.charge);tv.x-=.02;tv.z+=p*u.travel;hold(tv,kf(k,[[.7,0],[.77,1],[.9,1],[.98,0]]))}
    o.rz=kf(k,[[0,0],[.12,-.62],[.56,-.55],[.7,empty?.3:-.1],[.88,empty?.26:0],[1,0]]);o.rx=kf(k,[[0,0],[.12,.34],[.54,.28],[.58,.42],[.64,.22],[.86,.1],[1,0]]);o.ry=kf(k,[[0,0],[.15,.28],[.6,.22],[.8,-.05],[1,0]]);o.y=kf(k,[[0,0],[.14,.13],[.57,.115],[.6,.15],[.8,.04],[1,0]]);o.x=kf(k,[[0,0],[.2,-.06],[.7,-.04],[1,0]]);o.z=kf(k,[[0,0],[.2,-.1],[.6,-.1],[1,0]])}
  else if(u.kind==='shell'){const m=clamp((k-.1)/.72,0,1)*n,i=Math.floor(m),t=m-i,on=k>.1&&k<.82;u.mag.visible=on&&t>.12&&t<.62;const y=kf(t,[[0,-.28],[.45,0],[.6,.035],[1,-.28]]);u.mag.position.set(0,y,kf(t,[[0,.1],[.45,.02],[.62,-.05],[1,.1]]));tv.copy(u.magAt).add(u.mag.position);tv.y-=.035;hold(tv,kf(k,[[.02,0],[.1,1],[.82,1],[.88,0]]));
    const p=u.still?0:kf(k,[[.89,0],[.93,1],[.95,1],[.99,0]]);if(u.lever)u.pump.rotation.x=p*.75;else{u.pump.position.z=p*u.travel;u.lh.position.z+=p*u.travel}b.position.z=p*.06;o.rz=kf(k,[[0,0],[.1,-.75],[.8,-.75],[.9,-.05],[1,0]]);o.rx=kf(k,[[0,0],[.1,.24],[.8,.24],[1,0]])+(on?Math.sin(t*Math.PI)*.03:0);o.y=kf(k,[[0,0],[.1,.12],[.8,.12],[1,0]]);o.x=kf(k,[[0,0],[.1,-.06],[.8,-.06],[1,0]]);o.ry=kf(k,[[0,0],[.1,.3],[.8,.3],[1,0]]);o.z=kf(k,[[0,0],[.1,-.1],[.8,-.1],[1,0]])}
  else{const t=kf(k,[[.06,0],[.12,1],[.86,1],[.92,0]]),p=kf(k,[[.13,0],[.22,1],[.74,1],[.85,0]]);b.rotation.z=t*.8;b.position.z=p*u.travel;tv.copy(u.charge);tv.z+=p*u.travel;u.rh.position.lerp(tv,kf(k,[[.02,0],[.08,1],[.24,1],[.32,0]])+kf(k,[[.66,0],[.73,1],[.9,1],[.96,0]]));
    const c=kf(k,[[.26,.3],[.4,.0],[.46,0],[.58,-.075]]);u.mag.visible=k>.26&&k<.6;u.mag.position.set(-c*.5,c,0);tv.copy(u.magAt).add(u.mag.position);tv.x-=.03;hold(tv,kf(k,[[.18,0],[.3,1],[.6,1],[.72,0]]));o.rz=kf(k,[[0,0],[.1,.28],[.85,.24],[1,0]]);o.rx=kf(k,[[0,0],[.1,.16],[.5,.1],[.58,.2],[.66,.12],[1,0]]);o.y=kf(k,[[0,0],[.1,-.02],[.9,-.02],[1,0]]);o.x=kf(k,[[0,0],[.1,-.05],[.9,-.05],[1,0]])}
  return o}
/* sounds that land on the moves above: [time, sound, only when empty] */
const CUES={mag:[[.15,'magOut'],[.56,'magIn'],[.79,'rack',1]],belt:[[.09,'lid'],[.25,'magOut'],[.58,'magIn'],[.71,'lid'],[.8,'rack']],bolt:[[.12,'rack'],[.55,'magIn'],[.8,'rack']],shell:[[.9,'rack']]};
