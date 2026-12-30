/* ---------- the draft: 0 not decided, 1 accepted, 2 dodged ---------- */
let draft=0,tunnelOpen=false,lastWar=2,tripVia='truck',cameFrom=0,rigDone=false;
const PARTS=[
 {name:'car battery',spots:[[-13.4,-9.5],[21.4,.2],[9.1,-38.9]]},
 {name:'broken radio',spots:[[-26.2,-44.1],[22.3,-44.1],[47.8,-44.1]]},
 {name:'coil of copper wire',spots:[[-20.6,28],[18.4,39.2],[10.9,14.4]]},
 {name:'satellite dish',spots:[[52,-7.5],[-43.5,-12],[-57,-21.2]]},
 {name:'alarm clock',spots:[[-57.2,3.5],[31.2,4.5],[57.2,3.5]]}];
const STASH=[{id:'shotgun',x:-12,z:-38.4},{id:'ballista',x:17.6,z:39},{id:'lmg',x:61.5,z:-6}];
let parts=[];const partM=[],stashGot=new Set();
function partModel(i){const g=new THREE.Group();if(i===0){soft(.4,.28,.24,M.black,0,.14,0,g,.03);for(const s of[-1,1])cyl(.025,.025,.06,s>0?M.red:M.metal,s*.13,.31,0,g,10);box(.41,.06,.25,M.red,0,.2,0,g)}
  else if(i===1){soft(.5,.3,.18,M.wood,0,.15,0,g,.04);const d=cyl(.09,.09,.02,M.black,-.12,.16,-.095,g,18);d.rotation.x=Math.PI/2;box(.16,.05,.01,M.lamp,.12,.2,-.095,g);rod(.2,.3,0,.36,.72,0,.007,M.chrome,g)}
  else if(i===2){for(let k=0;k<5;k++){const t=put(new THREE.TorusGeometry(.17+k%2*.012,.02,8,22),brass,0,.03+k*.035,0,g);t.rotation.x=Math.PI/2}}
  else if(i===3){const d=put(new THREE.SphereGeometry(.42,22,10,0,TAU,0,.95),M.white2,0,.12,0,g);d.material=M.metal;d.rotation.x=Math.PI-.5;d.position.y=.5;rod(0,.35,0,.05,.62,-.3,.012,M.black,g);cyl(.04,.12,.14,M.black,0,.07,0,g,12)}
  else{cyl(.13,.13,.08,M.teal,0,.16,0,g,20).rotation.x=Math.PI/2;cyl(.115,.115,.085,M.white2,0,.16,0,g,20).rotation.x=Math.PI/2;for(const s of[-1,1]){orb(.045,brass,s*.08,.3,0,g);rod(s*.06,.05,0,s*.09,0,0,.012,M.metal,g)}box(.01,.08,.005,M.black,0,.19,-.046,g);box(.06,.01,.005,M.black,.03,.16,-.046,g)}
  const h=new THREE.Sprite(haloMat(0x8fe0ff));h.scale.set(1.3,1.3,1);h.position.y=.3;g.add(h);g.visible=false;AREAS[0].group.add(g);return g}
for(let i=0;i<5;i++)partM.push(partModel(i));
const stashM=STASH.map(s=>{const g=new THREE.Group();soft(1.1,.26,.4,M.army,0,.13,0,g,.03);box(1.12,.04,.42,M.metal,0,.2,0,g);const h=new THREE.Sprite(haloMat(0xffc27a));h.scale.set(1.5,1.5,1);h.position.y=.4;g.add(h);g.position.set(s.x,0,s.z);g.visible=false;AREAS[0].group.add(g);return g});
/* the finished machine: a ring that lights up inside the frame built in the backyard */
const rig=new THREE.Group();rig.position.set(RIG.x,1.35,RIG.z);AREAS[0].group.add(rig);const rigRing=put(new THREE.TorusGeometry(1.02,.05,8,36),M.rune,0,0,0,rig),rigDisc=put(new THREE.CircleGeometry(1,36),new THREE.MeshBasicMaterial({map:mistTex,color:0x6fd8ff,transparent:true,side:THREE.DoubleSide,toneMapped:false,depthWrite:false}),0,0,0,rig);
const rigBits=[[-1.1,-1.1,.5],[1.05,-1.1,.55],[-1.25,.2,.3],[.2,1.55,0],[1.25,.3,.25]].map((q,i)=>{const m=partModel(i);AREAS[0].group.remove(m);m.children[m.children.length-1].visible=false;m.position.set(...q);m.visible=false;rig.add(m);return m});
function choose(n){if(draft||!isHost)return;draft=n;between=n===1?6:3;
  if(n===1){startTrip(2,'truck');P.forEach((p,i)=>p.on&&enlist(i))}else{parts=PARTS.map((q,i)=>({i,s:Math.random()*q.spots.length|0,got:0}));msg('You burn the letter. Find five parts and build a way out',6000);send({t:'say',m:'You dodged the draft. Find five parts and build a way out'})}}
/* what the army gives you: a rifle or something like it, and one perk */
function enlist(i){const p=P[i];if(p.enlisted)return;p.enlisted=true;const g=['rifle','smg','shotgun'][Math.random()*3|0],free=[0,1,2,3,4].filter(k=>!(p.perks&1<<k));if(free.length){const k=free[Math.random()*free.length|0];p.perks|=1<<k;p.order.push(k);if(k===0)p.hp=200}if(i===me)takeGun(g);else send({t:'gift',gun:g})}
const partNear=p=>area===0&&draft===2?parts.find(q=>!q.got&&Math.hypot(p.x-PARTS[q.i].spots[q.s][0],p.z-PARTS[q.i].spots[q.s][1])<1.5):null;
const stashNear=p=>area===0&&draft===2?STASH.findIndex((s,i)=>!stashGot.has(i)&&Math.hypot(p.x-s.x,p.z-s.z)<1.5):-1;
const rigNear=p=>area===0&&draft===2&&Math.hypot(p.x-RIG.x,p.z-RIG.z)<2;
const partsLeft=()=>parts.filter(q=>!q.got).length;
function takePart(pi){const q=partNear(P[pi]);if(!q||P[pi].down)return;q.got=1;gain(P[pi],250);const t='Found the '+PARTS[q.i].name+'. '+(partsLeft()?partsLeft()+' left':'Take it all to the frame in the backyard');msg(t,4000);send({t:'say',m:t});S.pay()}
function useRig(pi){const p=P[pi];if(!rigNear(p)||p.down||p.dead||partsLeft())return;if(!rigDone){rigDone=true;S.crash(RIG.x,RIG.z);send({t:'say',m:'The machine hums to life'});msg('The machine hums to life. Step in when you are ready',5000);return}startTrip(2,'teleport')}
/* ---------- ways between the maps. Everyone still standing has to be there ---------- */
const linkNear=p=>AREAS[area].links.findIndex(l=>Math.hypot(p.x-l.x,p.z-l.z)<1.9);
function say(pi,t){pi===me?msg(t,3000):send({t:'say',m:t})}
function rideLink(pi){const p=P[pi],l=AREAS[area].links[linkNear(p)];if(!l||trip>0||p.down||p.dead)return;
  if(l.via==='tunnel'&&!tunnelOpen){if(area===0)return say(pi,'It will not move. It is bolted from the other side');if(p.points<1000)return say(pi,'You need 1000 points to clear the tunnel');p.points-=1000;tunnelOpen=true;S.crash(l.x,l.z);say(1-pi,'The tunnel home is open')}
  if(P.some(q=>q.on&&!q.dead&&(q.down||Math.hypot(q.x-l.x,q.z-l.z)>6)))return say(pi,'Everyone has to be here first');
  startTrip(l.to<0?lastWar:l.to,l.via)}
const VIA={truck:['The truck pulls away into the dark','Hours later'],tunnel:['You crawl through the dark, following the draft','Cold air. A way out'],teleport:['Everything turns white, then loud','You land hard'],walk:['You push on','']};
const TITLES=['Home','The front','The war woods'];
function storyTick(dt){
  parts.forEach(q=>{const m=partM[q.i],s=PARTS[q.i].spots[q.s];m.visible=!q.got&&draft===2;m.position.set(s[0],.35+Math.sin(worldT*2+q.i)*.05,s[1]);m.rotation.y=worldT*.8;rigBits[q.i].visible=!!q.got});if(!parts.length)partM.forEach(m=>m.visible=false);
  STASH.forEach((s,i)=>stashM[i].visible=draft===2&&!stashGot.has(i));rigRing.visible=rigDisc.visible=rigDone;if(rigDone){rigDisc.material.opacity=.6+Math.sin(worldT*6)*.15;rigRing.rotation.z=worldT*2;rigDisc.scale.setScalar(1+Math.sin(worldT*9)*.03)}
  $('draft').hidden=!(running&&!draft&&area===0&&!paused);
  if(running&&!draft&&!paused){$('draftnote').textContent=isHost?'':'The host decides for the squad.';if(isHost){const a=!!(keys.use||padHold.use),b=!!(keys.melee||padHold.melee);draftT=a||b?draftT+dt:0;$('drafta').style.width=(a?Math.min(1,draftT/.9)*100:0)+'%';$('draftb').style.width=(b?Math.min(1,draftT/.9)*100:0)+'%';if(draftT>.9){draftT=0;choose(a?1:2)}}
    $('dka').textContent=keyName(cfg.key.use)+' / '+padName(cfg.pad.use);$('dkb').textContent=keyName(cfg.key.melee)+' / '+padName(cfg.pad.melee)}}
let draftT=0;const padHold={use:false,melee:false};
function goalText(p){if(!draft)return'';if(area===0){if(draft===2){if(!rigDone)return partsLeft()?'Find the parts: '+parts.filter(q=>!q.got).map(q=>PARTS[q.i].name).join(', '):'Build the machine in the backyard';return tunnelOpen?'':'Step into the machine in the backyard'}return tunnelOpen?'The storm cellar leads back to the war':''}
  return area===2?'Fight through the woods to the front':'Fight through the trenches and reach the dig'}
