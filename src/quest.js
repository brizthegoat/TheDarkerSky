/* ---------- the easter egg, one map at a time. The woods get you to the front. The front wakes the gate to what comes after ---------- */
/* w: things scrapped in the woods. st: the three stones, 0 not found, 1 lying there, 2 in hand. lan: seconds left on each lantern */
const newQuest=()=>({w:[],built:0,lan:[0,0,0,0],lit:0,bell:0,power:0,boss:0,hp:0,st:[0,0,0],placed:0,wake:0,open:0});
let quest=newQuest();
const LANTERNS=[[-40.6,8.4],[-25.4,-16.6],[29.5,-17.2],[32.6,12.4]],LANTIME=80,STONE_AT=[[31.4,-23.4],[-42.2,8.6],[-7.4,10]],BELL=[-43.6,6.6],GATE=[0,-47.2],KEYSTONES=['Stone of Ash','Stone of Iron','Stone of Hearth'],BENCH=[-51.4,-21.1],WAKETIME=75,GRAVE=[37.6,-21.4];
const WPARTS=[
 {name:'great lens',thing:'telescope',verb:'take the lens out of the telescope',where:'at the ranger station',spots:[[84.8,2.2,.6],[69.4,10.4,-.8]]},
 {name:'brass burner',thing:'cook stove',verb:'pull the burner out of the cook stove',where:'at the farm',spots:[[-78.15,.9,Math.PI/2],[-68.6,10.4,-.6]]},
 {name:'copper coil',thing:'moonshine still',verb:'rip the coil off the moonshine still',where:'at the quarry',spots:[[89.6,-29.8,-.9],[68.8,-23.4,.8]]}];
const lanM=LANTERNS.map(([x,z])=>{const g=new THREE.Group();g.position.set(x,0,z);cyl(.08,.11,1.5,M.dark,0,.75,0,g,8);rod(0,1.5,0,.34,1.62,0,.03,M.black,g);cyl(.13,.13,.26,M.glass,.34,1.38,0,g,10);cyl(.05,.15,.1,M.black,.34,1.56,0,g,10);cyl(.14,.14,.04,M.black,.34,1.23,0,g,10);const f=orb(.06,new THREE.MeshBasicMaterial({color:0x5fd0ff,toneMapped:false}),.34,1.37,0,g,1.5);const h=new THREE.Sprite(haloMat(0x5fd0ff));h.position.set(.34,1.38,0);h.scale.set(2.6,2.6,1);g.add(h);g.userData.f=[f,h];AREAS[2].group.add(g);AREAS[2].walls.push({x0:x-.12,x1:x+.12,z0:z-.12,z1:z+.12,y0:0,h:1.6,noClimb:true});return g});
const keyM=new THREE.MeshStandardMaterial({color:0x51606a,roughness:.5,emissive:0x1b5f86,emissiveIntensity:.8});
function keystone(){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.OctahedronGeometry(.2,0),keyM);a.scale.y=1.35;g.add(a);const h=new THREE.Sprite(haloMat(0x5fd0ff));h.scale.set(1.5,1.5,1);g.add(h);g.visible=false;return g}
const stoneM=STONE_AT.map(([x,z],i)=>{const g=keystone();g.position.set(x,.7,z);AREAS[[2,1,0][i]].group.add(g);return g}),setM=[-1.9,0,1.9].map(x=>{const g=keystone();g.position.set(x,x?1.9:3.05,-50.75);AREAS[1].group.add(g);return g});
/* what the wonder weapon is made of */
function wThing(i){const g=new THREE.Group(),good=new THREE.Group(),bad=new THREE.Group();good.name='good';bad.name='bad';g.add(good,bad);
  if(i===0){for(let k=0;k<3;k++){const a=k*2.1;rod(0,1.15,0,Math.cos(a)*.55,0,Math.sin(a)*.55,.03,M.wood,g)}const t=new THREE.Group();t.position.y=1.3;t.rotation.x=-.45;g.add(t);cyl(.1,.12,1.3,brass,0,0,0,t,18).rotation.x=Math.PI/2;cyl(.05,.05,.3,M.black,0,.02,.75,t,12).rotation.x=Math.PI/2;cyl(.14,.14,.05,brass,0,0,-.66,t,20).rotation.x=Math.PI/2;const l=cyl(.12,.12,.03,new THREE.MeshBasicMaterial({color:0x9fdcff,toneMapped:false}),0,1.6,-.62,good,20);l.rotation.x=Math.PI/2-.45;for(let k=0;k<4;k++)box(.05,.004,.03,M.pane,(sr()-.5)*.5,.01,-.5-sr()*.3,bad)}
  else if(i===1){soft(1,.8,.7,M.black,0,.55,0,g,.05);for(const s of[-1,1])for(const t of[-1,1])box(.07,.18,.07,M.black,s*.42,.09,t*.27,g);box(.4,.34,.03,M.metal,-.18,.55,-.36,g);box(.26,.03,.03,M.chrome,-.18,.66,-.39,g);cyl(.08,.08,1.7,M.black,.3,1.75,.2,g,12);cyl(.19,.19,.05,brass,-.2,.98,0,good,18);for(let k=0;k<8;k++)cyl(.02,.02,.06,M.rune,-.2+Math.cos(k*.785)*.13,1.02,Math.sin(k*.785)*.13,good,8);cyl(.13,.12,.14,M.metal,.22,1.02,-.08,g,14);cyl(.17,.17,.01,M.void,-.2,.957,0,bad,18)}
  else{cyl(.42,.46,.8,brass,-.25,.55,0,g,20);const d=put(new THREE.SphereGeometry(.42,18,8,0,TAU,0,1.57),brass,-.25,.95,0,g);d.scale.y=.7;rod(-.25,1.24,0,.3,1.35,0,.045,brass,g);cyl(.3,.3,.7,M.wood,.55,.35,0,g,16);for(const y of[.12,.58])cyl(.31,.31,.05,M.black,.55,y,0,g,16);for(let k=0;k<6;k++){const t=put(new THREE.TorusGeometry(.17,.024,8,20),brass,.55,.78+k*.085,0,good);t.rotation.x=Math.PI/2}for(let k=0;k<4;k++)cyl(.05,.05,.16,M.glass,-.1+k*.15,.08,-.55,g,10);rod(.3,1.35,0,.5,1.1,.1,.02,brass,bad);const e=orb(.1,M.ember,-.25,.12,-.3,g,.6)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});g.visible=false;bake(g);AREAS[2].group.add(g);return g}
const wM=WPARTS.map((_,i)=>wThing(i));let wCols=[];
function setW(list){const key=list.map(q=>q.s).join();if(key!==setW.key){setW.key=key;const w=AREAS[2].walls;for(const c of wCols)w.splice(w.indexOf(c),1);wCols=list.map(q=>{const[x,z]=WPARTS[q.i].spots[q.s],r=q.i===0?.4:.6,c={x0:x-r,x1:x+r,z0:z-r,z1:z+r,y0:0,h:1.2,noClimb:true};w.push(c);return c});if(area===2)buildGrid()}quest.w=list}
const rollW=()=>setW(WPARTS.map((q,i)=>({i,s:Math.random()*q.spots.length|0,got:0})));
/* the weapon standing on the bench once it is built */
const benchGun=cloneGun(MODELS.lamp);for(let i=benchGun.children.length;i--;)if(benchGun.children[i].name==='arm'||benchGun.children[i].isSprite)benchGun.remove(benchGun.children[i]);benchGun.scale.setScalar(1.35);benchGun.position.set(BENCH[0],1.3,BENCH[1]-.9);benchGun.rotation.y=Math.PI/2;benchGun.visible=false;AREAS[2].group.add(benchGun);
/* floodlights over the lumber yard */
const floodM=FLOODS.map(([x,z])=>{const g=new THREE.Group();g.position.set(x,6.5,z);AREAS[2].group.add(g);const dx=-32-x,dz=-24-z,l=Math.hypot(dx,dz);for(const s of[-.35,.35]){const b=box(.5,.36,.14,M.lamp,s*dz/l,.1,-s*dx/l,g);b.rotation.y=Math.atan2(dx,dz)}const h=new THREE.Sprite(haloMat(0xfff0c8));h.scale.set(7,7,1);g.add(h);const c=new THREE.Mesh(new THREE.ConeGeometry(7,16,24,1,true),new THREE.MeshBasicMaterial({color:0xfff0c8,transparent:true,opacity:.05,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));c.geometry.translate(0,-8,0);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),new THREE.Vector3(dx/l,-.7,dz/l).normalize());g.add(c);g.visible=false;return g});
const floodL=FLOODS.map(([x,z])=>{const l={x:x+(-32-x)*.35,y:5,z:z+(-24-z)*.35,color:new THREE.Color(0xfff0c8),power:0,range:26,flicker:0};AREAS[2].lamps.push(l);return l});
const near=(p,s,r)=>Math.hypot(p.x-s[0],p.z-s[1])<r;
const lanNear=p=>area===2&&!quest.lit?LANTERNS.findIndex(l=>near(p,l,1.7)):-1;
const wNear=p=>area===2?quest.w.find(q=>!q.got&&near(p,WPARTS[q.i].spots[q.s],1.9)):null;
const benchNear=p=>area===2&&near(p,BENCH,1.8);
const ropeNear=p=>area===2&&!quest.bell&&near(p,CHBELL,1.6);
const genNear=p=>area===2&&quest.boss!==2&&near(p,[GEN[0],GEN[1]+.6],2.1)&&!(quest.power&&quest.boss===1);
const stoneNear=p=>STONE_AT.findIndex((s,i)=>area===[2,1,0][i]&&quest.st[i]===1&&near(p,s,1.8));
const hearthNear=p=>area===0&&quest.st[1]===2&&!quest.st[2]&&Math.hypot(p.x+7.4,p.z-10)<1.7;
const gateNear=p=>area===1&&near(p,GATE,4.6);
const stonesHeld=()=>quest.st.filter(s=>s===2).length,wLeft=()=>quest.w.filter(q=>!q.got).length;
const questNear=p=>lanNear(p)>=0||!!wNear(p)||benchNear(p)||ropeNear(p)||genNear(p)||stoneNear(p)>=0||hearthNear(p)||gateNear(p);
function tellAll(t){msg(t,6000);send({t:'say',m:t})}
const both=(k,...a)=>{S[k](...a);send({t:'sfx',k})};
function questPrompt(p){const u='Press '+keyName(cfg.key.use)+' (or '+padName(cfg.pad.use)+') to ';let i;
  if(wNear(p))return u+WPARTS[wNear(p).i].verb;
  if(benchNear(p))return quest.built?(slots.some(s=>s.id==='lamp')?'You already carry the Lamplighter':u+'take the Lamplighter'+(slots.length>=gunCap()?' (replaces your '+W().name+')':'')):wLeft()?'A gunsmith\'s bench. The drawing on it needs: '+quest.w.filter(q=>!q.got).map(q=>WPARTS[q.i].name).join(', '):u+'build the Lamplighter';
  if((i=lanNear(p))>=0)return quest.lan[i]>0?'Burning, '+Math.ceil(quest.lan[i])+' seconds left':u+'light the lantern';
  if(ropeNear(p))return u+'ring the chapel bell';
  if(genNear(p))return quest.lit&&quest.bell?u+(quest.power?'call him out again':'light up the lumber yard'):'The generator is dead cold. '+(quest.lit?'Something in the chapel has to wake first':'Four lanterns and a bell have to wake first');
  if((i=stoneNear(p))>=0)return u+'take the '+KEYSTONES[i];if(hearthNear(p))return u+'search behind the fireplace';
  if(gateNear(p))return quest.open?u+'step through the gate':quest.wake>0?'':quest.placed?u+'wake the gate again':stonesHeld()===3?u+'set the three stones':'Three hollows in the arch. You hold '+stonesHeld()+' of 3 stones';return''}
function useQuest(pi){const p=P[pi];if(p.down||p.dead)return;let i;const wq=wNear(p);
  if(wq){wq.got=1;gain(p,250);both('scrap',p.x,p.z);tellAll('You got the '+WPARTS[wq.i].name+'. '+(wLeft()?wLeft()+' more for the bench in the lumber yard office':'Take it all to the bench in the lumber yard office'));return}
  if(benchNear(p)){if(!quest.built){if(wLeft())return;quest.built=1;both('scrap',p.x,p.z);tellAll('The Lamplighter is finished. Everyone can take one from the bench');return}pi===me?takeGun('lamp'):send({t:'gift',gun:'lamp'});return}
  i=lanNear(p);if(i>=0){if(quest.lan[i]>0)return;quest.lan[i]=LANTIME;const n=quest.lan.filter(t=>t>0).length;both('lighter');if(n===4){quest.lit=1;both('stone',p.x,p.z);tellAll('All four lanterns burn blue, and stay lit'+(quest.bell?'. The generator in the lumber yard is humming':''))}else tellAll(n+' of 4 lanterns lit. They will not burn for long');return}
  if(ropeNear(p)){quest.bell=1;both('bell',p.x,p.z);toSpawn+=8;tellAll('The bell rolls over the woods. The dead heard it too'+(quest.lit?'. The generator in the lumber yard is humming':''));return}
  if(genNear(p)){if(!quest.lit||!quest.bell)return;const first=!quest.power;quest.power=1;quest.boss=1;both('zap');tellAll(first?'Light floods the lumber yard. Across the woods, a grave splits open':'The lights flare. He is coming back up');setTimeout(()=>{if(quest.boss===1&&area===2)callKeeper()},5000);return}
  i=stoneNear(p);if(i>=0){quest.st[i]=2;both('stone',p.x,p.z);tellAll('You have the '+KEYSTONES[i]+'. '+stonesHeld()+' of 3');return}
  if(hearthNear(p)){quest.st[2]=1;S.rocks(-8,10);tellAll('Something behind the fire comes loose');return}
  if(gateNear(p)&&quest.open){if(trip>0)return;if(P.some(q=>q.on&&!q.dead&&(q.down||!gateNear(q))))return say(pi,'Everyone has to be here first');startTrip(3,'gate');return}
  if(gateNear(p)&&!quest.open&&quest.wake<=0){if(!quest.placed){if(stonesHeld()<3)return;quest.placed=1}quest.wake=.01;toSpawn+=26;both('stone',0,-50);tellAll('The gate is waking. Hold the dig until it opens')}}
function callKeeper(){const z=addZombie(nextId++,KEEPER);z.x=z.tx=GRAVE[0];z.z=z.tz=GRAVE[1];z.rise=2.4;z.max=z.hp=(7000+round*800)*DIFF[diff].hp*(P.filter(p=>p.on).length>1?1.5:1);z.speed=1.9*DIFF[diff].speed;spray(new THREE.Vector3(z.x,.2,z.z),dirt,40,4);S.roar(z.x,z.z,3);send({t:'roar',x:z.x,z:z.z,k:3})}
function keeperDead(z){quest.boss=2;quest.hp=0;quest.st[0]=1;tellAll('The Gatekeeper falls, and the black roots at the front wither. Take the stone he guarded');both('stone',GRAVE[0],GRAVE[1]);openDoor(DOORS.findIndex(d=>d.quest));for(const p of P)if(p.on){gain(p,3000);const free=PERKS.map((_,i)=>i).filter(i=>!(p.perks&1<<i));if(free.length){const k=free[Math.random()*free.length|0];p.perks|=1<<k;p.order.push(k)}}dropLeft++;flow(P.filter(p=>p.on));addDrop(35.6,-20.4,'ammo')}
/* host, every tick */
function questTick(dt){if(!quest.w.length)rollW();
  if(!quest.lit)for(let i=0;i<4;i++)if(quest.lan[i]>0){quest.lan[i]-=dt;if(quest.lan[i]<=0){quest.lan[i]=0;tellAll('A lantern has gone out')}}
  if(quest.boss===1){const k=[...Z.values()].find(z=>z.kind===KEEPER);if(k){quest.hp=Math.max(0,k.hp/k.max);questTick.seen=true}else if(questTick.seen){questTick.seen=false;keeperDead()}}else questTick.seen=false;
  if(quest.wake>0&&!quest.open){const near_=P.some(p=>p.on&&!p.down&&!p.dead&&near(p,GATE,24));if(near_)quest.wake+=dt;if(toSpawn<4)toSpawn+=6;if(quest.wake>=WAKETIME){quest.open=1;quest.wake=0;toSpawn=Math.min(toSpawn,6);both('zap');tellAll('The gate stands open. You can hear an organ playing on the other side');for(const p of P)if(p.on)gain(p,5000);flow(P.filter(p=>p.on));dropLeft++;addDrop(0,-43,'ammo')}}
  /* fog banks */haze.next-=dt;haze.on-=dt;if(haze.next<=0){haze.next=rnd(100,210);haze.on=rnd(35,60)}}
/* leaving or wiping in the middle sends things back a step, never further */
function questReset(){if(fun.s===1){fun.s=0;fun.w=0}if(quest.boss===1){quest.boss=0;quest.hp=0;questTick.seen=false}if(!quest.open)quest.wake=0}
function questBlast(at,r){if(area===1&&!quest.st[1]&&Math.hypot(at.x-BELL[0],at.z-BELL[1])<r){quest.st[1]=1;both('bell',BELL[0],BELL[1]);tellAll('The bell cracks open. There was something inside it')}}
function questDraw(){lanM.forEach((g,i)=>{const on=quest.lan[i]>0||quest.lit>0,k=quest.lit?1:quest.lan[i]/LANTIME;g.userData.f[0].visible=g.userData.f[1].visible=on;if(on){const s=2.6*(.45+k*.55)*(1+Math.sin(worldT*9+i)*.05);g.userData.f[1].scale.set(s,s,1)}});
  wM.forEach(m=>m.visible=false);quest.w.forEach(q=>{const m=wM[q.i],s=WPARTS[q.i].spots[q.s];m.visible=true;m.position.set(s[0],0,s[1]);m.rotation.y=s[2];m.getObjectByName('good').visible=!q.got;m.getObjectByName('bad').visible=!!q.got});benchGun.visible=!!quest.built;
  floodM.forEach((g,i)=>{const flick=quest.boss===1&&Math.sin(worldT*23+i*2)*Math.sin(worldT*7.1+i)>.55;g.visible=!!quest.power&&!flick;floodL[i].power=quest.power&&!flick?2.6:0});
  stoneM.forEach((g,i)=>{g.visible=quest.st[i]===1;g.rotation.y=worldT;g.position.y=.75+Math.sin(worldT*1.8)*.07});setM.forEach((g,i)=>{g.visible=!!quest.placed;g.rotation.y=worldT*(i-1||.6)*(quest.wake>0?4:1)});
  const boss=quest.boss===1&&quest.hp>0&&area===2,show=area===3&&fun.s===1,wake=quest.wake>0&&area===1;$('boss').hidden=mapOpen||!(boss||wake||show);$('bossname').textContent=boss?'The Gatekeeper':show?(fun.w>3?'Mister Grin, the ringmaster':'The show: act '+fun.w+' of 3'):'The gate is waking';$('bosshp').style.width=(boss?quest.hp:show?fun.h:quest.wake/WAKETIME)*100+'%';$('bosshp').style.background=boss||show?'#a02a1c':'#3f9fc4'}
/* ---------- what to do now ---------- */
function goalText(p){if(!draft)return'';
  if(area===0){if(quest.st[2]===1)return'Pick up the stone by the fireplace';if(hearthNear(p)||quest.st[1]===2&&!quest.st[2])return'Search behind the fireplace in your living room';
    if(draft===2&&!goalText.away){if(!rigDone)return partsLeft()?'Find the parts for the machine: '+(5-partsLeft())+' of 5':'Put the machine together in the backyard';return'Step into the machine in the backyard'}
    return tunnelOpen?'Take the storm cellar beside your house back to the war':'Survive'}
  if(area===2){if(quest.boss===1)return'Kill the Gatekeeper in the graveyard. The Lamplighter burns through his armor';if(quest.st[0]===1)return'Take the stone in the graveyard';if(quest.boss===2)return'The roots are gone. Go north to the front';
    const a=[];if(!quest.built)a.push(wLeft()?'Find what the gunsmith\'s bench needs: '+(3-wLeft())+' of 3':'Build the Lamplighter in the lumber yard office');if(!quest.lit)a.push('light four lanterns: '+quest.lan.filter(t=>t>0).length+' of 4');if(!quest.bell)a.push('ring the chapel bell');
    const t=a.length?a[0]:'Start the generator in the lumber yard';return t[0].toUpperCase()+t.slice(1)}
  if(area===3)return funGoal();if(quest.open)return'Step through the gate at the dig';if(quest.wake>0)return'Stay near the gate until it opens';if(!quest.st[1])return'Blow open the fallen bell in the chapel with a grenade';if(quest.st[1]===1)return'Pick up the stone by the chapel bell';if(quest.st[0]<2)return'Go back to the woods graveyard for the Stone of Ash';if(quest.st[2]<2)return'Take the tunnel in camp home and search the fireplace';
  return'Set the three stones in the gate at the dig'}
/* ---------- the guide in the menu ---------- */
function guideSteps(){const got=parts.filter(q=>q.got).length,d=draft,front=area===1||lastWar===1;return[
 ['HOME','',0],
 ['Choose: accept or dodge the draft','A letter opens when the game starts. Accept: you ride straight to the war woods with a free gun and one perk. Dodge: you stay home and build your own way, with three hidden gun cases on the side.',d>0],
 ['Dodge route: scrap five things for parts','Hold the score key to see what is missing. Each part is in one of three places, picked at random every game. '+PARTS.map(q=>'The '+q.name+' comes from a '+q.thing+' '+q.where+'.').join(' '),d===1||got===5||goalText.away,d===2&&!goalText.away?got+' of 5':''],
 ['Dodge route: build the machine','Go to the metal frame in your backyard. Press use once to put it together, then again to step in. Everyone travels together.',d===1||rigDone||goalText.away],
 ['THE WAR WOODS','',0],
 ['Build the Lamplighter','Three things to scrap, each in one of two places. '+WPARTS.map(q=>'The '+q.name+' comes from a '+q.thing+' '+q.where+'.').join(' ')+' Then use the bench in the lumber yard office. Every player can take one.',!!quest.built,quest.w.length&&!quest.built?3-wLeft()+' of 3':''],
 ['Light the four lanterns','Old lantern posts stand by the cabins, the lumber yard, the graveyard and the plane wreck. All four have to burn at the same time and each lasts '+LANTIME+' seconds, so open the fallen tree barricades first and split up.',!!quest.lit],
 ['Ring the chapel bell','The woods chapel is in the far west. Buy the doors and pull the rope by the entrance. It brings a crowd.',!!quest.bell],
 ['Light up the lumber yard','With the lanterns lit and the bell rung, the big green generator next to the mill will start. The floodlights wake him up.',!!quest.power],
 ['Kill the Gatekeeper','He climbs out in the graveyard. Normal guns barely scratch his armor. Use the Lamplighter, aim for the head and keep moving. If the whole team goes down, start the generator again. When he dies the black roots in the north open and he leaves the Stone of Ash.',quest.boss===2&&quest.st[0]===2],
 ['THE FRONT','',0],
 ['Break the bell','Go through the west trench to the ruined chapel. The bell lies in the corner by the side door. Throw a grenade at it and pick up the Stone of Iron.',quest.st[1]===2],
 ['Side job: Station Nine','Take the lift in the command bunker (far west) or the hospital bunker (far east). Three fuses lie in the halls below. Put them in the panel in the engine room for 2000 points, a Storm coil from the armory vault and a trap in the great hall.',!!deep.p,deep.p?'':fusesGot()+' of 3'],
 ['Go home for the last stone','Clear the tunnel for 1000 points, in the camp at the front or under the graveyard crypt. Search the fireplace in your living room, then pick up the Stone of Hearth. The storm cellar beside the house takes you back.',quest.st[2]===2],
 ['Wake the gate','Fight through no man\'s land to the dig, north of it. Set the stones, then hold out near the gate for '+WAKETIME+' seconds. It only moves while somebody stands close.',!!quest.open],
 ['HOLLOW PINES FUNLAND','',0],
 ['Collect the seven tickets','Ride the carousel, the ferris wheel and the Screamer: each ride stops once with a ticket in reach. One is deep in the haunted house, one in the big top, one behind the lucky wheel. Shoot every duck at the duck shoot for the last.',fun.t.every(Boolean),fun.t.filter(Boolean).length+' of 7'],
 ['Trade them in','The prize booth at the north end gives the whole team a random perk for every two tickets.',fun.n>=3],
 ['See the show','With all seven tickets found, step up to the drum in the ring of the big top. Three acts of clowns, then Mister Grin himself. He throws exploding pies, so keep moving. Beat him for the Jester cannon.',fun.s===2],
 ['TO BE CONTINUED','Something is climbing around in the trees behind the park. The next map is not built yet.',0]]}
function showGuide(on){$('guide').hidden=!on;$('main').hidden=on;if(!on)return;const l=$('guidelist');l.textContent='';let next=true,n=0;guideSteps().forEach(([t,d,ok,c])=>{if(ok===0){const h=document.createElement('p');h.style.cssText='color:#d9482b;font-weight:700;margin:14px 0 2px';h.textContent=t;l.appendChild(h);if(d){const p=document.createElement('p');p.textContent=d;l.appendChild(p)}return}
  n++;const b=document.createElement('details'),s=document.createElement('summary'),now=running&&!ok&&next;if(now){next=false;b.open=true}s.textContent=(running&&ok?'\u2713 ':'')+n+'. '+t+(c?' ('+c+')':'')+(now?'  \u2190 you are here':'');if(running&&ok)s.style.color='#7fae6a';b.appendChild(s);const p=document.createElement('p');p.textContent=d;b.appendChild(p);l.appendChild(b)})}
$('guidebtn').onclick=()=>showGuide(true);$('guidedone').onclick=()=>showGuide(false);$('guidebtn2').onclick=()=>{showSettings(false);showGuide(true)};
try{$('pname').value=localStorage.getItem('dn-name')||''}catch(e){}
addEventListener('keydown',e=>{if(e.target===$('pname'))e.stopImmediatePropagation()},true);
/* ---------- hold tab: the score screen ---------- */
const ICONS={};function partIcon(k){if(ICONS[k])return ICONS[k];const c=document.createElement('canvas');c.width=c.height=72;const g=c.getContext('2d');g.lineWidth=4;g.lineCap='round';const R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},O=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
  if(k===0){R(12,24,48,34,'#2b2f35');R(12,32,48,8,'#b3372b');R(19,16,9,8,'#b3372b');R(44,16,9,8,'#9aa3ab')}else if(k===1){R(12,14,48,46,'#7a5230');R(18,20,36,10,'#f0c878');for(let i=0;i<4;i++)R(20+i*9,36,4,18,'#3a2616')}else if(k===2){g.strokeStyle='#d18a3c';for(let i=0;i<5;i++){g.beginPath();g.ellipse(36,20+i*8,22,8,0,0,TAU);g.stroke()}}
  else if(k===3){g.fillStyle='#c4cac8';g.beginPath();g.arc(32,30,22,.6,.6+Math.PI);g.fill();g.strokeStyle='#8d9694';g.beginPath();g.moveTo(32,30);g.lineTo(50,14);g.stroke();O(51,13,5,'#e0e4e2');R(29,44,7,18,'#8d9694')}else if(k===4){for(const[x,y,r]of[[28,40,17],[50,24,11]]){O(x,y,r,'#c99a45');for(let i=0;i<10;i++)O(x+Math.cos(i*.628)*r,y+Math.sin(i*.628)*r,3.4,'#c99a45');O(x,y,r*.35,'#2a2012')}}
  else if(k===8){O(36,36,25,'#c99a45');O(36,36,19,'#9fdcff');g.strokeStyle='#fff';g.beginPath();g.arc(36,36,12,3.4,4.6);g.stroke()}else if(k===9){R(12,38,48,16,'#c99a45');for(let i=0;i<5;i++){g.fillStyle='#5fd0ff';g.beginPath();g.moveTo(14+i*10,38);g.quadraticCurveTo(19+i*10,10,24+i*10,38);g.fill()}}else if(k===10){g.strokeStyle='#d18a3c';g.lineWidth=6;for(let i=0;i<4;i++){g.beginPath();g.ellipse(36,18+i*12,20,7,-.2,0,TAU);g.stroke()}}
  else{g.fillStyle=['#7fa3b0','#a07f6a','#d08a4a'][k-5];g.beginPath();g.moveTo(36,6);g.lineTo(56,34);g.lineTo(36,66);g.lineTo(16,34);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(36,6);g.lineTo(36,66);g.lineTo(16,34);g.fill()}return ICONS[k]=c.toDataURL()}
const el=(t,x,p,c)=>{const n=document.createElement(t);if(x!==undefined&&x!==null)n.textContent=x;if(c)n.className=c;p.appendChild(n);return n};
function drawBoard(b){b.textContent='';const t=el('table',null,b),h=el('tr',null,t);for(const x of['Player','Kills','Headshots','Headshot %','Downs','Revives','Points'])el('th',x,h);P.forEach((p,i)=>{if(!p.on)return;const r=el('tr',null,t);if(i===me)r.className='me';for(const x of[p.name||(i?'Friend':'Host'),p.kills|0,p.heads|0,p.kills?Math.round(p.heads/p.kills*100)+'%':'0%',p.downs|0,p.revs|0,p.points])el('td',x,r)})}
function boardTick(){const on=running&&!paused&&!!(keys.score||padHold.score);$('board').hidden=!on;if(!on){boardTickS.t=0;return}if(performance.now()<boardTickS.t)return;boardTickS.t=performance.now()+300;drawBoard($('boardtable'));$('boardgoal').textContent=goalText(my())||'Survive';$('boardinfo').textContent=TITLES[area]+', round '+Math.max(1,round)+', '+diff+' difficulty';
  const row=$('boardparts');row.textContent='';const add=(k,name,ok)=>{const d=el('div',null,row,ok?'part':'part no'),m=el('img',null,d);m.src=partIcon(k);m.alt='';el('span',name+(ok?'':' (missing)'),d)};if(draft===2&&!rigDone)PARTS.forEach((q,i)=>add(i,q.name,parts.some(w=>w.i===i&&w.got)));if(area===2||quest.built||quest.w.some(q=>q.got))WPARTS.forEach((q,i)=>add(8+i,q.name,quest.w.some(w=>w.i===i&&w.got)));KEYSTONES.forEach((n,i)=>add(5+i,n,quest.st[i]===2))}
const boardTickS={t:0};
