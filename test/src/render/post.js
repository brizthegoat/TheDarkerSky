/* The camera look: glow, contact shading, color, grain */
import { share } from '../economy/rules.js';
import { THREE } from '../core/lib.js';
import { clamp } from '../core/math.js';
import { P, hasMod, me, running, worldT } from '../core/state.js';
import { GFX } from '../data/quality.js';
import { timed } from './meter.js';
import { cam, newPicture, renderer, scene } from './renderer.js';

export function draw() {
  newPicture();
  timed(lens.off ? () => renderer.render(scene, cam) : lens.draw);
}

/* filled in by bootPost */
let lens;
/* color strength and film grain, from the graphics settings */
export function look(color, grain) {
  if (lens.off) renderer.domElement.style.filter = Math.abs(color - 1) > 0.02 ? 'saturate(' + color + ')' : '';
  else lens.look(color, grain ? 0.022 : 0);
}

export function bootPost() {
  /* ---------- the camera: light bleeds round bright things, shadows go cold, edges fall off, a little film grain ---------- */
  lens = (() => {
    const gl = renderer.getContext();
    if (!renderer.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
      return { off: true };
    const qs = new THREE.Scene(),
      qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    tri.frustumCulled = false;
    qs.add(tri);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      mat = (u, f) =>
        new THREE.ShaderMaterial({
          uniforms: u,
          vertexShader: vs,
          fragmentShader: 'varying vec2 v;' + f,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        });
    const pick = mat(
      { t: { value: null }, px: { value: new THREE.Vector2() } },
      'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2)c+=min(texture2D(t,v+vec2(x,y)*px).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.2,l),1.);}',
    );
    const blur = mat(
      { t: { value: null }, d: { value: new THREE.Vector2() } },
      'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.2270;c+=(texture2D(t,v+d*1.3846).rgb+texture2D(t,v-d*1.3846).rgb)*.3162;c+=(texture2D(t,v+d*3.2308).rgb+texture2D(t,v-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
    );
    /* soft shade where things meet: corners, under furniture, between boards. Worked out from depth alone.
       m: the middle of a pixel. This picture is half as big, so v lies on the line between two and would catch either */
    const shade_ = mat(
      { z: { value: null }, px: { value: new THREE.Vector2() }, k: { value: new THREE.Vector2() }, n: { value: 0.05 }, f: { value: 300 } },
      `uniform sampler2D z;uniform vec2 px,k;uniform float n,f;
   float D(vec2 u){float d=texture2D(z,u).x*2.-1.;return 2.*n*f/(f+n-d*(f-n));}vec3 V(vec2 u){float d=D(u);return vec3((u*2.-1.)*k*d,-d);}
   void main(){vec2 m=(floor(v/px)+.5)*px;vec3 p=V(m);float d=-p.z;if(d>34.||d<.8){gl_FragColor=vec4(1.);return;}vec3 r1=V(m+vec2(px.x,0.))-p,r2=p-V(m-vec2(px.x,0.)),u1=V(m+vec2(0.,px.y))-p,u2=p-V(m-vec2(0.,px.y));vec3 N=normalize(cross(abs(r1.z)<abs(r2.z)?r1:r2,abs(u1.z)<abs(u2.z)?u1:u2));
    vec2 c4=mod(floor(gl_FragCoord.xy),4.);float a=mod(c4.x*5.+c4.y*7.+mod(c4.x*c4.y,2.)*2.,16.)/16.*6.2832,o=0.;float R=.62;vec2 s=R/(k*d)*.5;for(int i=0;i<14;i++){float t=(float(i)+.6)/14.;float q=a+t*17.6;vec3 w=V(m+vec2(cos(q),sin(q))*s*t)-p;float l=dot(w,w);o+=max(0.,dot(w,N)-.012*d-.01)/(l+.03)*max(0.,1.-l/(R*R*1.6));}
    float A=clamp(1.-o*.15,0.,1.);gl_FragColor=vec4(mix(A,1.,max(smoothstep(20.,34.,d),1.-smoothstep(.8,1.4,d))));}`,
    );
    const soft4 = mat(
      { t: { value: null }, d: { value: new THREE.Vector2() } },
      'uniform sampler2D t;uniform vec2 d;void main(){float c=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)c+=texture2D(t,v+(vec2(x,y)+.5)*d).r;gl_FragColor=vec4(c/16.);}',
    );
    const last = mat(
      {
        ao: { value: null },
        t: { value: null },
        b: { value: null },
        b2: { value: null },
        e: { value: 1 },
        s: { value: 0 },
        hurt: { value: 0 },
        vivid: { value: 1.1 },
        grain: { value: 0.022 },
        /* the fun effects: disco, mushrooms, comic, old console. And: night vision, upside down, time, lines of the picture */
        fa: { value: new THREE.Vector4() },
        fb: { value: new THREE.Vector4() },
      },
      `uniform sampler2D t,b,b2,ao;uniform float e,s,hurt,vivid,grain;uniform vec4 fa,fb;
   vec3 fit(vec3 x){vec3 a=x*(x+.0245786)-.000090537,q=x*(.983729*x+.4329510)+.238081;return a/q;}
   float lum(vec2 u){vec3 x=texture2D(t,u).rgb*e;return dot(x,vec3(.3,.6,.1))/(1.+dot(x,vec3(.3,.6,.1)));}
   void main(){vec2 q=v-.5;float r=dot(q,q);vec2 w=v;vec2 big=vec2(fb.w*180.,180.);
    if(fb.y>.5)w=1.-w;
    if(fa.y>.5){vec2 o=w-.5;w+=vec2(sin(w.y*9.+fb.z*1.3)+sin(w.y*23.-fb.z*.9)*.4,cos(w.x*8.+fb.z*1.1))*.014;w+=o*sin(fb.z*.8)*.05;w=clamp(w,.002,.998);}
    if(fa.w>.5)w=(floor(w*big)+.5)/big;
    vec3 c=texture2D(t,w).rgb*mix(vec3(texture2D(ao,w).r),vec3(1.),.08);c+=texture2D(b,w).rgb*.34+texture2D(b2,w).rgb*.42;c*=e/.6;if(fb.x>.5)c=vec3(dot(c,vec3(.3,.6,.1)))*3.+.008;
    c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.90,1.0,1.10),(1.-smoothstep(0.,.32,l))*.55);c=mix(c,c*vec3(1.05,1.0,.93),smoothstep(.35,.9,l)*.5);c=max(mix(vec3(l),c,.8*vivid-hurt*.55),vec3(0.));float gr=max(0.,c.g-max(c.r,c.b));c.g-=gr*.42;c.r+=gr*.2;c=c*.965+vec3(.010,.014,.016)*(1.-l);
    c*=1.-smoothstep(.16,.62,r)*.4;c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
    if(fa.z>.5){vec2 d=vec2(1./(fb.w*720.),1./720.);float g=abs(lum(w+vec2(d.x,0.))-lum(w-vec2(d.x,0.)))+abs(lum(w+vec2(0.,d.y))-lum(w-vec2(0.,d.y)));float m=max(.001,max(c.r,max(c.g,c.b))),n=floor(pow(m,.75)*6.+.7)/6.;c=clamp(mix(vec3(dot(c,vec3(.33))),c,2.1)/m,0.,1.4)*n*(1.-smoothstep(.07,.17,g));}
    if(fa.w>.5){vec2 z=mod(floor(v*big),2.);c=floor(c*1.25*6.+.25+.5*mod(z.x+z.y,2.))/6.;}
    if(fa.x>.5){float a=fb.z*1.6+v.x*1.5;vec3 k=vec3(.57735);c=c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a));c=max(c,0.)*1.15+.035*(.5+.5*cos(a+vec3(0.,2.1,4.2)+v.y*3.));}
    if(fb.x>.5)c=vec3(.12,1.,.28)*dot(c,vec3(.33))*(.9+.1*sin(v.y*900.))*(1.-smoothstep(.1,.42,r));
    c+=(fract(sin(dot(gl_FragCoord.xy+s*61.7,vec2(12.9898,78.233)))*43758.5453)-.5)*max(grain,.004)*(1.-l*.7);gl_FragColor=vec4(c,1.);}`,
    );
    const white1 = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 2;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 2, 2);
      return new THREE.CanvasTexture(c);
    })();
    let A = null,
      B = null,
      O = null,
      w = 0,
      h = 0,
      sm = -1;
    const sz = new THREE.Vector2(),
      opt = { type: THREE.HalfFloatType, depthBuffer: false };
    function size() {
      renderer.getDrawingBufferSize(sz);
      const s = GFX.fine ? 4 : 2;
      if (A && sz.x === w && sz.y === h && s === sm) return;
      w = sz.x;
      h = sz.y;
      sm = s;
      for (const r of A ? [A, ...B, ...O] : []) r.dispose();
      A = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s });
      A.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      O = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { depthBuffer: false }));
      B = [4, 4, 16, 16].map(k => new THREE.WebGLRenderTarget(Math.max(2, (w / k) | 0), Math.max(2, (h / k) | 0), opt));
    }
    const pass = (m, to) => {
      tri.material = m;
      renderer.setRenderTarget(to);
      renderer.render(qs, qc);
    };
    return {
      look(color, grain) {
        last.uniforms.vivid.value = color;
        last.uniforms.grain.value = grain;
      },
      draw() {
        size();
        renderer.setRenderTarget(A);
        renderer.render(scene, cam);
        const sh = renderer.shadowMap.needsUpdate;
        renderer.shadowMap.needsUpdate = false;
        {
          const f = GFX.fine;
          if (f) {
            const u = shade_.uniforms,
              t = Math.tan((cam.fov * Math.PI) / 360);
            u.z.value = A.depthTexture;
            u.px.value.set(1 / w, 1 / h);
            u.k.value.set(t * cam.aspect, t);
            u.n.value = cam.near;
            u.f.value = cam.far;
            pass(shade_, O[0]);
            soft4.uniforms.t.value = O[0].texture;
            soft4.uniforms.d.value.set(1 / O[0].width, 1 / O[0].height);
            pass(soft4, O[1]);
          }
          last.uniforms.ao.value = f ? O[1].texture : white1;
        }
        pick.uniforms.t.value = A.texture;
        pick.uniforms.px.value.set(1 / w, 1 / h);
        pass(pick, B[0]);
        for (const [a, b] of [
          [B[0], B[1]],
          [B[2], B[3]],
        ]) {
          if (a === B[2]) {
            blur.uniforms.t.value = B[0].texture;
            blur.uniforms.d.value.set(1 / B[0].width, 0);
            pass(blur, B[2]);
          }
          for (let i = 0; i < (a === B[2] ? 2 : 1); i++) {
            blur.uniforms.t.value = a.texture;
            blur.uniforms.d.value.set(1 / a.width, 0);
            pass(blur, b);
            blur.uniforms.t.value = b.texture;
            blur.uniforms.d.value.set(0, 1 / a.height);
            pass(blur, a);
          }
        }
        const u = last.uniforms;
        u.t.value = A.texture;
        u.b.value = B[0].texture;
        u.b2.value = B[2].texture;
        u.e.value = renderer.toneMappingExposure * (hasMod('night') ? 0.42 : 1);
        u.s.value = Math.random();
        {
          const on = k => (running && hasMod(k) ? 1 : 0);
          u.fa.value.set(on('disco'), on('trip'), on('toon'), on('pixel'));
          u.fb.value.set(on('nvg'), on('upside'), worldT % 600, w / h);
        }
        const p = P[me];
        u.hurt.value = running && p ? clamp(1 - p.hp / share(45), 0, 1) : 0;
        pass(last, null);
      },
    };
  })();
}
