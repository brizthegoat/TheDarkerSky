/* ---------- textures drawn in code ---------- */
const streaks=(base,dark,light,n,plain)=>canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);for(let i=0;i<n;i++){g.fillStyle=i%3?dark:light;g.globalAlpha=0.08+sr()*0.3;g.fillRect(sr()*s,sr()*s-60,1+sr()*2.5,40+sr()*220)}
  g.globalAlpha=0.6;g.strokeStyle=dark;if(!plain)for(let i=0;i<5;i++){const x=sr()*s,y=sr()*s;for(let k=1;k<4;k++){g.beginPath();g.ellipse(x,y,k*1.6,k*4,0,0,TAU);g.stroke()}}g.globalAlpha=1});
const grime=(g,s,n,color)=>{for(let i=0;i<n;i++){g.fillStyle=color;g.globalAlpha=sr()*0.16;g.beginPath();g.arc(sr()*s,sr()*s,4+sr()*26,0,TAU);g.fill()}g.globalAlpha=1};
const tiles=(a,b,line,n)=>canvasTex(256,(g,s)=>{const c=s/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i+j)%2?a:b;g.fillRect(i*c,j*c,c,c);g.strokeStyle=line;g.lineWidth=2;g.strokeRect(i*c,j*c,c,c)}grime(g,s,24,'#2a1c08')});
const siding=canvasTex(256,(g,s)=>{for(let y=0;y<s;y+=32){const k=g.createLinearGradient(0,y,0,y+32);k.addColorStop(0,'#8f8f8f');k.addColorStop(0.12,'#dcdcdc');k.addColorStop(0.9,'#cfcfcf');k.addColorStop(1,'#4a4a4a');g.fillStyle=k;g.fillRect(0,y,s,32)}grime(g,s,40,'#1c1408')});
const shingle=canvasTex(256,(g,s)=>{for(let r=0;r<8;r++)for(let i=-1;i<9;i++){const v=70+sr()*60|0;g.fillStyle='rgb('+v+','+v+','+(v+4)+')';g.fillRect(i*32+(r%2)*16,r*32,31,32);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(i*32+(r%2)*16,r*32+28,32,4)}});
const slab=canvasTex(256,(g,s)=>{g.fillStyle='#8a8a86';g.fillRect(0,0,s,s);for(let i=0;i<5000;i++){g.fillStyle=i%2?'#6c6c69':'#a3a39e';g.globalAlpha=sr()*0.4;g.fillRect(sr()*s,sr()*s,2,2)}grime(g,s,30,'#1a1712');g.strokeStyle='#4b4b48';g.lineWidth=5;g.strokeRect(0,0,s,s);
  g.lineWidth=1;for(let i=0;i<3;i++){let x=sr()*s,y=sr()*s;g.beginPath();g.moveTo(x,y);for(let k=0;k<7;k++)g.lineTo(x+=sr()*36-18,y+=sr()*30);g.stroke()}});
const mudTex=canvasTex(512,(g,s)=>{g.fillStyle='#4a3d2e';g.fillRect(0,0,s,s);for(let i=0;i<1800;i++){g.fillStyle=['#2c2319','#64533e','#3a2f22','#1f1912'][i%4];g.globalAlpha=sr()*0.45;g.beginPath();g.ellipse(sr()*s,sr()*s,2+sr()*16,1+sr()*7,sr()*3,0,TAU);g.fill()}g.globalAlpha=1});
const stoneTex=canvasTex(256,(g,s)=>{g.fillStyle='#3c3a36';g.fillRect(0,0,s,s);for(let r=0;r<6;r++){let x=-(r%2)*24;while(x<s){const w=38+sr()*26,v=96+sr()*46|0;g.fillStyle='rgb('+v+','+(v-4)+','+(v-12)+')';g.fillRect(x+2,r*43+2,w-3,39);x+=w}}grime(g,s,50,'#16180c')});
const bagTex=canvasTex(128,(g,s)=>{g.fillStyle='#8a7a58';g.fillRect(0,0,s,s);g.globalAlpha=0.25;for(let i=0;i<s;i+=3){g.fillStyle='#54492f';g.fillRect(i,0,1,s);g.fillRect(0,i,s,1)}g.globalAlpha=1;grime(g,s,30,'#1f170a')});
const ironTex=canvasTex(256,(g,s)=>{for(let x=0;x<s;x+=16){const k=g.createLinearGradient(x,0,x+16,0);k.addColorStop(0,'#3a3a3a');k.addColorStop(0.5,'#9a9a98');k.addColorStop(1,'#3a3a3a');g.fillStyle=k;g.fillRect(x,0,16,s)}for(let i=0;i<120;i++){g.fillStyle='#6b3218';g.globalAlpha=sr()*0.4;g.fillRect(sr()*s,sr()*s,3+sr()*12,10+sr()*50)}g.globalAlpha=1});
const needleTex=(()=>{const c=canvasTex(256,(g,s)=>{g.clearRect(0,0,s,s);g.lineCap='round';
  const twig=(x,y,a,len,depth)=>{const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;g.strokeStyle='#2b2014';g.lineWidth=depth?2:4;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
    for(let t=0.05;t<1;t+=depth?0.045:0.03)for(const q of[-1,1]){const v=60+sr()*52|0;g.strokeStyle='rgb('+(v*0.55|0)+','+v+','+(v*0.6|0)+')';g.lineWidth=1.8;const b=a+q*(0.7+sr()*0.4),l=9+sr()*9;g.beginPath();g.moveTo(x+(ex-x)*t,y+(ey-y)*t);g.lineTo(x+(ex-x)*t+Math.cos(b)*l,y+(ey-y)*t+Math.sin(b)*l);g.stroke()}
    if(!depth)for(let t=0.15;t<0.92;t+=0.11)for(const q of[-1,1])twig(x+(ex-x)*t,y+(ey-y)*t,a+q*0.85,len*0.42*(1.08-t),1)};
  twig(128,250,-Math.PI/2,236,0)});c.wrapS=c.wrapT=THREE.ClampToEdgeWrapping;return c})();
const grassTex=(()=>{const c=canvasTex(128,(g,s)=>{for(let i=0;i<46;i++){const x=14+sr()*100,h=40+sr()*80,v=100+sr()*75|0;g.strokeStyle='rgb('+(v*0.85|0)+','+v+','+(v*0.45|0)+')';g.lineWidth=1.5+sr()*2;g.beginPath();g.moveTo(x,s);g.quadraticCurveTo(x,s-h*0.6,x+sr()*36-18,s-h);g.stroke()}});c.wrapS=c.wrapT=THREE.ClampToEdgeWrapping;return c})();

/* ---------- materials ---------- */
const nset=new Map(),bumpy=(map,scale,o)=>{const m=weather(map);if(!nset.has(m))nset.set(m,normalFrom(m.image,1.25));const q=Object.assign({map:m,normalMap:nset.get(m)},o),k=clamp(.35+scale*14,.4,1.3);q.normalScale=new THREE.Vector2(k,k);if(o&&o.map)q.map=weather(o.map);return std(q)};
/* wood: growth rings pulled long, a knot or two, fine fibres, a crack here and there */
const plank=canvasTex(512,(g,s)=>{const n=octaves(s,[[3,.6],[7,.4]]),f=octaves(s,[[128,.6],[256,.5]]),b=octaves(s,[[2,.6],[5,.5]]),d=g.createImageData(s,s),e=d.data,K=[[130,120,26],[390,370,20]];for(let y=0;y<s;y++)for(let x=0;x<s;x++){const i=y*s+x;let q=n[(y>>3)*s+x]*4.4+x/s*11;for(const[kx,ky,r]of K){const h=Math.hypot(x-kx,(y-ky)*.42);if(h<r*3)q+=(1-h/(r*3))**2*3.2}const ring=.5+.5*Math.sin(q*6.283),fib=f[(y>>4)*s+x],v=.42+ring*ring*.3+(fib-.5)*.62+(b[i]-.5)*.3;e[i*4]=54+v*132;e[i*4+1]=39+v*102;e[i*4+2]=24+v*68;e[i*4+3]=255}g.putImageData(d,0,0);g.strokeStyle='#120a05';for(let i=0;i<26;i++){let x=sr()*s,y=sr()*s;g.globalAlpha=.25+sr()*.5;g.lineWidth=.6+sr()*1.5;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(sr()-.5)*4;y+=8+sr()*18;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1}),barkT=streaks('#3b2e24','#120c07','#5d4c3e',700);
const M={
 brick:std({map:file('brick_diffuse.jpg',true),bumpMap:file('brick_bump.jpg'),bumpScale:0.04,color:0xb9a79a}),
 floor:std({map:file('hardwood2_diffuse.jpg',true),bumpMap:file('hardwood2_bump.jpg'),bumpScale:0.015,roughness:0.55,color:0xa08a72}),
 grass:std({map:file('grasslight-big.jpg',true,26,26),normalMap:file('grasslight-big-nm.jpg',false,26,26),color:0x4a4638,roughness:1}),
 wall:std({map:wallpaper,roughness:0.95}),
 paintA:bumpy(streaks('#8d9a92','#75827a','#a5b0a8',90,1),0.004),paintB:bumpy(streaks('#a89778','#8f7f63','#baaa8c',90,1),0.004),paintC:bumpy(streaks('#6f86a0','#5b718a','#86a0b8',90,1),0.004),paintD:bumpy(streaks('#9c7f78','#836861','#b3978f',90,1),0.004),
 plaster:bumpy(speckle('#a39f94',['#8f8b80','#b5b1a6'],7000,5),0.01,{roughness:1}),
 tileK:bumpy(tiles('#a79f8c','#6f6657','#3d372d',6),0.006,{roughness:0.4}),tileB:bumpy(tiles('#b8c4c4','#aebcbc','#5d6a6a',8),0.006,{roughness:0.25}),
 carpet:std({map:weather(speckle('#5d5648',['#463f33','#746c5b'],14000,2)),roughness:1}),rug:std({map:canvasTex(256,(g,s)=>{g.fillStyle='#5b1f1c';g.fillRect(0,0,s,s);for(const[i,c]of[[10,'#b08a4c'],[22,'#2b2434'],[40,'#8c5a34'],[70,'#4a1613']]){g.strokeStyle=c;g.lineWidth=7;g.strokeRect(i,i,s-2*i,s-2*i)}g.strokeStyle='#b08a4c';g.lineWidth=4;for(let r=10;r<50;r+=12){g.beginPath();g.ellipse(128,128,r*0.8,r,0,0,TAU);g.stroke()}grime(g,s,30,'#120a04')}),roughness:1}),
 asphalt:std({map:weather(speckle('#303134',['#55575a','#141517','#5d5c56'],9000,3)),roughness:0.9}),slab:bumpy(slab,0.01),stone:bumpy(stoneTex,0.05),
 wood:bumpy(plank,0.012,{roughness:0.75}),dark:bumpy(plank,0.012,{color:0x7a6656}),white:bumpy(plank,0.006,{color:0xffffff,map:streaks('#c9c6bc','#97938a','#dedbd2',160,1)}),bark:bumpy(barkT,0.06,{roughness:1}),
 cloth:std({map:weather(speckle('#5c332d',['#3b201c','#7c483f'],9000,2)),roughness:1}),blue:std({map:weather(speckle('#39485e',['#26324a','#4c5e78'],9000,2)),roughness:1}),
 linen:std({map:weather(speckle('#9a968a',['#77736a','#bbb7aa'],6000,2)),roughness:1}),paper:std({color:0xc9c0a6}),
 army:std({map:weather(canvasTex(512,(g,s)=>{const a=octaves(s,[[7,.6],[17,.35],[60,.12]]),b=octaves(s,[[6,.6],[15,.35],[60,.12]]),w=octaves(s,[[170,1]]),d=g.createImageData(s,s),C=[[74,82,54],[44,50,32],[98,106,72],[56,52,36]];for(let i=0;i<s*s;i++){const c=C[a[i]>.54?1:b[i]>.56?2:a[i]+b[i]<.86?3:0],k=.86+w[i]*.28;d.data[i*4]=c[0]*k;d.data[i*4+1]=c[1]*k;d.data[i*4+2]=c[2]*k;d.data[i*4+3]=255}g.putImageData(d,0,0)})),roughness:0.9,color:0xb4ac98}),canvas:std({map:speckle('#6a6749',['#4b492f','#7f7c5b'],9000,3),roughness:1,side:THREE.DoubleSide}),
 metal:std({color:0x8a9096,metalness:0.7,roughness:0.4}),chrome:std({color:0xb8c0c6,metalness:0.6,roughness:0.25}),black:std({color:0x14161a,roughness:0.6}),rust:bumpy(ironTex,0.03,{metalness:0.35,roughness:0.7}),rubber:std({color:0x111112,roughness:0.95}),
 white2:std({color:0xc8ccca,roughness:0.3}),red:std({color:0x8a1f18,roughness:0.5}),green:std({color:0x33502c,roughness:0.8}),yellow:std({color:0xa8842a,roughness:0.6}),orange:std({color:0xb9541c,roughness:0.6}),teal:std({color:0x2c6a6c,roughness:0.5}),
 bread:std({color:0x9a6430,roughness:0.9}),meat:std({color:0x7c3f1c,roughness:0.5}),cheese:std({color:0xc98f35,roughness:0.6}),
 chain:std({map:(()=>{const c=canvasTex(64,(g,s)=>{g.clearRect(0,0,s,s);g.strokeStyle='#a9b0b4';g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(s,s);g.moveTo(s,0);g.lineTo(0,s);g.stroke()});return c})(),alphaTest:.4,side:THREE.DoubleSide,metalness:.4,roughness:.5}),
 hay:bumpy(streaks('#a88a48','#6a5220','#d0b068',700,1),.03,{roughness:1}),plank2:bumpy(streaks('#b08a5a','#7a5630','#d0aa78',300),.01,{roughness:.8}),
 void:new THREE.MeshBasicMaterial({color:0x020202}),
 leaf:bumpy(canvasTex(512,(g,s)=>{g.fillStyle='#2c2a1c';g.fillRect(0,0,s,s);for(let i=0;i<5200;i++){g.fillStyle=['#3d3a24','#1d1c12','#4c4226','#2f3a22','#5a4a2a'][i%5];g.globalAlpha=.25+sr()*.5;g.beginPath();g.ellipse(sr()*s,sr()*s,1.5+sr()*5,1+sr()*2.4,sr()*3,0,TAU);g.fill()}g.globalAlpha=1}),0.03,{roughness:1}),
 mud:bumpy(mudTex,0.08,{roughness:0.92}),wet:std({color:0x16130f,roughness:0.08,metalness:0.2}),bag:bumpy(bagTex,0.02,{roughness:1}),
 roof:std({color:0x2a2624,roughness:1}),shingle:bumpy(shingle,0.04,{roughness:1,color:0x8a8078}),
 glass:new THREE.MeshStandardMaterial({color:0x26384a,transparent:true,opacity:0.28,roughness:0.08,metalness:0.3,depthWrite:false}),
 lamp:new THREE.MeshBasicMaterial({color:0xffdc9c,toneMapped:false}),night:new THREE.MeshBasicMaterial({color:0x2a4468}),pane:std({color:0x0d141c,roughness:0.12,metalness:0.4}),
 lit:new THREE.MeshBasicMaterial({color:0xd08a3a,toneMapped:false}),ember:new THREE.MeshBasicMaterial({color:0xff6a1c,toneMapped:false}),redlit:new THREE.MeshBasicMaterial({color:0xf0301c,toneMapped:false}),rune:new THREE.MeshBasicMaterial({color:0x3fb4ea,toneMapped:false}),
 needles:std({map:needleTex,alphaTest:0.35,side:THREE.DoubleSide,roughness:1,color:0xb4a88c}),tuft:std({map:grassTex,alphaTest:0.4,side:THREE.DoubleSide,roughness:1,color:0x55583f}),deadTuft:std({map:grassTex,alphaTest:0.4,side:THREE.DoubleSide,roughness:1,color:0x6e5c42})
};
/* leaf cards are lit the same from both sides, otherwise half of them turn black */
for(const m of[M.needles,M.tuft,M.deadTuft]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};m.customProgramCacheKey=()=>'leaf'}
/* what each floor sounds like underfoot */
for(const[k,l]of Object.entries({wood:['floor','wood','dark'],stone:['slab','stone','asphalt','tileK','tileB','brick'],soft:['carpet','rug','cloth','linen','blue'],mud:['mud','wet'],metal:['rust','metal']}))for(const m of l)M[m].userData.surf=k;
const tints=new Map();
function tint(m,color){const k=m.uuid+color;if(!tints.has(k)){const c=m.clone();c.color.set(color);tints.set(k,c)}return tints.get(k)}

/* ---------- areas: each one is a self contained map, only one is live at a time ---------- */
const AREAS=[];
let area=0,root=scene,walls=[],building=null;
function beginArea(o){building=Object.assign({group:new THREE.Group(),walls:[],lamps:[],fires:[],ticks:[]},o);AREAS.push(building);root=building.group;walls=building.walls}
/* glue still pieces together by material and by 24 m tile, so a detailed map stays cheap to draw */
/* nothing floats: a lantern either stands on something, hangs from what is above it, or gets a wall bracket or a pole */
function hangLanterns(list,all){const soft_=new Set([M.needles,M.tuft,M.deadTuft,M.glass].filter(Boolean)),rc=new THREE.Raycaster(),o=new THREE.Vector3(),d=new THREE.Vector3(),c=new THREE.Vector3();
  const near_=(x,y,z)=>all.filter(m=>{if(soft_.has(m.material)||m.material.transparent)return false;if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();c.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld);return c.distanceTo(o.set(x,y,z))<m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()+3});
  const hit=(ms,x,y,z,a,b,e,far)=>{rc.set(o.set(x,y,z),d.set(a,b,e));rc.near=0;rc.far=far;const h=rc.intersectObjects(ms,false)[0];return h?h.distance:-1};
  for(const[x,y,z]of list){const ms=near_(x,y,z);if(y<.3||hit(ms,x,y-.145,z,0,-1,0,.2)>=0)continue;
    const u=hit(ms,x,y+.2,z,0,1,0,1.7);const ring_=()=>{const t=put(new THREE.TorusGeometry(.07,.008,6,14),M.black,x,y+.21,z);t.castShadow=false};
    if(u>=0){ring_();rod(x,y+.27,z,x,y+.2+u,z,.01,M.black);continue}
    let best=null;for(let i=0;i<8;i++){const a=i*Math.PI/4,q=hit(ms,x+Math.cos(a)*.13,y+.3,z+Math.sin(a)*.13,Math.cos(a),0,Math.sin(a),1.5);if(q>=0&&(!best||q<best[1]))best=[a,q]}ring_();
    if(best){const[a,q]=best,ex=x+Math.cos(a)*(q+.13),ez=z+Math.sin(a)*(q+.13);rod(x,y+.29,z,ex,y+.34,ez,.018,M.black);rod(x+Math.cos(a)*q*.45,y+.31,z+Math.sin(a)*q*.45,ex,y+.02,ez,.013,M.black)}
    else{const px=x+.42;rod(px,0,z,px,y+.55,z,.045,M.dark);rod(px+.05,y+.46,z,x-.05,y+.4,z,.03,M.dark);rod(px,y+.12,z,x+.14,y+.42,z,.02,M.dark);rod(x,y+.27,z,x,y+.4,z,.01,M.black)}}}
/* things that move as one piece get drawn as one piece: joins the loose meshes directly inside each group, by material */
function bake(g){for(const c of[...g.children])if(!c.isMesh&&!c.isSprite&&c.children.length)bake(c);const bins=new Map();for(const m of g.children){if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||m.children.length||!m.visible||m.name||Array.isArray(m.material))continue;const k=m.material.uuid+(m.castShadow?1:0)+(m.receiveShadow?1:0);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(m)}
  const v=new THREE.Vector3(),nm=new THREE.Matrix3();for(const l of bins.values()){if(l.length<2)continue;const P_=[],N_=[],U_=[],I_=[];for(const m of l){m.updateMatrix();nm.getNormalMatrix(m.matrix);const a=m.geometry.attributes,b=P_.length/3;for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m.matrix);P_.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();N_.push(v.x,v.y,v.z);U_.push(a.uv?a.uv.getX(i):0,a.uv?a.uv.getY(i):0)}if(m.geometry.index)for(const i of m.geometry.index.array)I_.push(i+b);else for(let i=0;i<a.position.count;i++)I_.push(i+b);g.remove(m)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(N_,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U_,2));q.setIndex(I_);const o=new THREE.Mesh(q,l[0].material);o.castShadow=l[0].castShadow;o.receiveShadow=l[0].receiveShadow;g.add(o)}return g}
/* the solid parts of the map laid down as bare depth first, so nothing hidden behind a wall is ever lit */
const preM=new THREE.MeshBasicMaterial({colorWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),preScene=new THREE.Scene();preScene.matrixAutoUpdate=false;
function endArea(){
  const g=building.group,bins=new Map(),nm=new THREE.Matrix3(),v=new THREE.Vector3();g.updateMatrixWorld(true);
  /* remember flat pieces near the ground: footsteps look them up */
  const bb=new THREE.Box3(),floors=building.floors=[];
  const find=()=>{const l=[];(function walk(o){if(o.userData.live)return;if(o.isMesh)l.push(o);o.children.forEach(walk)})(g);return l};
  if(building.lan){hangLanterns(building.lan,find());g.updateMatrixWorld(true)}const found=find();
  for(const o of found){const sf=o.material.userData.surf;if(sf){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);const w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z;if(bb.max.y<.4&&bb.max.y>-.05&&bb.max.y-bb.min.y<.35&&w*d>.35&&w>.28&&d>.28&&w*d<3000)floors.push([bb.min.x,bb.max.x,bb.min.z,bb.max.z,bb.max.y,sf])}
    v.setFromMatrixPosition(o.matrixWorld);const k=o.material.uuid+(o.castShadow?1:0)+(o.receiveShadow?1:0)+Math.floor(v.x/36)+','+Math.floor(v.z/36);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)}
  for(const list of bins.values()){let nv=0,ni=0;for(const o of list){const a=o.geometry;nv+=a.attributes.position.count;ni+=a.index?a.index.count:a.attributes.position.count}
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new Uint32Array(ni);let pv=0,pi=0;
    for(const o of list){const a=o.geometry,p=a.attributes.position,n=a.attributes.normal,u=a.attributes.uv;nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(pos,(pv+i)*3);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize().toArray(nor,(pv+i)*3);if(u){uv[(pv+i)*2]=u.getX(i);uv[(pv+i)*2+1]=u.getY(i)}}
      if(a.index)for(let i=0;i<a.index.count;i++)idx[pi++]=a.index.getX(i)+pv;else for(let i=0;i<p.count;i++)idx[pi++]=i+pv;
      pv+=p.count;o.parent.remove(o)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));
    const b=new THREE.Mesh(geo,list[0].material);b.castShadow=list[0].castShadow;b.receiveShadow=list[0].receiveShadow;b.matrixAutoUpdate=false;geo.computeBoundingSphere();b.userData.cx=geo.boundingSphere.center.x;b.userData.cz=geo.boundingSphere.center.z;b.userData.cr=geo.boundingSphere.radius;(building.chunks=building.chunks||[]).push(b);g.add(b)}
  boardMesh(building);g.visible=false;scene.add(g);g.updateMatrixWorld(true);g.matrixAutoUpdate=false;/* places you are not in cost nothing */{const n=AREAS.indexOf(building),up=g.updateMatrixWorld;g.updateMatrixWorld=function(f){if(area===n)up.call(this,f)};
    building.pre=[];for(const c of building.chunks){const m=c.material;if(m.transparent||m.alphaTest>0||!m.depthWrite||m.side!==THREE.FrontSide)continue;const t=new THREE.Mesh(c.geometry,preM);t.matrixAutoUpdate=false;t.userData.of=c;building.pre.push(t)}}building=null;root=scene;
}

/* ---------- building blocks ---------- */
/* textures repeat every couple of meters instead of stretching across a whole face */
function tile(geo,w,h,d,s){const uv=geo.attributes.uv,dim=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*dim[f][0]/s,uv.getY(k)*dim[f][1]/s)}}
function put(geo,m,x,y,z,parent){const b=new THREE.Mesh(geo,m);b.position.set(x,y,z);if(building)b.castShadow=b.receiveShadow=true;(parent||root).add(b);return b}
const box=(w,h,d,m,x,y,z,parent)=>{const geo=new THREE.BoxGeometry(w,h,d);if(m.map&&building)tile(geo,w,h,d,2.2);return put(geo,m,x,y,z,parent)};
const soft=(w,h,d,m,x,y,z,parent,r)=>put(new THREE.RoundedBoxGeometry(w,h,d,2,r||Math.min(w,h,d)*0.22),m,x,y,z,parent);
const cyl=(r0,r1,h,m,x,y,z,parent,seg)=>put(new THREE.CylinderGeometry(r0,r1,h,seg||12),m,x,y,z,parent);
const orb=(r,m,x,y,z,parent,sy)=>{const b=put(new THREE.SphereGeometry(r,12,9),m,x,y,z,parent);if(sy)b.scale.y=sy;return b};
/* a rod between two points */
function rod(ax,ay,az,bx,by,bz,r,m,parent){const d=new THREE.Vector3(bx-ax,by-ay,bz-az),l=d.length(),b=put(new THREE.CylinderGeometry(r,r,l,6),m,(ax+bx)/2,(ay+by)/2,(az+bz)/2,parent);b.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return b}
const group=(x,z,ry,y)=>{const g=new THREE.Group();g.position.set(x,y||0,z);g.rotation.y=ry||0;root.add(g);return g};
/* extruded side profile: pts are [along, up] */
function profile(pts,width,m,parent,bevel){const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const b=bevel===undefined?0.06:bevel;
  const g=new THREE.ExtrudeGeometry(s,{depth:width-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:4});g.translate(0,0,-(width-2*b)/2);return put(g,m,0,0,0,parent)}
/* colliders: axis aligned boxes: x0 x1 z0 z1, bottom y0, top h. shot = height that stops bullets when lower than h */
const collider=(w,y0,h,d,x,z,extra)=>{const c=Object.assign({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,h},extra);walls.push(c);return c};
function solid(w,h,d,m,x,z,extra){box(w,h,d,m,x,h/2,z);return collider(w,0,h,d,x,z,extra)}
/* top flat piece under a point, or the bare ground of that map */
function surfaceAt(q){if(q.y>.4)return'wood';let y=-9,s=null;for(const f of AREAS[area].floors)if(f[4]>=y&&q.x>f[0]&&q.x<f[1]&&q.z>f[2]&&q.z<f[3]){y=f[4];s=f[5]}return s||AREAS[area].bare||'grass'}
const TALL={noClimb:true};
const barrier=(w,d,x,z,shot)=>collider(w,0,9,d,x,z,{noClimb:true,shot:shot||0});
function floor(w,d,m,x,z,y,rep){const geo=new THREE.PlaneGeometry(w,d),uv=geo.attributes.uv,s=rep||3;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/s,uv.getY(i)*d/s);
  const p=put(geo,m,x,y,z);p.rotation.x=-Math.PI/2;p.castShadow=false;return p}
function prop(w,h,d,m,x,z,y,parent){return soft(w,h,d,m,x,y===undefined?h/2:y,z,parent||null,Math.min(w,h,d)*0.18)}
/* lamps are only entries in a list; a small pool of real lights follows the ones nearest the player */
function glowAt(x,y,z,color,power,range,flicker){const l={x,y,z,color:new THREE.Color(color),power,range,flicker:flicker||0};building.lamps.push(l);return l}
function lamp(x,y,z,color,power,range){box(0.3,0.16,0.3,M.lamp,x,y,z).castShadow=false;return glowAt(x,y-0.3,z,color,power,range)}
const signs=new Map();
function sign(lines,w,h,bg,fg,x,y,z,ry,parent){const key=lines.join('|')+bg+w+h;
  if(!signs.has(key))signs.set(key,std({map:canvasTex(512,(g,s)=>{g.fillStyle=bg;g.fillRect(0,0,s,s);grime(g,s,40,'#1a0f04');g.save();g.scale(1,w/h);const H=s*h/w;g.fillStyle=fg;g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(12,12,s-24,H-24);g.textAlign='center';g.textBaseline='middle';
    lines.forEach((t,i)=>{let f=H*0.72/lines.length;g.font='bold '+f+'px Impact, Haettenschweiler, sans-serif';const tw=g.measureText(t).width;if(tw>s-60){f*=(s-60)/tw;g.font='bold '+f+'px Impact, Haettenschweiler, sans-serif'}g.fillText(t,s/2,H*(i+0.5)/lines.length*0.86+H*0.07)});g.restore()}),roughness:0.8}));
  const p=put(new THREE.PlaneGeometry(w,h),signs.get(key),x,y,z,parent);p.rotation.y=ry||0;p.castShadow=false;return p}

/* fire: additive flame cards that jitter, plus a flickering light */
const flameTex=canvasTex(128,(g,s)=>{for(let i=0;i<26;i++){const t=i/26,x=64+(sr()-0.5)*44*(1-t),y=118-t*100,r=(1-t)*24+4,k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,'rgba(255,'+(210-t*130|0)+','+(110-t*100|0)+',.5)');k.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=k;g.fillRect(0,0,s,s)}});
const flameMat=new THREE.SpriteMaterial({map:flameTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
function fire(x,y,z,size,power){const s=[];for(let i=0;i<3;i++){const f=new THREE.Sprite(flameMat);f.userData.live=true;f.center.set(0.5,0.08);f.position.set(x+(sr()-0.5)*size*0.4,y,z+(sr()-0.5)*size*0.4);root.add(f);s.push(f)}
  building.fires.push({s,size,p:sr()*9});if(power)glowAt(x,y+size*0.6,z,0xff7a2c,power,9+size*5,0.3)}
/* glow around lights that are far away */
const haloMat=c=>new THREE.SpriteMaterial({map:haloTex,color:c,blending:THREE.AdditiveBlending,transparent:true,opacity:.5,depthWrite:false});
const haloTex=canvasTex(64,(g,s)=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(255,255,255,.9)');k.addColorStop(.2,'rgba(255,255,255,.28)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,s,s)}),halos=new Map();
function halo(x,y,z,size,c){if(!halos.has(c))halos.set(c,haloMat(c));const f=new THREE.Sprite(halos.get(c));f.position.set(x,y,z);f.scale.set(size,size,1);f.userData.live=true;root.add(f)}
const softCloud=(g,x,y,w,h,c,a)=>{g.save();g.translate(x,y);g.scale(1,h/w);const k=g.createRadialGradient(0,0,0,0,0,w);k.addColorStop(0,c);k.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=a;g.fillStyle=k;g.fillRect(-w,-w,2*w,2*w);g.restore()};
/* soft ground fog cards */
const mistTex=canvasTex(128,(g,s)=>{const k=g.createRadialGradient(64,64,4,64,64,62);k.addColorStop(0,'rgba(255,255,255,.5)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,s,s)});
function mist(x,z,size,color,op){const f=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,color,transparent:true,opacity:op,depthWrite:false}));f.position.set(x,0.6,z);f.scale.set(size,size*0.28,1);f.userData.live=true;root.add(f);const p=sr()*9;building.ticks.push(t=>{f.position.x=x+Math.sin(t*0.08+p)*3})}

/* ---------- plants ---------- */
function cards(list,m,x,z,ry,scale){ /* list of quads, each 4 corners: base left, base right, tip right, tip left */
  const n=list.length,pos=new Float32Array(n*12),nor=new Float32Array(n*12),uv=new Float32Array(n*8),idx=[];
  list.forEach((q,i)=>{q.forEach((c,k)=>{pos.set(c,i*12+k*3);const l=Math.hypot(c[0],c[2])||1;nor.set([c[0]/l*0.5,0.86,c[2]/l*0.5],i*12+k*3)});uv.set([0,0,1,0,1,1,0,1],i*8);idx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
  const b=put(g,m,x,0,z);b.rotation.y=ry;b.scale.setScalar(scale);return b}
function pine(x,z,s,far){const h=11,q=[];cyl(0.05,0.3,h,M.bark,x,h/2*s,z,null,7).scale.setScalar(s);
  for(let y=3.1;y<h;y+=far?1.05:0.72){const r=(1-(y/h)**1.5)*2.9+0.35;for(let k=0;k<(far?4:6);k++){const a=sr()*TAU,c=Math.cos(a),d=Math.sin(a),w=r*0.52,dr=r*(0.28+sr()*0.18),tw=(sr()-0.5)*0.7;
    q.push([[-d*w,y+tw*w,c*w],[d*w,y-tw*w,-c*w],[c*r+d*w,y-dr-tw*w,d*r-c*w],[c*r-d*w,y-dr+tw*w,d*r+c*w]])}}
  cards(q,M.needles,x,z,0,s)}
function deadTree(x,z,s,m){const g=group(x,z,sr()*TAU);g.scale.setScalar(s);const b=m||M.bark;cyl(0.13,0.36,4.4,b,0,2.2,0,g,8);
  (function grow(px,py,pz,a,lean,len,r,d){const ex=px+Math.cos(a)*Math.sin(lean)*len,ey=py+Math.cos(lean)*len,ez=pz+Math.sin(a)*Math.sin(lean)*len;rod(px,py,pz,ex,ey,ez,r,b,g);if(d)for(let i=0;i<(d>1?3:2);i++)grow(ex,ey,ez,a+(sr()-0.5)*3.4,lean+0.15+sr()*0.6,len*(0.55+sr()*0.25),r*0.55,d-1)})(0,4.2,0,sr()*TAU,0.15,1.9,0.12,2);
  for(let i=0;i<3;i++){const a=sr()*TAU,y=2+sr()*2;rod(0,y,0,Math.cos(a)*1.4,y+0.9,Math.sin(a)*1.4,0.05,b,g)}}
function bush(x,z,s){const q=[];for(let k=0;k<14;k++){const a=sr()*TAU,c=Math.cos(a),d=Math.sin(a),w=0.42,r=0.55+sr()*0.35,y=0.05+sr()*0.35;q.push([[-d*w,y,c*w],[d*w,y,-c*w],[c*r+d*w,y+0.45+sr()*0.4,d*r-c*w],[c*r-d*w,y+0.45+sr()*0.4,d*r+c*w]])}cards(q,M.needles,x,z,0,s)}
/* a wall of thorns, leaves and dead branches, too thick to push through */
function bramble(x0,z0,x1,z1,s){const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/.95));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n+(sr()-.5)*.3,z=z0+(z1-z0)*i/n+(sr()-.5)*.3;bush(x,z,(s||1)*(1.35+sr()*.75));if(i%2===0){const a=sr()*TAU;rod(x,0,z,x+Math.cos(a)*1.1,1.1+sr()*1.1,z+Math.sin(a)*1.1,.025,M.bark);rod(x,.2,z,x-Math.cos(a)*.9,1.5+sr()*.7,z+Math.sin(a)*.5,.02,M.bark)}}}
function tufts(n,pick,m,size){const q=[];for(let i=0;i<n;i++){const p=pick();if(!p)continue;const a=sr()*Math.PI,s=(size||0.34)*(0.6+sr()*0.8);for(const b of[a,a+1.57]){const c=Math.cos(b)*s,d=Math.sin(b)*s;q.push([[p[0]-c,0,p[1]-d],[p[0]+c,0,p[1]+d],[p[0]+c,s*1.7,p[1]+d],[p[0]-c,s*1.7,p[1]-d]])}}
  const b=cards(q,m||M.tuft,0,0,0,1);b.castShadow=false;b.geometry.attributes.normal.array.forEach((_,i,a)=>a[i]=i%3===1?1:0)}

/* ---------- vehicles ---------- */
/* something can be lying under here: both sides are ways out. nx,nz points out of one side, r is how far */
const under=(x,z,nx,nz,r)=>{for(const s of[-1,1])(building.cars=building.cars||[]).push({x,z,nx:nx*s,nz:nz*s,r})};
/* and up in here */
const perch=(x,z)=>{const a=sr()*TAU;(building.perches=building.perches||[]).push([x+Math.cos(a)*1.25,z+Math.sin(a)*1.25])};
function wheel(x,y,z,r,w,parent){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.x=Math.PI/2;parent.add(g);cyl(r,r,w,M.rubber,0,0,0,g,20);cyl(r*0.58,r*0.58,w+0.03,M.chrome,0,0,0,g,14);cyl(r*0.2,r*0.2,w+0.06,M.black,0,0,0,g,8)}
function car(x,z,color,ry,type,lights){const g=group(x,z,ry),paint=tint(std({metalness:0.55,roughness:0.32}),color);
  const truck=type==='pickup',wagon=type==='wagon';
  profile([[-2.2,.38],[-2.28,.72],[-2.16,.98],[-1.3,1.02],[1.05,1],[2.06,.88],[2.26,.66],[2.2,.38]],1.86,paint,g,0.08);
  const cab=truck?[[-.55,1],[-.45,1.6],[.42,1.6],[1.0,1]]:wagon?[[-2.05,1],[-1.8,1.52],[.3,1.54],[1.0,1]]:[[-1.62,1],[-1.05,1.48],[.22,1.5],[.98,1]];
  profile(cab,1.6,M.pane,g,0.05);const a=cab[1],b=cab[2];soft(b[0]-a[0]+0.12,0.07,1.62,paint,(a[0]+b[0])/2,a[1]+0.06,0,g,0.03);
  for(const s of[-1,1]){rod(cab[0][0],1,s*.8,a[0],a[1]+.05,s*.78,.045,paint,g);rod(cab[3][0],1,s*.8,b[0],b[1]+.05,s*.78,.045,paint,g);rod((a[0]+b[0])/2,1,s*.83,(a[0]+b[0])/2,a[1]+.05,s*.8,.04,paint,g);
    box(.16,.03,.03,M.chrome,-.1,.9,s*.95,g);soft(.1,.12,.18,paint,.85,1.1,s*1.0,g,.03);
    box(.05,.15,.34,lights?M.lamp:M.white2,2.27,.72,s*.62,g);box(.05,.14,.3,lights?M.redlit:M.red,-2.29,.74,s*.65,g);
    for(const wx of[-1.38,1.4]){wheel(wx,.36,s*.86,.36,.24,g);cyl(.45,.45,.05,M.black,wx,.42,s*.945,g,18).rotation.x=Math.PI/2}}
  if(truck){box(1.5,.06,1.5,M.black,-1.4,1.04,0,g);for(const s of[-1,1])box(1.6,.32,.07,paint,-1.4,1.12,s*.85,g);box(.07,.32,1.7,paint,-2.18,1.12,0,g)}
  box(.05,.16,.7,M.black,2.29,.52,0,g);box(.04,.13,.42,M.white2,-2.32,.5,0,g);for(const e of[-2.3,2.28])soft(.12,.14,1.8,M.chrome,e,.44,0,g,.05);
  const along=Math.abs(Math.cos(ry||0))>0.7;collider(along?4.6:2,0,1.5,along?2:4.6,x,z);under(x,z,along?0:1,along?1:0,1.75);if(lights){const d=ry||0;glowAt(x+Math.cos(d)*3.6,.8,z-Math.sin(d)*3.6,0xffe2b0,1.2,10)}return g}
function armyTruck(x,z,dir){const g=group(x,z,dir>0?0:Math.PI);
  box(7,.28,1.1,M.black,0,.95,0,g);
  profile([[1.5,1],[1.5,2.7],[2.1,2.75],[2.45,1.95],[3.55,1.8],[3.65,1]],2.1,M.army,g,.06);
  for(const s of[-1,1]){profile([[1.7,2],[1.7,2.55],[2.0,2.55],[2.28,2]],.04,M.pane,g,0).position.z=s*1.06;soft(1.5,.1,.5,M.army,2.75,1.42,s*1.1,g,.04);cyl(.17,.17,.12,M.lamp,3.72,1.5,s*.75,g).rotation.z=Math.PI/2;
    box(4.7,.6,.08,M.wood,-1,1.75,s*1.24,g);for(let i=0;i<5;i++)box(.08,1,.06,M.black,-3.2+i*1.1,1.7,s*1.3,g)}
  const w=box(.03,.55,1.75,M.pane,2.32,2.35,0,g);w.rotation.z=.4;for(let i=0;i<6;i++)box(.04,.7,.08,M.black,3.68,1.4,-.5+i*.2,g);
  box(4.8,.12,2.5,M.wood,-1,1.35,0,g);box(.08,.6,2.5,M.wood,1.35,1.75,0,g);
  /* canvas cover over hoops, open at the back so you can see the benches */
  const sh=new THREE.CylinderGeometry(1.28,1.28,4.7,18,1,true,0,Math.PI);const c=put(sh,M.canvas,-1,2.15,0,g);c.rotation.set(0,0,Math.PI/2);c.rotation.order='XZY';c.scale.set(1.05,1,1);
  for(let i=0;i<5;i++){const h=put(new THREE.TorusGeometry(1.3,.035,5,16,Math.PI),M.black,-3.3+i*1.15,2.15,0,g);h.rotation.y=Math.PI/2;h.scale.y=1.05}
  for(const s of[-1,1])box(4.4,.08,.45,M.wood,-1,1.8,s*.9,g);
  for(const[wx]of[[2.6],[-1.4],[-2.75]])for(const s of[-1,1])wheel(wx,.6,s*1.08,.6,.36,g);
  box(1.1,.08,2.1,M.wood,-3.7,.7,0,g);soft(.9,.5,.4,M.army,.7,1,1.2,g,.08);
  collider(7.4,0,3.4,2.7,x,z,{noClimb:true});under(x-dir*1.5,z,0,1,2.1);
  for(const s of[-1,1])glowAt(x+dir*5,1.4,z+s*.6,0xffdca0,.9,12);return g}

/* ---------- shared props ---------- */
const barrel=(x,z,m,lit)=>{cyl(.3,.3,.9,m||M.rust,x,.45,z,null,14);for(const y of[.08,.45,.82])cyl(.315,.315,.04,M.black,x,y,z,null,14);collider(.6,0,.9,.6,x,z);if(lit)fire(x,.85,z,.9,1.5)};
const crate=(x,z,s,m,y)=>{const b=m||M.wood,h=s||1,g=group(x,z,(sr()-.5)*.3,y);box(h*.94,h*.94,h*.94,b,0,h/2,0,g);for(const a of[-1,1])for(const c of[-1,1]){box(h*.1,h,h*.1,M.dark,a*h*.46,h/2,c*h*.46,g);box(h,h*.1,h*.1,M.dark,0,h/2+a*h*.45,c*h*.46,g);box(h*.1,h*.1,h,M.dark,a*h*.46,h/2+c*h*.45,0,g)}if(!y)collider(h,0,h,h,x,z)};
function sandbags(x,z,len,rows,ry,y,noCol){const g=group(x,z,ry,y),n=Math.max(1,Math.round(len/.62)),st=len/n;for(let r=0;r<rows;r++)for(let i=0;i<n-(r%2);i++){const b=put(BAG,M.bag,-len/2+(i+.5+(r%2)*.5)*st,.13+r*.23,(sr()-.5)*.05,g);b.scale.x=st/.6;b.rotation.y=(sr()-.5)*.14}
  if(!noCol){const a=Math.abs(Math.cos(ry||0))>.7;collider(a?len:.5,0,rows*.23+.05,a?.5:len,x,z)}}
const BAG=new THREE.RoundedBoxGeometry(.62,.25,.4,1,.11);
/* coils of barbed wire */
function wire(x0,z0,x1,z1,y,r){const pts=[],l=Math.hypot(x1-x0,z1-z0),n=Math.ceil(l*11),ux=(x1-x0)/l,uz=(z1-z0)/l,R=r||.42;for(let i=0;i<=n;i++){const t=i/n*l,a=i/n*l*TAU*1.15;pts.push(new THREE.Vector3(x0+ux*t-uz*Math.cos(a)*R,(y||0)+R+Math.sin(a)*R,z0+uz*t+ux*Math.cos(a)*R))}
  const m=put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,.013,3),M.black,0,0,0);m.castShadow=false;for(let t=0;t<=l;t+=2.5)rod(x0+ux*t,(y||0),z0+uz*t,x0+ux*t,(y||0)+R*2+.25,z0+uz*t,.03,M.rust)}
function lantern(x,y,z,power,range){(building.lan=building.lan||[]).push([x,y,z]);cyl(.08,.1,.2,M.lamp,x,y,z,null,8).castShadow=false;cyl(.03,.11,.08,M.black,x,y+.14,z,null,8);cyl(.11,.11,.04,M.black,x,y-.12,z,null,8);halo(x,y,z,.9,0xffa850);glowAt(x,y,z,0xffa850,power||.9,range||10,.08)}
/* places you spend points */
function ammoCrate(x,z){soft(1.4,.8,.8,M.army,x,.4,z,null,.05);box(1.42,.1,.82,M.lamp,x,.55,z).castShadow=false;for(let i=0;i<3;i++)soft(.3,.2,.18,M.metal,x-.4+i*.4,.88,z,null,.04);collider(1.4,0,.8,.8,x,z);building.crate={x,z}}
const qGlow=new THREE.MeshBasicMaterial({color:0x4fc4f5,toneMapped:false});
function mysteryBox(x,z){const g=group(x,z,0);
  /* a long iron bound chest: plank sides, rivets, chains, and something bright inside */
  for(const s of[-1,1]){for(let i=0;i<3;i++)box(1.9,.2,.07,i%2?M.dark:M.wood,0,.17+i*.215,s*.42,g);for(let i=0;i<3;i++)box(.07,.2,.8,i%2?M.wood:M.dark,s*.93,.17+i*.215,0,g)}
  box(1.98,.07,.98,M.dark,0,.04,0,g);for(const s of[-1,1]){box(1.98,.05,.09,M.rust,0,.72,s*.43,g);box(.09,.05,.96,M.rust,s*.94,.72,0,g);for(const t of[-1,1]){box(.12,.74,.12,M.rust,s*.92,.38,t*.41,g);orb(.028,M.metal,s*.92,.6,t*.48,g);orb(.028,M.metal,s*.92,.16,t*.48,g)}for(const t of[-.48,.48]){box(.07,.7,.02,M.rust,t,.38,s*.465,g);for(const y of[.15,.38,.61])orb(.018,M.metal,t,y,s*.478,g)}
    const h=put(new THREE.TorusGeometry(.11,.018,8,16,Math.PI),M.metal,s*.985,.45,0,g);h.rotation.set(0,Math.PI/2,Math.PI)}
  for(const d of[-1,1]){const c=signs.get('boxmark')||(()=>{const m=new THREE.MeshBasicMaterial({map:canvasTex(128,(k,w)=>{k.clearRect(0,0,w,w);k.fillStyle='#7fe0ff';k.font='bold 118px Impact,Georgia,serif';k.textAlign='center';k.textBaseline='middle';k.fillText('?',64,70)}),transparent:true,toneMapped:false,depthWrite:false});signs.set('boxmark',m);return m})();for(const a of[-.7,0,.7]){const p=put(new THREE.PlaneGeometry(a?.3:.44,a?.3:.44),c,a,.39,d*.485,g);if(d<0)p.rotation.y=Math.PI;p.castShadow=false}}
  box(1.76,.02,.76,qGlow,0,.5,0,g).castShadow=false;
  const lid=new THREE.Group();lid.userData.live=true;lid.position.set(x,.75,z-.46);root.add(lid);for(let i=0;i<4;i++)box(1.94,.07,.245,i%2?M.dark:M.wood,0,.04+(i===1||i===2?.05:0),.12+i*.235,lid);for(const t of[-.75,0,.75]){box(.09,.1,.97,M.rust,t,.075,.46,lid);for(const u of[.12,.46,.8])orb(.022,M.metal,t,.13,u,lid)}box(.2,.2,.04,M.metal,0,-.02,.95,lid);building.lid=lid;
  /* light that spills out when it opens, and a faint beam so you can find it */
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.75,.45,9,18,1,true),new THREE.MeshBasicMaterial({map:beamTex,color:0x58c8ff,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));beam.position.set(x,5.3,z);beam.userData.live=true;root.add(beam);building.beam=beam;
  collider(1.95,0,.75,.95,x,z);for(let i=0;i<5;i++)cyl(.03,.035,.06+sr()*.1,M.paper,x-1.2+sr()*.2,.05,z+.5-i*.2,null,8);halo(x-1.12,.2,z,.6,0xffa850);
  building.box={x,z};glowAt(x,1.4,z+.2,0x55c8ff,1,9,.1)}
const beamTex=canvasTex(64,(g,s)=>{const k=g.createLinearGradient(0,0,0,s);k.addColorStop(0,'#000');k.addColorStop(1,'#fff');g.fillStyle=k;g.fillRect(0,0,s,s)});
/* guns hung on a wall: chalk outline now, the gun itself is added once the models exist */
const wallBoard=(x,z,ry)=>{const g=group(x,z,ry);for(let i=0;i<6;i++)box(2.6,.3,.06,i%2?M.wood:M.dark,0,.6+i*.31,0,g);for(const s of[-1.2,1.2])box(.12,2.5,.12,M.dark,s,1.25,-.06,g);const a=Math.abs(Math.cos(ry))>.7;collider(a?2.6:.3,0,2.4,a?.3:2.6,x,z)};
const chalkTex=canvasTex(256,(g,s)=>{g.clearRect(0,0,s,s);g.strokeStyle='#e9e4d4';g.lineCap='round';for(let k=0;k<4;k++){g.globalAlpha=.35;g.lineWidth=2+sr()*2;g.beginPath();g.ellipse(128+sr()*4,128+sr()*4,116+sr()*6,62+sr()*6,sr()*.05,0,TAU);g.stroke()}g.globalAlpha=1});
const chalkMat=new THREE.MeshBasicMaterial({map:chalkTex,transparent:true,opacity:.75,depthWrite:false});
function wallGun(id,x,z,ry,cost){const g=group(x,z,ry);const p=put(new THREE.PlaneGeometry(1.5,1.5),chalkMat,0,1.5,.05,g);p.castShadow=false;sign([String(cost)],.42,.18,'#2a2620','#e6dcc0',0,.98,.05,0,g);(building.guns=building.guns||[]).push({id,cost,x:x+Math.sin(ry)*.7,z:z+Math.cos(ry)*.7,wx:x+Math.sin(ry)*.12,wz:z+Math.cos(ry)*.12,ry})}
/* the way down: a timbered hole with steps and no boards on it */
function tunnelMouth(x,z,ry){const g=group(x,z,ry);box(1.7,2.1,.06,M.void,0,1.05,0,g);for(const s of[-1,1])box(.2,2.3,.24,M.wood,s*.95,1.15,.08,g);box(2.3,.24,.3,M.wood,0,2.25,.08,g);for(let i=0;i<4;i++)box(1.6,.05,.28,M.dark,0,.03+i*.0,.25+i*.3,g);rod(-.7,1.7,.12,.7,1.7,.12,.02,M.rust,g);const p=new THREE.Vector3(0,1.3,.35).applyAxisAngle(new THREE.Vector3(0,1,0),ry);glowAt(x+p.x,1.4,z+p.z,0x7fb0c8,.7,6,.2)}
/* doors: bought with points */
const DOORS=[],LADDERS=[];
function door(o){const d=Object.assign({area:AREAS.length-1,open:false,mesh:new THREE.Group()},o);d.mesh.userData.live=true;root.add(d.mesh);const keep=root;root=d.mesh;const alongX=d.w>=d.d,L=Math.max(d.w,d.d);
  const g=group(d.x,d.z,alongX?0:Math.PI/2);
  /* anything wider than a person gets two leaves that swing apart */
  const two=(!d.look||d.look==='gate')&&L>1.5,lw=two?L/2-.02:L,leafs=two?[-1,1].map(s=>{const q=group(s*L/2,0,0,0);g.add(q);const c=group(-s*lw/2,0,0,0);q.add(c);return[q,s,c]}):[[g,0,g]];if(two)d.leaves=leafs;
  for(const[,s,c]of leafs){
  if(d.look==='gate'){const h=d.tall||1.25,n=Math.round(lw/.2);for(let i=0;i<=n;i++)box(.13,h+(d.tall?0:Math.sin(i/n*Math.PI)*.18),.05,d.m||M.white,-lw/2+.06+i*(lw-.12)/n,h/2+.05,0,c);for(const y of[.35,h-.2])box(lw,.1,.09,d.m||M.white,0,y,0,c)}
  else if(!d.look){box(lw,2.3,.08,d.m||M.wood,0,1.15,0,c);for(const e of lw>1?[-1,1]:[0])for(const y of[.6,1.65])box(lw*(lw>1?.34:.66),.8,.1,M.dark,e*lw*.22,y,0,c);const k=two?-s*lw*.4:lw*.4;orb(.05,M.chrome,k,1.05,.08,c);orb(.05,M.chrome,k,1.05,-.08,c)}}
  if(d.look==='gate'||!d.look){}
  else if(d.look==='debris'){for(let i=0;i<9;i++){const b=box(L*(.7+sr()*.35),.24,.1,i%3?M.wood:M.dark,(sr()-.5)*.4,.3+i*.26,(sr()-.5)*.35,g);b.rotation.z=(sr()-.5)*.5}for(let i=0;i<4;i++){const b=box(.18,2.9,.18,M.dark,-L/2+.3+i*(L-.6)/3,1.35,0,g);b.rotation.z=(sr()-.5)*.35}for(let i=0;i<7;i++)put(BAG,M.bag,(sr()-.5)*L*.8,.13+(i%2)*.2,.4*(i%3-1),g);sandbags(d.x,d.z+(alongX?.5:0),L*.8,2,alongX?0:Math.PI/2,0,true)}
  else if(d.look==='roots'){for(let i=0;i<26;i++){const x=(sr()-.5)*L,h=1.6+sr()*1.8,b=(sr()-.5)*1.3;rod(x,-.1,(sr()-.5)*.5,x+b*.5,h*.55,(sr()-.5)*.5,.07+sr()*.05,M.bark,g);rod(x+b*.5,h*.55,0,x+b,h,(sr()-.5)*.5,.04+sr()*.03,M.bark,g)}for(let i=0;i<9;i++)rod(-L/2,.3+i*.3,(sr()-.5)*.4,L/2,.2+i*.3+(sr()-.5)*.8,(sr()-.5)*.4,.05,M.bark,g);for(let i=0;i<7;i++){const q=orb(.05,M.rune,(sr()-.5)*L*.8,.5+sr()*1.7,.28,g);q.castShadow=false}}
  root=keep;d.mesh.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
  d.col=collider(d.w,0,d.look?9:3.2,d.d,d.x,d.z,{noClimb:true,shot:d.look==='gate'?(d.tall||1.2):3});DOORS.push(d);return d}
const std0=bumpy(siding,.03,{roughness:.8});
//@include perks.js
//@include home.js
//@include front.js
//@include woods.js

/* ---------- pathfinding: distances from the players, spread across a grid ---------- */
const CELL=0.5;let GX=0,GZ=0,NX=1,NZ=1,blocked,dist,queue;
function buildGrid(){const b=AREAS[area].bounds;GX=b[0];GZ=b[2];NX=Math.ceil((b[1]-b[0])/CELL);NZ=Math.ceil((b[3]-b[2])/CELL);blocked=new Uint8Array(NX*NZ);dist=new Int32Array(NX*NZ);queue=new Int32Array(NX*NZ);
  for(const w of walls){if(w.y0>=1)continue;const i0=Math.max(0,Math.ceil((w.x0-.3-GX)/CELL-.5)),i1=Math.min(NX-1,Math.floor((w.x1+.3-GX)/CELL-.5)),j0=Math.max(0,Math.ceil((w.z0-.3-GZ)/CELL-.5)),j1=Math.min(NZ-1,Math.floor((w.z1+.3-GZ)/CELL-.5));
    if(i1>=i0)for(let j=j0;j<=j1;j++)blocked.fill(1,j*NX+i0,j*NX+i1+1)}
  for(let i=0;i<NX;i++)blocked[i]=blocked[(NZ-1)*NX+i]=1;for(let j=0;j<NZ;j++)blocked[j*NX]=blocked[j*NX+NX-1]=1}
const cellAt=(x,z)=>clamp((z-GZ)/CELL|0,0,NZ-1)*NX+clamp((x-GX)/CELL|0,0,NX-1);
const STEPS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function neighbours(c,fn){const i=c%NX,j=c/NX|0;for(const[dx,dz]of STEPS){const a=i+dx,b=j+dz;if(a<0||b<0||a>=NX||b>=NZ||blocked[b*NX+a])continue;
  if(dx&&dz&&(blocked[j*NX+a]||blocked[b*NX+i]))continue;fn(b*NX+a)}}
/* the edge of the grid is always blocked, so the spread never has to check for it */
function flow(targets){dist.fill(-1);let head=0,tail=0;for(const p of targets){const c=cellAt(p.x,p.z);if(dist[c]<0){dist[c]=0;queue[tail++]=c}}
  while(head<tail){const c=queue[head++],d=dist[c]+1,i=c%NX;if(i===0||i===NX-1||c<NX||c>=NX*(NZ-1))continue;
    const l=!blocked[c-1],r=!blocked[c+1],u=!blocked[c-NX],n=!blocked[c+NX];let k;
    if(l&&dist[k=c-1]<0){dist[k]=d;queue[tail++]=k}if(r&&dist[k=c+1]<0){dist[k]=d;queue[tail++]=k}if(u&&dist[k=c-NX]<0){dist[k]=d;queue[tail++]=k}if(n&&dist[k=c+NX]<0){dist[k]=d;queue[tail++]=k}
    if(l&&u&&!blocked[k=c-NX-1]&&dist[k]<0){dist[k]=d;queue[tail++]=k}if(r&&u&&!blocked[k=c-NX+1]&&dist[k]<0){dist[k]=d;queue[tail++]=k}
    if(l&&n&&!blocked[k=c+NX-1]&&dist[k]<0){dist[k]=d;queue[tail++]=k}if(r&&n&&!blocked[k=c+NX+1]&&dist[k]<0){dist[k]=d;queue[tail++]=k}}}
function clearLine(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/0.3);for(let k=1;k<n;k++)if(blocked[cellAt(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n)])return false;return true}
function heading(z,t){ /* angle a zombie should walk to reach its target */
  if(clearLine(z,t))return Math.atan2(t.z-z.z,t.x-z.x);
  let c=cellAt(z.x,z.z),best=-1,low=dist[c]<0?1e9:dist[c];neighbours(c,n=>{if(dist[n]>=0&&dist[n]<low){low=dist[n];best=n}});
  if(best<0)return Math.atan2(t.z-z.z,t.x-z.x);
  return Math.atan2(GZ+((best/NX|0)+0.5)*CELL-z.z,GX+(best%NX+0.5)*CELL-z.x);
}
function openDoor(i){const d=DOORS[i];if(!d||d.open)return;d.open=true;const w=AREAS[d.area].walls;w.splice(w.indexOf(d.col),1);d.swing=0;if(d.area===area)buildGrid();d.look==='debris'||d.look==='roots'?S.crash(d.x,d.z):S.creak(d.x,d.z)}
/* bought doors swing on their hinge, blockades get thrown aside */
function doorTick(dt){for(const d of DOORS){if(!d.open||d.swing>=1)continue;d.swing=Math.min(1,d.swing+dt*(d.look==='debris'||d.look==='roots'?.6:1.5));const m=d.mesh,u=d.swing,e=u*u*(3-2*u);
  if(d.look==='debris'||d.look==='roots'){m.position.set(0,-e*3.4,0);if(u===1)m.visible=false}
  else if(d.leaves)for(const[q,s]of d.leaves)q.rotation.y=e*1.7*s*(d.dir||1);
  else{const ax=d.w>=d.d,L=Math.max(d.w,d.d)/2,hx=ax?d.x-L:d.x,hz=ax?d.z:d.z-L,a=e*1.75*(d.dir||1);m.rotation.y=a;m.position.set(hx-(hx*Math.cos(a)+hz*Math.sin(a)),0,hz-(-hx*Math.sin(a)+hz*Math.cos(a)))}}}

/* ---------- the live area: lights, sky, weather ---------- */
const areaHooks=[],CRATE={x:0,z:0},BOX={x:0,z:0},POOL=[];
for(let i=0;i<8;i++){const l=new THREE.PointLight(0xffffff,0,10,1.6);scene.add(l);POOL.push({l,src:null})}
const sky=new THREE.Mesh(new THREE.SphereGeometry(260,32,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);
const ASH=700,ashGeo=new THREE.BufferGeometry(),ashPos=new Float32Array(ASH*3);for(let i=0;i<ASH*3;i++)ashPos[i]=Math.random()*30;ashGeo.setAttribute('position',new THREE.BufferAttribute(ashPos,3));
const ash=new THREE.Points(ashGeo,new THREE.PointsMaterial({color:0xb8aca0,size:.045,transparent:true,opacity:.75}));ash.frustumCulled=false;scene.add(ash);
let worldT=0,poolT=0,baseFog=.02;
/* fog bank that rolls through the war woods now and then. The host decides when */
const haze={on:0,k:1,next:70};
/* graphics levels. Auto steps between them by watching the frame rate */
const LEVELS={high:{far:24,view:150,lights:8,shadow:2048,every:2,scale:1.25},medium:{far:15,view:115,lights:6,shadow:1536,every:2,scale:1},low:{far:7,view:80,lights:4,shadow:1024,every:3,scale:.8}};
const GFX=Object.assign({},LEVELS.high);
function setArea(n){
  area=n;const a=AREAS[n];walls=a.walls;AREAS.forEach((b,i)=>b.group.visible=i===n);
  scene.background.set(a.fog);scene.fog.color.set(a.fog);baseFog=a.density*(GFX.view<100?1.25:1);scene.fog.density=baseFog;haze.k=1;hemi.color.set(a.hemi[0]);hemi.groundColor.set(a.hemi[1]);hemi.intensity=a.hemi[2];moon.color.set(a.sun[0]);moon.intensity=a.sun[1];sky.material.map=a.sky;sky.material.needsUpdate=true;ash.visible=!!a.ash;
  Object.assign(CRATE,a.crate);Object.assign(BOX,a.box);for(const h of areaHooks)h();
  for(const p of POOL){p.src=null;p.l.intensity=0}poolT=0;buildGrid();
}
const sunDir=new THREE.Vector3();
function ambience(dt,at){
  const a=AREAS[area];worldT+=dt;sky.position.set(at.x,0,at.z);
  /* the shadow box follows the player in whole steps so edges do not shimmer */
  const sx=Math.round(at.x/2)*2,sz=Math.round(at.z/2)*2;sunDir.set(a.sun[2],a.sun[3],a.sun[4]);moon.position.set(sx,0,sz).add(sunDir);moon.target.position.set(sx,0,sz);
  haze.k+=((haze.on>0&&area===2?3.6:1)-haze.k)*Math.min(1,dt*.35);scene.fog.density=baseFog*haze.k;
  poolT-=dt;
  if(poolT<=0){poolT=.2;for(const c of a.chunks)c.visible=Math.hypot(c.userData.cx-at.x,c.userData.cz-at.z)-c.userData.cr<GFX.view&&(area!==1||(c.userData.cz>76)===(at.z>DEEP));const near=a.lamps.map(l=>[l,Math.hypot(l.x-at.x,l.z-at.z)-l.range*.6]).filter(q=>q[1]<34).sort((p,q)=>p[1]-q[1]).slice(0,GFX.lights).map(q=>q[0]);
    for(const p of POOL)p.keep=near.includes(p.src);const free=near.filter(l=>!POOL.some(p=>p.src===l));
    for(const p of POOL)if(!p.keep&&p.l.intensity<.03&&free.length){p.src=free.shift();p.keep=true;p.l.color.copy(p.src.color);p.l.distance=p.src.range;p.l.position.set(p.src.x,p.src.y,p.src.z)}}
  for(const p of POOL){const want=p.keep&&p.src?p.src.power*(1-(p.src.flicker?p.src.flicker*(.5+.5*Math.sin(worldT*11+p.src.x)*Math.sin(worldT*17.3+p.src.z)):0)):0;p.l.intensity+=(want-p.l.intensity)*Math.min(1,dt*9)}
  for(const f of a.fires)f.s.forEach((s,i)=>{const w=Math.sin(worldT*(9+i*3)+f.p+i*2);s.scale.set(f.size*(.85+w*.12),f.size*(1.35+Math.sin(worldT*(7+i*2.3)+f.p)*.28),1)});
  for(const t of a.ticks)t(worldT,dt);
  if(ash.visible){for(let i=0;i<ASH;i++){const k=i*3;ashPos[k]+=(Math.sin(worldT*.7+i)*.4+.5)*dt;ashPos[k+1]-=(.5+i%5*.12)*dt;ashPos[k+2]+=Math.cos(worldT*.5+i)*.3*dt;
    for(const[o,c]of[[0,at.x],[1,at.y+4],[2,at.z]]){while(ashPos[k+o]>c+15)ashPos[k+o]-=30;while(ashPos[k+o]<c-15)ashPos[k+o]+=30}}ashGeo.attributes.position.needsUpdate=true}
}
setArea(0);
