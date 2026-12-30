/* walls of the bunkers, the halls under the front and the cavern below them */
const concrete=tint(M.plaster,0x8d8a80),concD=tint(M.plaster,0x5c5a54),rockM=tint(M.stone,0x7a6f66),ceilM=tint(M.plaster,0x55534d),ceilR=tint(M.mud,0x4a423c);
function deepWall(k,g){if(k==='v'){for(let i=0;i<7;i++){const s=1+sr()*1.1,b=put(new THREE.DodecahedronGeometry(s,1),rockM,-1.7+(i%3)*1.7+(sr()-.5)*.5,.5+Math.floor(i/3)*1.9+sr()*.4,-.55-sr()*.35,g);b.rotation.set(sr()*3,sr()*3,sr()*3);b.scale.y=1.15}return}
  const h=k==='u'?3.7:3.1;box(4,h,.3,concrete,0,h/2,-.06,g);box(4,.55,.36,concD,0,.27,-.04,g);box(4,.16,.42,concD,0,h-.35,-.02,g);if(sr()<.5)box(.34,h,.5,concD,-1.9,h/2,0,g);
  if(k==='u'){for(const[y,q,m]of[[2.95,.07,M.rust],[2.75,.045,M.metal]]){const c=cyl(q,q,4,m,0,y,.2,g,10);c.rotation.z=Math.PI/2}if(sr()<.3)box(.5,.7,.14,M.army,(sr()-.5)*2,1.5,.14,g);if(sr()<.25){const v=cyl(.16,.16,.03,M.red,(sr()-.5)*2.4,2.4,.32,g,14);v.rotation.x=Math.PI/2}}
  else if(sr()<.4){box(1.5,.28,.2,M.void,0,1.75,.04,g);box(1.7,.08,.3,concD,0,1.95,.05,g);box(1.7,.08,.3,concD,0,1.56,.05,g)}}
/* floors and ceilings in long strips */
MAP.forEach((row,r)=>{for(const[k,h,fm,cm]of[['u',3.7,M.slab,ceilM],['k',3.1,M.slab,ceilM],['v',7,M.mud,ceilR]]){let s=-1;for(let c=0;c<=68;c++){const e=r>39&&'89'.includes(row[c])?k==='u':row[c]===k;if(e&&s<0)s=c;if(!e&&s>=0){const w=(c-s)*4,x=MX+(s+c)*2,z=cz(r);floor(w,4,tint(fm,k==='v'?0x8a7c70:0x9a968c),x,z,.012,3);const q=floor(w+.4,4.4,cm,x,z,h,4);q.rotation.x=Math.PI/2;if(k==='u')for(let i=0;i<c-s;i++)if((i+r)%3===0)box(.3,.3,4,concD,MX+(s+i)*4+4,h-.12,z);s=-1}}}});
