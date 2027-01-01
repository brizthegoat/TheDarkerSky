/* What burns in the side of a gun that wears one of the six hardest camos: a dragon's eye, a small sun, a cold core, a black
   hole, a snake's eye, a tear in the sky. It sits where the gun's side is flat, which is looked up once for every gun */
import { THREE } from '../core/lib.js';
import { camoClock } from './camo.js';

const CELL = 0.0035,
  places = new Map();
let round = null;
const paints = new Map();

/* how far the gun sticks out to one side, cell by cell, seen from there */
function relief(root, side) {
  const far = new Map(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (const o of root.children) {
    if (!o.isMesh || o.material.transparent) continue;
    o.updateMatrix();
    const at = o.geometry.attributes.position,
      ix = o.geometry.index,
      n = ix ? ix.count : at.count,
      v = (t, i) => t.fromBufferAttribute(at, ix ? ix.getX(i) : i).applyMatrix4(o.matrix);
    for (let i = 0; i + 2 < n; i += 3) {
      v(a, i);
      v(b, i + 1);
      v(c, i + 2);
      const d = (b.z - a.z) * (c.y - a.y) - (c.z - a.z) * (b.y - a.y);
      if (Math.abs(d) < 1e-10) continue;
      const z0 = Math.ceil(Math.min(a.z, b.z, c.z) / CELL),
        z1 = Math.floor(Math.max(a.z, b.z, c.z) / CELL),
        y0 = Math.ceil(Math.min(a.y, b.y, c.y) / CELL),
        y1 = Math.floor(Math.max(a.y, b.y, c.y) / CELL);
      for (let z = z0; z <= z1; z++)
        for (let y = y0; y <= y1; y++) {
          const u = ((z * CELL - a.z) * (c.y - a.y) - (c.z - a.z) * (y * CELL - a.y)) / d,
            w = ((b.z - a.z) * (y * CELL - a.y) - (z * CELL - a.z) * (b.y - a.y)) / d;
          if (u < -0.01 || w < -0.01 || u + w > 1.01) continue;
          const x = side * (a.x + (b.x - a.x) * u + (c.x - a.x) * w),
            k = z * 1000 + y;
          if (!(far.get(k) >= x)) far.set(k, x);
        }
    }
  }
  return far;
}
/* the biggest flat spot above and ahead of the grip: [x, y, z, radius], or nothing */
function spot(root, side, grip, small) {
  const far = relief(root, side),
    mid = Math.round((grip - 0.09) / CELL);
  for (const r of [9, 8, 7, 6, 5, 4, 3]) {
    if (small && r > 5) continue;
    let best = null,
      least = 1e9;
    for (let z = mid - 45; z <= mid + 22; z++)
      for (let y = -14; y <= 16; y++) {
        let lo = 9,
          hi = -9;
        for (let i = -r; i <= r && lo > -9; i++)
          for (let j = -r; j <= r; j++) {
            if (i * i + j * j > r * r + 1) continue;
            const x = far.get((z + i) * 1000 + y + j);
            if (x === undefined) {
              lo = -99;
              break;
            }
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
          }
        if (lo < 0.006 || hi - lo > 0.0125) continue;
        const bad = (hi - lo) * 260 + Math.abs(z - mid) * 0.12 + Math.abs(y - 2) * 0.05;
        if (bad < least) {
          least = bad;
          best = [side * (hi - 0.001), y * CELL, z * CELL, r * CELL];
        }
      }
    if (best) return best;
  }
  return null;
}
const paint = n => {
  if (!paints.has(n))
    paints.set(
      n,
      new THREE.ShaderMaterial({
        uniforms: { t: camoClock, n: { value: n } },
        vertexShader: 'varying vec2 p;varying vec3 v;void main(){p=position.xy;v=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 p;varying vec3 v;uniform float t;uniform float n;
        float wave(float a,float k){return .5+.5*sin(a*k);}
        void main(){
          float r=length(p),a=atan(p.y,p.x);vec3 c=vec3(0.);
          float rim=smoothstep(.8,.84,r),light=.35+.65*max(0.,dot(normalize(v),normalize(vec3(-.3,.8,.5))));
          vec3 ring=n==2.?vec3(.9,.55,.14):n==1.?vec3(.42,.36,.12):n==3.?vec3(.6,.85,.95):n==5.?vec3(.3,.36,.36):vec3(.1,.08,.14);
          if(n==1.||n==5.){ /* an eye: it looks about, and blinks now and then */
            vec2 q=p-vec2(sin(t*.7)*sin(t*.31)*.16,0.);float lid=mix(1.,.06,smoothstep(.97,1.,sin(t*.9)*.5+.5));
            float in_=1.-smoothstep(.5,.6,abs(p.y)/(lid*sqrt(max(.01,1.-p.x*p.x*1.3))));
            float d=length(q*vec2(1.,1.)),slit=smoothstep(.05,.12,abs(q.x)+max(0.,abs(q.y)-.42)*.5);
            vec3 g=n==1.?vec3(.35,1.,.12):vec3(.08,.95,.6);
            c=g*(1.5-d*1.2)*(.55+.45*wave(atan(q.y,q.x)+d*2.,18.))*slit*in_*1.6+g*.05;
          }else if(n==2.){ /* a sun with two rings of hands turning round it */
            float s=exp(-r*r*16.)*3.;c=vec3(1.,.62,.2)*s+vec3(1.,.4,.08)*(.35+.25*sin(a*9.+t*2.+r*12.))*(1.-r);
            c+=vec3(1.,.7,.3)*smoothstep(.035,.0,abs(r-.5))*step(.25,fract(a*.477+t*.16))*1.6;
            c+=vec3(1.,.8,.4)*smoothstep(.03,.0,abs(r-.68))*step(.5,fract(a*1.273-t*.11))*1.3;
          }else if(n==3.){ /* something cold that turns behind ice */
            float f=abs(sin(a*3.+t*.5))*.5+abs(sin(a*5.-t*.3+r*6.))*.5;
            c=mix(vec3(.02,.2,.34),vec3(.55,.95,1.),pow(f,3.)*(1.-r*.6))+vec3(.5,.95,1.)*exp(-r*r*9.)*(1.2+.3*sin(t*2.));
          }else if(n==4.){ /* nothing in the middle, and what falls in */
            float d=smoothstep(.3,.34,r),sp=pow(wave(a*2.+log(r+.05)*5.+t*2.4,1.),2.);
            c=(vec3(.55,.2,1.)*sp*1.5*(1.-r)+vec3(1.,.9,1.)*smoothstep(.07,.0,abs(r-.36))*1.8)*d;
          }else{ /* a sky through a tear */
            float s=wave(a*3.+r*9.-t*1.1,1.)*wave(a*2.-r*7.+t*.7,1.);
            c=vec3(.95,.12,.75)*s*1.5*(1.-r*.7)+vec3(.25,.08,.8)*(1.-r)+vec3(1.,.85,1.)*exp(-r*r*40.)*2.;
          }
          gl_FragColor=vec4(mix(c,ring*light,rim),1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
      }),
    );
  return paints.get(n);
};
/* n: which one, 0 takes it off */
export function heartOn(root, id, n, u) {
  for (let i = root.children.length; i--; ) if (root.children[i].name === 'heart') root.remove(root.children[i]);
  if (!n) return;
  if (!places.has(id)) places.set(id, [1, -1].map(s => spot(root, s, u.gz === undefined ? 0.08 : u.gz, u.small)).filter(Boolean));
  if (!round) {
    /* a low dome on a collar that reaches down into the gun */
    const l = [new THREE.Vector2(1, -1)];
    for (let i = 6; i >= 0; i--) l.push(new THREE.Vector2(i / 6, 0.26 * (1 - (i / 6) ** 2)));
    round = new THREE.LatheGeometry(l, 28).rotateX(Math.PI / 2);
  }
  for (const [x, y, z, r] of places.get(id)) {
    const m = new THREE.Mesh(round, paint(n));
    m.name = 'heart';
    m.position.set(x, y, z);
    m.rotation.y = (Math.sign(x) * Math.PI) / 2;
    m.scale.set(r, r, Math.min(r, 0.016));
    root.add(m);
  }
}
