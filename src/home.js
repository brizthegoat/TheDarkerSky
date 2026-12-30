/* ==================== AREA 1: home, the street and the woods ==================== */
const HILLS=(g,s,h,color)=>{g.fillStyle=color;g.beginPath();g.moveTo(0,s);for(let x=0;x<=s;x+=8)g.lineTo(x,s*h-Math.abs(Math.sin(x*TAU/s*3)*9+Math.sin(x*TAU/s*11)*4)-sr()*7);g.lineTo(s,s);g.fill()};
const nightSky=canvasTex(1024,(g,s)=>{const k=g.createLinearGradient(0,0,0,s/2);k.addColorStop(0,'#03060d');k.addColorStop(.7,'#0a1220');k.addColorStop(1,'#1a2230');g.fillStyle=k;g.fillRect(0,0,s,s);
  
  const m=g.createRadialGradient(660,300,4,660,300,70);m.addColorStop(0,'rgba(200,214,240,.55)');m.addColorStop(1,'rgba(120,150,200,0)');g.fillStyle=m;g.fillRect(560,200,200,200);g.fillStyle='#e6ebf5';g.beginPath();g.ellipse(660,300,9,18,0,0,TAU);g.fill();
  for(let i=0;i<70;i++)softCloud(g,sr()*s,330+sr()*150,30+sr()*70,5+sr()*16,sr()<.5?'#5a6880':'#04070c',.16+sr()*.2);HILLS(g,s,.505,'#070b10')});
beginArea({name:'home',bare:'grass',pois:[['Your house',0,7],['Backyard',1,18],['Woods',-2,36],['Draft truck',56,-24]],bounds:[-70,70,-52,51],spawn:[-.4,10,.95],fog:0x0c121c,density:.017,hemi:[0x8ea6cc,0x2a2018,.5],sun:[0xaec4ee,1,-18,38,-30],sky:nightSky,
  /* bare ground they can dig out of. Indoors they only come through windows */
  spawns:[[-14,-15],[14,-15],[-14,-3],[13,-4],[0,-14],[-12,5],[-33,-36],[34,-37],[-33,-21],[33,-21],[-12,-37],[9.5,-36],[-25,-24],[0,-33],[-62,-36],[62,-37],[-60,-22],[37,-24],[-45,-10],[45,-12],[-27,-7],[34,-5],[-58,-10],[60,-8],
   [-14,18],[13,17],[-23.4,27.4],[24.5,29],[-24,46],[19.5,46.5],[5,27.5],[-14,40],[8,46],[3,22]]});
{const q=new Float32Array(1500*3);for(let i=0;i<1500;i++){const a=sr()*TAU,y=.12+sr()*.88,r=Math.sqrt(1-y*y);q.set([Math.cos(a)*r*235,y*235,Math.sin(a)*r*235],i*3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q,3));const st=new THREE.Points(g,new THREE.PointsMaterial({color:0xb8c4dc,size:1.3,sizeAttenuation:false,fog:false,transparent:true,opacity:.75,depthWrite:false}));st.userData.live=true;root.add(st)}
{const gr=put(new THREE.PlaneGeometry(260,260),M.grass,0,0,0);gr.rotation.x=-Math.PI/2;gr.castShadow=false}

/* ---- walls with real openings. axis 'x' runs along x at a fixed z ---- */
const HH=3.2;
function piece(axis,fixed,a,b,y0,y1,t,m){if(b-a<.01||y1-y0<.01)return;const c=(a+b)/2,y=(y0+y1)/2;axis==='x'?box(b-a,y1-y0,t,m,c,y,fixed):box(t,y1-y0,b-a,m,fixed,y,c)}
function block(axis,fixed,a,b,y0,y1,t,extra){const c=(a+b)/2;axis==='x'?collider(b-a,y0,y1,t,c,fixed,extra):collider(t,y0,y1,b-a,fixed,c,extra)}
/* ops: {c,w,y0,y1,win}. layers: [offset, thickness, material] */
function wallRun(axis,fixed,a,b,ops,layers,t,o){o=o||{};let at=a;const each=(p,q,y0,y1)=>layers.forEach(([off,th,m])=>piece(axis,fixed+off,p,q,y0,y1,th,m));
  for(const w of ops.sort((p,q)=>p.c-q.c)){const l=w.c-w.w/2,r=w.c+w.w/2,y0=w.y0||0,y1=w.y1||2.3;
    each(at,l,0,HH);block(axis,fixed,at,l,0,HH,t,TALL);each(l,r,0,y0);each(l,r,y1,HH);block(axis,fixed,l,r,y1,HH,t,TALL);
    if(w.win){block(axis,fixed,l,r,0,HH,t,{noClimb:true,shot:y0})}
    const g=axis==='x'?group(w.c,fixed,0):group(fixed,w.c,Math.PI/2),W=w.w,T=t+.08,fr=w.frame||M.white;
    for(const s of[-1,1])box(.1,y1-y0+.1,T,fr,s*(W/2+.01),(y0+y1)/2,0,g);box(W+.2,.12,T,fr,0,y1+.02,0,g);
    if(w.entry){const s=w.out;entry({x:axis==='x'?w.c:fixed,z:axis==='x'?fixed:w.c,ry:axis==='x'?(s>0?0:Math.PI):s*Math.PI/2,w:W,y0,y1,room:w.room});box(W+.26,.08,T+.14,fr,0,y0-.02,0,g)}
    else if(w.win){box(W+.26,.08,T+.14,fr,0,y0-.02,0,g);const gl=box(W,y1-y0,.02,M.glass,0,(y0+y1)/2,0,g);gl.castShadow=false;box(.05,y1-y0,.05,fr,0,(y0+y1)/2,0,g);box(W,.05,.05,fr,0,(y0+y1)/2,0,g);
      if(w.boards)for(let i=0;i<w.boards;i++){const bd=box(W+.5,.2,.05,M.dark,0,y0+.25+i*.42,-w.out*(t/2+.05),g);bd.rotation.z=(sr()-.5)*.3}
      if(w.curtain){for(const s of[-1,1])soft(W*.24,y1-y0+.35,.1,w.curtain,s*(W/2-.02),(y0+y1)/2-.03,w.out*(t/2+.1),g,.04);rod(-W/2-.25,y1+.18,w.out*(t/2+.1),W/2+.25,y1+.18,w.out*(t/2+.1),.02,M.black,g)}}
    at=r}
  each(at,b,0,HH);block(axis,fixed,at,b,0,HH,t,TALL)}
/* outside walls: brick or siding out, paint in. s = which way is indoors */
const outer=(axis,fixed,a,b,s,inn,ops)=>{ops.forEach(o=>o.out=axis==='x'?s:s);wallRun(axis,fixed,a,b,ops,[[-s*.08,.18,M.brick],[s*.1,.1,inn]],.32)};
const inner=(axis,fixed,a,b,ma,mb,ops)=>{ops.forEach(o=>o.out=1);wallRun(axis,fixed,a,b,ops,[[-.05,.1,ma],[.05,.1,mb]],.2)};
const win=(c,w,curtain,boards,y0,y1)=>({c,w,win:true,y0:y0||1.05,y1:y1||2.3,curtain,boards});
const way=(c,w)=>({c,w,win:true,entry:true,y0:.95,y1:2.3});

/* ---- your house ---- */
outer('x',0,-9,-.5,1,M.paintB,[win(-6.5,2,M.linen),win(-3,1.6,M.linen)]);outer('x',0,-.5,4.5,1,M.paintA,[{c:3,w:1.4}]);outer('x',0,4.5,9,1,M.paintC,[win(6.9,1.7,M.blue)]);
outer('x',14,-9,1,-1,M.wall,[way(-7,1.7),{c:-1.2,w:1.4}]);outer('x',14,1,9,-1,M.paintD,[way(3.4,1.5),win(8,1.1,M.linen,2)]);
outer('z',-9,0,6,1,M.paintB,[way(3,1.7)]);outer('z',-9,6,14,1,M.wall,[way(7.4,1.4)]);
outer('z',9,0,6,-1,M.paintC,[way(2.7,1.5)]);outer('z',9,6,9.5,-1,M.tileB,[win(7.75,.8,null,0,1.6,2.3)]);outer('z',9,9.5,14,-1,M.paintD,[way(11.6,1.5)]);
inner('x',6,-9,-.5,M.paintB,M.wall,[{c:-3,w:1.4}]);inner('x',6,-.5,1,M.paintA,M.wall,[]);inner('x',6,1,4.5,M.paintA,M.paintA,[]);inner('x',6,4.5,5,M.paintC,M.paintA,[]);inner('x',6,5,9,M.paintC,M.tileB,[]);
inner('z',1,6,9.5,M.wall,M.paintA,[{c:7.75,w:2.3,y1:2.5}]);inner('z',1,9.5,14,M.wall,M.paintD,[]);
inner('x',9.5,1,5,M.paintA,M.paintD,[{c:3,w:1.4}]);inner('x',9.5,5,9,M.tileB,M.paintD,[]);
inner('z',5,6,9.5,M.paintA,M.tileB,[{c:7.8,w:1.3}]);
inner('z',-.5,0,6,M.paintB,M.paintA,[{c:3,w:2.6,y1:2.5}]);inner('z',4.5,0,6,M.paintA,M.paintC,[{c:3.4,w:1.3}]);
floor(10,8,M.floor,-4,10,.012);floor(8,3.5,M.floor,3,7.75,.012,3);floor(8.5,6,M.tileK,-4.75,3,.013,2.4);floor(5,6,M.floor,2,3,.012);floor(4.5,6,M.carpet,6.75,3,.013,2);floor(4,3.5,M.tileB,7,7.75,.014,1.6);floor(8,4.5,M.carpet,5,11.75,.013,2);
{const c=floor(18,14,M.plaster,0,7,3.06,3);c.rotation.x=Math.PI/2}
/* skirting boards */
for(const[w,d,x,z]of[[5,.04,-6.4,5.85],[1.3,.04,-1.3,5.85],[.04,7.7,-8.82,10],[8.4,.04,-4.7,.18],[4.3,.04,6.8,5.86]])box(w,.16,d,M.white,x,.08,z);
/* gable roof, chimney, gutters, porch */
function gable(cx,cz,w,d,y,rise,m,wallM,parent,over){const o=over===undefined?.55:over,h=d/2+o,l=Math.hypot(h,rise*h/(d/2)),a=Math.atan2(rise,d/2);for(const s of[-1,1]){const r=box(w+2*o,.16,l,m,cx,y+rise-(rise*h/(d/2))/2+.06,cz+s*h/2,parent);r.rotation.x=s*a;}
  const tri=new THREE.Shape();tri.moveTo(-d/2,0);tri.lineTo(d/2,0);tri.lineTo(0,rise);for(const s of[-1,1]){const g=new THREE.ExtrudeGeometry(tri,{depth:.16,bevelEnabled:false});const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.2,uv.getY(i)/2.2);const t=put(g,wallM,cx+s*(w/2-.08)-.08,y,cz,parent);t.rotation.y=Math.PI/2}
  box(w+2*o,.12,.3,M.roof,cx,y+rise+.1,cz,parent)}
gable(0,7,18,14,HH,3.4,M.shingle,tint(M.white,0x9a968a));collider(18.8,HH,3.4,14.8,0,7,TALL);
box(1.5,4.6,1.3,M.brick,-9.2,5.2,10);box(1.7,.2,1.5,M.slab,-9.2,7.6,10);
for(const s of[-.62,14.62])box(19.2,.12,.14,M.white2,0,3.12,s);for(const[x,z]of[[-9.35,-.5],[9.35,-.5]])cyl(.05,.05,3.1,M.white2,x,1.55,z);
box(8.4,.08,3,M.slab,3,.03,-1.6);box(8.8,.16,3.2,M.shingle,3,2.86,-1.75).rotation.x=-.1;for(const x of[-.9,1.4,4.6,6.9]){box(.16,2.75,.16,M.white,x,1.37,-2.95);collider(.2,0,2.7,.2,x,-2.95,TALL)}
for(const[a,b]of[[-.9,1.4],[4.6,6.9]]){box(b-a,.08,.1,M.white,(a+b)/2,.95,-2.95);for(let x=a+.2;x<b;x+=.22)box(.05,.85,.05,M.white,x,.5,-2.95);collider(b-a,0,1,.12,(a+b)/2,-2.95)}
soft(1.5,.42,.55,M.white,6,.45,-.75,null,.06);soft(1.5,.6,.1,M.white,6,.85,-.5,null,.04);collider(1.5,0,.7,.6,6,-.7);lamp(3,2.68,-1.6,0xffc27a,1,11);sign(['WELCOME'],1.1,.6,'#6b5a3a','#241a0c',3,.09,-1).rotation.set(-Math.PI/2,0,Math.PI);

/* living room */
const flat=(w,d,m,x,z,y,ry)=>{const p=floor(w,d,m,x,z,y,w);p.rotation.z=ry||0;return p};
const mug=(x,y,z,m)=>{cyl(.04,.035,.09,m||M.white2,x,y+.045,z,null,10);put(new THREE.TorusGeometry(.028,.008,5,8),m||M.white2,x+.045,y+.045,z)};
const plate=(x,y,z,food)=>{cyl(.13,.09,.02,M.white2,x,y+.01,z,null,18);if(food===1){soft(.13,.05,.09,M.meat,x-.03,y+.045,z,null,.02);orb(.03,M.green,x+.06,y+.03,z+.03);orb(.03,M.green,x+.07,y+.03,z-.02);orb(.035,M.cheese,x+.02,y+.03,z+.07)}if(food===2)soft(.14,.05,.12,M.bread,x,y+.04,z,null,.02);box(.012,.006,.16,M.chrome,x+.18,y+.005,z);box(.012,.006,.16,M.chrome,x-.18,y+.005,z)};
const bottle=(x,y,z,m,h)=>{const k=h||.24;cyl(.035,.035,k*.65,m,x,y+k*.32,z,null,10);cyl(.013,.03,k*.35,m,x,y+k*.82,z,null,8)};
const books=(x,y,z,n,along)=>{let o=0;const cs=[M.red,M.teal,M.cloth,M.blue,M.green,M.yellow,M.black];for(let i=0;i<n;i++){const w=.03+sr()*.035,h=.2+sr()*.1;const b=along==='z'?box(.17,h,w,cs[sr()*7|0],x,y+h/2,z+o+w/2):box(w,h,.17,cs[sr()*7|0],x+o+w/2,y+h/2,z);if(sr()<.12)along==='z'?b.rotation.x=.2:b.rotation.z=.2;o+=w+.004}};
function shelf(x,z,w,ry,rows){const g=group(x,z,ry);const h=rows*.42+.1;for(const s of[-1,1])box(.05,h,.3,M.wood,s*w/2,h/2,0,g);box(w,h,.03,M.dark,0,h/2,.14,g);for(let r=0;r<=rows;r++)box(w,.04,.3,M.wood,0,.05+r*.42,0,g);const a=Math.abs(Math.cos(ry))>.7;collider(a?w:.34,0,h,a?.34:w,x,z,TALL);for(let r=0;r<rows;r++)a?books(x-w/2+.06,.09+r*.42,z-Math.cos(ry)*.03,Math.floor(w/.055*(.5+sr()*.35))):books(x-Math.sin(ry)*.03,.09+r*.42,z-w/2+.06,Math.floor(w/.055*(.5+sr()*.35)),'z')}
function sofa(x,z,ry,w,m){const g=group(x,z,ry);soft(w,.32,.95,m,0,.26,0,g,.08);const n=w>1.4?3:1,c=(w-.5)/n;for(let i=0;i<n;i++){soft(c-.02,.2,.72,m,-w/2+.25+c*(i+.5),.5,-.08,g,.07);const b=soft(c-.02,.5,.2,m,-w/2+.25+c*(i+.5),.78,.32,g,.08);b.rotation.x=-.15}soft(w,.75,.2,m,0,.55,.45,g,.08);for(const s of[-1,1])soft(.24,.62,.95,m,s*(w/2-.1),.36,0,g,.1);const a=Math.abs(Math.cos(ry))>.7;collider(a?w:1.05,0,.72,a?1.05:w,x,z);return g}
const picture=(x,y,z,ry,w,h,c1,c2)=>{const g=group(x,z,ry,y);box(w+.1,h+.1,.03,M.dark,0,0,0,g);const m=std({map:canvasTex(128,(q,s)=>{const k=q.createLinearGradient(0,0,0,s);k.addColorStop(0,c1);k.addColorStop(1,c2);q.fillStyle=k;q.fillRect(0,0,s,s);q.fillStyle='rgba(20,16,12,.7)';if(h>w){q.beginPath();q.ellipse(64,50,15,19,0,0,TAU);q.fill();q.beginPath();q.ellipse(64,122,36,46,0,0,TAU);q.fill()}else for(let i=0;i<4;i++){q.beginPath();q.moveTo(i*40-30,s);q.lineTo(i*40+10,50+sr()*30);q.lineTo(i*40+60,s);q.fill()}})});for(const s of[-1,1]){const p=put(new THREE.PlaneGeometry(w,h),m,0,0,s*.02,g);if(s<0)p.rotation.y=Math.PI}};
flat(3.6,4,M.rug,-5.6,10,.022);
sofa(-3.3,10,Math.PI/2,2.8,M.cloth);sofa(-4.95,12.35,.35,1.15,M.blue);
{const x=-5.3,z=10;soft(.9,.06,1.5,M.wood,x,.44,z,null,.02);soft(.75,.04,1.3,M.wood,x,.18,z,null,.01);for(const a of[-.38,.38])for(const b of[-.68,.68])box(.06,.42,.06,M.dark,x+a,.21,z+b);collider(.9,0,.48,1.5,x,z);
 /* pizza night, interrupted */
 box(.5,.03,.5,M.bread,x,.485,z-.35);const lid=box(.5,.5,.02,M.bread,x-.27,.72,z-.35);lid.rotation.y=Math.PI/2;lid.rotation.z=.2;const pz=cyl(.21,.21,.02,M.cheese,x,.51,z-.35,null,18);pz.scale.set(1,1,1);for(let i=0;i<8;i++){const a=i*.8;cyl(.024,.024,.012,M.red,x+Math.cos(a)*(.07+i%2*.07),.525,z-.35+Math.sin(a)*(.07+i%2*.07),null,8)}cyl(.225,.225,.014,M.bread,x,.503,z-.35,null,18);
 mug(x+.25,.47,z+.1);mug(x-.2,.47,z+.2,M.teal);bottle(x+.3,.47,z+.55,M.green);soft(.05,.03,.17,M.black,x+.05,.485,z+.15,null,.01);for(let i=0;i<3;i++)flat(.22,.3,[M.paper,M.red,M.teal][i],x-.12+i*.05,z+.52,.475+i*.004,.3+i*.5)}
/* fireplace with the family photos on the mantel */
box(.6,1.1,.35,M.brick,-8.55,.55,9.05);box(.6,1.1,.35,M.brick,-8.55,.55,10.95);box(.6,.4,2.25,M.brick,-8.55,1.3,10);box(.45,1.7,1.9,M.brick,-8.65,2.3,10);box(.05,1.1,1.6,M.black,-8.8,.55,10);box(.85,.1,2.6,M.wood,-8.5,1.53,10);box(.9,.06,2.3,M.slab,-8.4,.04,10);collider(.9,0,1.6,2.3,-8.5,10,TALL);
for(let i=0;i<3;i++)rod(-8.7+i*.12,.14+(i%2)*.1,9.6,-8.6+i*.05,.16+(i%2)*.1,10.4,.06,M.bark);fire(-8.55,.12,10,.75,1.15);for(const[z,h]of[[9.2,.24],[9.55,.18],[10.7,.22]])picture(-8.55,1.6+h/2+.03,z,Math.PI/2,h*.75,h,'#8a7c62','#3f3628');cyl(.1,.1,.2,M.wood,-8.55,1.7,10.15,null,14).rotation.z=Math.PI/2;
picture(-8.4,2.45,10,Math.PI/2,1.1,.75,'#54657a','#2f3b2c');
/* tv corner */
prop(2,.5,.5,M.wood,-6,6.5);collider(2,0,.5,.5,-6,6.5);soft(.95,.75,.45,M.dark,-6,.9,6.5,null,.05);box(.6,.5,.02,M.night,-6.1,.92,6.735).castShadow=false;for(const y of[1.05,.9])cyl(.03,.03,.03,M.chrome,-5.65,y,6.74,null,10).rotation.x=Math.PI/2;for(const s of[-1,1])rod(-6,1.27,6.5,-6+s*.3,1.75,6.45,.008,M.chrome);glowAt(-6,1,7.3,0x6f9ad8,.55,5,.35);
soft(.4,.12,.28,M.black,-6.7,.56,6.55,null,.03);for(let i=0;i<5;i++)box(.2,.03,.13,[M.red,M.blue,M.black][i%3],-5.2,.52+i*.032,6.5);
shelf(-3.55,13.62,1.4,0,5);
{cyl(.16,.18,.04,M.black,-8.45,.02,13.45);cyl(.02,.02,1.6,M.black,-8.45,.8,13.45);const sh=cyl(.13,.24,.3,M.lamp,-8.45,1.65,13.45,null,14);sh.castShadow=false;glowAt(-8.2,1.6,13.2,0xffb366,.8,9)}
const plant=(x,z,s)=>{cyl(.17*s,.12*s,.3*s,M.red,x,.15*s,z,null,12);const q=[];for(let k=0;k<11;k++){const a=k*.57+sr(),c=Math.cos(a),d=Math.sin(a),w=.13*s,r=(.3+sr()*.25)*s,y=.3*s;q.push([[-d*w,y,c*w],[d*w,y,-c*w],[c*r+d*w,y+(.7+sr()*.4)*s,d*r-c*w],[c*r-d*w,y+(.7+sr()*.4)*s,d*r+c*w]])}cards(q,M.tuft,x,z,0,1);collider(.4*s,0,.6*s,.4*s,x,z)};
plant(.55,13.5,1.1);plant(-8.4,8.6,.9);
picture(.86,1.75,11.4,Math.PI/2,.4,.5,'#8a7c62','#3f3628');picture(.86,1.7,12.1,Math.PI/2,.4,.5,'#7a8290','#2f3440');
prop(.9,.72,.4,M.wood,.55,10.4);collider(.5,0,.75,.95,.6,10.4);soft(.2,.1,.24,M.black,.6,.79,10.4,null,.03);
glowAt(-3.6,2.6,9.8,0xffb366,.8,12);cyl(.28,.12,.14,M.lamp,-3.6,2.98,9.8,null,16).castShadow=false;
/* the letter that starts all this */
sign(['YOU ARE HEREBY','ORDERED TO REPORT','THE TRUCK LEAVES','TONIGHT'],.22,.3,'#cfc6a8','#2a2015',.6,.86,10.12,.4).rotation.x=-.5;

/* kitchen */
{const z=.55;for(const[a,b]of[[-8.85,-5.55],[-4.65,-1.9]]){box(b-a,.86,.62,M.white,(a+b)/2,.43,z);box(b-a+.04,.05,.68,M.slab,(a+b)/2,.9,z);const n=Math.round((b-a)/.55);for(let i=0;i<n;i++){const x=a+(i+.5)*(b-a)/n;box((b-a)/n-.05,.6,.02,tint(M.white,0xb9b39f),x,.36,z+.32);box((b-a)/n-.05,.14,.02,tint(M.white,0xb9b39f),x,.77,z+.32);box(.1,.02,.03,M.chrome,x,.6,z+.34)}}
 collider(7,0,.93,.7,-5.38,z);
 /* stove with a pot still on */
 box(.88,.9,.64,M.white2,-5.1,.45,z);box(.66,.4,.02,M.pane,-5.1,.45,z+.33);box(.88,.18,.06,M.white2,-5.1,1,z-.28);for(const a of[-.2,.2])for(const b of[-.14,.14])cyl(.09,.09,.015,M.black,-5.1+a,.91,z+b,null,14);for(let i=0;i<4;i++)cyl(.02,.02,.02,M.black,-5.4+i*.2,.8,z+.33,null,8).rotation.x=Math.PI/2;
 cyl(.13,.12,.16,M.metal,-5.3,1,z+.13,null,16);cyl(.12,.12,.01,M.meat,-5.3,1.07,z+.13,null,16);rod(-5.17,1.04,z+.13,-4.95,1.05,z+.2,.012,M.black);cyl(.14,.11,.05,M.black,-4.9,.95,z-.13,null,16);for(const a of[-.04,.05])cyl(.05,.05,.012,M.white2,-4.9+a,.97,z-.13,null,10);
 box(1,.3,.45,M.metal,-5.1,2.25,.4);box(.35,.8,.3,M.metal,-5.1,2.75,.35);
 /* sink, dishes, groceries */
 box(.7,.03,.42,M.chrome,-6.6,.925,z);box(.6,.02,.32,M.black,-6.6,.935,z);rod(-6.6,.93,.33,-6.6,1.2,.33,.018,M.chrome);rod(-6.6,1.2,.33,-6.6,1.16,.5,.016,M.chrome);for(let i=0;i<5;i++)cyl(.12,.08,.015,M.white2,-7.3,.94+i*.017,z,null,16);for(let i=0;i<3;i++)mug(-7.6+i*.1,.925,z+.1,[M.red,M.white2,M.teal][i]);
 for(let i=0;i<4;i++)bottle(-8.7+i*.11,.925,.42,[M.green,M.red,M.yellow,M.black][i],.26);soft(.3,.2,.2,M.chrome,-4.3,1.02,.45,null,.04);box(.45,.03,.28,M.wood,-3.4,.94,z);soft(.3,.12,.13,M.bread,-3.45,1.01,z,null,.05);box(.16,.02,.02,M.chrome,-3.25,.97,z+.12);for(let i=0;i<4;i++)orb(.045,[M.red,M.green,M.yellow,M.red][i],-2.45+i%2*.1,.97,.5+(i>>1)*.1);
 soft(.28,.38,.2,M.bread,-2.15,1.1,.42,null,.02);bottle(-2.2,1.18,.42,M.green,.2);
 for(const[x,w]of[[-8.25,1.1],[-4.2,.7]]){box(w,.75,.34,M.white,x,2,.32);for(const s of[-1,1])box(w/2-.04,.66,.02,tint(M.white,0xb9b39f),x+s*w/4,2,.5)}
 /* fridge with notes on it */
 soft(.9,1.9,.75,M.white2,-8.4,.95,5.45,null,.06);collider(.95,0,1.9,.8,-8.4,5.45,TALL);box(.9,.02,.02,M.black,-8.4,1.3,5.07);for(const y of[1.55,.95])box(.03,.3,.04,M.chrome,-8.05,y,5.05);for(let i=0;i<5;i++){const p=box(.12,.15,.005,[M.paper,M.yellow,M.linen][i%3],-8.65+i%3*.18,1.45+(i>1?.22:0),5.068);p.rotation.z=(sr()-.5)*.3}
 soft(.4,.7,.35,M.metal,-7.55,.35,5.6,null,.06);collider(.4,0,.7,.35,-7.55,5.6)}
/* dinner on the table */
{const x=-5.2,z=3.3;soft(2.2,.07,1.15,M.wood,x,.75,z,null,.02);for(const a of[-1,1])for(const b of[-.48,.48])box(.09,.74,.09,M.wood,x+a*.98,.37,z+b);flat(.55,1.1,M.linen,x,z,.789);collider(2.2,0,.8,1.15,x,z);
 const chair=(cx,cz,ry,fallen)=>{const g=group(cx,cz,ry);if(fallen){g.rotation.set(-1.5,ry,0,'YXZ');g.position.y=.25}box(.44,.05,.44,M.wood,0,.45,0,g);for(const a of[-1,1])for(const b of[-1,1])box(.045,.45,.045,M.dark,a*.19,.22,b*.19,g);for(const a of[-1,1])box(.045,.55,.045,M.dark,a*.19,.75,.2,g);for(const y of[.68,.82,.96])box(.4,.07,.03,M.wood,0,y,.2,g)};
 chair(x-.55,z+.85,0);chair(x+.55,z+.9,.25);chair(x-.55,z-.85,Math.PI);chair(x+1.6,z-1.1,2.2,true);
 plate(x-.55,.785,z+.38,1);plate(x+.55,.785,z+.38,2);plate(x-.55,.785,z-.38,1);plate(x+.55,.785,z-.38);
 cyl(.24,.2,.03,M.chrome,x,.805,z,null,20);const c=orb(.13,M.meat,x,.89,z,null,.8);c.scale.z=1.25;for(const s of[-1,1]){orb(.055,M.meat,x+s*.1,.87,z+.12);rod(x+s*.1,.87,z+.12,x+s*.13,.93,z+.24,.018,M.bread)}for(let i=0;i<6;i++)orb(.03,i%2?M.cheese:M.green,x+Math.cos(i)*.19,.83,z+Math.sin(i)*.19);
 cyl(.13,.08,.09,M.wood,x-.85,.83,z+.02,null,14);for(let i=0;i<6;i++)orb(.04,M.green,x-.85+Math.cos(i)*.06,.88,z+Math.sin(i)*.06);soft(.26,.1,.13,M.bread,x+.85,.84,z,null,.04);
 for(const[a,b]of[[-.3,.42],[.8,.42],[-.3,-.42]])cyl(.035,.028,.12,M.glass,x+a,.85,z+b,null,10);bottle(x+.32,.785,z+.05,M.green,.3);for(const s of[-.28,.28]){cyl(.012,.012,.16,M.white2,x+s*.0+(s>0?.02:-.02),.87,z+s*1.3);}
 rod(x,3.05,z,x,2.2,z,.01,M.black);const sh=cyl(.08,.27,.2,M.teal,x,2.13,z,null,18);sh.castShadow=false;orb(.07,M.lamp,x,2.05,z).castShadow=false;glowAt(x,1.9,z,0xffc98a,1,10)}
picture(-7.2,1.8,5.86,0,.6,.45,'#7a5a40','#2f2a20');cyl(.17,.17,.04,M.white2,-1.4,2.2,5.86,null,20).rotation.x=Math.PI/2;box(.012,.12,.01,M.black,-1.4,2.25,5.835);box(.09,.012,.01,M.black,-1.36,2.2,5.835);

/* entry hall, with the ammo */
ammoCrate(.45,.75);soft(1.6,.42,.4,M.wood,1.6,.21,5.6,null,.04);collider(1.6,0,.44,.42,1.6,5.6);for(let i=0;i<3;i++){soft(.1,.09,.27,[M.black,M.dark,M.red][i],1.1+i*.35,.48,5.55,null,.03);soft(.1,.09,.27,[M.black,M.dark,M.red][i],1.23+i*.35,.48,5.58,null,.03)}
box(1.5,.1,.04,M.wood,1.6,1.75,5.84);for(let i=0;i<4;i++){rod(1+i*.4,1.75,5.82,1+i*.4,1.78,5.72,.012,M.chrome);if(i!==2)soft(.34,.95,.14,[M.army,M.blue,0,M.dark][i],1+i*.4,1.28,5.7,null,.06)}
flat(1.4,2.6,M.rug,3,2.4,.02);prop(.36,.75,1,M.wood,4.2,5.2);collider(.4,0,.75,1,4.2,5.2);bottle(4.2,.75,5.4,M.teal,.2);lamp(2,3,3,0xbfd6ff,.65,9);picture(-.36,1.75,5.2,Math.PI/2,.4,.5,'#8a7c62','#3f3628');
/* bedroom hallway */
flat(3.2,1,M.rug,3,7.7,.02);for(let i=0;i<4;i++)picture(1.6+i*.75,1.7+(i%2)*.12,6.13,0,.32,.42,'#8a7c62',['#3f3628','#2f3440'][i%2]);lamp(3,3,7.8,0xffc890,.6,8);prop(1,.72,.32,M.wood,4.3,9.2);collider(.9,0,.75,.34,4.35,9.2);
soft(.8,.38,.4,M.army,1.5,.2,9.15,null,.12);
/* parents' room */
function bed(x,z,w,l,ry,m,kid){const g=group(x,z,ry);box(w+.1,.3,l,M.wood,0,.2,0,g);soft(w,.24,l-.06,M.linen,0,.45,0,g,.08);const q=soft(w+.08,.14,l*.62,m,0,.56,-l*.18,g,.06);q.rotation.z=.01;box(w+.16,1.05,.09,M.wood,0,.55,l/2,g);if(kid)soft(.62,.13,.36,M.white2,0,.63,l/2-.32,g,.06);else for(const s of[-1,1]){const p=soft(.7,.15,.42,M.linen,s*w/4,.65,l/2-.35,g,.07);p.rotation.y=s*.12}const a=Math.abs(Math.cos(ry))>.7;collider(a?w+.1:l,0,.66,a?l:w+.1,x,z)}
bed(5.8,12.75,1.9,2.2,0,M.blue);for(const x of[4.45,7.15]){prop(.5,.55,.42,M.wood,x,13.55);collider(.5,0,.55,.42,x,13.55)}cyl(.09,.14,.2,M.lamp,7.15,.85,13.55,null,14).castShadow=false;cyl(.03,.06,.2,M.black,7.15,.65,13.55);glowAt(7.1,.95,13.2,0xffb366,.8,8);mug(4.4,.55,13.5);soft(.1,.05,.15,M.red,4.55,.58,13.6,null,.01);
prop(1.7,.85,.45,M.wood,6.6,9.9);collider(1.7,0,.88,.45,6.6,9.9);for(let i=0;i<6;i++)box(.5,.22,.02,M.dark,6.05+i%3*.55,.25+(i>2?.32:0),10.13);box(1,.8,.04,M.dark,6.6,1.55,9.62);box(.9,.7,.01,M.chrome,6.6,1.55,9.65);for(let i=0;i<4;i++)bottle(6.1+i*.1,.86,9.9,[M.teal,M.red,M.yellow,M.white2][i],.13);
soft(.62,2.1,1.5,M.wood,8.55,1.05,13.0,null,.03);collider(.65,0,2.1,1.5,8.55,13,TALL);box(.02,1.8,.02,M.black,8.23,1.05,13);const heap=(x,z,ms)=>ms.forEach((m,i)=>soft(.45,.12,.35,m,x+(sr()-.5)*.3,.07+i*.06,z+(sr()-.5)*.3,null,.05).rotation.y=sr()*3);heap(2,13.2,[M.linen,M.red,M.blue]);soft(.62,.55,.4,M.cloth,1.9,.28,12.2,null,.08);collider(.62,0,.55,.4,1.9,12.2);
picture(1.14,1.8,12.4,Math.PI/2,.9,.6,'#54657a','#2f3b2c');lamp(4.5,3,11.6,0xffc890,.5,9);flat(2.6,1.4,M.rug,5.8,11.2,.02);
/* kid's room */
bed(8.1,4.75,1.1,2.1,0,M.red,true);prop(1.5,.06,.6,M.wood,6.4,.55,.74);for(const a of[-.68,.68])box(.06,.72,.5,M.wood,6.4+a,.36,.55);collider(1.5,0,.78,.6,6.4,.55);cyl(.05,.08,.16,M.red,5.9,.85,.45);orb(.12,M.lamp,5.95,1.02,.5).castShadow=false;glowAt(5.95,1.1,.8,0xffd9a0,.7,7);orb(.12,M.blue,6.75,.95,.45);cyl(.02,.07,.08,M.wood,6.75,.8,.45);for(let i=0;i<3;i++)flat(.2,.28,M.paper,6.3+i*.08,.6,.775+i*.003,i*.4);
shelf(5.6,5.72,1.2,0,3);for(let i=0;i<14;i++){const s=.09;box(s,s,s,[M.red,M.blue,M.yellow,M.green][i%4],6.2+(i%4)*.11+(i>9?.3:0),s/2+(i>7&&i<12?s:0),2.6+(i>>2)%2*.12).rotation.y=sr()}orb(.13,M.red,5.3,.13,1.6);for(let i=0;i<5;i++)box(.2,.08,.07,i%2?M.teal:M.red,7.3+i*.23,.07,1.5+Math.sin(i)*.1).rotation.y=-Math.cos(i)*.35;
{const g=group(8.15,5.25,.3,.63);orb(.1,M.bread,0,.1,0,g,1.2);orb(.075,M.bread,0,.28,0,g);for(const s of[-1,1]){orb(.03,M.bread,s*.055,.34,0,g);orb(.035,M.bread,s*.1,.14,-.03,g);orb(.04,M.bread,s*.06,.02,-.08,g)}}
sign(['ROCKET','RANGERS'],.6,.8,'#1f2f4d','#d9a441',4.62,1.7,1.6,Math.PI/2);sign(['MONSTER','FAIR'],.55,.75,'#5a1d18','#d8c79a',4.62,1.7,5,Math.PI/2);flat(1.8,1.8,tint(M.rug,0x7a8fb0),6.6,2.4,.02,.4);lamp(6.8,3,3,0xffd9b0,.4,7);
/* bathroom */
{soft(.95,.55,2,M.white2,8.35,.29,7.6,null,.1);soft(.7,.06,1.7,M.wet,8.35,.53,7.6,null,.02);collider(.95,0,.58,2,8.35,7.6);rod(8.35,.55,6.45,8.35,.85,6.55,.025,M.chrome);rod(7.85,2.1,6.2,7.85,2.1,8.9,.015,M.chrome);soft(.06,1.75,.75,M.linen,7.85,1.2,8.5,null,.025);
 soft(.42,.4,.5,M.white2,6.5,.22,9,null,.1);cyl(.21,.17,.06,M.white2,6.5,.44,8.92,null,16);soft(.46,.42,.18,M.white2,6.5,.68,9.27,null,.05);collider(.46,0,.6,.7,6.5,9.05);cyl(.06,.06,.1,M.white2,6.05,.75,9.38,null,12).rotation.x=Math.PI/2;
 box(.95,.8,.45,M.white,6.2,.4,6.38);soft(1,.07,.5,M.white2,6.2,.83,6.38,null,.02);cyl(.16,.12,.03,M.chrome,6.2,.87,6.4,null,16);rod(6.2,.87,6.22,6.2,1.05,6.3,.018,M.chrome);collider(.95,0,.86,.5,6.2,6.38);box(.8,.8,.04,M.white,6.2,1.7,6.14);box(.7,.7,.01,M.chrome,6.2,1.7,6.17);
 mug(5.85,.865,6.4,M.teal);bottle(6.55,.865,6.35,M.white2,.14);flat(.8,.55,M.blue,7.3,7.6,.022);lamp(7,3,7.8,0xd6e8ff,.55,7)}

/* ---- fences and yard kit ---- */
function fence(x0,x1,z,o){for(let x=x0;x<x1-.01;x+=.3)box(.27,2.1+sr()*.12,.05,M.dark,x+.15,1.05,z);for(const y of[.5,1.7])box(x1-x0,.1,.08,M.wood,(x0+x1)/2,y,z+.06);barrier(x1-x0,.3,(x0+x1)/2,z,2.2)}
function sideFence(x,z0,z1){for(let z=z0;z<z1-.01;z+=.3)box(.05,2.1+sr()*.12,.27,M.dark,x,1.05,z+.15);for(const y of[.5,1.7])box(.08,.1,z1-z0,M.wood,x+.06,y,(z0+z1)/2);barrier(.3,z1-z0,x,(z0+z1)/2,2.2)}
/* low white picket fence you can see and shoot over, but not leave by */
/* iron railing: tall, spiked, and you can see and shoot straight through it */
function railing(x0,z0,x1,z1){const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/.17),ax=Math.abs(x1-x0)>Math.abs(z1-z0);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;box(.022,2.35,.022,M.black,x,1.2,z);const c=put(new THREE.ConeGeometry(.026,.11,4),M.black,x,2.42,z)}for(const y of[.22,1.2,2.2])ax?box(l,.05,.04,M.black,(x0+x1)/2,y,z0):box(.04,.05,l,M.black,x0,y,(z0+z1)/2);
  for(let t=0;t<=l+.1;t+=Math.max(2,l/Math.max(1,Math.round(l/3)))){const x=x0+(x1-x0)*Math.min(1,t/l),z=z0+(z1-z0)*Math.min(1,t/l);box(.2,2.5,.2,M.brick,x,1.25,z);box(.28,.08,.28,M.slab,x,2.54,z)}ax?barrier(l,.3,(x0+x1)/2,z0,.1):barrier(.3,l,x0,(z0+z1)/2,.1)}
/* chain link with barbed wire along the top */
function chainlink(x0,z0,x1,z1){const l=Math.hypot(x1-x0,z1-z0),ax=Math.abs(x1-x0)>Math.abs(z1-z0),g=new THREE.PlaneGeometry(l,2.7),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*l/.8,uv.getY(i)*3.4);const m=put(g,M.chain,(x0+x1)/2,1.35,(z0+z1)/2);if(!ax)m.rotation.y=Math.PI/2;for(let t=0;t<=l+.1;t+=l/Math.round(l/3)){const x=x0+(x1-x0)*t/l,z=z0+(z1-z0)*t/l;cyl(.04,.04,2.9,M.metal,x,1.45,z)}rod(x0,2.7,z0,x1,2.7,z1,.025,M.metal);wire(x0,z0,x1,z1,2.65,.2);ax?barrier(l,.3,(x0+x1)/2,z0,0):barrier(.3,l,x0,(z0+z1)/2,0)}
function picket(x0,z0,x1,z1,block){const ax=z0===z1,l=ax?x1-x0:z1-z0,g=group(ax?(x0+x1)/2:x0,ax?z0:(z0+z1)/2,ax?0:Math.PI/2);for(let t=-l/2+.1;t<l/2;t+=.2)box(.1,.95+sr()*.03,.03,M.white,t,.5,0,g);for(const y of[.3,.78])box(l,.08,.05,M.white,0,y,.03,g);for(let t=-l/2;t<=l/2+.01;t+=l/Math.max(1,Math.round(l/3)))box(.12,1.12,.12,M.white,t,.56,0,g);if(block!==false)ax?collider(l,0,1.05,.2,(x0+x1)/2,z0):collider(.2,0,1.05,l,x0,(z0+z1)/2)}
const mailbox=(x,z,f,n)=>{box(.09,1,.09,M.wood,x,.5,z);const g=group(x,z,0,1.1);soft(.2,.2,.42,M.metal,0,0,0,g,.05);box(.02,.14,.05,M.red,.12,.1,.1*f,g);sign([n],.17,.1,'#cfd2cf','#222',0,.0,f*.22,f>0?0:Math.PI,g);collider(.2,0,1.2,.4,x,z)};
const bin=(x,z,m)=>{cyl(.3,.26,.8,m||M.metal,x,.4,z,null,14);cyl(.32,.32,.05,m||M.metal,x,.83,z,null,14);cyl(.05,.05,.05,M.black,x,.87,z);collider(.6,0,.85,.6,x,z)};
const bagTrash=(x,z)=>orb(.32,M.black,x,.24,z,null,.8);
const bike=(x,z,ry,m,down)=>{const g=group(x,z,ry);if(down){g.rotation.set(1.4,ry,0,'YXZ');g.position.y=.08}for(const a of[-.45,.45]){const t=put(new THREE.TorusGeometry(.29,.02,6,20),M.rubber,a,.31,0,g);for(let i=0;i<5;i++)rod(a,.31,0,a+Math.cos(i*1.26)*.28,.31+Math.sin(i*1.26)*.28,0,.004,M.chrome,g)}
  for(const p of[[-.45,.31,-.05,.35],[-.05,.35,.3,.72],[.3,.72,-.15,.7],[-.15,.7,-.05,.35],[-.15,.7,-.45,.31],[.3,.72,.45,.31],[-.15,.7,-.18,.85],[.3,.72,.27,.92]])rod(p[0],p[1],0,p[2],p[3],0,.018,m,g);soft(.22,.05,.12,M.black,-.18,.87,0,g,.02);rod(.27,.92,-.22,.27,.92,.22,.014,M.chrome,g)};
const gnome=(x,z)=>{cyl(.07,.1,.2,M.blue,x,.1,z);orb(.06,M.bread,x,.25,z);put(new THREE.ConeGeometry(.07,.2,10),M.red,x,.38,z)};
const hedge=(x0,x1,z)=>{for(let x=x0;x<x1;x+=.75)bush(x+.3,z+(sr()-.5)*.2,1.15)};
const lawnChair=(x,z,ry,m)=>{const g=group(x,z,ry);box(.5,.04,.5,m,0,.4,0,g);const b=box(.5,.6,.04,m,0,.7,.3,g);b.rotation.x=.3;for(const s of[-1,1]){rod(s*.26,0,-.25,s*.26,.6,.25,.015,M.chrome,g);rod(s*.26,0,.3,s*.26,.6,-.2,.015,M.chrome,g);box(.05,.03,.5,M.white2,s*.27,.6,0,g)}};
const swingSet=(x,z,ry)=>{const g=group(x,z,ry);rod(-1.7,2.2,0,1.7,2.2,0,.05,M.red,g);for(const s of[-1,1])for(const d of[-1,1])rod(s*1.7,2.2,0,s*1.9,0,d*.9,.045,M.red,g);for(const s of[-.7,.7]){const o=s>0?.35:0;for(const d of[-.2,.2])rod(s+d,2.2,0,s+d,.5+o*.2,o,.01,M.chrome,g);box(.5,.04,.2,M.wood,s,.5+o*.2,o,g)}};
const grill=(x,z)=>{for(const a of[0,2.1,4.2])rod(x,.7,z,x+Math.cos(a)*.35,0,z+Math.sin(a)*.35,.02,M.black);orb(.32,M.black,x,.8,z,null,.7);cyl(.3,.3,.02,M.metal,x,.92,z,null,16);for(let i=0;i<3;i++)soft(.14,.03,.09,M.meat,x-.1+i*.1,.94,z-.05+i%2*.12,null,.01);collider(.6,0,.95,.6,x,z)};
const bball=(x,z,ry)=>{const g=group(x,z,ry);cyl(.06,.06,3,M.black,0,1.5,0,g);box(1.1,.75,.05,M.white2,0,3.1,-.3,g);box(.45,.32,.06,M.red,0,3.02,-.33,g);const r=put(new THREE.TorusGeometry(.23,.015,6,18),M.orange,0,2.85,-.58,g);r.rotation.x=Math.PI/2;orb(.12,M.orange,.7,.12,-1.1,g)};

/* ---- the other houses, all open to go in. f = 1: front looks toward -z, f = -1: toward +z. m = -1 flips the floor plan ---- */
function house(x,z,f,o){const g=group(x,z,f>0?0:Math.PI),W=o.w||11,D=9,S=o.two?2:1,H=S*2.9+.3,wallM=tint(o.brick?M.brick:std0,o.color),trim=o.trim?tint(M.white,o.trim):M.white,m=o.m||1,K=o.kind,dim=o.boarded;
  const X=a=>x+f*m*a,Y=b=>z+f*b,R=r=>f>0?m*r:m*r+Math.PI,paintL=o.paint[0],paintK=o.paint[1],paintB=o.paint[2];
  /* walls: same kit as your own house, only turned to face the street */
  const run=(axis,fix,a,b,s,inn,ops)=>{const T=axis==='x'?X:Y,F=axis==='x'?Y(fix):X(fix),lo=Math.min(T(a),T(b)),hi=Math.max(T(a),T(b)),w=axis==='x'?s*f:s*f*m;ops=ops.map(q=>Object.assign(q,{c:T(q.c),out:w,frame:trim}));
    wallRun(axis,F,lo,hi,ops,[[-w*.08,.18,wallM],[w*.1,.1,inn]],.32)};
  const part=(axis,fix,a,b,A,B,ops)=>{const T=axis==='x'?X:Y,F=axis==='x'?Y(fix):X(fix),flip=axis==='x'?f:f*m;ops=ops.map(q=>Object.assign(q,{c:T(q.c),out:1,frame:trim}));wallRun(axis,F,Math.min(T(a),T(b)),Math.max(T(a),T(b)),ops,[[-.05*flip,.1,A],[.05*flip,.1,B]],.2)};
  const hw=W/2,bk=D/2,side=o.garage?o.garage*m:0,cur=o.curtain||M.linen;
  run('x',-bk,-hw,1.2,1,paintL,[o.frontway?way(-3.4,1.5):win(-3.4,1.5,cur,dim?3:0),{c:0,w:1.4}]);run('x',-bk,1.2,hw,1,paintK,[win(3.5,1.5,cur,dim?3:0)]);
  run('x',bk,-hw,-1.2,-1,paintB,[way(-3.25,1.4)]);run('x',bk,-1.2,1.6,-1,M.tileB,[]);run('x',bk,1.6,hw,-1,paintB,[way(3.7,1.5)]);
  run('z',-hw,-bk,.9,1,paintL,side===-1?[]:[win(-1.6,1.3,cur)]);run('z',-hw,.9,bk,1,paintB,side===-1?[]:[win(2.6,1.1,cur)]);run('z',hw,-bk,.9,-1,paintK,side===1?[]:[way(-1.7,1.4)]);run('z',hw,.9,bk,-1,paintB,side===1?[]:[win(2.6,1.1,cur)]);
  part('x',.9,-hw,-1.2,paintL,paintB,[{c:-3.4,w:1.3}]);part('x',.9,-1.2,1.2,paintL,M.tileB,[{c:.5,w:1.2}]);part('x',.9,1.2,hw,paintK,paintB,[{c:3.6,w:1.3}]);
  part('z',-1.2,.9,bk,paintB,M.tileB,[]);part('z',1.6,.9,bk,M.tileB,paintB,[]);part('z',1.2,-bk,.9,paintL,paintK,[{c:-1.9,w:2.4,y1:2.5}]);
  const fl=(a,b,c,d,mt,rep)=>floor(Math.abs(c-a),Math.abs(d-b),mt,X((a+c)/2),Y((b+d)/2),.03,rep);fl(-hw,-bk,1.2,.9,o.wood?M.floor:M.carpet,2);fl(1.2,-bk,hw,.9,M.tileK,2.4);fl(-hw,.9,-1.2,bk,M.carpet,2);fl(1.6,.9,hw,bk,M.floor,3);fl(-1.2,.9,1.6,bk,M.tileB,1.6);
  {const c=floor(W,D,M.plaster,x,z,3.06,3);c.rotation.x=Math.PI/2}
  /* upstairs, roof and trim: outside only */
  if(S>1)box(W,H-HH,D,wallM,0,(H+HH)/2,0,g);collider(W+.2,HH,9,D+.2,x,z,TALL);
  gable(0,0,W,D,Math.max(H,HH),o.rise||2.6,tint(M.shingle,o.roof),wallM,g);for(const s of[-1,1])box(.16,H,.16,trim,s*hw,H/2,-bk-.12,g);box(.9,2.6,.8,M.brick,hw-1.6,H+1.3,1.4,g);
  const li=o.lit||[];if(o.two)[-3.4,0,3.4].forEach((wx,k)=>{const zz=-bk-.03,wy=4.6,on=li.includes(k);box(1.42,1.52,.08,trim,wx,wy,zz,g);box(1.2,1.3,.1,on?M.lit:M.pane,wx,wy,zz-.02,g).castShadow=false;box(.05,1.3,.13,trim,wx,wy,zz-.02,g);box(1.2,.05,.13,trim,wx,wy,zz-.02,g);if(o.shut)for(const s of[-1,1])box(.36,1.4,.06,tint(M.white,o.shut),wx+s*.92,wy,zz-.02,g)});
  if(o.shut)for(const wx of[-3.4*m,3.5*m])for(const s of[-1,1])box(.36,1.4,.05,tint(M.white,o.shut),wx+s*1.02,1.68,-bk-.21,g);
  door({name:'front door',x:X(0),z:Y(-bk),w:1.4,d:.3,cost:500,m:tint(M.white,o.doorColor||0x5a2420),dir:-1*f});
  const pw=o.porch||3;box(pw,.06,2,M.slab,0,.03,-bk-1.15,g);box(pw+.5,.14,2.4,tint(M.shingle,o.roof),0,2.85,-bk-1.25,g).rotation.x=-.1;for(const s of[-1,1])box(.14,2.75,.14,trim,s*(pw/2-.1),1.4,-bk-2.05,g);box(1.2,.03,.6,M.cloth,0,.07,-bk-.75,g);
  if(o.light!==false){box(.14,.2,.12,M.lamp,.95,2.05,-bk-.25,g).castShadow=false;glowAt(x+f*.6,2.2,z-f*(bk+1.3),0xffc27a,.8,8)}
  if(o.garage){const s=o.garage,gx=s*(hw+2.1);box(4.2,2.9,6.4,wallM,gx,1.45,-bk+3.6,g);gable(gx,-bk+3.6,4.2,6.4,2.9,1.3,tint(M.shingle,o.roof),wallM,g,.35);box(3.2,2.3,.1,trim,gx,1.15,-bk+.36,g);for(let i=0;i<4;i++)box(3.05,.5,.06,tint(M.white,0xb0aca0),gx,.3+i*.56,-bk+.31,g);const dl=o.drive||7;box(3.4,.03,dl,M.slab,gx,.02,-bk+.4-dl/2,g).castShadow=false;collider(4.2,0,9,6.4,x+f*gx,z+f*(-bk+3.6),TALL)}
  const pl=o.path||6.5;box(1.1,.03,pl,M.slab,0,.018,-bk-2.2-pl/2,g).castShadow=false;g.updateMatrixWorld(true);
  for(let t=-hw+.5;t<hw;t+=.95)if(Math.abs(t)>pw/2+.2&&Math.abs(Math.abs(t)-3.4)>.2){const p=g.localToWorld(new THREE.Vector3(t,0,-bk-.65));bush(p.x,p.z,.7+sr()*.3)}
  /* ---- inside ---- */
  const lampOn=!dim,at=(a,b)=>[X(a),Y(b)],hang=(a,b,c,p,r)=>{if(lampOn)lamp(X(a),3,Y(b),c,p,r);else box(.3,.16,.3,M.black,X(a),3,Y(b))};hang(-2.4,-1.9,0xffb870,.9,10);hang(3.6,-1.9,0xffd9a8,.8,9);hang(-3.3,2.7,0xffc890,.5,8);hang(3.5,2.7,0xffc890,.5,8);
  const S1=o.sofa||M.green;
  /* front room */
  sofa(X(-hw+.85),Y(-3.05),R(-Math.PI/2),1.9,S1);flat(2.6,2.2,M.rug,X(-2.9),Y(-2.9),.04);{const[a,b]=at(o.frontway?-1.7:-2.9,-3.0);soft(.7,.06,1.1,M.wood,a,.42,b,null,.02);for(const s of[-.26,.26])for(const t of[-.45,.45])box(.05,.4,.05,M.dark,a+s,.2,b+t);collider(.7,0,.45,1.1,a,b);mug(a+.1,.45,b+.2,M.white2);if(K==='party')for(let i=0;i<6;i++)bottle(a-.2+(i%3)*.17,.45,b-.35+(i>2?.2:0),[M.green,M.yellow,M.red][i%3],.22);else{plate(a,.45,b-.2,2);flat(.2,.28,M.paper,a-.15,b+.35,.455,.6)}}
  {const[a,b]=at(-hw+.6,-.15);if(K==='study'||K==='hunter')shelf(X(-hw+.42),Y(-.35),1.1,Math.PI/2,5);else{prop(.5,.5,1.1,M.wood,a,b);collider(.5,0,.5,1.1,a,b);soft(.42,.6,.8,M.dark,a,.82,b,null,.05);const sc=box(.02,.42,.55,lampOn?M.night:M.pane,a+f*m*.22,.85,b);sc.castShadow=false;if(lampOn)glowAt(a+f*m*.7,.9,b,0x6f9ad8,.4,4,.4)}}
  if(o.perk!==undefined)perkMachine(o.perk,X(-1.85),Y(.4),f>0?Math.PI:0);
  picture(X(-hw+.2),1.85,Y(-3.2),Math.PI/2,.9,.6,'#54657a','#2f3b2c');picture(X(-.35),1.8,Y(.77),0,.34,.44,'#8a7c62','#3f3628');
  /* kitchen */
  {const a=X(hw-.5);box(.62,.86,1.8,M.white,a,.43,Y(-3.4));box(.68,.05,1.86,M.slab,a,.9,Y(-3.4));collider(.7,0,.93,1.85,a,Y(-3.4));for(let i=0;i<3;i++)mug(a-.1,.925,Y(-3.9+i*.25),[M.red,M.teal,M.white2][i]);bottle(a+.1,.925,Y(-2.8),M.yellow)}
  {const[a,b]=at(2.9,-3.3);soft(1.5,.07,.9,M.wood,a,.75,b,null,.02);for(const s of[-.62,.62])for(const t of[-.34,.34])box(.07,.74,.07,M.wood,a+s,.37,b+t);collider(1.5,0,.8,.9,a,b);if(!dim){plate(a-.4,.785,b+.1,1);plate(a+.4,.785,b-.1,2);bottle(a,.785,b,M.green,.26);soft(.24,.1,.12,M.bread,a+.05,.84,b+.28,null,.04)}else for(let i=0;i<4;i++)orb(.05,M.black,a-.4+i*.25,.82,b)}
  soft(.75,1.85,.8,dim?M.rust:M.white2,X(1.75),.93,Y(.35),null,.05);collider(.8,0,1.85,.85,X(1.75),Y(.35),TALL);
  /* bedroom */
  bed(X(-hw+.85),Y(3.05),1.2,2.1,f>0?0:Math.PI,o.quilt||M.blue);prop(1.1,1.9,.5,M.wood,X(-1.9),Y(4.0));collider(1.1,0,1.9,.5,X(-1.9),Y(4),TALL);
  /* bathroom, or the stairs with everything the owners could throw down them */
  if(o.two){for(let i=0;i<8;i++)box(2.5,.2+i*.24,.34,M.wood,X(.2),(.2+i*.24)/2,Y(2.1+i*.31));collider(2.6,0,9,2.6,X(.2),Y(3.3),TALL);for(let i=0;i<4;i++){const q=soft(.9,.5,.6,[M.dark,M.cloth,M.wood,M.linen][i],X(-.4+(i%2)*1.1),.6+i*.42,Y(2.3+i*.3),null,.05);q.rotation.set(sr()-.5,sr()*2,sr()-.5)}for(let i=0;i<4;i++)box(2.2,.18,.05,M.wood,X(.2),1.1+i*.36,Y(2.0)).rotation.z=(sr()-.5)*.6}
  else{soft(1.9,.5,.8,M.white2,X(.2),.27,Y(4.0),null,.1);collider(1.9,0,.52,.8,X(.2),Y(4));soft(.4,.4,.5,M.white2,X(-.8),.22,Y(2.2),null,.1);soft(.18,.42,.44,M.white2,X(-1),.65,Y(2.2),null,.05);collider(.5,0,.6,.5,X(-.85),Y(2.2));box(.02,.6,.5,M.chrome,X(1.46),1.6,Y(2.7));prop(.4,.8,.6,M.white,X(1.3),Y(2.7));collider(.4,0,.8,.6,X(1.3),Y(2.7))}
  /* the spare room says who lived here */
  const[a,b]=at(hw-1.0,2.6);
  if(K==='kid'){bed(X(hw-.65),Y(3.1),.95,1.9,f>0?0:Math.PI,M.red,true);for(let i=0;i<10;i++)box(.1,.1,.1,[M.red,M.blue,M.yellow,M.green][i%4],X(2.6+(i%4)*.13),.05+(i>6?.1:0),Y(1.9+(i%3)*.12)).rotation.y=sr();orb(.14,M.orange,X(2.2),.14,Y(3.6))}
  else if(K==='music'){soft(.6,1,1.5,M.black,a+f*m*.4,.55,b,null,.04);box(.25,.05,1.4,M.white2,a,.75,b);collider(.9,0,1.05,1.5,a+f*m*.3,b);cyl(.18,.18,.45,M.dark,X(hw-2.0),.23,b,null,14);for(let i=0;i<2;i++){const q=group(X(2.1),Y(2.2+i*.8),0,.1);cyl(.2,.24,.1,M.wood,0,.3,0,q,16).rotation.x=Math.PI/2;box(.05,.8,.04,M.dark,0,.85,0,q)}}
  else if(K==='study'){prop(1.5,.08,.7,M.wood,a,b,.76);for(const s of[-.65,.65])prop(.1,.74,.6,M.dark,a+s,b);collider(1.5,0,.8,.7,a,b);soft(.35,.2,.3,M.black,a,.9,b,null,.03);for(let i=0;i<4;i++)flat(.2,.28,M.paper,a-.5+i*.12,b+.1,.81+i*.003,i*.5);shelf(X(2.2),Y(4.12),.9,f>0?0:Math.PI,5);orb(.13,M.teal,a+.5,.95,b)}
  else if(K==='hunter'){prop(1.6,.08,.6,M.wood,a,b,.8);for(const s of[-.7,.7])prop(.1,.78,.5,M.dark,a+s,b);collider(1.6,0,.84,.6,a,b);for(let i=0;i<3;i++)rod(X(hw-.3),1.4+i*.28,Y(1.6),X(hw-.3),1.45+i*.28,Y(3.6),.022,M.dark);for(let i=0;i<5;i++)cyl(.03,.03,.09,M.red,a-.5+i*.1,.88,b,null,8);const q=orb(.17,M.bread,X(2.0),2,Y(4.2));for(const s of[-1,1]){rod(X(2),2.1,Y(4.1),X(2)+s*.4,2.6,Y(4.1),.02,M.bread);rod(X(2)+s*.25,2.4,Y(4.1),X(2)+s*.15,2.7,Y(4.1),.016,M.bread)}}
  else if(K==='party'){soft(2,.12,1.1,M.green,a-f*m*.3,.86,b,null,.03);box(2.1,.1,1.2,M.dark,a-f*m*.3,.78,b);for(const s of[-.9,.9])for(const t of[-.45,.45])box(.12,.75,.12,M.dark,a-f*m*.3+s,.38,b+t);collider(2.1,0,.92,1.2,a-f*m*.3,b);for(let i=0;i<8;i++)orb(.035,[M.red,M.yellow,M.white2,M.blue][i%4],a-1+sr()*1.4,.955,b-.4+sr()*.8);for(let i=0;i<4;i++)bottle(X(2+i*.12),0,Y(1.4),M.green,.24)}
  else if(K==='nursery'){for(let i=0;i<8;i++)rod(a-.5+i*.14,.3,b-.35,a-.5+i*.14,.95,b-.35,.012,M.white);for(let i=0;i<8;i++)rod(a-.5+i*.14,.3,b+.35,a-.5+i*.14,.95,b+.35,.012,M.white);soft(1.05,.12,.7,M.linen,a,.38,b,null,.04);box(1.1,.05,.05,M.white,a,.97,b-.35);box(1.1,.05,.05,M.white,a,.97,b+.35);collider(1.1,0,1,.8,a,b);orb(.1,M.bread,a+.2,.52,b);rod(a,3,b,a,2.1,b,.006,M.black);for(let i=0;i<4;i++)orb(.05,[M.red,M.yellow,M.blue,M.teal][i],a+Math.cos(i*1.6)*.22,2+.05*i,b+Math.sin(i*1.6)*.22)}
  else if(K==='trash'){for(let i=0;i<7;i++)crate(X(4.6+(i%2)*.4),Y(1.9+(i%3)*.85),.6+sr()*.15,i%2?M.wood:M.bread,i>2?.7:0);for(let i=0;i<6;i++)orb(.28,M.black,X(-4+sr()*3),.2,Y(-1.2+sr()*.8),null,.8);sign(['THEY ARE IN','THE WALLS'],1.6,.8,'#6b5a4a','#7a1410',X(-3.4),1.7,Y(4.28),f>0?Math.PI:0)}
  else{prop(1,.85,.45,M.wood,X(2.2),Y(4.05));collider(1,0,.88,.45,X(2.2),Y(4.05));sofa(X(hw-.9),Y(2.3),R(Math.PI/2),1.1,M.cloth);for(let i=0;i<4;i++)soft(.3,.22,.25,[M.bread,M.linen][i%2],X(2.2)-.35+i*.23,1,Y(4.05),null,.02)}
}
root.updateMatrixWorld(true);
const FRONT=-41;/* where the far lawns end */
const PAINT=[M.paintA,M.paintB,M.paintC,M.paintD,M.wall];
/* across the road */
house(-24,FRONT-4.6,-1,{kind:'kid',color:0x9fb0a4,roof:0x6f7278,two:true,shut:0x24382e,lit:[1],garage:1,drive:9.6,doorColor:0x24382e,porch:4,paint:[M.paintD,M.paintB,M.paintC],quilt:M.red,wood:true,perk:3});
house(1,FRONT-4.6,-1,{kind:'music',color:0xb9a98c,roof:0x8a6a58,w:12,shut:0x4a2a22,porch:5,doorColor:0x274a5a,garage:-1,drive:9.6,paint:[M.wall,M.paintB,M.paintA],sofa:M.blue,wood:true,m:-1});
house(24.5,FRONT-4.6,-1,{kind:'party',color:0x8c4a3a,brick:true,roof:0x55585e,two:true,lit:[2],shut:0x1c1f24,garage:1,drive:9.6,doorColor:0x8a1f18,paint:[M.paintC,M.paintA,M.paintD],sofa:M.cloth,perk:5});
house(-50,FRONT-4.6,-1,{kind:'hunter',color:0xa7a29a,roof:0x5b4c42,porch:6,paint:[M.paintB,M.wall,M.paintA],sofa:M.army,quilt:M.army,wood:true,m:-1,perk:1});house(50,FRONT-4.6,-1,{kind:'study',color:0x8796a8,roof:0x4a4e55,two:true,lit:[1],garage:-1,drive:9.6,paint:[M.wall,M.paintA,M.paintB],sofa:M.dark,wood:true});
/* your side of the road */
/* the floor radios stand against the bedroom wall across the road, under a picture, on their own little rug */
for(const hx of[-24,24.5,50]){picture(hx+1.33,1.78,-47.9,Math.PI/2,.62,.46,'#6a7a80','#33402f');flat(.9,1.3,tint(M.rug,0x9a8a78),hx+1.95,-47.9,.045)}
house(-29,6,1,{kind:'nursery',color:0xc2b79a,roof:0x6d5a4c,two:true,lit:[0,2],shut:0x33404e,porch:5,garage:1,drive:22,doorColor:0x33404e,path:17,paint:[M.paintA,M.paintC,M.paintD],sofa:M.linen,perk:2});
house(29,6,1,{kind:'trash',color:0x7f8f9e,roof:0x50545a,boarded:true,light:false,porch:4,doorColor:0x3a2c20,path:17,garage:-1,drive:22,paint:[M.wall,M.paintB,M.wall],sofa:M.cloth,quilt:M.linen,frontway:true});
house(-55,5,1,{kind:'spare',color:0x96584a,brick:true,roof:0x5a5048,path:17,paint:[M.paintB,M.paintD,M.paintA],m:-1});house(55,5,1,{kind:'kid',color:0xb4b7a5,roof:0x70604f,two:true,lit:[2,0],garage:1,drive:22,path:17,paint:[M.paintC,M.paintB,M.paintD],sofa:M.teal,wood:true});
/* close every gap between the houses so the row reads as back fences */
function closeRow(z,taken){let at=-66;for(const[a,b]of taken.concat([[66,99]])){if(a-at>.3){fence(at,a,z);collider(a-at,0,9,.3,(at+a)/2,z,{noClimb:true,shot:2.2})}at=b}}
closeRow(FRONT,[[-55.5,-44.5],[-33.7,-18.5],[-5,11.2],[14.8,30],[44.5,59.7]]);closeRow(1.4,[[-60.5,-49.5],[-34.5,-19.3],[-16,16],[19.3,34.5],[49.5,64.7]]);
/* ---- your front yard ---- */
box(3,.03,15,M.slab,3,.018,-10.6).castShadow=false;box(3.4,.03,18.2,M.slab,-10.5,.018,-9).castShadow=false;
car(-10.5,-7,0x6b1d18,Math.PI/2,'wagon');
railing(-16,-18.2,1.4,-18.2);railing(4.6,-18.2,16,-18.2);
railing(-16,-18.2,-16,0);railing(16,-18.2,16,0);fence(9,16,0);fence(-11,-9,0);fence(-16,-13.8,0);
door({name:'garden gate',x:3,z:-18.2,w:3.2,d:.3,cost:1250,look:'gate',tall:2.3,m:M.black});door({name:'side gate to the backyard',x:-12.4,z:0,w:2.8,d:.3,cost:750,look:'gate',tall:2.1,m:M.dark});
door({name:'kitchen door',x:-3,z:6,w:1.4,d:.25,cost:750});door({name:'front door',x:3,z:0,w:1.4,d:.3,cost:1000,m:tint(M.white,0x5a2420)});door({name:'back door',x:-1.2,z:14,w:1.4,d:.3,cost:1000});
for(const[x]of[[-7.6],[-6.6],[-5.6],[-4.4],[-3.4],[-2.4],[7.8],[8.6]])bush(x,-.85,.9);mailbox(5.2,-17.4,-1,'14');bin(-7.6,-16.8);bin(-6.8,-17,M.green);bagTrash(-6,-16.8);
mysteryBox(10,-10);gnome(7.6,-1.6);gnome(-1.8,-2.6);bike(-5.4,-10,.6,M.red,true);lawnChair(12.4,-5,2.6,M.green);lawnChair(13.8,-4.4,3.6,M.green);cyl(.3,.3,.04,M.white2,13.1,.5,-5.2,null,16);cyl(.03,.03,.5,M.black,13.1,.25,-5.2);mug(13.1,.52,-5.2,M.red);
/* the big old tree with a tire swing */
deadTree(-4.5,-5.8,1.25);collider(.8,0,9,.8,-4.5,-5.8,TALL);{const t=put(new THREE.TorusGeometry(.34,.12,8,18),M.rubber,-3.1,1,-5.2);t.rotation.y=.6;rod(-3.1,1.4,-5.2,-3.3,4.6,-5.4,.02,M.linen);rod(-4.5,4.4,-5.8,-2.7,4.8,-5.1,.1,M.bark)}
for(let i=0;i<8;i++)orb(.05,M.yellow,-2+i*.35,.12,-3.4+sr()*.3);put(new THREE.TorusGeometry(.3,.03,6,20),M.green,8.4,.05,-.9).rotation.x=Math.PI/2;
soft(.5,.35,.3,M.army,1.2,.18,-3.4,null,.08);

/* ---- the street ---- */
const RZ=-26,RW=9;
floor(220,RW,M.asphalt,0,RZ,.014);for(let x=-104;x<104;x+=5)box(2.4,.006,.14,M.yellow,x,.018,RZ).castShadow=false;
for(const s of[-1,1]){for(let x=-110;x<110;x+=20)box(20,.13,.22,M.slab,x+10,.065,RZ+s*(RW/2+.1));const w=floor(220,1.9,M.slab,0,RZ+s*(RW/2+1.5),.022,1.9)}
for(let i=0;i<16;i++){const p=cyl(.5+sr()*.9,.5+sr()*.9,.004,sr()<.5?M.wet:tint(M.asphalt,0x77777a),-64+sr()*128,.018,RZ+(sr()-.5)*7,null,14);p.scale.z=.6+sr()*.5;p.castShadow=false}
for(const x of[-14,16])cyl(.42,.42,.01,M.rust,x,.02,RZ+1.6,null,20);for(const x of[-20,8])box(1,.02,.3,M.black,x,.025,RZ+RW/2-.2);
const coneMat=new THREE.MeshBasicMaterial({color:0xffc27a,transparent:true,opacity:.035,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
function streetLight(x,z,f,on){cyl(.07,.12,5.6,M.black,x,2.8,z,null,10);cyl(.18,.22,.5,M.black,x,.25,z,null,10);rod(x,5.5,z,x,5.9,z+f*.7,.045,M.black);rod(x,5.9,z+f*.7,x,5.95,z+f*1.7,.045,M.black);soft(.3,.14,.75,M.black,x,5.93,z+f*2,null,.05);box(.22,.04,.55,on===false?M.pane:M.lamp,x,5.84,z+f*2).castShadow=false;collider(.25,0,9,.25,x,z,TALL);if(on!==false){glowAt(x,5.2,z+f*2,0xffc27a,3.2,22,on||0);halo(x,5.75,z+f*2,3.4,0xffc27a);const c=put(new THREE.ConeGeometry(2.6,5.6,20,1,true),coneMat,x,2.95,z+f*2);c.castShadow=c.receiveShadow=false}}
for(const[x,s,on]of[[-30,1],[-15,-1],[-1.5,1,.9],[14,-1],[30,1],[-46,-1],[46,-1,.6],[-60,1],[61,1],[-78,-1],[78,-1]])streetLight(x,RZ+s*(RW/2+.6),-s,on);
/* power poles and wires */
{const px=[-92,-66,-39.5,-13.5,12,37.5,63.5,90],pz=RZ-RW/2-2.7;for(const x of px){cyl(.13,.17,8.4,M.bark,x,4.2,pz,null,9);box(.12,.14,2.2,M.wood,x,7.7,pz);for(const d of[-.9,0,.9])cyl(.05,.06,.14,M.teal,x,7.85,pz+d);if(x>0&&x<20)cyl(.24,.24,.7,M.metal,x+.35,6.7,pz);if(Math.abs(x)<68)collider(.35,0,9,.35,x,pz,TALL)}
 for(let i=0;i<px.length-1;i++)for(const d of[-.9,0,.9]){const pts=[];for(let k=0;k<=8;k++)pts.push(new THREE.Vector3(px[i]+(px[i+1]-px[i])*k/8,7.9-Math.sin(k/8*Math.PI)*.7,pz+d));put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,.012,3),M.black,0,0,0).castShadow=false}}
const hydrant=(x,z)=>{cyl(.13,.16,.55,M.red,x,.28,z);orb(.14,M.red,x,.58,z);cyl(.06,.06,.42,M.red,x,.4,z).rotation.z=Math.PI/2;collider(.35,0,.7,.35,x,z)};hydrant(8.5,RZ+RW/2+.7);hydrant(-27,RZ-RW/2-.8);
const post=(x,z,lines,bg,fg,ry,w,h)=>{cyl(.04,.04,2.4,M.metal,x,1.2,z);const g=group(x,z,ry);sign(lines,w||.7,h||.7,bg,fg,0,2.3,.06,0,g);box((w||.7),(h||.7),.02,M.metal,0,2.3,.04,g)};post(20,RZ+RW/2+.8,['SPEED','LIMIT','25'],'#d5d6d2','#17181a',-Math.PI/2,.6,.8);post(-8,RZ-RW/2-.8,['ASHER ST'],'#1d4a34','#e4e6df',0,1.3,.35);
/* parked, abandoned and wrecked cars */
car(-24,RZ-3.1,0x2f4a63,0,'sedan');car(-6,RZ-3.1,0x5d5f55,0,'pickup');car(18,RZ+3.1,0x8a7a4c,Math.PI,'sedan');car(-19,RZ+1.6,0x26282b,.4,'sedan',true);
car(-17.4,-36.5,0x3f5a3f,-Math.PI/2,'pickup');car(-7.8,-36.8,0x7a2d22,-Math.PI/2,'sedan');car(32,-36.5,0x9a9c98,-Math.PI/2,'wagon');
car(-20.9,-6,0x2f3f58,Math.PI/2,'sedan');car(21,-9,0x5a4a34,Math.PI/2,'pickup');car(-50,RZ-3,0x44484c,0);car(43,RZ+3,0x5a2020,Math.PI);car(39.5,RZ-2.6,0x3c5060,.15,'wagon');car(-37,RZ+2.6,0x6a5a30,.5,'pickup');car(-60,RZ+1,0x2c3a2c,1.1,'sedan',true);
/* far lawns: things people left out */
mailbox(-20.6,RZ-RW/2-2.9,1,'11');mailbox(4.2,RZ-RW/2-2.9,1,'13');mailbox(21,RZ-RW/2-2.9,1,'15');bin(-31.4,-34);bin(-30.6,-34.2,M.green);bagTrash(-30,-33.8);bin(-4.4,-35);bagTrash(-3.7,-35.2);bin(27.5,-34.2);
swingSet(11.5,-38,0);barrier(3.8,.6,11.5,-38);{const x=-32,z=-37.6;cyl(1.5,1.5,.05,M.black,x,.7,z,null,24);put(new THREE.TorusGeometry(1.5,.06,6,28),M.blue,x,.72,z).rotation.x=Math.PI/2;for(let i=0;i<6;i++)rod(x+Math.cos(i*1.05)*1.45,.7,z+Math.sin(i*1.05)*1.45,x+Math.cos(i*1.05)*1.45,0,z+Math.sin(i*1.05)*1.45,.03,M.chrome);collider(2.6,0,.72,2.6,x,z)}
bike(-27,-35.2,1,M.teal);bike(6,-34.4,2.2,M.yellow,true);lawnChair(18,-36,.6,M.blue);lawnChair(16.8,-35.6,-.2,M.blue);grill(17.5,-38.4);gnome(23,-37.8);gnome(22,-37.4);gnome(-1.2,-37);bball(-10.8,-39.6,0);soft(.55,.3,.25,M.blue,17.3,.15,-34.8,null,.05);
{const g=group(28.4,-35.6,0);box(.08,.9,.06,M.white,-.5,.45,0,g);box(.08,.9,.06,M.white,.5,.45,0,g);sign(['FOR SALE'],1.1,.55,'#c9c6ba','#7a1c14',0,.85,.05,0,g);sign(['FOR SALE'],1.1,.55,'#c9c6ba','#7a1c14',0,.85,-.05,Math.PI,g)}
for(const[x,z,s]of[[-37.5,-34.5,1.1],[13.6,-39.6,1.2],[35.5,-34.5,1.1],[-13,-34.6,.9],[-62,-39,1.3],[41,-39,1.1],[62.5,-39.4,1.2]]){deadTree(x,z,s);collider(.6,0,9,.6,x,z,TALL);perch(x,z)}hedge(9.5,17,-40.3);
/* neighbor yards on your side, seen over the pickets */
for(const[a,b]of[[-66,-56.2],[-53.8,-50],[-46,-31],[-27.8,-23.3],[-19.5,-16.2],[16.2,19.5],[23.3,27.8],[30.2,50],[50.2,53.8],[56.2,60.7],[64.5,66]])picket(a,-18.2,b,-18.2);swingSet(-31,-9,.5);lawnChair(-26,-4,3,M.yellow);gnome(-25,-14);bin(-24,-16.6);bike(-28,-13,.3,M.blue,true);for(const[x,z,s]of[[-35,-12,1.2],[34,-10,1.3],[25.4,-14,.9],[-42,-9,1.2],[-61,-13,1.1],[43,-7,1.4]]){deadTree(x,z,s);collider(.6,0,9,.6,x,z,TALL)}for(const[x,z,q]of[[-46,-15,.4],[47,-13.5,2.2],[-63,-5,1.2]])bike(x,z,q,M.teal,true);lawnChair(-43,-4,2.8,M.blue);lawnChair(38.5,-5,3.4,M.red);bball(40,-1.2,0);swingSet(-62.6,-9,1.5);mailbox(-49,-18.9,-1,'10');mailbox(49.2,-18.9,-1,'18');
for(let i=0;i<9;i++)soft(.5,.4,.4,[M.bread,M.cloth,M.wood][i%3],24.2+sr()*2.6,.2,-4-sr()*4,null,.03).rotation.y=sr()*3;sofa(25.6,-9.6,2.4,2.2,M.green);walls.pop();soft(.6,.8,.6,M.white2,32,.4,-7,null,.04).rotation.z=.9;sign(['KEEP OUT'],1.1,.5,'#b9b19a','#8a1f18',27.2,1.7,1.28,Math.PI);
mailbox(-23.6,-18.9,-1,'12');mailbox(24.4,-18.9,-1,'16');

/* roadblocks: the army has closed both ends */
function jersey(x,z,ry){const g=group(x,z,ry);const s=profile([[-.32,0],[-.32,.16],[-.14,.42],[-.1,.9],[.1,.9],[.14,.42],[.32,.16],[.32,0]],2.3,M.slab,g,0);for(let i=0;i<3;i++)box(.215,.16,.4,i%2?M.orange:M.white2,0,.75,-.75+i*.75,g)}
for(const s of[-1,1]){const x=s*66;for(let z=-39.5;z<-19;z+=2.5)jersey(x+(sr()-.5)*.3,z,(sr()-.5)*.12);barrier(1,25,x,-30.3,.9);chainlink(x+s*.7,-42,x+s*.7,2);wire(x+s*1.3,-41,x+s*1.3,-19,0,.5);sandbags(x+s*2.6,RZ,8,4,Math.PI/2,0,true);
  for(const z of[RZ-3,RZ+3]){const g=group(x-s*.8,z,s>0?-Math.PI/2:Math.PI/2);for(const a of[-.8,.8])box(.08,1.2,.08,M.wood,a,.6,0,g);box(2,.28,.05,M.white2,0,1.05,.05,g);for(let i=0;i<4;i++)box(.24,.285,.055,M.orange,-.75+i*.5,1.05,.052,g);box(.12,.16,.12,M.redlit,.8,1.3,0,g)}
  const g=group(x-s*.5,RZ,s>0?-Math.PI/2:Math.PI/2);sign(['ROAD CLOSED','QUARANTINE LINE'],2.6,1,'#b9b7a8','#8a1f18',0,1.9,0,0,g);for(const a of[-1.1,1.1])box(.08,2.3,.08,M.metal,a,1.15,-.05,g);glowAt(x-s*1.5,1.6,RZ,0xff4a2c,1,11,.6);fire(x+s*3.6,.7,RZ-5.4,1.1,1.4);cyl(.3,.3,.8,M.rust,x+s*3.6,.4,RZ-5.4)}
car(-71,RZ+1.5,0x3a3c34,1.2);car(72.5,RZ-2,0x4a3a30,-.9,'wagon');for(const s of[-1,1])for(const z of[-34.6,-20.8])entry({x:s*62.8,z,ry:-s*Math.PI/2,w:1.7,y0:.95,y1:2.1,look:'rubble',out:3.4});
/* the draft truck and its checkpoint, parked by the east roadblock */
const TRUCK={x:56,z:-27.2,cost:3000};armyTruck(TRUCK.x,TRUCK.z,1);
sandbags(49.5,-31.8,4,4,0);sandbags(51.3,-31.2,1.4,4,Math.PI/2);crate(59.5,-32.2,1,M.army);crate(60.6,-32,.9,M.army);crate(60,-32.1,.7,M.wood,1);barrel(63.3,-23.4,M.army);barrel(62.6,-23.1,M.rust,true);
{const x=52,z=-22.6;soft(2,.06,.8,M.wood,x,.78,z,null,.02);for(const a of[-.9,.9])for(const b of[-.3,.3])box(.06,.76,.06,M.dark,x+a,.38,z+b);collider(2,0,.82,.8,x,z);for(let i=0;i<5;i++)flat(.22,.3,M.paper,x-.6+i*.16,z,.815+i*.002,i*.3);soft(.3,.24,.2,M.army,x+.7,.93,z,null,.03);lantern(x+.2,.95,z-.2,.9,9);const g=group(x,z+.7,Math.PI);for(const a of[-1.2,1.2])box(.08,2.7,.08,M.wood,a,1.35,0,g);sign(['DRAFT REGISTRATION','REPORT FOR DUTY'],2.6,.85,'#4a5236','#d8d2b4',0,2.25,.05,0,g);box(2.7,.95,.03,M.dark,0,2.25,.02,g)}
glowAt(54,4,-27,0xffd9a0,1.1,13);

/* ---- backyard ---- */
box(6,.04,3.4,M.slab,-1.5,.02,15.9).castShadow=false;lamp(-1.2,2.7,14.35,0xffc27a,.9,10);grill(-4.6,17);
{const x=2.8,z=18.6;soft(2,.07,.8,M.wood,x,.74,z,null,.02);for(const s of[-1,1]){soft(2,.06,.28,M.wood,x,.44,z+s*.75,null,.02);rod(x-.7,0,z+s*.8,x-.7,.72,z+s*.2,.045,M.wood);rod(x+.7,0,z+s*.8,x+.7,.72,z+s*.2,.045,M.wood)}collider(2,0,.78,1.7,x,z);plate(x-.4,.775,z,2);plate(x+.4,.775,z+.1);bottle(x,.775,z-.1,M.red,.2);mug(x+.75,.775,z-.2,M.yellow)}
swingSet(9.5,19.5,.2);collider(3.8,0,2.2,.4,9.5,19.5,{noClimb:true,shot:0});for(const x of[-13,-7.5]){cyl(.05,.05,2.1,M.white2,x,1.05,20);box(.06,.06,1.2,M.white2,x,2.1,20)}for(const d of[-.5,.5])rod(-13,2.1,20+d,-7.5,2.05,20+d,.008,M.linen);[[M.linen,1.1],[M.blue,.5],[M.red,.5],[M.linen,1.2]].forEach(([m,w],i)=>box(w,.95+i%2*.2,.02,m,-12.2+i*1.25,1.6,20+(i%2-.5)));
/* garden shed */
{const x=13,z=9;box(3.4,2.3,3,M.dark,x,1.15,z);gable(x,z,3.4,3,2.3,1,M.shingle,M.dark,null,.25);box(1.1,1.9,.06,M.wood,x,.95,z+1.53);collider(3.5,0,9,3.1,x,z,TALL);for(let i=0;i<22;i++)cyl(.1,.1,.8,M.bark,10.4+(i%6)*.21,.1+(i/6|0)*.19,12.4,null,7).rotation.x=Math.PI/2;collider(1.5,0,.8,.8,10.9,12.4);rod(14.9,0,10.8,14.8,1.5,10.6,.02,M.wood);soft(.25,.3,.04,M.metal,14.8,1.55,10.6,null,.02);barrel(14.6,12)}
/* storm cellar against the side of the house */
{const x=-10.1,z=6.4,g=group(x,z,0);box(1.7,.5,2.3,M.slab,0,.25,0,g);for(const s of[-1,1]){const b=box(1.75,.07,1.05,M.wood,-.05,.74,s*.53,g);b.rotation.z=.32;const k=box(1.6,.05,.08,M.rust,-.05,.8,s*.8,g);k.rotation.z=.32;rod(-.3,.75,s*.12,-.1,.82,s*.12,.02,M.metal,g)}collider(1.7,0,.95,2.3,x,z);glowAt(x-1.2,1,z,0x7fb0c8,.5,5,.2)}
building.links=[{x:-11.6,z:6.4,to:-1,via:'tunnel',arr:[-12.4,7.6,-1.2]}];
/* where the teleporter gets built */
const RIG={x:7.4,z:16.6};{const g=group(RIG.x,RIG.z,0);box(3,.14,2,M.wood,0,.07,0,g);for(const s of[-1,1]){box(.14,2.7,.14,M.rust,s*1.25,1.35,0,g);box(.14,.14,1.6,M.rust,s*1.25,.2,0,g);rod(s*1.25,1.5,0,s*1.25,.2,.75,.035,M.metal,g)}rod(-1.25,2.65,0,1.25,2.65,0,.06,M.rust,g);collider(.2,0,2.7,.3,RIG.x-1.25,RIG.z);collider(.2,0,2.7,.3,RIG.x+1.25,RIG.z);sign(['IT WILL WORK','THIS TIME'],.9,.4,'#c9c0a6','#3a2a18',0,2.3,.08,.05,g)}
wallGun('shotgun',-.95,6.12,0,1000);wallGun('smg',-5,5.88,Math.PI,1200);
sideFence(-16,0,14);sideFence(16,0,14);fence(-28,-16,14);fence(16,28,14);bin(-15,3);soft(1,.8,.7,M.metal,-9.6,.4,3,null,.05);collider(1,0,.8,.9,-9.7,3);
/* wheelbarrow and dead garden beds */
for(const z of[17,19]){box(3,.25,1.1,M.dark,-11.5,.12,z-1);box(2.85,.05,.95,M.mud,-11.5,.24,z-1);for(let i=0;i<6;i++)rod(-12.7+i*.5,.2,z-1,-12.6+i*.5,.8+sr()*.4,z-.95,.012,M.bread)}

/* ---- the woods ---- */
const W0={x0:-28,x1:28,z0:14,z1:50},TRAIL=[[-1,17],[-2,23],[-6,28],[-9,34],[-3,39],[6,38],[13,35],[15,29],[8,24],[1,21]];
const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
const trailD=(x,z)=>{let m=99;for(let i=0;i<TRAIL.length-1;i++)m=Math.min(m,segD(x,z,TRAIL[i],TRAIL[i+1]));return m};
for(let i=0;i<TRAIL.length-1;i++){const a=TRAIL[i],b=TRAIL[i+1],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.9);for(let k=0;k<n;k++){const p=cyl(1,1,.004,M.mud,a[0]+(b[0]-a[0])*k/n+(sr()-.5)*.4,.012+((i*3+k)%7)*.0012,a[1]+(b[1]-a[1])*k/n+(sr()-.5)*.4,null,11);p.scale.set(.85+sr()*.35,1,.85+sr()*.35);p.castShadow=false}}
const CLEAR=[[-9,36,4.2],[17.5,39.5,5.2],[-20,30,3],[-26,24,2.2],[-26,41,2.2],[26,23,2.2],[26,45,2.2],[-13,48,2.2],[7,48,2.2]],trees=[];
const okTree=(x,z,gap)=>trees.every(t=>Math.hypot(t[0]-x,t[1]-z)>gap);
for(let i=0;i<900&&trees.length<112;i++){const x=-27+sr()*54,z=22+sr()*27.5;if(trailD(x,z)<1.9||CLEAR.some(c=>Math.hypot(c[0]-x,c[1]-z)<c[2])||!okTree(x,z,2.5))continue;trees.push([x,z]);const s=.8+sr()*.75;if(sr()<.72)pine(x,z,s);else deadTree(x,z,.9+sr()*.6);collider(.55,0,9,.55,x,z,TALL);if(trees.length%3===0)perch(x,z)}
/* thick forest you only look into */
{let n=0;for(let i=0;i<2600&&n<210;i++){const x=-72+sr()*144,z=12+sr()*66;if(x>-28.8&&x<28.8&&z<50.8)continue;if([[-30,24],[-30,41],[30,23],[30,45],[-13,52],[7,52]].some(q=>Math.hypot(q[0]-x,q[1]-z)<2.4))continue;if(z<18&&Math.abs(x)<68)continue;if(!okTree(x,z,2.7))continue;trees.push([x,z]);n++;pine(x,z,1+sr()*.9,true)}for(let i=0;i<84;i++)pine(-100+i*2.4+sr()*1.5,-57-sr()*13,1+sr()*.7,true)}
for(let i=0;i<70;i++){const x=-27+sr()*54,z=21+sr()*28;if(trailD(x,z)>1.7&&!CLEAR.some(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]))bush(x,z,.6+sr()*.6)}
tufts(2600,()=>{const x=-28+sr()*56,z=15+sr()*36;return trailD(x,z)>1.1&&!(z<17.8&&x>-4.8&&x<1.8)&&!(Math.abs(x-17.5)<3.4&&Math.abs(z-40)<3)?[x,z]:null});
tufts(1500,()=>{const x=-66+sr()*132,z=-17.8+sr()*17;return (Math.abs(x-3)<1.8||Math.abs(x+10.5)<2)?null:[x,z]},M.tuft,.2);tufts(900,()=>[-66+sr()*132,-40.6+sr()*6.4],M.tuft,.2);
/* wire fence marks the edge */
function wireFence(x0,z0,x1,z1){const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/3);for(let i=0;i<=n;i++)cyl(.05,.06,1.3,M.bark,x0+(x1-x0)*i/n,.65,z0+(z1-z0)*i/n,null,6);for(const y of[.4,.75,1.1])rod(x0,y,z0,x1,y,z1,.01,M.metal).castShadow=false}
wireFence(-28,14,-28,50);wireFence(28,14,28,50);wireFence(-28,50,28,50);barrier(.4,36,-28,32);barrier(.4,36,28,32);barrier(56,.4,0,50);bramble(-28.1,14,-28.1,50);bramble(28.1,14,28.1,50);bramble(-28,50.1,28,50.1);
/* burrows along the edge of the woods, plugged with rubble */
for(const[x,z,ry]of[[-27.7,24,Math.PI/2],[-27.7,41,Math.PI/2],[27.7,23,-Math.PI/2],[27.7,45,-Math.PI/2],[-13,49.7,Math.PI],[7,49.7,Math.PI]])entry({x:x+Math.sin(ry)*1.9,z:z+Math.cos(ry)*1.9,ry,w:1.8,y0:0,y1:.6,look:'rubble',out:0});
/* fallen logs, rocks, stumps */
for(const[x,z,l,r]of[[-14,27,4,.5],[7,30,3.4,1.7],[-3,45,5,.2],[21,25,4,-.6],[-22,42,4.5,1]]){const g=group(x,z,r);const b=cyl(.3,.36,l,M.bark,0,.32,0,g,10);b.rotation.z=Math.PI/2;for(let i=0;i<4;i++)rod((sr()-.5)*l,.5,0,(sr()-.5)*l,1.1,(sr()-.5)*.8,.04,M.bark,g)}
for(let i=0;i<36;i++){const x=-27+sr()*54,z=21+sr()*28;if(trailD(x,z)<1.6)continue;const r=.2+sr()*.5,b=put(new THREE.DodecahedronGeometry(r,1),M.stone,x,r*.3,z);b.scale.y=.65;b.rotation.set(sr(),sr()*3,sr())}
/* campfire somebody just left */
{const x=-9,z=36;for(let i=0;i<9;i++){const a=i*.7;orb(.18,M.stone,x+Math.cos(a)*.7,.1,z+Math.sin(a)*.7)}for(let i=0;i<4;i++)rod(x+Math.cos(i*1.6)*.4,.05,z+Math.sin(i*1.6)*.4,x,.45,z,.06,M.bark);fire(x,.1,z,1.2,1.7);collider(1,0,.4,1,x,z);
 for(const[a,l]of[[.4,2],[2.6,1.8]]){const c=cyl(.22,.22,l,M.bark,x+Math.cos(a)*2.3,.22,z+Math.sin(a)*2.3,null,10);c.rotation.set(Math.PI/2,0,a,'YXZ');c.rotation.set(0,-a,0);c.rotateX(Math.PI/2)}
 const t=put(new THREE.CylinderGeometry(1.3,1.3,2.6,3,1,false),M.canvas,x-2.4,.55,z+2.4);t.rotation.set(0,.7,0);t.rotateX(Math.PI/2);t.rotateY(Math.PI/6);t.scale.set(1,1,.9);collider(2.2,0,1.2,2.2,x-2.4,z+2.4);bottle(x+1.2,0,z+1.1,M.green);soft(.4,.3,.25,M.army,x+1.7,.15,z-1.4,null,.08);sign(['MISSING','HAVE YOU','SEEN THEM?'],.5,.65,'#c5bd9f','#201810',-4.17,1.5,30.6,-2.2)}
/* hunting cabin you can go into */
{const x=17.5,z=40.4,w=6,d=5;const plk=(cx,cz,bw,bd,h,y)=>{for(let i=0;i<h/.3;i++){const c=cyl(.16,.16,Math.max(bw,bd)+.24,M.bark,cx,y+.15+i*.3,cz,null,7);c.rotation.set(bw>bd?0:Math.PI/2,0,bw>bd?Math.PI/2:0)}};
 plk(x,z+d/2,w,.3,2.5,0);collider(w,0,9,.35,x,z+d/2,TALL);for(const s of[-1,1]){plk(x+s*w/2,z,.3,d,2.5,0);collider(.35,0,9,d,x+s*w/2,z,TALL);plk(x+s*(w/4+.45),z-d/2,w/2-.9,.3,2.5,0);collider(w/2-.9,0,9,.35,x+s*(w/4+.45),z-d/2,TALL)}box(1.9,.5,.3,M.wood,x,2.3,z-d/2);gable(x,z,w,d,2.5,1.5,M.shingle,M.dark,null,.6);floor(w,d,M.wood,x,z,.02,2.2);
 bed(x-1.9,z+1.1,.9,2,0,M.army,true);soft(1.4,.06,.7,M.wood,x+1.9,.76,z+1.6,null,.02);for(const a of[-.6,.6])box(.07,.74,.6,M.dark,x+1.9+a,.37,z+1.6);collider(1.4,0,.8,.7,x+1.9,z+1.6);lantern(x+1.6,.93,z+1.6,1.1,9);plate(x+2.2,.79,z+1.55,1);bottle(x+1.95,.79,z+1.75,M.green);crate(x+2.3,z-1.2,.8);
 sign(['THEY COME UP','FROM THE GROUND'],1.5,.7,'#5a4630','#8a1410',x,1.6,z+d/2-.2,Math.PI);for(let i=0;i<2;i++)rod(x-2.7,1.6+i*.25,z-1.2,x-2.7,1.6+i*.25,z-.1,.02,M.metal);lantern(x+1.3,1.9,z-d/2-.35,.9,9)}
/* a lookout spot: old stone well */
{const x=-20,z=30;for(let r=0;r<3;r++)for(let i=0;i<10;i++){const a=i*TAU/10+r*.3;soft(.5,.28,.3,M.stone,x+Math.cos(a)*.85,.14+r*.28,z+Math.sin(a)*.85,null,.06).rotation.y=-a+Math.PI/2}cyl(.75,.75,.02,M.black,x,.55,z,null,18);for(const s of[-1,1])box(.12,2,.12,M.wood,x+s*.95,1,z);gable(x,z,2.2,1.4,2,.6,M.shingle,M.dark,null,.15);rod(x-.9,1.7,z,x+.9,1.7,z,.05,M.wood);rod(x,1.7,z,x,.6,z,.012,M.linen);collider(2,0,.85,2,x,z)}
for(const[x,z,s,o]of[[-10,30,14,.1],[8,42,16,.1],[-20,44,14,.11],[20,26,13,.1],[0,-30,18,.05],[-26,-30,16,.05],[0,58,22,.12],[-34,30,18,.1],[36,34,18,.1]])mist(x,z,s,0x8fa3c0,o);
endArea();
