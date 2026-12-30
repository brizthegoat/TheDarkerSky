/* ---------- thirteen more guns. Numbers first, then how each one is put together ---------- */
Object.assign(GUNS,{
 revolver:{name:'Judgement .44',mag:6,res:54,rate:.36,body:145,head:330,kick:.05,spread:.012,reload:2.1,zoom:26,ads:13,move:1,auto:false,pierce:2,snd:['ballista',1.18],w:2},
 hornet:{name:'Hornet machine pistol',mag:20,res:200,rate:.052,body:26,head:58,kick:.011,spread:.034,reload:1.4,zoom:20,ads:17,move:1.06,auto:true,snd:['smg',1.16],w:2},
 dockside:{name:'Dockside drum gun',mag:50,res:250,rate:.082,body:36,head:78,kick:.012,spread:.03,reload:2.6,zoom:22,ads:12,move:.97,auto:true,snd:['smg',.86],w:2},
 garrison:{name:'Garrison rifle',mag:8,res:96,rate:.2,body:120,head:290,kick:.034,spread:.014,reload:1.7,zoom:30,ads:12,move:.97,auto:false,snd:['rifle',.9],w:2},
 viper:{name:'Viper carbine',mag:28,res:196,rate:.078,body:40,head:92,kick:.012,spread:.022,reload:1.9,zoom:28,ads:15,move:1.02,auto:true,snd:['rifle',1.16],w:2},
 warden:{name:'Warden battle rifle',mag:20,res:140,rate:.15,body:92,head:215,kick:.026,spread:.019,reload:2.5,zoom:32,ads:10,move:.93,auto:true,snd:['rifle',.82],w:2},
 cattleman:{name:'Cattleman lever gun',mag:9,res:72,rate:.52,body:190,head:460,kick:.045,spread:.015,reload:3,zoom:28,ads:13,move:1,auto:false,pierce:2,snd:['ballista',1.08],w:2},
 longfellow:{name:'Longfellow sniper',mag:5,res:40,rate:1.25,body:620,head:1900,kick:.09,spread:.09,reload:3,zoom:53,ads:8,move:.92,auto:false,pierce:5,scope:true,snd:['ballista',.84],w:1},
 double:{name:'Double Trouble',mag:2,res:46,rate:.24,body:46,head:66,kick:.1,spread:.09,reload:1.7,zoom:14,ads:14,move:1.02,auto:false,pellets:12,range:16,snd:['shotgun',.92],w:2},
 sweeper:{name:'Street Sweeper',mag:12,res:72,rate:.26,body:26,head:40,kick:.05,spread:.085,reload:3.2,zoom:14,ads:9,move:.92,auto:true,pellets:8,range:20,snd:['shotgun',1.12],w:1},
 buzzcut:{name:'Buzzcut heavy MG',mag:120,res:360,rate:.05,body:38,head:84,kick:.011,spread:.042,reload:4.6,zoom:22,ads:6,move:.8,auto:true,snd:['lmg',1.14],w:1},
 thumper:{name:'Thumper launcher',mag:6,res:30,rate:.7,body:0,head:0,kick:.07,spread:0,reload:3.6,zoom:16,ads:10,move:.9,auto:false,launcher:true,snd:['shotgun',.74],w:1},
 triad:{name:'Triad burst rifle',mag:27,res:189,rate:.36,gap:.058,burst:3,body:66,head:150,kick:.011,spread:.012,reload:2,zoom:30,ads:13,move:1,auto:false,w:2},
 rivet:{name:'Rivet gun',mag:36,res:216,rate:.125,body:82,head:150,kick:.012,spread:.018,reload:2.6,zoom:20,ads:12,move:.98,auto:true,pierce:3,w:1.6},
 widow:{name:'Widow crossbow',mag:1,res:36,rate:.4,body:900,head:2400,kick:.02,spread:.004,reload:1.25,zoom:34,ads:13,move:1.02,auto:false,splash:2.3,w:1.4},
 hammer:{name:'Hammerfall rocket tube',mag:1,res:16,rate:.8,body:0,head:0,kick:.06,spread:0,reload:3,zoom:24,ads:8,move:.86,auto:false,launcher:'rocket',w:1},
 cinder:{name:'Cinder flamethrower',mag:120,res:360,rate:.055,body:17,head:20,kick:.002,spread:.05,reload:3.6,zoom:12,ads:9,move:.9,auto:true,flame:true,range:8.5,wide:.3,pierce:6,w:1.2},
 jester:{name:'Jester cannon',mag:8,res:56,rate:.62,body:0,head:0,kick:.05,spread:0,reload:2.8,zoom:16,ads:11,move:.97,auto:false,launcher:'pie',w:0},
 lamp:{name:'The Lamplighter',mag:12,res:108,rate:.48,body:1000,head:1500,kick:.03,spread:.008,reload:2.4,zoom:20,ads:12,move:1,auto:false,splash:3.2,w:0},
 coil:{name:'Storm coil',mag:8,res:64,rate:.85,body:1500,head:1900,kick:.05,spread:.006,reload:2.6,zoom:20,ads:12,move:.98,auto:false,bolt:true,pierce:10,wide:.32,w:.5}});
for(const[k,w]of Object.entries({smg:2,rifle:2,shotgun:2,ballista:2,lmg:1.5,ray:.6}))GUNS[k].w=w;
/* f,b: receiver front and back. hg: handguard. bl,br: barrel length and radius */
const SPECS={
 hornet:{f:.13,b:.12,h:.07,w:.046,m:'metal',hg:0,bl:.07,br:.011,mag:'stick',mz:-.09,ml:.19,grip:-.075,fore:.1,stock:'wire',nose:.03},
 dockside:{f:.17,b:.16,h:.075,w:.05,m:'metal',hg:.13,hm:'grip',bl:.24,br:.0125,mag:'drum',mz:.06,grip:-.1,fins:9,fore:.24,stock:'wood',nose:.05},
 garrison:{f:.13,b:.15,h:.06,w:.046,m:'worn',hg:.34,hm:'grip',bl:.13,br:.0115,mag:'none',mz:.02,grip:0,stock:'rifle',gas:true},
 viper:{f:.17,b:.15,h:.08,w:.05,m:'dark',hg:.19,hm:'dark',bl:.12,br:.011,mag:'curve',mz:.03,grip:-.1,stock:'solid',carry:true,rail:true,nose:.05},
 warden:{f:.2,b:.17,h:.085,w:.056,m:'olive',hg:.22,hm:'olive',bl:.2,br:.0135,mag:'box',mz:.06,grip:-.11,stock:'solid',rail:true,vents:5,nose:.07,gas:true},
 cattleman:{f:.1,b:.13,h:.075,w:.042,m:'brass',hg:.2,hm:'grip',bl:.26,br:.0125,mag:'none',mz:0,grip:0,stock:'rifle',tubemag:true,lever:true,kind:'shell'},
 longfellow:{f:.16,b:.18,h:.065,w:.048,m:'dark',hg:.24,hm:'olive',bl:.4,br:.012,mag:'none',mz:.02,grip:0,stock:'rifle',scope:.13,bolt:true,kind:'bolt',nose:.08},
 double:{f:.07,b:.12,h:.075,w:.06,m:'steel',hg:.2,hm:'grip',bl:.2,br:.0155,twin:true,mag:'none',mz:.05,grip:0,stock:'rifle',kind:'shell',still:true},
 sweeper:{f:.2,b:.16,h:.09,w:.06,m:'dark',hg:.12,hm:'metal',bl:.2,br:.017,mag:'drum',big:true,mz:.07,grip:-.11,fore:.27,stock:'wire',vents:4},
 buzzcut:{f:.26,b:.2,h:.1,w:.07,m:'metal',hg:.06,hm:'dark',bl:.4,br:.017,shroud:true,mag:'crate',mz:.1,grip:-.14,stock:'solid',kind:'belt',bipod:true,nose:.06},
 thumper:{f:.09,b:.14,h:.08,w:.056,m:'worn',hg:0,bl:.3,br:.03,cyl6:true,mag:'none',mz:.1,grip:-.1,fore:.3,stock:'solid',kind:'shell',still:true},
 triad:{f:.17,b:.2,h:.08,w:.05,m:'olive',hg:.21,hm:'dark',bl:.17,br:.0115,mag:'curve',mz:.05,grip:-.09,stock:'solid',rail:true,vents:4,nose:.05},
 rivet:{f:.18,b:.12,h:.1,w:.064,m:'metal',hg:0,bl:.11,br:.021,mag:'drum',big:true,mz:.03,grip:-.11,fore:.15,stock:'wire',nose:.02,air:true},
 widow:{f:.2,b:.16,h:.05,w:.042,m:'worn',hg:.12,hm:'grip',bl:.03,br:.007,mag:'none',mz:0,grip:0,stock:'rifle',bow:true,kind:'shell',still:true},
 hammer:{f:.14,b:.3,h:.07,w:.06,m:'olive',hg:0,bl:.42,br:.048,mag:'none',mz:.05,grip:-.06,fore:.2,stock:'none',kind:'shell',still:true,rocket:true},
 cinder:{f:.16,b:.15,h:.07,w:.052,m:'worn',hg:.08,hm:'dark',bl:.3,br:.014,mag:'none',mz:0,grip:-.1,fore:.2,stock:'wire',tanks:true},
 jester:{f:.16,b:.17,h:.09,w:.066,m:'brass',hg:0,bl:.3,br:.05,cyl6:true,mag:'none',mz:.1,grip:-.1,fore:.2,stock:'rifle',kind:'shell',still:true,bells:true},
 lamp:{f:.17,b:.15,h:.08,w:.056,m:'brass',hg:.1,hm:'grip',bl:.2,br:.026,mag:'cell',mz:-.03,grip:-.1,stock:'rifle',nose:.04,globe:true},
 coil:{f:.18,b:.16,h:.085,w:.058,m:'brass',hg:0,bl:.3,br:.012,coils:true,mag:'cell',mz:-.02,grip:-.1,stock:'wood',nose:.03}};
function buildSpec(s,g,u,K){const{B,tube,bore,guard,screw,irons,mag,slide,pump,cover}=K,MT={metal,dark,steel,worn,olive,brass,grip},m=MT[s.m],h=s.h,w=s.w,f=s.f,b=s.b,top=h*.55,end=f+s.hg;
  slab3([[-b,-h*.45],[-b,h*.35],[-b+.025,top],[f-.025,top],[f,h*.36],[f,-h*.42]],w,m,g);B(w*1.04,.006,(f+b)*.8,dark,0,-h*.1,(b-f)/2);for(const z of[-f*.6,b*.5])screw(w/2+.002,-h*.28,z);
  B(.004,h*.34,.07,s.m==='steel'?dark:steel,w/2+.001,h*.18,-.02,slide);if(!s.bolt&&!s.lever)B(.03,.012,.016,steel,w/2+.012,h*.22,.01,slide);
  if(s.hg){slab3([[f,-h*.4],[f,h*.38],[f+.02,h*.46],[end-.015,h*.4],[end,h*.2],[end,-h*.34]],w+(s.hm==='grip'?.006:.002),MT[s.hm],g,.007);for(let i=0;i<(s.vents||0);i++)B(w+.006,.01,.024,M.black,0,h*.06,-f-.035-i*.042)}
  const bz=-(end+s.bl/2-.01),by=h*.12;if(s.twin)for(const x of[-.017,.017])tube(s.br,s.bl+.18,metal,by,bz+.09,g,x);else tube(s.br,s.bl,s.br>.02?worn:metal,by,bz);const tip=end+s.bl-.01;if(s.twin)for(const x of[-.017,.017]){const c=tube(s.br*.72,.004,M.black,by,-tip-.001,g,x)}else bore(s.br*.65,by,-tip-.001);
  if(s.nose){tube(s.br*1.75,s.nose,worn,by,-tip+s.nose/2-.004);for(let i=0;i<3;i++)B(s.br*3.7,.004,.006,M.black,0,by,-tip+.012+i*.014)}
  if(s.gas)tube(.0085,s.hg*.7+.1,dark,h*.44,-(f+s.hg*.55));if(s.tubemag)tube(.0125,s.bl+s.hg,dark,-h*.18,-(f+(s.bl+s.hg)/2-.03));
  if(s.fins)for(let i=0;i<s.fins;i++)tube(s.br*1.7,.005,worn,by,-(end+.02+i*.013));if(s.shroud){tube(.031,s.bl*.62,dark,by,-(end+s.bl*.3));for(let i=0;i<6;i++)for(const a of[0,1.05,2.1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.065,8),M.black);c.position.set(0,by,-(end+.03+i*.036));c.rotation.z=a;g.add(c)}}
  if(s.coils){for(let i=0;i<6;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.036-i*.003,.007,8,20),i%2?brass:arcM);t.position.set(0,by,-(end+.04+i*.042));g.add(t)}for(const x of[-1,1])rod(x*.03,by+.02,-end,x*.012,by+.012,-tip+.01,.004,steel,g);const t=new THREE.Mesh(new THREE.SphereGeometry(.02,14,10),arcM);t.position.set(0,by,-tip-.012);g.add(t)}
  if(s.globe){const q=new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),M.glass);q.position.set(0,-h*.75,-(f+.045));q.scale.y=1.2;g.add(q);const e=new THREE.Mesh(new THREE.SphereGeometry(.026,12,9),arcM);e.position.copy(q.position);e.scale.y=1.7;g.add(e);for(const y of[-.06,.06]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.012,14),brass);c.position.set(0,-h*.75+y,-(f+.045));g.add(c)}tube(.036,.03,brass,h*.12,-(f+s.hg+.17));const z_=new THREE.Mesh(new THREE.CircleGeometry(.028,18),arcM);z_.position.set(0,h*.12,-(f+s.hg+.187));z_.rotation.y=Math.PI;g.add(z_)}
  if(s.air){tube(.024,.2,red,top+.03,.02);tube(.027,.012,steel,top+.03,-.06);rod(.03,top+.03,.1,.04,-h*.1,.05,.006,M.rubber,g)}
  if(s.bow){const z0=-(end-.02);for(const x of[-1,1]){let px=0,pz=z0;for(let i=1;i<=5;i++){const k=i/5,nx=x*.235*k,nz=z0+.115*k*k;rod(px,.012,pz,nx,.012,nz,.0105-.0012*i,i<2?steel:dark,g);px=nx;pz=nz}rod(px,.012,pz,0,.03,-.02,.0022,M.linen,g);tube(.013,.02,brass,.012,pz,g,px)}tube(.0055,.36,steel,.036,-.2,mag);const t=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.05,10),red);t.rotation.x=Math.PI/2;t.position.set(0,.036,-.39);mag.add(t)}
  if(s.bells){for(let i=0;i<5;i++)tube(.0535,.028,i%2?red:M.white2,by,-(end+.03+i*.055));const c=new THREE.Mesh(new THREE.TorusGeometry(.062,.013,10,26),brass);c.position.set(0,by,-tip);g.add(c);for(let i=0;i<6;i++){const a=i*1.047,b_=new THREE.Mesh(new THREE.SphereGeometry(.015,12,9),brass);b_.position.set(Math.cos(a)*.083,by+Math.sin(a)*.083,-tip+.012);g.add(b_)}for(const x of[-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(.02,.1,10),x>0?red:zap);h.position.set(x*.045,top+.035,b*.55);h.rotation.z=-x*.7;g.add(h)}}
  if(s.rocket){tube(.058,.1,worn,by,-tip+.05);tube(.055,.08,worn,by,b-.02);const c=new THREE.Mesh(new THREE.ConeGeometry(.036,.1,14),brass);c.rotation.x=-Math.PI/2;c.position.set(0,by,-tip-.03);mag.add(c);for(const q of[-.1,.12])tube(.053,.018,dark,by,q);tube(.047,.42,m,by,b*.2)}
  if(s.tanks){for(const x of[-.036,.036]){tube(.034,.24,red,-h*.42-.05,.0,g,x);tube(.036,.012,steel,-h*.42-.05,-.09,g,x);tube(.036,.012,steel,-h*.42-.05,.08,g,x)}rod(0,-h*.4,-.12,0,by-.03,-(end+.2),.007,brass,g);tube(.024,.09,dark,by,-tip+.045);const e=new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),M.ember);e.position.set(0,by-.035,-tip+.0);g.add(e);const q=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.16,14),red);q.position.set(0,-h*.42-.06,-.02);q.visible=false;mag.add(q)}
  if(s.cyl6){const c=new THREE.Mesh(new THREE.CylinderGeometry(.062,.062,.13,18),dark);c.rotation.x=Math.PI/2;c.position.set(0,-h*.12,-f+.02);g.add(c);for(let i=0;i<6;i++){const q=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.135,12),brass);q.rotation.x=Math.PI/2;q.position.set(Math.cos(i*1.047)*.038,-h*.12+Math.sin(i*1.047)*.038,-f+.02);g.add(q)}}
  if(s.rail)for(let i=0;i<9;i++)B(.022,.007,.009,dark,0,top+.004,b*.5-i*.024);if(s.carry){B(.018,.016,.13,dark,0,top+.036,.0);for(const z of[-.055,.055])B(.014,.034,.016,dark,0,top+.018,z)}
  if(s.grip){const q=s.grip;slab3([[q,-h*.4],[q-.03,-h*.4-.115],[q-.077,-h*.4-.105],[q-.05,-h*.4]],.036,s.m==='dark'||s.m==='metal'?dark:grip,g,.008);guard(-q-.022,-h*.43);u.gz=-q+.035}else{guard(.045,-h*.44);u.gz=.15}
  if(s.stock==='rifle')slab3([[-b+.04,-h*.42],[-b+.04,h*.12],[-b,h*.2],[-b-.07,-h*.05],[-b-.27,-h*.2],[-b-.28,-h*.2-.135],[-b-.24,-h*.2-.14],[-b-.09,-h*.42-.045],[-b,-h*.42-.012]],.044,grip,g,.01);
  else if(s.stock==='wood')slab3([[-b,h*.2],[-b-.24,0],[-b-.25,-.13],[-b-.21,-.13],[-b-.07,-h*.45],[-b,-h*.4]],.042,grip,g,.009);
  else if(s.stock==='solid'){slab3([[-b,h*.32],[-b-.23,h*.28],[-b-.24,-.105],[-b-.2,-.105],[-b-.12,-h*.35],[-b,-h*.32]],.042,m===brass?grip:m,g,.008);B(.046,.12,.014,M.rubber,0,-.03,b+.245)}
  else if(s.stock==='wire'){for(const x of[-.018,.018])tube(.0055,.2,steel,h*.1,b+.1,g,x);B(.044,.075,.012,steel,0,-.045,b+.2)}
  if(s.fore)slab3([[s.fore,-h*.3],[s.fore+.012,-h*.3-.09],[s.fore-.028,-h*.3-.09],[s.fore-.03,-h*.3]],.032,grip,g,.007);if(s.bipod)for(const x of[-1,1]){const l=B(.008,.19,.01,steel,x*.05,-.09,-(end+.24));l.rotation.z=x*.5}
  const z=-s.mz,y=-h*.42;if(s.mag==='stick'){B(.026,s.ml,.034,metal,0,y-s.ml/2+.01,z,mag);B(.03,.012,.04,dark,0,y-s.ml,z,mag)}
  else if(s.mag==='curve')for(let i=0;i<4;i++){const q=B(.027,.055,.058,worn,0,y-.02-i*.044,z-i*i*.007,mag);q.rotation.x=.08+i*.1}
  else if(s.mag==='box'){B(.036,.13,.075,worn,0,y-.05,z,mag);for(let i=0;i<3;i++)B(.039,.005,.06,dark,0,y-.03-i*.03,z,mag);B(.04,.012,.08,dark,0,y-.115,z,mag)}
  else if(s.mag==='drum'){const r=s.big?.098:.078,c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.055,26),worn);c.rotation.z=Math.PI/2;c.position.set(0,y-r+.012,z);mag.add(c);for(const x of[-.03,.03]){const q=new THREE.Mesh(new THREE.CylinderGeometry(r*.35,r*.35,.004,16),brass);q.rotation.z=Math.PI/2;q.position.set(x,y-r+.012,z);mag.add(q)}}
  else if(s.mag==='crate'){B(.12,.13,.16,olive,-.05,y-.06,z,mag);B(.124,.012,.164,dark,-.05,y,z,mag);for(let i=0;i<6;i++)tube(.0055,.055,brass,-.01-i*.006,y+.022,mag,-.1+i*.016)}
  else if(s.mag==='cell'){tube(.024,.1,arcM,y-.03,z,mag);for(const q of[-.045,0,.045])tube(.029,.014,brass,y-.03,z+q,mag)}
  if(s.kind==='shell'){if(s.cyl6){const q=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.07,12),brass);q.position.set(0,-.09,-.06);mag.add(q)}else{tube(.0105,.05,s.lever?brass:red,-.07,-.03,mag);tube(.0112,.014,brass,-.07,0,mag)}}
  if(s.kind==='bolt'){for(let i=0;i<5;i++){tube(.0055,.055,brass,.09+i*.013,-.02,mag)}B(.012,.07,.004,steel,0,.115,.01,mag);tube(.009,.13,steel,h*.2,b*.35,slide);const k=B(.05,.009,.009,steel,.036,h*.14,b*.5,slide);k.rotation.z=-.5;const q=new THREE.Mesh(new THREE.SphereGeometry(.011,12,9),steel);q.position.set(.062,-.002,b*.5);slide.add(q)}
  if(s.lever){pump.position.set(0,0,0);const t=new THREE.Mesh(new THREE.TorusGeometry(.036,.006,7,18),steel);t.scale.set(1,1,1.5);t.rotation.y=Math.PI/2;t.position.set(0,-h*.42-.045,.115);pump.add(t);B(.008,.012,.12,steel,0,-h*.44,.05,pump)}
  if(s.scope){const sy=top+s.scope*.36;tube(.019,.2,dark,sy,-.01);tube(.027,.05,dark,sy,-.12);tube(.024,.035,dark,sy,.1);for(const q of[-.06,.05]){B(.014,.03,.018,metal,0,sy-.028,q);tube(.0225,.014,metal,sy,q)}const l=new THREE.Mesh(new THREE.CircleGeometry(.021,18),M.pane);l.position.set(0,sy,.119);g.add(l);u.sight=sy}
  else{const iy=top+(s.carry?.058:.018);irons(-(s.twin?tip-.03:end-.01),b*.55,iy);u.sight=iy+.007}
  u.kind=s.kind||'mag';u.still=!!s.still;u.lever=!!s.lever;u.muzzle=-tip-.03;u.rest.set(-.018,s.fore?-h*.3-.07:-h*.4-.025,-(s.fore||f+s.hg*.55+.02));if(!s.hg&&!s.fore)u.rest.set(-.022,-.1,.05);
  u.magAt.set(-.005,s.kind==='shell'?-.08:s.kind==='bolt'?.1:y-.12,s.kind==='shell'?-.03:z);if(s.kind==='bolt')u.magAt.z=-.01;u.charge.set(s.kind==='bolt'?.06:.045,h*.2,s.kind==='bolt'?b*.5:.01);u.travel=s.kind==='bolt'?.09:.07}
function buildRevolver(g,u,K){const{B,tube,bore,guard,irons,mag}=K;slab3([[-.05,-.02],[-.05,.045],[.06,.045],[.075,.03],[.075,-.02]],.034,steel,g,.006);tube(.0135,.17,steel,.028,-.155);tube(.009,.13,steel,.002,-.14);B(.012,.012,.17,steel,0,.045,-.155);bore(.0085,.028,-.242);const c=new THREE.Mesh(new THREE.CylinderGeometry(.031,.031,.07,20),worn);c.rotation.x=Math.PI/2;c.position.set(0,.012,-.02);mag.add(c);for(let i=0;i<6;i++){const q=new THREE.Mesh(new THREE.CylinderGeometry(.0065,.0065,.072,10),brass);q.rotation.x=Math.PI/2;q.position.set(Math.cos(i*1.047)*.02,.012+Math.sin(i*1.047)*.02,-.019);mag.add(q);B(.007,.008,.05,dark,Math.cos(i*1.047+.52)*.031,.012+Math.sin(i*1.047+.52)*.031,-.026,mag)}
  slab3([[-.04,.02],[-.03,-.03],[-.055,-.09],[-.07,-.15],[-.12,-.145],[-.115,-.08],[-.095,-.01],[-.08,.025]],.036,grip,g,.01);const h=B(.01,.032,.016,dark,0,.055,.055);h.rotation.x=-.6;guard(.012,-.02);irons(-.23,.035,.056);u.sight=.063;u.muzzle=-.26;u.rest.set(-.022,-.1,.05);u.elbow.set(-.24,-.33,.4);u.magAt.set(-.03,-.05,-.02);u.charge.set(0,.05,.05);u.travel=.0;u.gz=.09}
