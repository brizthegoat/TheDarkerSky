/* ---------- the easter egg: three keystones, one gate ---------- */
/* stones: 0 woods, 1 front, 2 home. each is 0 not found, 1 lying there, 2 in hand. lan: seconds left on each lantern */
let quest={lan:[0,0,0,0],st:[0,0,0],placed:0,boss:0,hp:0,done:0},ending=0;
const newQuest=()=>({lan:[0,0,0,0],st:[0,0,0],placed:0,boss:0,hp:0,done:0});
const LANTERNS=[[-40.6,8.4],[-25.4,-16.6],[29.5,-17.2],[32.6,12.4]],LANTIME=75,STONE_AT=[[31.4,-23.4],[-42.2,8.6],[-7.4,10]],BELL=[-43.6,6.6],GATE=[0,-47.2],KEYSTONES=['Stone of Ash','Stone of Iron','Stone of Hearth'];
const lanM=LANTERNS.map(([x,z])=>{const g=new THREE.Group();g.position.set(x,0,z);cyl(.08,.11,1.5,M.dark,0,.75,0,g,8);rod(0,1.5,0,.34,1.62,0,.03,M.black,g);cyl(.13,.13,.26,M.glass,.34,1.38,0,g,10);cyl(.05,.15,.1,M.black,.34,1.56,0,g,10);cyl(.14,.14,.04,M.black,.34,1.23,0,g,10);const f=orb(.06,new THREE.MeshBasicMaterial({color:0x5fd0ff,toneMapped:false}),.34,1.37,0,g,1.5);const h=new THREE.Sprite(haloMat(0x5fd0ff));h.position.set(.34,1.38,0);h.scale.set(2.6,2.6,1);g.add(h);g.userData.f=[f,h];AREAS[2].group.add(g);AREAS[2].walls.push({x0:x-.12,x1:x+.12,z0:z-.12,z1:z+.12,y0:0,h:1.6,noClimb:true});return g});
const keyM=new THREE.MeshStandardMaterial({color:0x51606a,roughness:.5,emissive:0x1b5f86,emissiveIntensity:.8});
function keystone(){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.OctahedronGeometry(.2,0),keyM);a.scale.y=1.35;g.add(a);const h=new THREE.Sprite(haloMat(0x5fd0ff));h.scale.set(1.5,1.5,1);g.add(h);g.visible=false;return g}
const stoneM=STONE_AT.map(([x,z],i)=>{const g=keystone();g.position.set(x,.7,z);AREAS[[2,1,0][i]].group.add(g);return g}),setM=[-1.9,0,1.9].map(x=>{const g=keystone();g.position.set(x,x?1.9:3.05,-50.75);AREAS[1].group.add(g);return g});
const lanNear=p=>area===2&&!quest.st[0]?LANTERNS.findIndex(l=>Math.hypot(p.x-l[0],p.z-l[1])<1.7):-1;
const stoneNear=p=>STONE_AT.findIndex((s,i)=>area===[2,1,0][i]&&quest.st[i]===1&&Math.hypot(p.x-s[0],p.z-s[1])<1.7);
const hearthNear=p=>area===0&&quest.st[0]===2&&quest.st[1]===2&&!quest.st[2]&&Math.hypot(p.x+7.4,p.z-10)<1.7;
const gateNear=p=>area===1&&Math.hypot(p.x-GATE[0],p.z-GATE[1])<4.6;
const stonesHeld=()=>quest.st.filter(s=>s===2).length;
function tellAll(t){msg(t,6000);send({t:'say',m:t})}
function useQuest(pi){const p=P[pi];if(p.down||p.dead)return;let i=lanNear(p);
  if(i>=0){if(quest.lan[i]>0)return;quest.lan[i]=LANTIME;const n=quest.lan.filter(t=>t>0).length;S.lighter();send({t:'sfx',k:'lighter'});if(n===4){quest.st[0]=1;tellAll('All four lanterns burn. Stone grinds open by the crypt');S.stone(STONE_AT[0][0],STONE_AT[0][1]);send({t:'sfx',k:'stone'})}else tellAll(n+' of 4 lanterns lit. They will not burn for long');return}
  i=stoneNear(p);if(i>=0){quest.st[i]=2;S.stone(p.x,p.z);send({t:'sfx',k:'stone'});tellAll('You have the '+KEYSTONES[i]+'. '+(stonesHeld()<3?stonesHeld()+' of 3':'Take all three to the gate at the dig'));return}
  if(hearthNear(p)){quest.st[2]=1;S.rocks(-8,10);tellAll('Something behind the fire comes loose');return}
  if(gateNear(p)){if(!quest.placed){if(stonesHeld()<3)return say(pi,'Three hollows in the arch. You hold '+stonesHeld()+' of 3 stones');quest.placed=1}
    if(quest.boss===0){quest.boss=1;tellAll('The gate wakes. Its keeper is coming');S.stone(0,-50);send({t:'sfx',k:'stone'});setTimeout(()=>{if(quest.boss===1&&area===1)callKeeper()},3500)}
    else if(quest.boss===2&&!quest.done){if(P.some(q=>q.on&&!q.dead&&(q.down||Math.hypot(q.x-GATE[0],q.z-GATE[1])>8)))return say(pi,'Everyone has to be here first');ending=1;quest.done=1;for(const id of[...Z.keys()])dropZombie(id);S.zap()}}}
function callKeeper(){const z=addZombie(nextId++,KEEPER);z.x=z.tx=0;z.z=z.tz=-46.4;z.rise=2.2;z.max=z.hp=(5200+round*650)*DIFF[diff].hp*(P.filter(p=>p.on).length>1?1.6:1);z.speed=1.9*DIFF[diff].speed;spray(new THREE.Vector3(0,.2,-46.4),dirt,40,4);S.roar(0,-46,3);send({t:'roar',x:0,z:-46,k:3})}
function keeperDead(){quest.boss=2;quest.hp=0;tellAll('The Gatekeeper is dead. The gate stands open');S.stone(0,-50);send({t:'sfx',k:'stone'});for(const p of P)if(p.on){gain(p,5000);for(let i=0;i<5;i++)if(!(p.perks&1<<i)){p.perks|=1<<i;p.order.push(i)}}dropLeft++;flow(P.filter(p=>p.on));addDrop(0,-43,'ammo')}
/* host, every tick */
function questTick(dt){for(let i=0;i<4;i++)if(quest.lan[i]>0&&!quest.st[0]){quest.lan[i]-=dt;if(quest.lan[i]<=0){quest.lan[i]=0;tellAll('A lantern has gone out')}}
  if(quest.boss===1){const k=[...Z.values()].find(z=>z.kind===KEEPER);if(k){quest.hp=Math.max(0,k.hp/k.max);questTick.seen=true}else if(questTick.seen){questTick.seen=false;keeperDead()}}else questTick.seen=false}
/* leaving or wiping during the fight sends him back under */
function questReset(){if(quest.boss===1){quest.boss=0;quest.hp=0;questTick.seen=false}}
function questBlast(at,r){if(area===1&&!quest.st[1]&&Math.hypot(at.x-BELL[0],at.z-BELL[1])<r){quest.st[1]=1;S.bell(BELL[0],BELL[1]);send({t:'sfx',k:'bell'});tellAll('The bell cracks open. There was something inside it')}}
function questDraw(){lanM.forEach((g,i)=>{const on=quest.lan[i]>0||quest.st[0]>0,k=quest.st[0]?1:quest.lan[i]/LANTIME;g.userData.f[0].visible=g.userData.f[1].visible=on;if(on){const s=2.6*(.45+k*.55)*(1+Math.sin(worldT*9+i)*.05);g.userData.f[1].scale.set(s,s,1)}});
  stoneM.forEach((g,i)=>{g.visible=quest.st[i]===1;g.rotation.y=worldT;g.position.y=.75+Math.sin(worldT*1.8)*.07});setM.forEach((g,i)=>{g.visible=!!quest.placed;g.rotation.y=worldT*(i-1||.6)});
  $('boss').hidden=!(quest.boss===1&&quest.hp>0&&area===1);$('bosshp').style.width=quest.hp*100+'%';$('ending').hidden=!ending;if(ending&&!questDraw.shown){questDraw.shown=true;drawBoard($('endboard'))}if(!ending)questDraw.shown=false;$('endnote').textContent=isHost?'Hold '+keyName(cfg.key.use)+' to stay and keep fighting':'The host can keep the game going';
  if(ending&&isHost){draftT=keys.use||padHold.use?draftT+1/60:0;if(draftT>1.2){draftT=0;ending=0;tellAll('You turn back. There is always another round')}}}
/* ---------- what to do now ---------- */
function goalText(p){if(!draft)return'';
  if(area===0){if(hearthNear(p)||quest.st[0]===2&&quest.st[1]===2&&!quest.st[2])return'Search behind the fireplace in your living room';if(quest.st[2]===1)return'Pick up the stone by the fireplace';
    if(draft===2&&!tunnelOpen&&lastWar===2&&!goalText.away){if(!rigDone)return partsLeft()?'Find the parts for the machine: '+(5-partsLeft())+' of 5':'Put the machine together in the backyard';return'Step into the machine in the backyard'}
    return tunnelOpen?'Take the storm cellar beside your house back to the war':''}
  if(quest.done)return'The story is over. Survive as long as you like';
  if(area===2){if(!quest.st[0]){const n=quest.lan.filter(t=>t>0).length;return'Light the four old lanterns before they burn out: '+n+' of 4'}if(quest.st[0]===1)return'Take the stone beside the graveyard crypt';return quest.st[1]<2?'Go on to the front':quest.st[2]<2?'Go home through the crypt tunnel and search the fireplace':'Take the three stones to the gate at the dig'}
  if(!quest.st[1])return'Blow open the fallen bell in the chapel with a grenade';if(quest.st[1]===1)return'Pick up the stone by the chapel bell';if(quest.st[0]<2)return'Go back to the war woods for the lanterns';if(quest.st[2]<2)return'Take the tunnel in camp home and search the fireplace';
  return quest.boss===1?'Kill the Gatekeeper':quest.boss===2?'Walk through the gate, or keep fighting':'Set the three stones in the gate at the dig'}
/* ---------- the guide in the menu ---------- */
function guideSteps(){const got=parts.filter(q=>q.got).length,d=draft,war=lastWar===1||area>0||tunnelOpen||goalText.away;return[
 ['Choose: accept or dodge the draft','A letter opens when the game starts. Accept: you ride straight to the war woods with a free gun and one perk, so skip to step 4. Dodge: you stay home and build your own way, with three hidden gun cases on the side.',d>0],
 ['Dodge route: scrap five things for parts','Hold the score key to see what is missing. Each part is in one of three places, picked at random every game. '+PARTS.map(q=>'The '+q.name+' comes from a '+q.thing+' '+q.where+'.').join(' '),d===1||got===5,d===2?got+' of 5':''],
 ['Dodge route: build the machine','Go to the metal frame in your backyard. Press use once to put it together, then again to step in. Everyone travels together.',d===1||rigDone],
 ['War woods: light the four lanterns','Old lantern posts stand by the cabins, the sawmill, the graveyard and the plane wreck. All four have to burn at the same time and each one lasts '+LANTIME+' seconds, so open the two fallen tree barricades first and split up. The Stone of Ash appears beside the crypt.',quest.st[0]===2],
 ['Push on to the front','Open the barricade in the north of the woods and walk into the trench marked The Front.',lastWar===1||area===1],
 ['Front: break the chapel bell','Go through the west trench to the chapel. The bell lies in the corner by the side door. Throw a grenade at it and pick up the Stone of Iron.',quest.st[1]===2],
 ['Go home for the last stone','Clear the tunnel for 1000 points, in the camp at the front or under the graveyard crypt. With the first two stones in hand, search the fireplace in your living room, then pick up the Stone of Hearth. The storm cellar beside the house takes you back.',quest.st[2]===2],
 ['Open the gate','Fight through no man\'s land to the dig, north of it. Set the stones at the gate. Bring ammo, perks and monkey bombs: the next part starts right away.',!!quest.placed],
 ['Kill the Gatekeeper','He is armored and hits twice as hard. Shoot the head, keep moving, and use explosives. Leaving the front or going down as a team starts the fight over.',quest.boss===2],
 ['Finish, or stay','Everyone stands at the gate and one of you presses use. After the ending the host can keep the game going.',!!quest.done]]}
function showGuide(on){$('guide').hidden=!on;$('main').hidden=on;if(!on)return;const l=$('guidelist');l.textContent='';let next=true;guideSteps().forEach(([t,d,ok,n],i)=>{const b=document.createElement('details'),s=document.createElement('summary'),now=running&&!ok&&next;if(now){next=false;b.open=true}s.textContent=(running&&ok?'\u2713 ':'')+(i+1)+'. '+t+(n?' ('+n+')':'')+(now?'  \u2190 you are here':'');if(running&&ok)s.style.color='#7fae6a';b.appendChild(s);const p=document.createElement('p');p.textContent=d;b.appendChild(p);l.appendChild(b)});
  const q=document.createElement('p');q.textContent='Not in the game yet: the five magic weapons with their own bosses, the pyramids, the theme park and the Buried-style town.';l.appendChild(q)}
$('guidebtn').onclick=()=>showGuide(true);$('guidedone').onclick=()=>showGuide(false);$('guidebtn2').onclick=()=>{showSettings(false);showGuide(true)};
try{$('pname').value=localStorage.getItem('dn-name')||''}catch(e){}
addEventListener('keydown',e=>{if(e.target===$('pname'))e.stopImmediatePropagation()},true);
/* ---------- hold tab: the score screen ---------- */
const ICONS={};function partIcon(k){if(ICONS[k])return ICONS[k];const c=document.createElement('canvas');c.width=c.height=72;const g=c.getContext('2d');g.lineWidth=4;g.lineCap='round';const R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},O=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
  if(k===0){R(12,24,48,34,'#2b2f35');R(12,32,48,8,'#b3372b');R(19,16,9,8,'#b3372b');R(44,16,9,8,'#9aa3ab')}else if(k===1){R(12,14,48,46,'#7a5230');R(18,20,36,10,'#f0c878');for(let i=0;i<4;i++)R(20+i*9,36,4,18,'#3a2616')}else if(k===2){g.strokeStyle='#d18a3c';for(let i=0;i<5;i++){g.beginPath();g.ellipse(36,20+i*8,22,8,0,0,TAU);g.stroke()}}
  else if(k===3){g.fillStyle='#c4cac8';g.beginPath();g.arc(32,30,22,.6,.6+Math.PI);g.fill();g.strokeStyle='#8d9694';g.beginPath();g.moveTo(32,30);g.lineTo(50,14);g.stroke();O(51,13,5,'#e0e4e2');R(29,44,7,18,'#8d9694')}else if(k===4){for(const[x,y,r]of[[28,40,17],[50,24,11]]){O(x,y,r,'#c99a45');for(let i=0;i<10;i++)O(x+Math.cos(i*.628)*r,y+Math.sin(i*.628)*r,3.4,'#c99a45');O(x,y,r*.35,'#2a2012')}}
  else{g.fillStyle=['#7fa3b0','#a07f6a','#d08a4a'][k-5];g.beginPath();g.moveTo(36,6);g.lineTo(56,34);g.lineTo(36,66);g.lineTo(16,34);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(36,6);g.lineTo(36,66);g.lineTo(16,34);g.fill()}return ICONS[k]=c.toDataURL()}
const el=(t,x,p,c)=>{const n=document.createElement(t);if(x!==undefined&&x!==null)n.textContent=x;if(c)n.className=c;p.appendChild(n);return n};
function drawBoard(b){b.textContent='';const t=el('table',null,b),h=el('tr',null,t);for(const x of['Player','Kills','Headshots','Headshot %','Downs','Revives','Points'])el('th',x,h);P.forEach((p,i)=>{if(!p.on)return;const r=el('tr',null,t);if(i===me)r.className='me';for(const x of[p.name||(i?'Friend':'Host'),p.kills|0,p.heads|0,p.kills?Math.round(p.heads/p.kills*100)+'%':'0%',p.downs|0,p.revs|0,p.points])el('td',x,r)})}
function boardTick(){const on=running&&!paused&&!ending&&!!(keys.score||padHold.score);$('board').hidden=!on;if(!on){boardTickS.t=0;return}if(performance.now()<boardTickS.t)return;boardTickS.t=performance.now()+300;drawBoard($('boardtable'));$('boardgoal').textContent=goalText(my())||'Survive';$('boardinfo').textContent=TITLES[area]+', round '+Math.max(1,round)+', '+diff+' difficulty';
  const row=$('boardparts');row.textContent='';const add=(k,name,ok)=>{const d=el('div',null,row,ok?'part':'part no'),m=el('img',null,d);m.src=partIcon(k);m.alt='';el('span',name+(ok?'':' (missing)'),d)};if(draft===2&&!rigDone)PARTS.forEach((q,i)=>add(i,q.name,parts.some(w=>w.i===i&&w.got)));KEYSTONES.forEach((n,i)=>add(5+i,n,quest.st[i]===2))}
const boardTickS={t:0};
