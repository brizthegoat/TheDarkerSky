/* ---------- the draft: 0 not decided, 1 accepted, 2 dodged ---------- */
let draft=0,tunnelOpen=false,lastWar=2,tripVia='truck',cameFrom=0,rigDone=false;
/* each part is inside something real. The host rolls which of its three places it is in */
const PARTS=[
 {name:'car battery',thing:'ride-on mower',verb:'pull the battery out of the ride-on mower',where:'on a driveway',spots:[[-13.4,-9.5,.3],[21.4,.2,1.2],[9.1,-38.9,2.6]]},
 {name:'radio',thing:'floor radio',verb:'tear the insides out of the floor radio',where:'in a bedroom across the road',spots:[[-22.43,-47.9,-Math.PI/2],[26.07,-47.9,-Math.PI/2],[51.57,-47.9,-Math.PI/2]]},
 {name:'copper wire',thing:'power box',verb:'strip the copper out of the power box',where:'behind your house or in the woods past it',spots:[[-20.6,27.4,.4],[21.6,40.4,-1.57],[10.9,14.9,0]]},
 {name:'satellite dish',thing:'satellite dish',verb:'scrap the satellite dish',where:'standing in a yard',spots:[[52,-7.5,.6],[-43.5,-12,-.5],[20.5,18.4,2.6]]},
 {name:'clockwork',thing:'grandfather clock',verb:'break open the grandfather clock',where:'in a kitchen on your side of the road',spots:[[-57.55,5.6,0],[31.55,6.6,0],[57.55,5.6,0]]}];
/* gun cases hidden around the neighborhood. What is inside changes every game */
const STASH=[{x:-12,z:-38.4},{x:17.6,z:39},{x:61.5,z:-6}],LOOT=[['double','garrison','revolver'],['cattleman','ballista','viper'],['dockside','warden','sweeper']];
let parts=[],stashRoll=[0,0,0];const partM=[],stashOpen=new Set(),stashTaken=new Set();
/* the pieces as you carry them, bolted onto the machine later */
function partModel(i){const g=new THREE.Group();if(i===0){soft(.4,.28,.24,M.black,0,.14,0,g,.03);for(const s of[-1,1])cyl(.025,.025,.06,s>0?M.red:M.metal,s*.13,.31,0,g,10);box(.41,.06,.25,M.red,0,.2,0,g)}
  else if(i===1){soft(.4,.3,.05,M.green,0,.15,0,g,.01);for(let k=0;k<5;k++){cyl(.03,.035,.1,M.glass,-.14+k*.07,.24,-.06,g,10);cyl(.012,.012,.06,M.ember,-.14+k*.07,.23,-.06,g,8)}}
  else if(i===2){for(let k=0;k<5;k++){const t=put(new THREE.TorusGeometry(.17+k%2*.012,.02,8,22),brass,0,.03+k*.035,0,g);t.rotation.x=Math.PI/2}}
  else if(i===3){const d=put(new THREE.SphereGeometry(.42,22,10,0,TAU,0,.95),M.metal,0,.5,0,g);d.rotation.x=Math.PI-.5;rod(0,.35,0,.05,.62,-.3,.012,M.black,g)}
  else for(const[x,y,r]of[[0,.15,.13],[.17,.22,.08],[-.12,.3,.06]]){const c=cyl(r,r,.03,brass,x,y,0,g,18);c.rotation.x=Math.PI/2;for(let k=0;k<12;k++)box(.02,.03,.03,brass,x+Math.cos(k*.524)*r,y+Math.sin(k*.524)*r,0,g).rotation.z=k*.524}
  return g}
/* the things standing around that they come from. The group named good is what you take, bad is what is left */
function scrapThing(i){const g=new THREE.Group(),good=new THREE.Group(),bad=new THREE.Group();good.name='good';bad.name='bad';g.add(good,bad);
  if(i===0){soft(.8,.42,1,M.red,0,.55,-.35,g,.1);soft(.72,.12,.72,M.red,0,.42,.45,g,.05);soft(.5,.12,.42,M.black,0,.66,.5,g,.05);soft(.5,.45,.1,M.black,0,.9,.72,g,.05);rod(0,.7,0,0,1.05,.16,.02,M.black,g);const w=put(new THREE.TorusGeometry(.16,.018,8,20),M.black,0,1.06,.17,g);w.rotation.x=1.1;for(const s of[-1,1]){wheel(0,0,0,.2,.14,(()=>{const q=new THREE.Group();q.position.set(s*.42,.2,-.6);q.rotation.y=Math.PI/2;g.add(q);return q})());wheel(0,0,0,.3,.2,(()=>{const q=new THREE.Group();q.position.set(s*.46,.3,.5);q.rotation.y=Math.PI/2;g.add(q);return q})());box(.1,.09,.03,M.lamp,s*.26,.6,-.87,g)}soft(1.05,.14,.7,M.black,0,.17,0,g,.04);const b=partModel(0);b.position.set(0,.74,-.4);good.add(b);const lid=box(.7,.04,.7,M.red,0,1.02,-.05,g);lid.rotation.x=1.1;box(.42,.03,.26,M.void,0,.765,-.4,bad)}
  else if(i===1){soft(.72,1.05,.4,M.wood,0,.53,0,g,.06);const a=cyl(.36,.36,.39,M.wood,0,1.03,0,g,26);a.rotation.x=Math.PI/2;box(.52,.42,.02,M.cloth,0,.42,-.205,g);for(let k=0;k<4;k++)box(.025,.42,.03,M.dark,-.18+k*.12,.42,-.21,g);box(.4,.13,.02,M.lamp,0,.85,-.205,good);for(const s of[-1,0,1])cyl(.028,.028,.04,M.dark,s*.14,.71,-.215,g,12).rotation.x=Math.PI/2;box(.5,.4,.03,M.void,0,.42,-.21,bad);for(let k=0;k<4;k++)rod(-.15+k*.1,.5,-.2,-.2+k*.13,.2,-.42,.006,k%2?M.red:M.yellow,bad)}
  else if(i===2){soft(.85,1.25,.5,M.green,0,.62,0,g,.03);box(.9,.06,.56,M.metal,0,1.27,0,g);cyl(.05,.05,3.4,M.metal,.3,1.7,.18,g);rod(.3,3.3,.18,.3,3.2,-.3,.02,M.black,g);const d=box(.78,1.05,.03,M.green,-.62,.64,-.52,g);d.rotation.y=1.05;box(.74,1.02,.02,M.black,0,.64,-.255,g);for(const x of[-.2,.2])for(let k=0;k<7;k++){const t=put(new THREE.TorusGeometry(.12,.02,7,18),brass,x,.36+k*.075,-.32,good);t.rotation.x=Math.PI/2}sign(['DANGER'],.3,.12,'#c8a02a','#1a1208',0,1.1,-.275,Math.PI,g);for(let k=0;k<5;k++)rod(-.25+k*.12,.95,-.27,-.3+k*.16,.35+k%2*.2,-.5,.007,k%2?M.red:M.black,bad)}
  else if(i===3){cyl(.09,.12,1.5,M.metal,0,.75,0,g,12);box(.7,.08,.7,M.slab,0,.04,0,g);for(const s of[-1,1])rod(s*.28,.08,.2,0,.9,0,.025,M.metal,g);const h=new THREE.Group();h.position.set(0,1.75,0);h.rotation.x=.55;good.add(h);const d=put(new THREE.SphereGeometry(1.5,28,14,0,TAU,0,.86),dishM,0,1.32,0,h);d.rotation.x=Math.PI;for(const a of[.5,2.6,4.7])rod(Math.cos(a)*1,.32,Math.sin(a)*1,0,1.25,0,.018,M.metal,h);cyl(.07,.09,.2,M.black,0,1.25,0,h);box(.2,.3,.2,M.black,0,-.12,0,h);for(let k=0;k<3;k++)rod(0,1.5,0,.2-k*.2,1.8,.1,.012,M.black,bad)}
  else{soft(.5,.55,.34,M.wood,0,.28,0,g,.03);soft(.42,.9,.28,M.wood,0,.98,0,g,.02);soft(.54,.5,.36,M.wood,0,1.65,0,g,.04);put(new THREE.ConeGeometry(.36,.2,4),M.dark,0,1.98,0,g).rotation.y=Math.PI/4;const f=cyl(.18,.18,.02,M.paper,0,1.66,-.185,g,26);f.rotation.x=Math.PI/2;for(let k=0;k<12;k++)box(.012,.03,.006,M.black,Math.sin(k*.524)*.15,1.66+Math.cos(k*.524)*.15,-.198,g).rotation.z=-k*.524;box(.012,.12,.006,M.black,0,1.71,-.2,g);box(.08,.012,.006,M.black,.035,1.66,-.2,g);box(.28,.74,.01,M.black,0,.98,-.143,g);const pd=new THREE.Group();pd.name='swing';pd.position.set(0,1.32,-.155);good.add(pd);rod(0,0,0,0,-.5,0,.008,brass,pd);cyl(.065,.065,.02,brass,0,-.52,0,pd,18).rotation.x=Math.PI/2;for(let k=0;k<3;k++)rod(-.08+k*.08,1.2,-.16,-.1+k*.1,.7+k*.1,-.3,.006,brass,bad)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});g.visible=false;AREAS[0].group.add(g);return g}
const dishM=std({color:0xb9bdb8,metalness:.25,roughness:.5,side:THREE.DoubleSide});
for(let i=0;i<5;i++)partM.push(scrapThing(i));
/* they are solid, so both players need them in the same place: this runs whenever the list of parts first arrives */
let partCols=[];const PSIZE=[[1.1,1.7,.9],[.75,.5,1.1],[.95,.6,1.3],[.6,.6,1.6],[.6,.4,2]];
function setParts(list){const key=list.map(q=>q.i+':'+q.s).join();if(key!==setParts.key){setParts.key=key;const w=AREAS[0].walls;for(const c of partCols)w.splice(w.indexOf(c),1);partCols=list.map(q=>{const[x,z,ry]=PARTS[q.i].spots[q.s],d=PSIZE[q.i],a=Math.abs(Math.cos(ry))>.7,c={x0:x-(a?d[0]:d[1])/2,x1:x+(a?d[0]:d[1])/2,z0:z-(a?d[1]:d[0])/2,z1:z+(a?d[1]:d[0])/2,y0:0,h:d[2],noClimb:true};w.push(c);return c});if(area===0)buildGrid()}parts=list}
const stashM=STASH.map(s=>{const g=new THREE.Group();soft(1.15,.2,.44,M.army,0,.1,0,g,.03);box(1.05,.02,.36,M.black,0,.2,0,g);const lid=new THREE.Group();lid.name='lid';lid.position.set(0,.2,.2);soft(1.15,.09,.44,M.army,0,.04,-.2,lid,.03);for(const q of[-.35,.35])box(.08,.1,.46,M.metal,q,.04,-.2,lid);g.add(lid);const h=new THREE.Sprite(haloMat(0xffc27a));h.scale.set(1.5,1.5,1);h.position.y=.4;g.add(h);g.position.set(s.x,0,s.z);g.visible=false;AREAS[0].group.add(g);return g});
const lootM={};function lootModel(id){if(!lootM[id]){const m=cloneGun(MODELS[id]);for(let i=m.children.length;i--;)if(m.children[i].name==='arm'||m.children[i].isSprite)m.remove(m.children[i]);m.scale.setScalar(1.5);m.visible=false;AREAS[0].group.add(m);lootM[id]=m}return lootM[id]}
const stashGun=i=>LOOT[i][stashRoll[i]||0];
/* the finished machine: a ring that lights up inside the frame built in the backyard */
const rig=new THREE.Group();rig.position.set(RIG.x,1.35,RIG.z);AREAS[0].group.add(rig);const rigRing=put(new THREE.TorusGeometry(1.02,.05,8,36),M.rune,0,0,0,rig),rigDisc=put(new THREE.CircleGeometry(1,36),new THREE.MeshBasicMaterial({map:mistTex,color:0x6fd8ff,transparent:true,side:THREE.DoubleSide,toneMapped:false,depthWrite:false}),0,0,0,rig);
const rigBits=[[-1.1,-1.1,.5],[1.05,-1.1,.55],[-1.25,.2,.3],[.2,1.55,0],[1.25,.3,.25]].map((q,i)=>{const m=partModel(i);m.position.set(...q);m.visible=false;rig.add(m);return m});
function choose(n){if(draft||!isHost)return;draft=n;between=n===1?6:3;
  if(n===1){startTrip(2,'truck');P.forEach((p,i)=>p.on&&enlist(i))}else{setParts(PARTS.map((q,i)=>({i,s:Math.random()*q.spots.length|0,got:0})));stashRoll=LOOT.map(l=>Math.random()*l.length|0);msg('You burn the letter. Find five parts and build a way out. Hold '+keyName(cfg.key.score)+' to see what is missing',7000);send({t:'say',m:'You dodged the draft. Find five parts and build a way out'})}}
/* what the army gives you: a rifle or something like it, and one perk */
function enlist(i){const p=P[i];if(p.enlisted)return;p.enlisted=true;const g=['rifle','smg','shotgun'][Math.random()*3|0],free=PERKS.map((_,k)=>k).filter(k=>!(p.perks&1<<k));if(free.length){const k=free[Math.random()*free.length|0];p.perks|=1<<k;p.order.push(k);if(k===0)p.hp=200}if(i===me)takeGun(g);else send({t:'gift',gun:g})}
const partNear=p=>area===0&&draft===2?parts.find(q=>!q.got&&Math.hypot(p.x-PARTS[q.i].spots[q.s][0],p.z-PARTS[q.i].spots[q.s][1])<1.9):null;
const stashNear=p=>area===0&&draft===2?STASH.findIndex((s,i)=>!stashTaken.has(i)&&Math.hypot(p.x-s.x,p.z-s.z)<1.5):-1;
const rigNear=p=>area===0&&draft===2&&Math.hypot(p.x-RIG.x,p.z-RIG.z)<2;
const partsLeft=()=>parts.filter(q=>!q.got).length;
function takePart(pi){const q=partNear(P[pi]);if(!q||P[pi].down)return;q.got=1;gain(P[pi],250);const at_p=PARTS[q.i].spots[q.s];S.scrap(at_p[0],at_p[1]);const t='You got the '+PARTS[q.i].name+'. '+(partsLeft()?partsLeft()+' left':'Take it all to the frame in the backyard');msg(t,4000);send({t:'say',m:t});send({t:'scrap',i:q.i})}
function useRig(pi){const p=P[pi];if(!rigNear(p)||p.down||p.dead||partsLeft())return;if(!rigDone){rigDone=true;S.crash(RIG.x,RIG.z);send({t:'say',m:'The machine hums to life'});msg('The machine hums to life. Step in when you are ready',5000);return}startTrip(2,'teleport')}
/* ---------- ways between the maps. Everyone still standing has to be there ---------- */
const linkNear=p=>AREAS[area].links.findIndex(l=>l.via!=='lift'&&!(l.via==='gate'&&area===1)&&Math.hypot(p.x-l.x,p.z-l.z)<1.9);
function say(pi,t){pi===me?msg(t,3000):send({t:'say',m:t})}
function rideLink(pi){const p=P[pi],l=AREAS[area].links[linkNear(p)];if(!l||trip>0||p.down||p.dead)return;
  if(l.via==='tunnel'&&!tunnelOpen){if(area===0)return say(pi,'It will not move. It is bolted from the other side');if(p.points<1000)return say(pi,'You need 1000 points to clear the tunnel');p.points-=1000;tunnelOpen=true;S.crash(l.x,l.z);say(1-pi,'The tunnel home is open')}
  if(P.some(q=>q.on&&!q.dead&&(q.down||Math.hypot(q.x-l.x,q.z-l.z)>6)))return say(pi,'Everyone has to be here first');
  startTrip(l.to<0?lastWar:l.to,l.via)}
const VIA={truck:['The truck pulls away into the dark','Hours later'],tunnel:['You crawl through the dark, following the draft','Cold air. A way out'],teleport:['Everything turns white, then loud','You land hard'],walk:['You push on',''],gate:['The light folds shut behind you','Somewhere, an organ is playing']};
const TITLES=['Home','The front','The war woods','Hollow Pines Funland'];
function storyTick(dt){
  partM.forEach(m=>m.visible=false);rigBits.forEach(m=>m.visible=false);
  parts.forEach(q=>{const m=partM[q.i],s=PARTS[q.i].spots[q.s];m.visible=draft===2;m.position.set(s[0],0,s[1]);m.rotation.y=s[2];m.getObjectByName('good').visible=!q.got;m.getObjectByName('bad').visible=!!q.got;const w=m.getObjectByName('swing');if(w)w.rotation.z=Math.sin(worldT*3.1)*.16;rigBits[q.i].visible=!!q.got&&rigDone||!!q.got&&my().z>10&&Math.hypot(my().x-RIG.x,my().z-RIG.z)<14});
  for(const k in lootM)lootM[k].visible=false;
  STASH.forEach((s,i)=>{const g=stashM[i],open=stashOpen.has(i),l=g.getObjectByName('lid');g.visible=draft===2;l.rotation.x+=((open?1.9:0)-l.rotation.x)*Math.min(1,dt*6);if(open&&!stashTaken.has(i)&&area===0&&draft===2){const m=lootModel(stashGun(i));s.up=Math.min(1,(s.up||0)+dt*1.4);m.visible=true;m.position.set(s.x,.25+s.up*(2-s.up)*.85+Math.sin(worldT*2.2)*.04,s.z);m.rotation.y=worldT*.9}});
  rigRing.visible=rigDisc.visible=rigDone;if(rigDone){rigDisc.material.opacity=.6+Math.sin(worldT*6)*.15;rigRing.rotation.z=worldT*2;rigDisc.scale.setScalar(1+Math.sin(worldT*9)*.03)}
  $('draft').hidden=!(running&&!draft&&area===0&&!paused);
  if(running&&!draft&&!paused){$('draftnote').textContent=isHost?'':'The host decides for the squad.';if(isHost){const a=!!(keys.use||padHold.use),b=!!(keys.melee||padHold.melee);draftT=a||b?draftT+dt:0;$('drafta').style.width=(a?Math.min(1,draftT/.9)*100:0)+'%';$('draftb').style.width=(b?Math.min(1,draftT/.9)*100:0)+'%';if(draftT>.9){draftT=0;choose(a?1:2)}}
    $('dka').textContent=keyName(cfg.key.use)+' / '+padName(cfg.pad.use);$('dkb').textContent=keyName(cfg.key.melee)+' / '+padName(cfg.pad.melee)}}
let draftT=0;const padHold={use:false,melee:false};
//@include quest.js
