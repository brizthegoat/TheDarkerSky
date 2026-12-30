/* ---------- perks: sold by old vending machines ---------- */
const PERKS=[
 {id:'whiskey',name:'Old Widow Whiskey',what:'double health',cost:2500,color:0xb8641e,lines:['OLD WIDOW','WHISKEY'],act:'drink'},
 {id:'smokes',name:'Black Lung cigarettes',what:'reload twice as fast',cost:2500,color:0x9a1f1a,lines:['BLACK LUNG','CIGARETTES'],act:'smoke'},
 {id:'vape',name:'Night Fog vape',what:'run faster and longer',cost:2000,color:0x2a7f86,lines:['NIGHT FOG','VAPES'],act:'smoke'},
 {id:'beer',name:"Medic's Lager",what:'revive twice as fast, or get back up once when alone',cost:1500,color:0x3d6b2c,lines:["MEDIC'S",'LAGER'],act:'drink'},
 {id:'shine',name:'Graveyard Moonshine',what:'shoot a third faster',cost:2500,color:0x6a5a9a,lines:['GRAVEYARD','MOONSHINE'],act:'drink'},
 {id:'cigar',name:'Dead Eye Cigars',what:'steadier aim and harder headshots',cost:2000,color:0x8a5a24,lines:['DEAD EYE','CIGARS'],act:'smoke',item:'cigar'},
 {id:'absinthe',name:'Blast Cap Absinthe',what:'no fall damage, and slams and dives explode',cost:2500,color:0x4f9a3a,lines:['BLAST CAP','ABSINTHE'],act:'drink',item:'flask'},
 {id:'live',name:'Live Wire Vodka',what:'reloading shocks everything near you',cost:2000,color:0x3f6fc4,lines:['LIVE WIRE','VODKA'],act:'drink',item:'tall'},
 {id:'mule',name:'Pack Mule Tequila',what:'carry a third gun',cost:3500,color:0xc29a2e,lines:['PACK MULE','TEQUILA'],act:'drink',item:'square'},
 {id:'wine',name:'Widow Web Wine',what:'zombies that hit you get stuck in webs',cost:3000,color:0x7a1f4a,lines:['WIDOW WEB','WINE'],act:'drink',item:'tall'},
 {id:'chew',name:'Carrion Chew',what:'kills drop more power ups and spare ammo',cost:2000,color:0x6b6a2a,lines:['CARRION','CHEW'],act:'smoke',item:'tin'},
 {id:'hookah',name:'Slow Burn Hookah',what:'time slows for the dead when you are nearly down',cost:3000,color:0x2f8a7a,lines:['SLOW BURN','HOOKAH'],act:'smoke',item:'hookah'},
 {id:'brandy',name:'Blood Brandy',what:'every kill heals you',cost:2500,color:0xa03426,lines:['BLOOD','BRANDY'],act:'drink',item:'square'}];
const WHISKEY=1,SMOKES=2,VAPE=4,BEER=8,SHINE=16,CIGAR=32,BLAST=64,LIVE=128,MULE=256,WINE=512,CHEW=1024,HOOKAH=2048,BRANDY=4096;
const css=c=>'#'+c.toString(16).padStart(6,'0');
/* little drawings for the screen corner */
function perkIcon(i){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#15120e';g.beginPath();g.arc(32,32,31,0,TAU);g.fill();g.strokeStyle=css(PERKS[i].color);g.lineWidth=5;g.beginPath();g.arc(32,32,28,0,TAU);g.stroke();g.fillStyle='#e8dcc0';g.strokeStyle='#e8dcc0';g.lineWidth=3;
  if(i===0){g.fillRect(28,12,8,11);g.fillRect(22,23,20,28);g.fillStyle='#b8641e';g.fillRect(25,33,14,12)}
  else if(i===1){g.save();g.translate(32,34);g.rotate(-.5);g.fillRect(-18,-4,26,8);g.fillStyle='#c98a3c';g.fillRect(-18,-4,9,8);g.fillStyle='#ff6a2a';g.fillRect(8,-4,5,8);g.restore();g.globalAlpha=.7;g.beginPath();g.moveTo(46,22);g.quadraticCurveTo(38,16,46,10);g.stroke()}
  else if(i===2){g.fillRect(27,24,10,28);g.fillRect(29,17,6,7);g.fillStyle='#4fd0d8';g.fillRect(30,32,4,9);g.globalAlpha=.6;for(const[x,y,r]of[[40,15,6],[47,20,5],[34,11,4]]){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle='#e8dcc0';g.fill()}}
  else if(i===3){g.fillStyle='#d99a2e';g.fillRect(20,24,20,26);g.fillStyle='#f3ead2';g.fillRect(18,16,24,10);g.beginPath();g.arc(42,37,8,-1.5,1.5);g.stroke()}
  else if(PERKS[i].item){const t=PERKS[i].item,c=css(PERKS[i].color);
    if(t==='cigar'){g.save();g.translate(32,34);g.rotate(-.5);g.fillStyle='#7a4a22';g.fillRect(-20,-6,34,12);g.fillStyle='#d9b04a';g.fillRect(-8,-6,6,12);g.fillStyle='#ff6a2a';g.fillRect(14,-6,5,12);g.restore()}
    else if(t==='tin'){g.fillStyle=c;g.beginPath();g.ellipse(32,36,18,10,0,0,TAU);g.fill();g.fillStyle='#e8dcc0';g.beginPath();g.ellipse(32,30,18,10,0,0,TAU);g.fill();g.fillStyle=c;g.font='bold 11px sans-serif';g.textAlign='center';g.fillText('CHEW',32,34)}
    else if(t==='hookah'){g.fillStyle=c;g.beginPath();g.arc(30,44,10,0,TAU);g.fill();g.fillRect(27,20,6,18);g.fillStyle='#e8dcc0';g.fillRect(22,15,16,6);g.strokeStyle='#e8dcc0';g.beginPath();g.moveTo(36,34);g.quadraticCurveTo(54,30,46,48);g.stroke()}
    else{const w=t==='tall'?14:t==='flask'?22:20,h=t==='tall'?32:24;g.fillRect(28,11,8,12);g.fillRect(32-w/2,52-h,w,h);g.fillStyle=c;g.fillRect(32-w/2+2,52-h*.65,w-4,h*.45)}}
  else{g.strokeRect(21,22,22,29);g.fillStyle='#cfd8ea';g.fillRect(24,32,16,17);g.fillStyle='#e8dcc0';g.fillRect(23,14,18,7);g.font='bold 12px sans-serif';g.fillStyle='#15120e';g.fillText('XX',24,45)}
  return c.toDataURL()}
/* the thing itself, used on the shelf of the machine and in your hand */
function perkItem(i,p){
  const q=PERKS[i],cl=q.color,it=q.item;
  if(it){if(it==='cigar'){soft(.08,.05,.05,M.wood,0,-.03,0,p,.006);for(let k=0;k<3;k++){const c=cyl(.008,.008,.08,M.dark,-.02+k*.02,.02,0,p,8);cyl(.0085,.0085,.01,M.yellow,-.02+k*.02,.035,0,p,8)}}
    else if(it==='tin'){cyl(.045,.045,.028,tint(M.metal,cl),0,-.02,0,p,20);cyl(.046,.046,.01,M.paper,0,0,0,p,20)}
    else if(it==='hookah'){orb(.045,tint(M.glass,cl),0,-.03,0,p,1.1);cyl(.01,.012,.1,M.yellow,0,.05,0,p,10);cyl(.024,.014,.02,M.metal,0,.1,0,p,12);orb(.012,M.ember,0,.115,0,p);const t=put(new THREE.TorusGeometry(.045,.005,6,18,4),M.red,.035,.02,0,p)}
    else{const tall=it==='tall',sq=it==='square',g_=tint(M.glass,cl);if(sq)soft(.06,.11,.045,g_,0,-.01,0,p,.008);else cyl(tall?.026:.036,tall?.028:.04,tall?.16:.1,g_,0,0,0,p,14);(sq?soft(.05,.075,.036,M.meat,0,-.02,0,p,.006):cyl(tall?.022:.032,tall?.022:.034,tall?.1:.06,tint(M.meat,cl),0,-.02,0,p,12));const y=sq?.065:tall?.1:.07;cyl(.011,.018,.04,g_,0,y,0,p,12);cyl(.013,.013,.022,sq?M.wood:M.black,0,y+.028,0,p,10);sq?box(.062,.05,.047,M.paper,0,-.01,0,p):cyl(tall?.0285:.0405,tall?.0285:.0405,.05,M.paper,0,-.005,0,p,14)}return}
  if(i===0){cyl(.035,.037,.15,tint(M.glass,0x8a4a14),0,0,0,p,14);cyl(.033,.033,.1,M.meat,0,-.02,0,p,12);cyl(.012,.03,.05,tint(M.glass,0x8a4a14),0,.1,0,p,12);cyl(.014,.014,.03,M.black,0,.135,0,p,10);cyl(.0375,.0375,.06,M.paper,0,-.005,0,p,14)}
  else if(i===1){box(.056,.088,.022,M.red,0,-.01,0,p);box(.057,.02,.023,M.white2,0,.024,0,p);for(let k=0;k<3;k++)cyl(.004,.004,.03,M.white2,-.015+k*.012,.045,0,p,8)}
  else if(i===2){soft(.026,.1,.018,M.teal,0,-.01,0,p,.006);cyl(.006,.009,.03,M.black,0,.052,0,p,10);box(.008,.012,.019,M.rune,0,.01,0,p)}
  else if(i===3){cyl(.033,.035,.12,M.green,0,-.02,0,p,14);cyl(.013,.03,.05,M.green,0,.065,0,p,12);cyl(.014,.014,.012,M.yellow,0,.095,0,p,10);cyl(.0355,.0355,.045,M.paper,0,-.02,0,p,14)}
  else{cyl(.042,.042,.11,M.glass,0,0,0,p,16);cyl(.039,.039,.08,tint(M.glass,0xd8e0f0),0,-.01,0,p,14);cyl(.034,.04,.018,M.glass,0,.062,0,p,14);cyl(.037,.037,.02,M.metal,0,.08,0,p,14)}}
function perkMachine(i,x,z,ry){const p=PERKS[i],g=group(x,z,ry),body=tint(std0,p.color),gl=new THREE.MeshBasicMaterial({color:p.color,toneMapped:false});
  soft(1.15,2,.78,body,0,1,0,g,.05);box(1.2,.1,.82,M.black,0,.05,0,g);box(1.2,.06,.82,M.chrome,0,1.62,0,g);box(1.2,.04,.82,M.chrome,0,.36,0,g);
  sign(p.lines,1,.3,'#e6d9b4','#2a1408',0,1.82,.4,0,g);box(1.06,.35,.02,gl,0,1.82,.388,g).castShadow=false;
  box(.68,.9,.04,M.black,-.17,1.06,.38,g);for(let r=0;r<3;r++){box(.62,.015,.1,M.chrome,-.17,.68+r*.3,.43,g);for(let c=0;c<4;c++){const h=new THREE.Group();h.position.set(-.4+c*.153,.78+r*.3,.43);h.scale.setScalar(1.15);g.add(h);perkItem(i,h)}}
  box(.02,.9,.1,M.chrome,-.52,1.06,.43,g);box(.02,.9,.1,M.chrome,.18,1.06,.43,g);box(.72,.03,.1,M.chrome,-.17,1.52,.43,g);for(const s of[-.5,.165])box(.012,.86,.02,gl,s,1.06,.46,g).castShadow=false;
  box(.22,.5,.03,M.metal,.36,1.2,.39,g);box(.05,.008,.01,M.black,.36,1.36,.41,g);for(let k=0;k<3;k++)cyl(.02,.02,.02,k?M.red:M.lamp,.36,1.25-k*.07,.41,g,10).rotation.x=Math.PI/2;box(.13,.09,.04,M.black,.36,.98,.4,g);sign([p.cost+' PTS'],.2,.09,'#1a1714','#e6d9b4',.36,.86,.407,0,g);
  box(.72,.17,.05,M.black,-.12,.2,.38,g);for(const s of[-1,1])box(.03,1.5,.02,M.rust,s*.56,1,.392,g);
  const a=Math.abs(Math.cos(ry))>.7;collider(a?1.2:.85,0,2.1,a?.85:1.2,x,z,TALL);const fx=x+Math.sin(ry)*.9,fz=z+Math.cos(ry)*.9;glowAt(fx,1.7,fz,p.color,.5,6,.06);halo(x+Math.sin(ry)*.5,1.5,z+Math.cos(ry)*.5,2.1,p.color);
  (building.perks=building.perks||[]).push({i,x:x+Math.sin(ry)*.5,z:z+Math.cos(ry)*.5})}

/* ---------- entries: windows and gaps the dead come through. local +z points at the players' side ---------- */
const BOARDS=6;
function entry(o){const n=[Math.sin(o.ry),Math.cos(o.ry)],e=Object.assign({w:1.4,y0:1.05,y1:2.3,out:2.8,boards:BOARDS,vis:Array(BOARDS).fill(1),climb:0},o,{nx:n[0],nz:n[1]});
  e.lay=[...Array(BOARDS)].map((_,i)=>({y:e.y0+(e.y1-e.y0)*(i+.5)/BOARDS+(sr()-.5)*.05,r:(sr()-.5)*.24,x:(sr()-.5)*.14,z:.1+(i%2)*.035}));(building.entries=building.entries||[]).push(e);
  const g=group(o.x,o.z,o.ry);if(o.look==='dugout'){box(o.w+.1,e.y1,.06,M.void,0,e.y1/2,-.02,g);for(const s of[-1,1])box(.2,e.y1+.2,.26,M.wood,s*(o.w/2+.1),(e.y1+.2)/2,.06,g);box(o.w+.6,.24,.3,M.wood,0,e.y1+.2,.06,g);for(let i=0;i<4;i++)put(BAG,M.bag,(i-1.5)*.55,e.y1+.44,.02,g);for(let i=0;i<5;i++){const s=.16+sr()*.2;put(new THREE.DodecahedronGeometry(s,0),M.mud,(sr()-.5)*o.w*1.5,s*.3,.25+sr()*.5,g)}}
  else if(o.look==='rubble'){/* a burrow: dark hole, thrown up earth around it, broken roots and boards */
    const hole=cyl(.62,.62,.01,M.void,0,.035,0,g,18);hole.castShadow=false;for(let i=0;i<22;i++){const a=i/22*TAU+sr()*.2,q=.14+sr()*.24,d=.78+sr()*.34,b=put(new THREE.DodecahedronGeometry(q,0),i%4?M.mud:M.stone,Math.cos(a)*d,q*.25,Math.sin(a)*d,g);b.rotation.set(sr()*3,sr()*3,0);b.scale.y=.7}
    for(let i=0;i<4;i++){const a=sr()*TAU;rod(Math.cos(a)*.5,.03,Math.sin(a)*.5,Math.cos(a)*1.15,.16+sr()*.25,Math.sin(a)*1.15,.03,M.bark,g)}
    e.lay=[...Array(BOARDS)].map((_,i)=>{const a=i*2.4,d=i<4?.3:.08;return{x:Math.cos(a)*d,z:Math.sin(a)*d,y:.12+(i>3?.24:0)+(i===5?.14:0),s:.3+sr()*.1,r:sr()*3}})}
  else for(let i=0;i<7;i++){const s=box(.05+sr()*.08,.004,.05+sr()*.08,M.pane,(sr()-.5)*o.w,.02,.25+sr()*.5,g);s.rotation.y=sr()*3}
  return e}
const rockGeo=new THREE.DodecahedronGeometry(1,0);
const boardGeo=(()=>{const g=new THREE.BoxGeometry(1,.17,.045);return g})(),bm=new THREE.Matrix4(),bq=new THREE.Quaternion(),be=new THREE.Euler(),bp=new THREE.Vector3(),bs=new THREE.Vector3();
function boardMesh(a){a.entries=a.entries||[];a.perks=a.perks||[];const m=new THREE.InstancedMesh(boardGeo,M.wood,Math.max(1,a.entries.length*BOARDS));m.userData.live=true;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;a.boards=m;a.group.add(m);const rk=new THREE.InstancedMesh(rockGeo,M.stone,Math.max(1,a.entries.length*BOARDS));rk.userData.live=true;rk.frustumCulled=false;rk.castShadow=rk.receiveShadow=true;a.rocks=rk;a.group.add(rk);a.entries.forEach((e,i)=>{for(let k=0;k<BOARDS;k++)setBoard(a,i,k)})}
function setBoard(a,i,k){const e=a.entries[i],l=e.lay[k],v=e.vis[k],u=1-v,n=i*BOARDS+k;
  if(e.look==='rubble'){bs.set(0,0,0);bm.compose(bp.set(0,-9,0),bq.identity(),bs);a.boards.setMatrixAt(n,bm);const c=Math.cos(l.r+k),s=Math.sin(l.r+k);be.set(l.r+u*4,l.r*2,u*3);bq.setFromEuler(be);bp.set(e.x+l.x+c*u*1.5,l.y*v+Math.sin(v*Math.PI)*.75,e.z+l.z+s*u*1.5);const q=v>.02?l.s:0;bs.set(q,q*.72,q*1.1);bm.compose(bp,bq,bs);a.rocks.setMatrixAt(n,bm);a.rocks.instanceMatrix.needsUpdate=true;return}
  bm.makeScale(0,0,0);a.rocks.setMatrixAt(n,bm);be.set(u*2.2,e.ry,l.r+u*(k%2?1.6:-1.6),'YXZ');bq.setFromEuler(be);const s=l.z+u*1.1,x=l.x+u*(k%2?.5:-.5);bp.set(e.x+e.nx*s+e.nz*x,Math.max(.05,l.y*(1-u*u)+Math.sin(v*Math.PI)*.25),e.z+e.nz*s-e.nx*x);bs.set(v>.02?e.w+.34:0,v>.02?1:0,v>.02?1:0);bm.compose(bp,bq,bs);a.boards.setMatrixAt(i*BOARDS+k,bm);a.boards.instanceMatrix.needsUpdate=true}
function boardTick(dt){const a=AREAS[area];a.entries.forEach((e,i)=>{for(let k=0;k<BOARDS;k++){const want=k<e.boards?1:0;if(e.vis[k]===want)continue;if(e.vis[k]===1)e.look==='rubble'?S.rocks(e.x,e.z):S.wood(e.x,e.z);e.vis[k]=want?Math.min(1,e.vis[k]+dt*2.6):Math.max(0,e.vis[k]-dt*2.4);if(want&&e.vis[k]===1)e.look==='rubble'?S.rocks(e.x,e.z):S.plank(e.x,e.z);setBoard(a,i,k)}})}

/* ---------- power ups ---------- */
const POWERS={double:'Double points',insta:'One hit kills',sale:'Fire sale: the box is free',carp:'Carpenter: everything is boarded up',ammo:'Max ammo',nuke:'Nuke'},TIMED={double:30,insta:30,sale:30};
const gold=new THREE.MeshBasicMaterial({color:0xd8a63a,toneMapped:false}),goldD=new THREE.MeshBasicMaterial({color:0x7a5514,toneMapped:false});
function powerModel(t){const g=new THREE.Group(),b=(w,h,d,x,y,z,m)=>{const q=soft(w,h,d,m||gold,x,y,z,g,.015);return q},c=(r,h,x,y,z,m,r2)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r2===undefined?r:r2,r,h,14),m||gold);q.position.set(x,y,z);g.add(q);return q};
  if(t==='double'){for(const[w,h,x,y]of[[.2,.05,-.14,.15],[.05,.15,-.065,.075],[.2,.05,-.14,0],[.05,.15,-.215,-.075],[.2,.05,-.14,-.15]])b(w,h,.07,x,y,0);for(const s of[-1,1])b(.05,.34,.07,.14,0,0).rotation.z=s*.6}
  else if(t==='insta'){const s=new THREE.Mesh(skullGeo,gold);s.scale.set(.15,.19,.17);s.rotation.y=Math.PI;g.add(s);for(const x of[-.055,.055])b(.05,.045,.05,x,.02,.14,M.black);for(let i=-2;i<3;i++)b(.018,.045,.03,i*.026,-.12,.12,goldD)}
  else if(t==='sale'){b(.36,.22,.24,0,-.04,0);b(.38,.05,.26,0,.1,0,goldD);b(.05,.24,.25,0,-.04,0,goldD);b(.14,.1,.02,.12,.0,.14,M.white2);b(.09,.02,.025,.12,0,.145,M.red)}
  else if(t==='carp'){b(.05,.4,.05,0,-.04,0,goldD).rotation.z=.5;const h=new THREE.Group();h.position.set(-.1,.15,0);h.rotation.z=.5;g.add(h);const q=soft(.24,.09,.09,gold,0,0,0,h,.015);soft(.06,.12,.11,gold,.13,0,0,h,.01)}
  else if(t==='ammo'){b(.34,.16,.2,0,-.1,0,goldD);for(let i=0;i<4;i++){c(.03,.18,-.12+i*.08,.06,0);c(.03,.08,-.12+i*.08,.19,0,goldD,.004)}}
  else{const s=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),gold);s.scale.y=1.4;s.position.y=-.04;g.add(s);c(.05,.14,0,.17,0,goldD,.1);for(const a of[0,1.57]){const f=b(.26,.1,.02,0,.2,0,goldD);f.rotation.y=a}b(.265,.03,.265,0,-.02,0,goldD)}
  g.scale.setScalar(1.25);const h=new THREE.Sprite(haloMat(0xffc040));h.material.depthTest=true;h.scale.set(1.7,1.7,1);g.add(h);return g}
