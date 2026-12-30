/* ---------- difficulty ---------- */
const DIFF={easy:{hp:.75,hit:18,speed:.9,count:.85},normal:{hp:1,hit:25,speed:1,count:1},hard:{hp:1.35,hit:34,speed:1.12,count:1.25}};
let diff='normal';
/* ---------- special zombies ---------- */
const NORMAL=0,CRAWLER=1,SCREAMER=2,BRUTE=3,KEEPER=4;
const zScale=z=>z.kind===KEEPER?2.05:z.kind===BRUTE?1.42:1;
/* ---------- grenades and monkey bombs ---------- */
const bag={nade:2,monkey:0};
const thrown=[],lures=()=>thrown.filter(t=>t.k==='monkey'&&t.set&&t.fuse>0);
function nadeModel(k){const g=new THREE.Group();if(k==='shell'){cyl(.03,.03,.09,brass,0,0,0,g,12).rotation.x=Math.PI/2;orb(.03,olive,0,0,-.05,g);return g}if(k==='nade'){orb(.045,olive,0,0,0,g,1.25);cyl(.018,.022,.03,metal,0,.06,0,g,10);box(.012,.07,.02,steel,.022,.045,0,g)}
  else{/* a wind-up toy ape with a drum, a key in its back and too much dynamite */const f=M.dark,b=(r,x,y,z,m,sy)=>orb(r,m||f,x,y,z,g,sy);b(.085,0,.12,0,null,1.15);soft(.15,.11,.13,M.red,0,.13,0,g,.04);b(.07,0,.265,0);b(.05,0,.25,-.04,M.bread,.8);for(const s of[-1,1]){b(.026,s*.072,.275,0,M.bread);b(.012,s*.024,.285,-.062,M.redlit);b(.032,s*.055,.03,-.05)}cyl(.07,.055,.03,M.red,0,.335,0,g,14);cyl(.05,.05,.05,M.red,0,.355,0,g,14);cyl(.075,.075,.07,M.white2,0,.09,-.13,g,16);for(const y of[.055,.125])cyl(.078,.078,.01,M.red,0,y,-.13,g,16);for(let i=-1;i<2;i++)cyl(.018,.018,.16,M.red,i*.04,.14,.095,g,8);const k2=new THREE.Group();k2.name='key';k2.position.set(0,.2,.09);box(.09,.035,.012,brass,0,0,.05,k2);cyl(.006,.006,.06,brass,0,0,.02,k2,6).rotation.x=Math.PI/2;g.add(k2);
    for(const s of[-1,1]){const a=new THREE.Group();a.name='arm'+s;a.position.set(s*.085,.18,0);rod(0,0,0,s*.015,-.05,-.1,.018,f,a);rod(s*.015,-.05,-.1,-s*.01,-.04,-.17,.006,M.bread,a);g.add(a)}}
  g.traverse(o=>{o.castShadow=false});return g}
function throwIt(k){const p=my();if(paused||over||p.down||p.dead||use_||mv.throwT>0)return;if(!bag[k])return msg(k==='nade'?'No grenades left':'No monkey bombs. The mystery box has them');bag[k]--;mv.throwT=.55;fx.reload=0;S.pin();
  setTimeout(()=>{const v=new THREE.Vector3(0,.22,-1).applyQuaternion(cam.quaternion).normalize().multiplyScalar(k==='nade'?15:11),o=cam.position,m={k,x:o.x,y:o.y-.05,z:o.z,vx:v.x+mv.vx*.5,vy:v.y+1.5,vz:v.z+mv.vz*.5,by:me};S.swing();launch(m);send(Object.assign({t:'throw'},m))},170)}
function launch(m){if(!['nade','monkey','shell'].includes(m.k)||![m.x,m.y,m.z,m.vx,m.vy,m.vz].every(Number.isFinite)||thrown.length>24)return;const g=nadeModel(m.k);scene.add(g);thrown.push({k:m.k,by:m.by|0,g,p:new THREE.Vector3(m.x,m.y,m.z),v:new THREE.Vector3(m.vx,m.vy,m.vz).clampLength(0,40),fuse:m.k==='nade'?2.1:m.k==='shell'?3:9.2,set:false,t:0,area})}
function thrownTick(dt){for(let i=thrown.length-1;i>=0;i--){const t=thrown[i];t.t+=dt;t.fuse-=dt;
  if(t.k==='shell'){t.v.y-=9*dt;const n=Math.ceil(t.v.length()*dt/.35)||1;for(let q=0;q<n&&t.fuse>0;q++){t.p.addScaledVector(t.v,dt/n);if(t.p.y<.05||walls.some(w=>t.p.x>w.x0&&t.p.x<w.x1&&t.p.z>w.z0&&t.p.z<w.z1&&t.p.y>w.y0&&t.p.y<(w.shot===undefined?w.h:w.shot))||[...Z.values()].some(z=>Math.hypot(z.x-t.p.x,z.z-t.p.z)<.75*zScale(z)&&t.p.y<z.y+2*zScale(z)))t.fuse=0}t.p.y=Math.max(.05,t.p.y);t.g.lookAt(t.p.x-t.v.x,t.p.y-t.v.y,t.p.z-t.v.z)}
  else if(!t.set){t.v.y-=17*dt;for(const ax of['x','z']){const o=t.p[ax];t.p[ax]+=t.v[ax]*dt;if(walls.some(w=>t.p.x>w.x0-.05&&t.p.x<w.x1+.05&&t.p.z>w.z0-.05&&t.p.z<w.z1+.05&&t.p.y>w.y0&&t.p.y<(w.shot===undefined?w.h:Math.max(w.shot,w.noClimb&&w.h>8?2.2:0)))){t.p[ax]=o;t.v[ax]*=-.4;S.tink(t.p.x,t.p.z)}}
    t.p.y+=t.v.y*dt;const f=groundAt({x:t.p.x,y:Math.max(0,t.p.y),z:t.p.z},.05)+(t.k==='nade'?.05:0);if(t.p.y<f){t.p.y=f;if(t.v.y<-2)S.tink(t.p.x,t.p.z);t.v.y*=-.32;t.v.x*=.55;t.v.z*=.55;if(t.v.length()<1.1&&t.k==='monkey'||t.k==='monkey'&&t.t>1.6){t.set=true;t.v.set(0,0,0)}}
    t.g.rotation.x+=t.v.length()*dt*(t.k==='nade'?2:.9)}
  else{t.g.rotation.x=0;t.g.rotation.y+=dt*.8;const b=Math.sin(t.t*15);for(const s of[-1,1]){const a=t.g.getObjectByName('arm'+s);if(a)a.rotation.x=(s>0?b:-b)*.55}const k=t.g.getObjectByName('key');if(k)k.rotation.z+=dt*7;t.g.position.y=0;t.beat=(t.beat||0)-dt;if(t.beat<=0){t.beat=.21;S.drum(t.p.x,t.p.z)}}
  t.g.position.copy(t.p);if(t.set)t.g.position.y+=Math.abs(Math.sin(t.t*7.5))*.05;
  if(t.fuse<=0||t.area!==area){scene.remove(t.g);thrown.splice(i,1);if(t.area===area)explode(t.p,t.k==='nade'?4.8:t.k==='shell'?4.4:6.5,t.k==='nade'?230+round*30:t.k==='shell'?420+round*45:900+round*60,t.by)}}}
/* the blast itself is judged by the host, everyone draws it */
function explode(at,r,dmg,by){fireball(at,r);S.blast(at.x,at.z);const d=Math.hypot(my().x-at.x,my().z-at.z);mv.shake=Math.max(mv.shake||0,clamp(1.2-d/16,0,1));if(!isHost)return;const p=P[by];questBlast(at,r);
  for(const z of[...Z.values()]){const q=Math.hypot(z.x-at.x,z.z-at.z);if(q>r)continue;z.knock=z.kind>=BRUTE?0:.9;hitZ(z,dmg*(1-q/r*.6)*(z.kind===KEEPER?.35:pw.insta>0?1e4:1),p,60)}}
const boomTex=canvasTex(128,(g,s)=>{for(let i=0;i<40;i++){const a=sr()*TAU,d=sr()*34,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=10+sr()*20,k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,'rgba(255,'+(150+sr()*90|0)+',80,.55)');k.addColorStop(1,'rgba(160,40,0,0)');g.fillStyle=k;g.fillRect(0,0,s,s)}}),bits=[];
function fireball(at,r){for(let i=0;i<16;i++){const hot=i<8,s=new THREE.Sprite(new THREE.SpriteMaterial(hot?{map:boomTex,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,rotation:rnd(0,6)}:{map:mistTex,color:0x3a342e,transparent:true,depthWrite:false}));s.position.copy(at);s.position.y+=.4;scene.add(s);bits.push({s,hot,t:hot?0:-.05,life:hot?rnd(.28,.5):rnd(1.1,2),v:new THREE.Vector3(rnd(-1,1),rnd(.1,1.2),rnd(-1,1)).multiplyScalar(hot?r*1.1:r*.5),r:hot?r*.62:r*.7})}spray(at,dirt,26,6);spray(at,blood,0,1)}
function bitsTick(dt){for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;const k=clamp(b.t/b.life,0,1);if(k>=1){scene.remove(b.s);b.s.material.dispose();bits.splice(i,1);continue}b.v.multiplyScalar(Math.exp(-dt*4));b.s.position.addScaledVector(b.v,dt);const q=b.r*(.35+Math.sqrt(k)*.9);b.s.scale.set(q,q,1);b.s.material.opacity=b.hot?1-k*k:.55*(1-k)}mv.shake=Math.max(0,(mv.shake||0)-dt*1.7)}
/* ---------- wall guns ---------- */
const wallNear=p=>AREAS[area].guns.findIndex(g=>Math.hypot(p.x-g.x,p.z-g.z)<1.25);
const wallCost=g=>slots.some(s=>s.id===g.id)?g.cost/2:g.cost;
function buyWall(pi,half){const p=P[pi],g=AREAS[area].guns[wallNear(p)];if(!g||p.down||p.dead)return;const c=half?g.cost/2:g.cost;if(p.points<c)return;p.points-=c;if(pi===me)takeGun(g.id);else send({t:'gift',gun:g.id})}
for(const a of AREAS){a.guns=a.guns||[];a.links=a.links||[];for(const g of a.guns){const m=MODELS[g.id].clone();for(let i=m.children.length;i--;)if(m.children[i].name==='arm')m.remove(m.children[i]);m.visible=true;m.scale.setScalar(1.35);m.position.set(g.wx,1.5,g.wz);m.rotation.y=g.ry+Math.PI/2;m.traverse(o=>{if(o.isSprite)o.visible=false});a.group.add(m)}}
