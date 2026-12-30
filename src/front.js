/* ==================== AREA 2: the front. Trenches, a ruined chapel, a tank works, no man's land and the dig ==================== */
const warSky=canvasTex(1024,(g,s)=>{const k=g.createLinearGradient(0,0,0,s/2);k.addColorStop(0,'#191613');k.addColorStop(.6,'#40312a');k.addColorStop(.88,'#7a4a30');k.addColorStop(1,'#9a6038');g.fillStyle=k;g.fillRect(0,0,s,s);
  for(let i=0;i<230;i++){const y=230+sr()*260,w=26+sr()*70;softCloud(g,sr()*s,y,w,w*(.16+sr()*.2),sr()<.68?'#100d0b':'#b06a40',.2+sr()*.3)}HILLS(g,s,.508,'#241b16')});
/* one letter is 4 m: # earth, . trench, , open ground, c chapel, w tank works, b camp, x dig, digits are blocked paths */
const MAP0=['############################','##########xxxxxxxx##########','#########xxxxxxxxxx#########','#########xxxxxxxxxx#########','#########xxxxxxxxxx#########','##########xxxxxxxx##########','#############5##############','#############.##############',
'####,,,,,,,,,,,,,,,,,,,,####','###,,,,,,,,,,,,,,,,,,,,,,###','###,,,,,,,,,,,,,,,,,,,,,,###','###,,,,,,,,,,,,,,,,,,,,,,###','###,,,,,,,,,,,,,,,,,,,,,,###','###,,,,,,,,,,,,,,,,,,,,,,###','###,,,,,,,,,,,,,,,,,,,,,,###',
'####3##################4####','##ccccc##############wwwww##','##ccccc##...####...##wwwww##','##ccccc...#.####.#...wwwww##','##ccccc##.#.####.#.##wwwww##','##ccccc##...####...##wwwww##','##########1######2##########','##########bbbbbbbb##########','##########bbbbbbbb##########','##########bbbbbbbb##########','############################'];
/* the lines run on to the west and east, and everything below row 40 lies deep under the ground. k bunker, u underground hall, v cavern */
const FO=20,FWEST=['####################', '####################', '##kkkkk#############', '##kkkkk####,,,,,,###', '##kkkkk.,,,,,,,,,,##', '##kkkkk####,,,,,,###', '########.##,,,,,,###', '####,,,,,,,,,,,,,,##', '###,,,,,,,,,,,,,,,,#', '##,,,,,,,,,,,,,,,,,#', '##,,,,,,,,,,,,,,,,,#', '##,,,,,,,,,,,,,,,,,.', '##,,,,,,,,,,,,,,,,,#', '###,,,,,,,,,,,,,,,##', '######.#######.#####', '######.#######.#####', '###....#####...#####', '###.########.#######', '##kkkkkk###......###', '##kkkkkk###.####.###', '##kkkkkk.....###.###', '##kkkkkk###.####.###', '###########......###', '####################', '####################', '####################'],FEAST=['####################', '####################', '####,,,,,,,,,,,#####', '###,,,,,,,,,,,,,,###', '###,,,,,,,,,,,,,,###', '###,,,,,,,,,,,,,,###', '###,,,,,,,,,,,,,,###', '##,,,,,,,,,,,,,,,,##', '#,,,,,,,,,,,,,,,,,##', '#,,,,,,,,,,,,,,,,,##', '#,,,,,,,,,,,,,,,,,##', '.,,,,,,,,,,,,,,,,,##', '#,,,,,,,,,,,,,,,,,##', '##,,,,,,,,,,,,,,,,##', '####.##########.####', '####.##########.####', '####.....####...####', '########.####.######', '######kkkkkk#.######', '######kkkkkk..######', '######kkkkkk#.######', '######kkkkkk#.######', '######.######.######', '######........######', '####################', '####################'],UNDER=['########################################', '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##', '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##', '##uuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu##', '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##', '##uuuuuu####uuuuuuuuuuuuuuuu####uuuuuu##', '#####u##########uu####uu##########u#####', '#####u##########uu####uu##########u#####', '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##', '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##', '##uuuuuuuuuuuuuuuuu##uuuuuuuuuuuuuuuuu##', '##uuuuuuuu###uuuuuu##uuuuuu###uuuuuuuu##', '##uuuuuuuu####u##########u####uuuuuuuu##', '##############8##########9##############', '##########vvvvvvvvvvvvvvvvvvvv##########', '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###', '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###', '###vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv###', '######vvvvvvvvvvvvvvvvvvvvvvvvvvvv######', '#########vvvvvvvvvvvvvvvvvvvvvv#########', '############vvvvvvvvvvvvvvvv############', '########################################'];
const MAP=MAP0.map((q,r)=>FWEST[r]+(r===11?'.6.'+q.slice(3,25)+'.7.':q)+FEAST[r]);while(MAP.length<40)MAP.push('#'.repeat(68));for(const q of UNDER)MAP.push('#'.repeat(14)+q+'#'.repeat(14));
const MX=-136,MZ=-60,cx=c=>MX+c*4+2,cz=r=>MZ+r*4+2,mapAt=(c,r)=>(MAP[r]||'')[c]||'#',DEEP=92;
beginArea({name:'front',bare:'mud',pois:[['Gun battery',-78,-42],['West bunker',-118,-46],['West field',-96,-18],['Command bunker',-116,20],['Ruined village',94,-40],['Airship',98,-14],['Hospital bunker',92,20],['Deep barracks',-62,114],['Great hall',0,114],['Armory',62,114],['Engine room',-58,142],['Laboratory',60,142],['The cavern',0,166],['Field workshop',-10.5,-50],['Camp',0,34],['Chapel',-38,14],['Tank works',38,14],["No man's land",0,-12],['The dig',0,-46]],title:'The front',war:true,bounds:[-137,137,-61,190],spawn:[0,35.5,0],fog:0x5a4032,density:.0135,hemi:[0xb08a70,0x2e241c,.75],sun:[0xffb480,1.05,-26,24,-30],sky:warSky,ash:true,
spawns:[[-7.6,35.2],[14,33.5],[-10,10],[10,10],[-38,11.2],[30,6],[-38,18.6],[44,21],[-38,-23],[41,-21],[-40,-6],[40,-6],[-20,-24],[20,-25],[0,-4],[-10,-14],[12,-16],[-24,-18],[30,-16],[-14,-54],[14,-54],[-17,-41],[17,-41]]});
/* ground: flat where you walk, steep earth banks everywhere else */
(function(){const pad=36,nx=272+pad*2,nz=104+pad*2,g=new THREE.PlaneGeometry(nx,nz,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position,uv=g.attributes.uv,open=(x,z)=>z<44&&mapAt(Math.floor((x-MX)/4),Math.floor((z-MZ)/4))!=='#';
  for(let i=0;i<p.count;i++){const x=Math.round(p.getX(i)),z=Math.round(p.getZ(i)+MZ+52);let d=9;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const q=Math.hypot(a,b);if(q<d&&(open(x+a+.01,z+b+.01)||open(x+a-.01,z+b-.01)||open(x+a+.01,z+b-.01)||open(x+a-.01,z+b+.01)))d=q}
    const far=Math.max(0,Math.abs(x)-136,Math.max(MZ-z,z-44)),n=Math.sin(x*.7+z*.3)*.18+Math.sin(z*.9-x*.4)*.16+sr()*.22;p.setXYZ(i,x+(d>1?(sr()-.5)*.5:0),d<=0?0:Math.min(1,d)*2.55+(d>1?n+.2:n*.5)+Math.sin(x*.12)*Math.min(far,14)*.14+far*.05,z+(d>1?(sr()-.5)*.5:0));uv.setXY(i,x/5,z/5)}
  g.computeVertexNormals();put(g,M.mud,0,0,0);const b=put(new THREE.PlaneGeometry(760,760),M.mud,0,-.5,0);b.rotation.x=-Math.PI/2})();
/* earth colliders, one per run in each row */
MAP.forEach((row,r)=>{let s=-1;for(let c=0;c<=68;c++){const e=c<68&&row[c]==='#'&&[-1,0,1].some(a=>[-1,0,1].some(b=>mapAt(c+a,r+b)!=='#'&&(MAP[r+b])));if(e&&s<0)s=c;if(!e&&s>=0){collider((c-s)*4,0,9,4,MX+(s+c)*2,cz(r),{noClimb:true,shot:2.6});s=-1}}});
/* line every edge with planks, stone, sandbags or iron depending on what it faces */
//@include frontdeep.js
const post2=(x,z,h)=>box(.16,h,.16,M.dark,x,h/2,z);
MAP.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')return;const X=cx(c),Zc=cz(r),dig='12345678 9'.includes(ch),k=r>39&&dig?'u':dig?'.':ch;
  for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){if(mapAt(c+dx,r+dz)!=='#')continue;const g=group(X+dx*1.94,Zc+dz*1.94,Math.atan2(-dx,-dz));
    if(k==='u'||k==='k'||k==='v')deepWall(k,g);
    else if(k==='.'||k==='b'){for(let i=0;i<5;i++){const b=box(4,.4,.07,i%2?M.wood:M.dark,(sr()-.5)*.04,.24+i*.42,(sr()-.5)*.03,g);b.rotation.z=(sr()-.5)*.012}for(const t of[-1.9,0,1.9])box(.15,2.35,.13,M.dark,t,1.17,.08,g);for(let q=0;q<2;q++)for(let i=0;i<6;i++){const b=put(BAG,M.bag,-1.66+i*.66+(q%2)*.3,2.28+q*.22,-.08-(sr()*.08),g);b.rotation.y=(sr()-.5)*.25}
      if(sr()<.5){const a=g.localToWorld(new THREE.Vector3(-1.9,0,-.95)),b=g.localToWorld(new THREE.Vector3(1.9,0,-.95));wire(a.x,a.z,b.x,b.z,2.55,.38)}}
    else if(k==='x'){for(let i=0;i<4;i++)box(4,.72,.4+sr()*.2,M.stone,0,.36+i*.72,-.12,g)}
    else if(k==='c'){const h=3+sr()*2.6;if(sr()<.55){for(const s of[-1,1])box(1.2,h,.5,M.stone,s*1.4,h/2,-.15,g);box(1.7,1.1,.5,M.stone,0,.55,-.15,g);if(h>4)box(1.7,h-3.7,.5,M.stone,0,3.7+(h-3.7)/2,-.15,g);for(const y of[1.7,2.5])box(1.6,.05,.05,M.black,0,y,0,g);box(.05,2.4,.05,M.black,0,2,0,g)}else box(4,h,.5,M.stone,0,h/2,-.15,g);for(let i=0;i<3;i++){const s=.3+sr()*.4;box(s,s*.6,s,M.stone,(sr()-.5)*3.4,s*.3,.35,g).rotation.y=sr()*3}for(let i=0;i<4;i++){const s=.4+sr()*.5;box(s*1.4,s,.45,M.stone,-1.6+i*1.05,h+s*.3,-.15,g)}}
    else if(k==='w'){box(4,3.8,.1,M.rust,0,1.9,-.1,g);for(const t of[-1.95,0])box(.2,4,.2,M.dark,t,2,.05,g);box(4,.2,.2,M.dark,0,3.7,.05,g)}
    else for(let i=0;i<4;i++){const s=.25+sr()*.5,b=put(new THREE.DodecahedronGeometry(s,0),M.mud,(sr()-.5)*4,s*.3,.2+sr()*.4,g);b.rotation.set(sr()*3,sr()*3,0)}}
  if(k==='.'){for(let i=0;i<9;i++)box(sr()<.1?.9:1.5,.05,.3,M.wood,X,.04,Zc-1.78+i*.445).rotation.y=(sr()-.5)*.1;if(sr()<.4){const p=cyl(.5,.5,.006,M.wet,X+1.3,.03,Zc+(sr()-.5)*2,null,12);p.scale.x=.6}}
}));
const duck=(x,z,ry,n)=>{const g=group(x,z,ry);for(let i=0;i<n;i++)box(1.5,.05,.3,M.wood,0,.035,(i-n/2)*.44,g).rotation.y=(sr()-.5)*.1;for(const s of[-.6,.6])box(.08,.03,n*.44,M.dark,s,.015,0,g)};

/* ---- forward camp, where the truck drops you ---- */
armyTruck(10.6,37.4,-1);duck(0,35.5,0,11);duck(-7,31.2,Math.PI/2,16);duck(7,31.2,Math.PI/2,16);
function tent(x,z,w,d,ry){const g=group(x,z,ry);for(const s of[-1,1]){const l=Math.hypot(w/2,1.5),p=box(d,.05,l,M.canvas,0,1.75+.0,s*w/4,g);p.rotation.x=s*Math.atan2(1.5,w/2);box(d,1.05,.05,M.canvas,0,.52,s*w/2,g)}for(const e of[-1,1])cyl(.05,.05,2.6,M.wood,e*d/2,1.3,0,g);for(const s of[-1,1])for(const e of[-1,1])rod(e*d/2,1.05,s*w/2,e*d/2,0,s*(w/2+.9),.012,M.linen,g);const b=box(.05,1.1,w,M.canvas,-d/2,.55,0,g);const a=Math.abs(Math.cos(ry||0))>.7;for(const s of[-1,1])a?collider(d,0,1.1,.15,x,z+s*w/2,TALL):collider(.15,0,1.1,d,x+s*w/2,z,TALL);
  for(const s of[-1,1])if(w>3){box(1.9,.05,.7,M.canvas,-.2,.42,s*(w/2-.6),g);for(const e of[-1,1])rod(-.2+e*.8,.4,s*(w/2-.9),-.2+e*.8,0,s*(w/2-.3),.02,M.dark,g);soft(.4,.12,.5,M.linen,-.9,.5,s*(w/2-.6),g,.04)}}
tent(-11.2,37.1,3,4.6,0);lantern(-11.2,2.1,37.1,1,9);tent(-11.2,32.7,2.8,4,0);
ammoCrate(4.6,29);crate(6,28.9,.9,M.army);crate(5.4,28.9,.7,M.wood,.9);crate(-14.9,34.9,.9);crate(-8.2,28.9,.8,M.army);barrel(-2.4,38.8,M.rust,true);barrel(-6.6,28.9);barrel(-5.9,29,M.army);barrel(14.8,29.2,M.rust);
{const x=-4,z=33.4;soft(2.2,.07,1.2,M.wood,x,.8,z,null,.02);for(const a of[-1,1])for(const b of[-.5,.5])box(.08,.78,.08,M.dark,x+a,.39,z+b);collider(2.2,0,.84,1.2,x,z);flat(1.4,.95,std({map:canvasTex(256,(g,s)=>{g.fillStyle='#b8a67c';g.fillRect(0,0,s,s);grime(g,s,30,'#4a3a18');g.strokeStyle='#6a2418';g.lineWidth=3;for(let i=0;i<6;i++){g.beginPath();g.moveTo(0,i*44+sr()*20);for(let x=0;x<=s;x+=32)g.lineTo(x,i*44+sr()*26);g.stroke()}g.fillStyle='#8a1f18';for(let i=0;i<9;i++)g.fillRect(sr()*s,sr()*s,9,9)})}),x-.2,z,.842,.1);lantern(x+.8,.97,z-.3,1,10);mug(x+.6,.84,z+.3,M.metal);soft(.5,.4,.3,M.army,x-.9,1.04,z+.35,null,.03);rod(x-1.05,1.2,z+.35,x-1.05,2.6,z+.35,.01,M.chrome)}
{const x=3.6,z=33;cyl(.05,.07,6,M.dark,x,3,z);const f=box(1.7,.95,.02,M.cloth,x+.9,5.3,z);f.rotation.y=.15;collider(.2,0,9,.2,x,z,TALL);post(-5.6,29.2,['CHAPEL TRENCH'],'#5a4630','#d8cfae',0,1.6,.34);post(1.9,29.2,['TANK WORKS'],'#5a4630','#d8cfae',0,1.6,.34)}
for(let i=0;i<7;i++){const a=-9+i*.28;rod(a,0,28.5,a+.02,1.15,28.35,.022,M.dark);rod(a,.7,28.42,a+.02,1.4,28.3,.012,M.metal)}
const cot=(x,z,ry)=>{const g=group(x,z,ry);box(2,.05,.65,M.canvas,0,.3,0,g);for(const s of[-1,1])rod(-1.2,.3,s*.33,1.2,.3,s*.33,.025,M.wood,g);soft(1.5,.22,.45,M.linen,.1,.42,0,g,.1);orb(.1,M.linen,-.8,.45,0,g)};cot(-5.6,38.6,0);cot(-5.6,37.3,0);
tunnelMouth(3.4,39.75,Math.PI);{const g=group(-.4,39.8,Math.PI);for(const s of[-1,1])box(.18,2.6,.18,M.wood,s*1.1,1.3,0,g);box(2.2,2.2,.05,M.void,0,1.1,-.02,g);sign(['BACK TO','THE WOODS'],1.3,.5,'#5a4630','#d8cfae',0,2.5,.1,0,g)}wallGun('rifle',-1.6,28.16,0,1500);wallGun('lmg',38,23.8,Math.PI,3000);
building.links=[{x:0,z:-47.2,to:3,via:'gate',arr:[0,-42.6,Math.PI]},{x:3.4,z:38.6,to:0,via:'tunnel',arr:[3.4,37.2,0]},{x:-.4,z:38.6,to:2,via:'walk',arr:[-.4,36.6,0],name:'go back to the war woods'}];
for(const[x,z]of[[-15.6,33],[15.4,33],[0,28.3]])lantern(x,2,z,.8,10);

/* ---- trenches ---- */
for(const[c,r]of[[9,17],[11,19],[8,18],[18,17],[16,19],[19,18],[10,20],[17,20],[13,7],[9,19],[18,19]]){const X=cx(c+FO),Zc=cz(r);lantern(X+(sr()<.5?-1.75:1.75),1.85,Zc,.85,9)}
/* supports overhead and dugout doors in the walls */
for(const[x,z,ry]of[[-18,10,0],[-10,20,Math.PI/2],[18,10,0],[10,20,Math.PI/2],[-2,-31,Math.PI/2]]){const g=group(x,z,ry);for(const s of[-1,1])box(.2,2.6,.2,M.dark,0,1.3,s*1.75,g);box(.24,.24,4.2,M.dark,0,2.65,0,g);box(1.5,.08,4.4,M.wood,.2,2.8,0,g);for(let i=0;i<6;i++)put(BAG,M.bag,.2,2.95,-1.7+i*.66,g).rotation.y=Math.PI/2}
for(const[x,z,ry]of[[-14,8.05,0],[14,8.05,0],[-19.93,14,Math.PI/2],[-14,23.93,Math.PI],[14,23.93,Math.PI],[-15.93,29.8,Math.PI/2],[15.93,34.4,-Math.PI/2],[-47.85,22.4,Math.PI/2],[47.85,18,-Math.PI/2],[47.85,10,-Math.PI/2],]){/* a burrow at the foot of the wall, with the earth that slid down behind it. No frames, no boards */
  const px=x+Math.sin(ry)*1.05,pz=z+Math.cos(ry)*1.05;entry({x:px,z:pz,ry,w:1.8,y0:0,y1:.6,look:'rubble',out:0});for(let i=0;i<9;i++){const s=.22+sr()*.34,o=(sr()-.5)*2,b=put(new THREE.DodecahedronGeometry(s,0),i%4?M.mud:M.stone,x+Math.sin(ry)*.22+Math.cos(ry)*o,s*.45+(1-Math.abs(o))*sr()*.55,z+Math.cos(ry)*.22-Math.sin(ry)*o);b.rotation.set(sr()*3,sr()*3,0)}}
for(const[x,z,ry]of[[9.5,31.8,0],[-41.6,-14,Math.PI/2],[41.4,-12,-Math.PI/2],[-14,-24.8,0],[24,-26,0],[-7,-8.5,0],[17.4,-46.6,-Math.PI/2],[-17.4,-47,Math.PI/2]])entry({x,z,ry,w:1.8,y0:0,y1:.6,look:'rubble',out:0});
perkMachine(4,12.6,28.8,0);perkMachine(9,-32.2,23.2,Math.PI);perkMachine(6,28.7,19.4,Math.PI/2);perkMachine(11,6,-27.1,0);
for(const[x,z,s,m]of[[-19.4,9,.8],[-8.7,16,.7,M.army],[19.4,9,.8],[8.7,16,.7,M.army],[-11.3,23.3,.8],[19.2,23.2,.9]])crate(x,z,s,m);
const cross=(x,z,h)=>{const g=group(x,z,sr()*.6-.3);g.rotation.z=(sr()-.5)*.25;box(.1,1.2,.08,M.dark,0,.6,0,g);box(.6,.1,.08,M.dark,0,.88,0,g);if(h){const b=put(new THREE.SphereGeometry(.15,12,6,0,TAU,0,Math.PI/2),M.army,0,1.17,0,g);cyl(.2,.2,.015,M.army,0,1.17,0,g,14)}};

/* ---- ruined chapel ---- */
floor(20,20,M.slab,-38,14,.012,2);
{const X=-38,Z=14;
 /* the aisle runs from the big doors in the east to the altar in the west. A cross aisle leads out the side door to no man's land */
 floor(17.6,2.6,M.rug,X-.2,Z,.02,2.6);floor(2.8,8.6,tint(M.slab,0xb0a690),X,8.4,.024,2);
 const pew=(x,z,len,b)=>{/* people sit facing the altar in the west */const g=group(x,z,-Math.PI/2+(b||0));box(len,.07,.45,M.wood,0,.45,0,g);box(len,.62,.06,M.wood,0,.76,-.22,g).rotation.x=b?-.35:0;for(const e of[-1,1])box(.08,.98,.52,M.dark,e*len/2,.49,-.02,g);collider(.6,0,.65,len,x,z)};
 for(const s of[-1,1]){for(const[k,x]of[-31,-33,-35].entries())pew(x,Z+s*3.75,3.6,s>0&&k===1?.28:0);for(const[k,x]of[-41.2,-43].entries())pew(x,Z+s*3.75,3.6,s<0&&k===1?-.24:0)}
 /* two rows of columns carry what is left of the arches */
 for(const s of[-1,1])for(const[i,x]of[-30,-35.2,-40.8,-46].entries()){const z=Z+s*6.6,h=[5.4,5.4,2.6,5.4][(i+(s>0?1:0))%4];cyl(.42,.46,h,M.stone,x,h/2,z,null,12);cyl(.62,.62,.3,M.stone,x,.15,z,null,12);if(h>4)box(1.2,.35,1.2,M.stone,x,h,z);collider(.95,0,9,.95,x,z,{noClimb:true,shot:h})}
 for(const[x0,x1,z]of[[-30,-35.2,Z-6.6],[-30,-35.2,Z+6.6]]){const pts=[];for(let k=0;k<=8;k++)pts.push([x0+(x1-x0)*k/8,5.5+Math.sin(k/8*Math.PI)*1.1]);for(let k=0;k<8;k++){const a=pts[k],b=pts[k+1],q=box(Math.hypot(b[0]-a[0],b[1]-a[1])+.08,.4,.7,M.stone,(a[0]+b[0])/2,(a[1]+b[1])/2,z);q.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])}}
 rod(-31.5,6.3,Z-6,-31.2,6.1,Z+6,.15,M.dark);rod(-34.5,6.4,Z-6,-34.8,3.2,Z+6.4,.15,M.dark);
 /* altar, candles and the broken round window */
 box(3.6,.22,8,M.stone,-46.1,.11,Z);collider(3.6,0,.22,8,-46.1,Z);box(.95,1,2.8,M.stone,-46.6,.72,Z);box(1.1,.1,3.1,M.slab,-46.6,1.27,Z);collider(1.1,0,1.3,3.1,-46.6,Z);for(let i=0;i<11;i++){const z=Z-1.35+i*.27,h=.1+sr()*.22;cyl(.025,.03,h,M.paper,-46.6+(i%2)*.2,1.32+h/2,z);orb(.018,M.lamp,-46.6+(i%2)*.2,1.35+h,z,null,1.8).castShadow=false}glowAt(-45.4,2,Z,0xffa850,1.5,13,.15);
 box(.14,2.6,.16,M.dark,-47.5,3,Z);box(.14,.16,1.4,M.dark,-47.5,3.55,Z);
 {const m=new THREE.MeshBasicMaterial({map:canvasTex(256,(g,s)=>{g.clearRect(0,0,s,s);for(let k=0;k<12;k++){for(const[r0,r1]of[[22,64],[68,120]]){if(sr()<.2)continue;const a=k/12*TAU+.04,b=(k+1)/12*TAU-.04;g.fillStyle=['#8a3a22','#c07a2a','#2a5a72','#5a2a5a'][(k+(r0>30?1:0))%4];g.beginPath();g.arc(128,128,r1,a,b);g.arc(128,128,r0,b,a,true);g.fill()}}g.fillStyle='#d8a050';g.beginPath();g.arc(128,128,18,0,TAU);g.fill()}),transparent:true,side:THREE.DoubleSide,toneMapped:false,color:0xb0a090});const p=put(new THREE.CircleGeometry(1.7,40),m,-47.72,5.6,Z);p.rotation.y=Math.PI/2;p.castShadow=false;const t=put(new THREE.TorusGeometry(1.78,.17,8,36),M.stone,-47.74,5.6,Z);t.rotation.y=Math.PI/2;for(const s of[-1,1])box(.5,4.2,.8,M.stone,-47.8,5,Z+s*2.3);box(.5,.8,5.2,M.stone,-47.8,7.6,Z)}
 /* the great doors, hanging open */
 for(const s of[-1,1]){box(.6,4.4,.7,M.stone,-28.2,2.2,Z+s*2.05);const d=box(1.7,3.2,.12,M.wood,-29.1,1.6,Z+s*2.35);d.rotation.y=s*.16;for(const y of[.7,1.6,2.5])box(1.6,.1,.16,M.rust,-29.1,y,Z+s*2.35).rotation.y=s*.16;collider(1.7,0,3.2,.3,-29.1,Z+s*2.4,TALL)}box(.6,.8,4.8,M.stone,-28.2,4.7,Z);
 /* side door frame north, lit so you can see where to go */
 for(const s of[-1,1])box(.6,3.2,.6,M.stone,X+s*1.9,1.6,4.3);box(4.4,.5,.6,M.stone,X,3.4,4.3);lantern(X-1.5,2.4,4.8,1.2,11);lantern(X+1.5,2.4,4.8,.9,9);post(X+2.9,5.2,["NO MAN'S LAND"],'#5a4630','#d8cfae',0,1.5,.34);
 /* bell in the corner, rubble kept to the walls */
 const g=group(-43.6,6.6,.4,.5);g.rotation.z=1;const pts=[[.02,1],[.3,.98],[.42,.8],[.5,.4],[.62,.12],[.8,0]].map(p=>new THREE.Vector2(p[0],p[1]));put(new THREE.LatheGeometry(pts,18),std({color:0x6d5426,metalness:.8,roughness:.4,side:THREE.DoubleSide}),0,0,0,g);collider(1.6,0,1.1,1.6,-43.8,6.6);
 for(const[a,b]of[[-30.4,5.6],[-46.6,22.6],[-42.4,5.3],[-33,22.9]])for(let i=0;i<7;i++){const s=.2+sr()*.4;box(s,s*.7,s,M.stone,a+(sr()-.5)*1.6,s*.3,b+(sr()-.5)*1).rotation.set(sr(),sr()*3,0)}
 mysteryBox(X,22.4);fire(-29.4,.05,5.4,1,1.3);lantern(X,2,23.6,.8,9)}

/* ---- tank works ---- */
floor(20,20,tint(M.slab,0x8a8378),38,14,.012,3);
function tank(x,z,ry,dead){const g=group(x,z,ry),m=dead?M.rust:tint(M.army,0x7a7060),hull=[[-3.6,.9],[-3.2,.15],[1.4,0],[3.4,1.1],[3.7,1.9],[3.1,2.5],[-1.2,2.35],[-3.4,1.7]];profile(hull.map(p=>[p[0]*.93,p[1]*.88+.15]),1.9,m,g,.04);
  for(const s of[-1,1]){const t=profile(hull,.62,m,g,.04);t.position.z=s*1.25;for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.36));for(let k=0;k<n;k++){const t=(k+.5)/n,p=box(.3,.07,.68,M.black,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,s*1.25,g);p.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])}}
    soft(1.7,1,.7,m,.3,1.35,s*1.85,g,.12);const b=cyl(.1,.13,1.9,M.black,1.7,1.35,s*1.95,g,12);b.rotation.z=Math.PI/2;for(let i=0;i<8;i++)orb(.035,M.black,-.45+i*.2,1.8,s*2.2,g)}
  soft(1.3,.75,1.5,m,1.5,2.65,0,g,.08);for(const s of[-.35,.35])box(.04,.12,.36,M.black,2.16,2.75,s,g);cyl(.08,.08,1,M.rust,-1.8,2.6,.4,g).rotation.z=Math.PI/2;sign(['IRON','MARGOT'],1.1,.5,'#3b4129','#cfc7a4',-1.4,1.2,1.6,0,g);
  const a=Math.abs(Math.cos(ry))>.7;collider(a?7.2:4.3,0,2.4,a?4.3:7.2,x,z,TALL)}
tank(38,14,Math.PI/2);
{const x=38;for(const s of[-1,1])for(const z of[9,19]){box(.35,5,.35,M.rust,x+s*4.5,2.5,z);collider(.4,0,9,.4,x+s*4.5,z,TALL)}for(const z of[9,19])box(9.4,.35,.3,M.rust,x,5,z);for(const s of[-1,1])box(.25,.3,10.3,M.rust,x+s*4.5,5.2,14);rod(x,5,14,x,3.7,14,.03,M.black);cyl(.18,.18,.4,M.yellow,x,3.7,14);
 /* half a roof */
 for(let i=0;i<5;i++)box(3.9,.06,8,M.rust,x-8+i*4+(sr()-.5)*.2,5.45+sr()*.1,8.5).rotation.x=.04;
 /* workbenches with tools */
 for(const[bx,bz]of[[x-6.5,4.9],[x+6.5,4.9]]){box(3.4,.1,.9,M.wood,bx,.9,bz);for(const e of[-1.5,1.5])box(.12,.9,.8,M.dark,bx+e,.45,bz);collider(3.4,0,.95,.9,bx,bz);for(let i=0;i<7;i++)i%2?rod(bx-1.3+i*.4,.97,bz-.2,bx-1.1+i*.4,.97,bz+.2,.018,M.chrome):soft(.14+sr()*.1,.1,.14,[M.metal,M.red,M.black][i%3],bx-1.3+i*.4,1,bz,null,.02);box(3,1.1,.05,M.dark,bx,1.8,4.4);for(let i=0;i<8;i++)rod(bx-1.3+i*.36,2.1,4.46,bx-1.3+i*.36,1.6+sr()*.25,4.46,.02,i%3?M.metal:M.red);lantern(bx+1.2,1.1,bz,1,10)}
 for(const[a,b]of[[8.8,21.8],[8.2,22.4],[9.1,21],[-9,6.6]])barrel(x+a,b,sr()<.5?M.army:M.rust);for(let i=0;i<4;i++)put(new THREE.TorusGeometry(.5,.16,8,18),M.rubber,x-8.4,.17+i*.32,21.8).rotation.x=Math.PI/2;collider(1.3,0,1.4,1.3,x-8.4,21.8);crate(x+3,22.6,1.1);crate(x+4.2,22.7,.9);crate(x+3.4,22.6,.8,M.army,1.1);
 /* generator */
 soft(2,1.1,1.1,M.army,x+8.6,.75,14,null,.08);cyl(.4,.4,.5,M.black,x+7.4,.8,14,null,16).rotation.z=Math.PI/2;cyl(.06,.06,1.4,M.rust,x+9,1.9,13.8);for(let i=0;i<3;i++)box(.1,.1,.03,[M.redlit,M.lamp,M.lamp][i],x+8.2+i*.25,1.05,14.57);collider(2.6,0,1.35,1.2,x+8.4,14);glowAt(x+6,3.8,10,0xffd29a,1.3,14);glowAt(x-6,3.8,18,0xffd29a,1.2,14,.3);for(const[a,b]of[[6,10],[-6,18]]){cyl(.05,.28,.2,M.black,x+a,4.2,b,null,14);orb(.09,M.lamp,x+a,4.05,b).castShadow=false;rod(x+a,4.3,b,x+a,5.2,b,.012,M.black)}
 sign(['NO SMOKING','FUEL STORE'],1.6,.6,'#b7a984','#7a1c14',x+9.7,2.2,20.5,-Math.PI/2)}

/* ---- no man's land ---- */
const crater=(x,z,r)=>{const w=cyl(r*.72,r*.72,.012,M.wet,x,.02,z,null,20);w.castShadow=false;const n=Math.round(r*7);for(let i=0;i<n;i++){const a=i/n*TAU+sr()*.2,s=.22+sr()*.3,b=put(new THREE.DodecahedronGeometry(s,0),M.mud,x+Math.cos(a)*r*(.9+sr()*.25),s*.12,z+Math.sin(a)*r*(.9+sr()*.25));b.rotation.set(sr()*3,sr()*3,0);b.scale.y=.6}};
for(const[x,z,r]of[[-30,-22,2.4],[-16,-8,3],[8,-24,2.2],[30,-10,2.8],[-6,-20,1.8],[22,-24,2],[-38,-12,2],[38,-20,2.3],[14,-6,1.7]])crater(x,z,r);
/* the footprint of something enormous */
{const x=2,z=-13;const w=cyl(3.6,3.6,.02,M.wet,x,.024,z,null,6);w.scale.z=1.35;for(let i=0;i<26;i++){const a=i/26*TAU,s=.4+sr()*.5,b=put(new THREE.DodecahedronGeometry(s,0),M.mud,x+Math.cos(a)*4.1,s*.25,z+Math.sin(a)*5.4);b.rotation.set(sr()*3,sr()*3,0)}for(let i=0;i<5;i++)box(.5+sr(),.08,.35,M.rust,x+(sr()-.5)*5,.08,z+(sr()-.5)*7).rotation.y=sr()*3}
for(const[a,b,c,d]of[[-34,-27,-24,-26],[-12,-27,-5,-25],[10,-26.4,20,-25.6],[27,-26,36,-24],[-28,-16,-22,-14],[17,-15,24,-16],[-12,-3.5,-4,-4.5],[27,-3.5,36,-4]]){wire(a,b,c,d,0,.5);const n=4;for(let i=0;i<n;i++)collider(Math.abs(c-a)/n+.1,0,1.1,.9+Math.abs(d-b)/n,a+(c-a)*(i+.5)/n,b+(d-b)*(i+.5)/n,{noClimb:true,shot:0})}
for(const[x,z,s]of[[-35,-6,1.1],[-22,-20,1.3],[-10,-10,.9],[12,-19,1.2],[25,-7,1],[35,-14,1.3],[-41,-19,1.2],[41,-9,1.1],[18,-10,.8]]){deadTree(x,z,s,tint(M.bark,0x4a4038));collider(.6,0,9,.6,x,z,TALL);perch(x,z)}
tank(-30,-9,.35,true);under(-30,-9,0,1,2.7);fire(-31,2.3,-9.3,1.5,2);
/* a biplane that came down */
{const g=group(27,-18,.6,.9);g.rotation.z=.16;const b=cyl(.3,.5,6,M.canvas,0,0,0,g,10);b.rotation.z=Math.PI/2;cyl(.55,.55,.7,M.metal,-3.2,0,0,g,14).rotation.z=Math.PI/2;for(const y of[-.35,1.25]){const w=box(1.3,.08,y>0?8.4:6,tint(M.cloth,0xa08a70),-1.6,y,y>0?0:1,g);w.rotation.x=y>0?.05:-.04}for(const s of[-1,1])for(const t of[1.2,2.8])rod(-1.6,-.35,s*t,-1.6,1.25,s*t,.035,M.wood,g);box(.9,1.1,.05,M.cloth,3,.6,0,g);box(.8,.05,2.4,M.cloth,2.9,.15,0,g);rod(-3.6,-1,0,-3.6,1.1,.1,.07,M.wood,g);for(const s of[-.7,.7]){const t=put(new THREE.TorusGeometry(.33,.07,6,16),M.rubber,-2.2,-.8,s,g)}collider(6.4,0,1.6,3,27,-18,TALL);fire(24.6,.5,-16.4,1.2,1.6)}
for(let i=0;i<22;i++)cross(-37+(i%11)*1.35,-28.6+(i/11|0)*1.6-(sr()*.4),i%3===0);collider(15.2,0,1.2,2.6,-30.4,-27.8,{noClimb:true,shot:.3});walls.pop();
sandbags(-6,-6,4,4,.0);sandbags(6,-22,4,3,0);sandbags(-22,-8,3,4,Math.PI/2);sandbags(20,-20,3.4,4,Math.PI/2);sandbags(36,-8,4,3,0);
tufts(700,()=>[-42+sr()*84,-27+sr()*26],M.deadTuft,.24);for(let i=0;i<26;i++){const a=-41+sr()*82,b=-27+sr()*25;box(.1,.1,.6+sr()*1.4,M.dark,a,.05,b).rotation.set(sr()*.3,sr()*3,0)}fire(12,.05,-9,1,1.5);fire(-14,.05,-24,1,1.5);fire(39,.05,-25,1,1.3);duck(-37.9,-2,0,8);duck(38,-2,0,8);duck(-1.9,-29.5,0,9);

/* ---- the dig: something old under the front ---- */
floor(40,20,tint(M.mud,0xb8a898),0,-46,.014,5);
{const X=0,Zc=-51.5;/* the sealed gate */
 for(let i=0;i<13;i++){const a=Math.PI*i/12,r=3.3;const b=box(1,1.15,1.1,M.stone,X+Math.cos(a)*r,.5+Math.sin(a)*r*1.12+.4,Zc);b.rotation.z=a;const u=box(.12,.42,.04,M.rune,X+Math.cos(a)*r,.9+Math.sin(a)*r*1.12,Zc+.57);u.rotation.z=a;u.castShadow=false}
 for(const s of[-1,1]){box(1.3,1.4,1.4,M.stone,X+s*3.3,.6,Zc);collider(1.3,0,9,1.4,X+s*3.3,Zc,TALL)}collider(6,0,9,.6,X,Zc,TALL);
 const pt=canvasTex(256,(g,s)=>{const k=g.createRadialGradient(128,128,4,128,128,126);k.addColorStop(0,'#dff8ff');k.addColorStop(.25,'#4fbfe8');k.addColorStop(.7,'#12405e');k.addColorStop(1,'#020a12');g.fillStyle=k;g.fillRect(0,0,s,s);g.lineWidth=5;for(let i=0;i<7;i++){g.strokeStyle='rgba(190,240,255,.35)';g.beginPath();for(let t=0;t<40;t++){const a=i*.9+t*.13,r=t*3.1;g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}g.stroke()}});
 const p=put(new THREE.CircleGeometry(2.9,40),new THREE.MeshBasicMaterial({map:pt}),X,2.1,Zc+.1);p.userData.live=true;p.castShadow=false;p.scale.y=1.12;building.ticks.push(t=>{p.rotation.z=-t*.35});glowAt(X,2.4,Zc+2.4,0x5fc8ff,2,17,.2);
 cyl(4.6,5,.07,M.stone,X,.035,Zc+3.6,null,32).castShadow=false;
 for(let i=0;i<8;i++){const a=i/8*TAU+.4,x=X+Math.cos(a)*9.5,z=-46+Math.sin(a)*6.6,h=2.2+sr()*1.6;if(Math.abs(x)<3)continue;const b=box(1,h,.55,M.stone,x,h/2,z);b.rotation.set((sr()-.5)*.12,-a+Math.PI/2,(sr()-.5)*.16);box(.1,.7,.04,M.rune,x+(X-x)*.035,h*.6,z+(-46-z)*.05).rotation.y=-a-Math.PI/2;collider(1.1,0,9,1.1,x,z,{noClimb:true,shot:h})}
 for(const[x,z]of[[-15,-41.5],[15,-41.5],[-17.5,-49],[17.5,-49],[-12,-55],[12,-55]]){for(let i=0;i<5;i++){const c=put(new THREE.ConeGeometry(.16+sr()*.14,1+sr()*1.3,5),M.rune,x+(sr()-.5)*.9,.5,z+(sr()-.5)*.9);c.rotation.set((sr()-.5)*.7,sr(),(sr()-.5)*.7);c.castShadow=false}glowAt(x,1.2,z,0x5fc8ff,1.1,9,.15);collider(1,0,1.2,1,x,z)}
 /* scaffolds, rails and carts */
 for(const s of[-1,1]){const x=s*13.4,z=-46;for(const a of[-1,1])for(const b of[-1.6,1.6]){rod(x+a,0,z+b,x+a,4.4,z+b,.06,M.wood);collider(.18,0,4.4,.18,x+a,z+b,TALL)}for(const y of[2.2,4.2])for(let i=0;i<8;i++)box(2.3,.06,.38,M.wood,x,y,z-1.6+i*.46);rod(x-1,.2,z-1.6,x-1,4.2,z+1.6,.04,M.dark);rod(x+1,.2,z+1.6,x+1,4.2,z-1.6,.04,M.dark);lantern(x,2.0,z,1,10)}
 for(const d of[-.45,.45])rod(-1.9+d,.06,-31,-1.9+d,.06,-42,.035,M.rust);for(let i=0;i<14;i++)box(1.4,.05,.18,M.dark,-1.9,.025,-31-i*.8);
 {const g=group(6.8,-41.6,.5);profile([[-.8,.5],[-.95,1.25],[.95,1.25],[.8,.5]],1.1,M.rust,g,.03);for(const a of[-.5,.5])for(const b of[-.5,.5])cyl(.2,.2,.08,M.black,a,.22,b,g,12).rotation.x=Math.PI/2;for(let i=0;i<8;i++)put(new THREE.DodecahedronGeometry(.25,0),i%3?M.stone:M.rune,(sr()-.5)*1.3,1.3,(sr()-.5)*.7,g);collider(2,0,1.3,1.5,6.8,-41.6)}
 crate(-7,-41,.9);crate(-8,-41.2,.8,M.army);for(let i=0;i<4;i++){rod(-6+i*.25,0,-40.4,-6+i*.25,1.3,-40.15,.02,M.wood)}post(4.3,-38.6,['EXCAVATION 9','DO NOT TOUCH','THE STONES'],'#5a4630','#d8cfae',0,1.5,.8)}

/* ---- the field workshop: puts any gun back together better ---- */
const UPBENCH=[-10.5,-51.9],upGlow=new THREE.Group();upGlow.userData.live=true;
{const[x,z]=UPBENCH,g=group(x,z,0);box(2.6,.12,1.1,M.rust,0,.92,0,g);for(const s of[-1,1])for(const t of[-1,1])box(.14,.92,.14,M.black,s*1.15,.46,t*.42,g);box(2.4,.5,.9,M.metal,0,.45,0,g);for(let i=0;i<4;i++)box(.5,.4,.03,M.black,-.9+i*.6,.45,.46,g);
 /* boiler, press, lathe wheel, pipes */
 cyl(.42,.46,1.5,M.rust,-.95,1.7,-.15,g,20);const d=put(new THREE.SphereGeometry(.42,18,8,0,TAU,0,1.57),M.metal,-.95,2.45,-.15,g);d.scale.y=.6;for(const y of[1.15,1.7,2.25])cyl(.47,.47,.06,M.black,-.95,y,-.15,g,20);cyl(.12,.12,.05,M.chrome,-.95,1.85,.3,g,18).rotation.x=Math.PI/2;box(.012,.09,.01,M.red,-.93,1.88,.33,g);cyl(.13,.13,1.3,M.black,-.95,3.2,-.15,g,12);
 for(const s of[-1,1])box(.13,1.5,.2,M.black,.35+s*.5,1.7,-.2,g);box(1.3,.24,.36,M.rust,.35,2.5,-.2,g);cyl(.13,.13,.7,M.chrome,.35,2.1,-.2,g,16);box(.7,.12,.34,M.metal,.35,1.72,-.2,g);
 const w=put(new THREE.TorusGeometry(.34,.045,8,24),M.metal,1.25,1.75,.05,g);w.rotation.y=Math.PI/2;for(let i=0;i<3;i++)rod(1.25,1.75+Math.sin(i*1.05)*.33,.05+Math.cos(i*1.05)*.33,1.25,1.75-Math.sin(i*1.05)*.33,.05-Math.cos(i*1.05)*.33,.02,M.metal,g);rod(.85,1.75,.05,1.25,1.75,.05,.04,M.black,g);
 rod(-.6,2.2,-.1,-.15,2.45,-.2,.05,M.black,g);rod(-.95,1.3,.3,-.5,1.02,.4,.035,M.rust,g);for(let i=0;i<6;i++)cyl(.03,.03,.1,i%2?M.metal:M.rust,.9+i*.06,1.03,.35,g,8);
 sign(['FIELD WORKSHOP','ANY GUN, BETTER'],1.7,.44,'#4a1d14','#e6c98a',.2,2.98,-.02,0,g);box(.3,.4,.03,M.dark,1,1.25,.5,g);sign(['5000'],.26,.12,'#1a1714','#e6d9b4',1,1.3,.52,0,g);
 upGlow.position.set(x+.35,1.35,z-.1);building.group.add(upGlow);const c=new THREE.Mesh(new THREE.BoxGeometry(.72,.05,.3),new THREE.MeshBasicMaterial({color:0xff7a2a,toneMapped:false}));c.position.y=-.34;upGlow.add(c);const h=new THREE.Sprite(haloMat(0xff8a3a));h.scale.set(2.2,1.6,1);upGlow.add(h);
 collider(2.7,0,2.4,1.2,x,z,TALL);glowAt(x,2.1,z+1.1,0xff8a3a,1.1,9,.15)}

/* paths you buy */
door({name:'west trench',x:cx(10+FO),z:cz(21),w:4,d:.8,cost:1000,look:'debris'});door({name:'east trench',x:cx(17+FO),z:cz(21),w:4,d:.8,cost:1000,look:'debris'});
door({name:"way up to no man's land",x:cx(4+FO),z:cz(15),w:4,d:.8,cost:1250,look:'debris'});door({name:"way up to no man's land",x:cx(23+FO),z:cz(15),w:4,d:.8,cost:1250,look:'debris'});door({name:'way into the dig',x:cx(13+FO),z:cz(6),w:4,d:.8,cost:2000,look:'debris'});

//@include frontbig.js
/* ---- beyond the wire ---- */
for(let i=0;i<54;i++){const a=sr()*TAU,r=70+sr()*26,x=Math.cos(a)*r*2.1,z=-8+Math.sin(a)*r*.95;if(Math.abs(x)<138&&z>-62&&z<46||z>80)continue;deadTree(x,z,1.2+sr(),tint(M.bark,0x4a4038))}
for(const[x,z,h]of[[-150,-30,9],[-154,-18,6],[148,-40,8],[156,-26,11],[-30,-74,8],[24,-78,10],[150,20,7],[-152,24,8]]){for(let i=0;i<4;i++){const k=h*(.4+sr()*.7);box(2.4,k,.6,M.stone,x+i*2.6-5,k/2,z);if(i%2)box(.6,k*.8,6,M.stone,x+i*2.6-5,k*.4,z+3)}}
for(const[x,z]of[[-60,-46],[58,-8],[-60,6],[40,-66]])fire(x,2.4,z,4);
for(const[x,z,s,o]of[[-20,-14,22,.1],[18,-18,24,.1],[0,-46,18,.09],[-38,14,14,.07],[-50,-40,40,.14],[50,-46,40,.14],[0,-70,50,.16],[0,32,16,.05]])mist(x,z,s,0xa88a72,o);
/* the Walker: a bell tower on four legs that patrols the horizon */
(function(){const m=new THREE.MeshBasicMaterial({color:0x120b08,fog:false,toneMapped:false}),eye=new THREE.MeshBasicMaterial({color:0xff7a2a,fog:false,toneMapped:false}),g=new THREE.Group();g.userData.live=true;root.add(g);const keep=building,B=(w,h,d,x,y,z,p,mm)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mm||m);b.position.set(x,y,z);p.add(b);return b};
  B(13,8,10,0,34,0,g);B(8,13,8,0,43,0,g);B(9.4,1.2,9.4,0,49.5,0,g);const c=new THREE.Mesh(new THREE.ConeGeometry(6.4,12,4),m);c.position.set(0,56,0);c.rotation.y=Math.PI/4;g.add(c);for(const s of[-1,1]){B(2,6,2,s*5.6,41,0,g);B(1.4,3,.4,s*1.6,45,4.1,g,eye)}B(3,1.4,.5,0,34.5,5.1,g,eye);
  const legs=[];for(const[x,z]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const h=new THREE.Group();h.position.set(x*6,32,z*3.5);g.add(h);B(3,17,3,0,-8,0,h);const k=new THREE.Group();k.position.y=-16;h.add(k);B(2.2,16,2.2,0,-7,0,k);B(4.6,2,5.4,0,-15,0,k);legs.push([h,k,x*z])}
  let step=0;keep.ticks.push(t=>{const u=t*.055%2,dir=u<1?1:-1,q=u<1?u:2-u;g.position.set(-90+q*180,-2+Math.abs(Math.sin(t*1.1))*.9,-118);g.rotation.y=dir*.5;g.rotation.z=Math.sin(t*1.1)*.02;for(const[h,k,s]of legs){const a=Math.sin(t*1.1+(s>0?0:Math.PI));h.rotation.z=a*.24*dir;k.rotation.z=-Math.max(0,a)*.34*dir}
    const n=Math.floor(t*1.1/Math.PI);if(n!==step){step=n;if(running&&!paused){S.walker();mv.dip+=.02}}})})();
endArea();
