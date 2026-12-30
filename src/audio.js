/* ---------- sound: everything is built from noise, thumps and voices, no beeps ---------- */
let ac=null,dry=null,wet=null,blast_=null,hiss=null,crush=null;
function audioStart(ctx){
  ac=ctx||new AudioContext();const n=ac.sampleRate,comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.18;
  dry=ac.createGain();dry.gain.value=.85;dry.connect(comp);comp.connect(ac.destination);
  hiss=ac.createBuffer(1,n*2,n);{const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const ir=ac.createBuffer(2,n*2.2|0,n);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const t=i/d.length;lp+=((Math.random()*2-1)-lp)*(.5-.42*t);d[i]=lp*Math.pow(1-t,3.2)*(i<n*.012?0:1)}}
  const conv=ac.createConvolver();conv.buffer=ir;wet=ac.createGain();wet.gain.value=.5;wet.connect(conv);conv.connect(comp);
  crush=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;crush[i]=Math.tanh(x*3.2)}
  /* gunfire skips the shared compressor so it keeps its punch, with a limiter of its own */
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-3;lim.ratio.value=12;lim.attack.value=.001;lim.release.value=.08;blast_=ac.createGain();blast_.gain.value=.95;blast_.connect(lim);lim.connect(ac.destination);
  if(!ctx){wind();setTimeout(()=>{for(const k in GUNFIRE)for(let i=0;i<3;i++)bank('gun-'+k,3,()=>gunshot(GUNFIRE[k]))},50)}
}
/* where a sound comes from: louder and brighter when close */
function from(x,z,ref){if(!ac)return null;const p=my(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),g=ac.createGain(),f=ac.createBiquadFilter(),s=ac.createStereoPanner();
  g.gain.value=1/(1+Math.pow(d/(ref||7),1.6));f.type='lowpass';f.frequency.value=Math.max(500,15000/(1+d*.09));s.pan.value=d<.5?0:clamp((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/d,-1,1)*.8;f.connect(g);g.connect(s);s.connect(dry);const w=ac.createGain();w.gain.value=.35;s.connect(w);w.connect(wet);return f}
function env(v,t,vol,a,dur){v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(Math.max(vol,.0002),t+a);v.gain.exponentialRampToValueAtTime(.0001,t+a+dur)}
/* filtered noise burst that sweeps from f0 to f1 */
function N(at,dur,vol,type,f0,f1,q,to,a){const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=hiss;s.loop=true;f.type=type;f.Q.value=q||.7;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);env(v,t,vol*2.3,a||.002,dur);s.connect(f);f.connect(v);v.connect(to||dry);s.start(t,Math.random()*1.8);s.stop(t+dur+(a||.002)+.02)}
/* thump: a low body that drops in pitch */
function thump(at,dur,vol,f0,f1,to){const t=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);env(v,t,vol,.002,dur);o.connect(v);v.connect(to||dry);o.start(t);o.stop(t+dur+.03)}
/* small piece of steel */
function clack(at,vol,pitch,to){const k=pitch||1;N(at,.028,vol,'bandpass',2600*k,1700*k,4,to);N(at,.06,vol*.5,'bandpass',5200*k,4300*k,9,to);thump(at,.04,vol*.45,320*k,120*k,to)}
/* a throat: rough low voice pushed through moving mouth shapes */
const MOUTHS=[[620,1050,2400],[420,820,2300],[720,1250,2600],[330,900,2150]];
function throat(o,to){if(!ac)return;const t=ac.currentTime+(o.at||0),d=o.dur,a=ac.createOscillator(),b=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),mix=ac.createGain(),sh=ac.createWaveShaper(),v=ac.createGain();
  a.type='sawtooth';b.type='sawtooth';for(const[i,x]of[[0,a],[1,b]]){const k=i?1.013+Math.random()*.03:1;x.frequency.setValueAtTime(o.f[0]*k,t);x.frequency.linearRampToValueAtTime(o.f[1]*k,t+d*.35);x.frequency.linearRampToValueAtTime(o.f[2]*k,t+d)}
  l.frequency.value=o.rough||23;l.type='square';lg.gain.value=o.f[0]*(o.growl||.12);l.connect(lg);lg.connect(a.frequency);lg.connect(b.frequency);
  const s=ac.createBufferSource(),sg=ac.createGain();s.buffer=hiss;s.loop=true;sg.gain.value=o.breath||.35;s.connect(sg);sg.connect(mix);a.connect(mix);b.connect(mix);mix.gain.value=.4;sh.curve=crush;mix.connect(sh);
  const m0=MOUTHS[Math.random()*4|0],m1=MOUTHS[Math.random()*4|0],size=o.size||1;m0.forEach((f,i)=>{const q=ac.createBiquadFilter(),g=ac.createGain();q.type='bandpass';q.Q.value=[5,7,8][i];q.frequency.setValueAtTime(f*size,t);q.frequency.linearRampToValueAtTime(m1[i]*size,t+d*.6);g.gain.value=[1,.7,.28][i];sh.connect(q);q.connect(g);g.connect(v)});
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(o.vol,t+d*(o.att||.25));v.gain.setValueAtTime(o.vol,t+d*.55);v.gain.exponentialRampToValueAtTime(.0001,t+d);v.connect(to||dry);
  for(const x of[a,b,l,s]){x.start(t);x.stop(t+d+.02)}}
const jit=(v,k)=>v*(1+(Math.random()*2-1)*(k||.08));
/* ---------- recorded-style sounds: worked out sample by sample once, then replayed ---------- */
const banks={};
function bank(k,n,make){const b=banks[k]=banks[k]||[];if(b.length<n)b.push(make());return b[b.length<n?b.length-1:Math.random()*b.length|0]}
function play(buf,vol,rate,to){const s=ac.createBufferSource(),v=ac.createGain();s.buffer=buf;s.playbackRate.value=rate||1;v.gain.value=vol;s.connect(v);v.connect(to||dry);s.start()}
function sample(len,fn){const r=ac.sampleRate,b=ac.createBuffer(1,len*r|0,r),d=b.getChannelData(0);fn(d,r);let m=0;for(let i=0;i<d.length;i++)m=Math.max(m,Math.abs(d[i]));const e=Math.min(400,d.length);for(let i=0;i<d.length;i++)d[i]*=.95/(m||1)*(i>d.length-e?(d.length-i)/e:1);return b}
const nz=()=>Math.random()*2-1;
/* snap: size of the first crack. body: seconds of roar. low: pitch of the punch. air: how long it rolls away */
const GUNFIRE={pistol:{snap:1,body:.05,low:92,punch:1,air:.24,echo:.22,vol:.8},smg:{snap:.85,body:.036,low:105,punch:.8,air:.14,echo:.14,vol:.62},rifle:{snap:1.25,body:.06,low:78,punch:1.15,air:.3,echo:.28,vol:.8},shotgun:{snap:.9,body:.12,low:52,punch:1.6,air:.5,echo:.36,vol:1},ballista:{snap:1.6,body:.085,low:56,punch:1.5,air:.75,echo:.5,vol:1},lmg:{snap:1,body:.065,low:66,punch:1.3,air:.24,echo:.24,vol:.8},
 /* every gun has a voice of its own. clack: when its action slams. bell: metal that rings after */
 revolver:{snap:1.7,body:.11,low:58,punch:1.5,air:.6,echo:.45,vol:.95},hornet:{snap:.7,body:.02,low:145,punch:.5,air:.09,echo:.1,vol:.56,clack:.022,bell:[[2100,.01,.12]]},dockside:{snap:.8,body:.055,low:82,punch:1.2,air:.2,echo:.18,vol:.74,clack:.034},
 garrison:{snap:1.45,body:.07,low:70,punch:1.25,air:.45,echo:.42,vol:.85,clack:.055,bell:[[3150,.05,.05]]},viper:{snap:1.35,body:.036,low:112,punch:.75,air:.2,echo:.22,vol:.68},warden:{snap:1.4,body:.09,low:58,punch:1.6,air:.42,echo:.36,vol:.92,clack:.045},
 cattleman:{snap:1.15,body:.12,low:64,punch:1.2,air:.62,echo:.5,vol:.92},longfellow:{snap:2,body:.1,low:44,punch:1.8,air:1.15,echo:.75,vol:1},double:{snap:1.1,body:.18,low:40,punch:2.1,air:.75,echo:.48,vol:1},sweeper:{snap:.75,body:.1,low:62,punch:1.3,air:.3,echo:.24,vol:.9,clack:.05},
 buzzcut:{snap:1.2,body:.04,low:88,punch:1,air:.13,echo:.18,vol:.66,bell:[[1500,.012,.1]]},jester:{snap:.3,body:.06,low:150,punch:1.9,air:.16,echo:.16,vol:.85,bell:[[1320,.12,.22],[1980,.09,.14],[330,.08,.6]]},thumper:{snap:.22,body:.05,low:118,punch:2.1,air:.12,echo:.12,vol:.95,bell:[[240,.07,.8],[410,.05,.4]]},triad:{snap:1.3,body:.04,low:96,punch:.95,air:.24,echo:.26,vol:.74,clack:.026},
 rivet:{snap:.45,body:.016,low:200,punch:.6,air:.05,echo:.06,vol:.66,clack:.018,bell:[[1450,.035,.4],[2620,.018,.22],[860,.03,.3]]},hammer:{snap:.5,body:.3,low:46,punch:1.3,air:1.1,echo:.5,vol:1}};
function gunshot(g){return sample(Math.min(1.7,.35+g.air*2),(d,r)=>{const j=1+nz()*.06;let a=0,b=0,c=0,e=0,ph=0;
  for(let i=0;i<d.length;i++){const t=i/r,n=nz();
    a+=(n-a)*(1-Math.exp(-6.283*(700+9500*Math.exp(-t/.018))/r));      /* bright roar that closes down fast */
    b+=(n-b)*(1-Math.exp(-6.283*(260+900*Math.exp(-t/.07))/r));        /* dark roar underneath */
    c+=(b-c)*(1-Math.exp(-6.283*420/r));e+=(nz()-e)*(1-Math.exp(-6.283*(180+1100*Math.exp(-t/(g.air*.5)))/r));
    const f=g.low*1.3*j*(1+2.8*Math.exp(-t/.018));ph+=6.283*f/r;
    const snap=t<.0022?(1-t/.0011)*g.snap*1.7:0;
    const x=snap+a*2.1*Math.exp(-t/g.body)*g.snap+(b*7.5+c*4)*Math.exp(-t/(g.body*2.4))+Math.sin(ph)*.95*g.punch*Math.exp(-t/(.055+g.body*.7))+e*3.2*g.echo*Math.exp(-t/g.air)*Math.min(1,t/.03);
    d[i]=Math.tanh(x*1.7)}
  if(g.clack){hitNoise(d,r,g.clack,3800,.005,.55);hitNoise(d,r,g.clack+.018,2600,.004,.35)}if(g.bell)ring(d,r,.001,g.bell,1);
  /* slap back off houses and tree lines */
  for(const[s,v]of[[.052,.2],[.089,.14],[.147,.1]]){const o=s*r|0;let l=0;for(let i=d.length-1;i>=o;i--)d[i]+=d[i-o]*v*g.echo*1.6}})}
/* ringing bodies: [pitch, seconds, amount] */
function ring(d,r,at,modes,v){for(const[f,t,m]of modes){const w=6.283*f*(1+nz()*.05)/r,o=at*r|0;for(let i=0;o+i<d.length&&i<t*7*r;i++)d[o+i]+=Math.sin(w*i)*Math.exp(-i/(t*r))*m*v}}
function hitNoise(d,r,at,cut,t,v){let a=0;const k=1-Math.exp(-6.283*cut/r),o=at*r|0;for(let i=0;o+i<d.length&&i<t*7*r;i++){a+=(nz()-a)*k;d[o+i]+=a*Math.exp(-i/(t*r))*v}}
/* thin rustle made of many tiny snaps */
function grains(d,r,from_,to_,n,cut,v){for(let g=0;g<n;g++){const t=from_+(to_-from_)*Math.random(),s=Math.sin((t-from_)/(to_-from_)*Math.PI);let a=0,b=0;const o=t*r|0,k=1-Math.exp(-6.283*cut*(.6+Math.random()*.8)/r),q=(.0015+Math.random()*.005)*r;for(let i=0;i<q*6&&o+i<d.length;i++){const x=nz();a+=(x-a)*k;b+=(a-b)*.12;d[o+i]+=(a-b)*Math.exp(-i/q)*v*s*(.4+Math.random()*.2)}}}
/* flying saucer pew: a tone that dives while it wobbles, with a rubbery ring behind it */
const PEW=()=>sample(.5,(d,r)=>{let a=0,b=0,c=0;const j=1+nz()*.05;for(let i=0;i<d.length;i++){const t=i/r,f=(170+2500*Math.exp(-t/.052))*j*(1+.07*Math.sin(6.283*46*t)*Math.min(1,t*25));a+=6.283*f/r;b+=6.283*f*1.503/r;c+=6.283*(68+150*Math.exp(-t/.05))/r;const e=Math.min(1,t/.0015)*Math.exp(-t/.12);
  d[i]=Math.tanh((Math.sin(a+1.7*Math.sin(b)*Math.exp(-t/.09))*1.5+Math.sin(a*.5)*.5)*1.5)*e+Math.sin(c)*.75*Math.exp(-t/.08)+nz()*.28*Math.exp(-t/.007)}
  for(const[s,v]of[[.085,.32],[.17,.16],[.255,.08]]){const o=s*r|0;for(let i=d.length-1;i>=o;i--)d[i]+=d[i-o]*v}});
/* and what it does when it lands: a burst of energy. A soft punch, a falling hum with a swirl through it, and a faint glassy shimmer that fades */
const ALIEN=()=>sample(.95,(d,r)=>{let a=0,b=0,l=0;const j=1+nz()*.06,sh=[622,933,1401].map(f=>[f*j,Math.random()*6]);for(let i=0;i<d.length;i++){const t=i/r,f=(62+560*Math.exp(-t/.085))*j;a+=6.283*f/r;b+=6.283*f*1.414/r;l+=(nz()-l)*(1-Math.exp(-6.283*(220+5200*Math.exp(-t/.06))/r));
  let x=Math.sin(a+1.1*Math.sin(b)*Math.exp(-t/.16))*1.25*Math.exp(-t/.2)+l*3*Math.exp(-t/.075)+Math.sin(6.283*(44*t+2.2*(1-Math.exp(-t/.04))))*.8*Math.exp(-t/.16);
  for(const[q,o]of sh)x+=Math.sin(6.283*q*t+o)*.06*(1+Math.sin(6.283*11*t+o)*.5)*Math.exp(-t/.26)*Math.min(1,t/.03);d[i]=Math.tanh(x*1.15)*Math.min(1,t/.0015)}
  /* a slow sweep through the whole thing, like it is bending the air */
  const c=d.slice();for(let i=0;i<d.length;i++){const t=i/r,k=(.0028+.0021*Math.sin(6.283*2.6*t+1))*r,o=i-k,n=Math.floor(o);if(n>0)d[i]=(d[i]+(c[n]+(c[n+1]-c[n])*(o-n))*.75)*.66}});
const PLANK=()=>sample(.42,(d,r)=>{hitNoise(d,r,0,4200,.005,2.6);hitNoise(d,r,0,900,.03,4.2);ring(d,r,0,[[92,.06,1.1],[168,.055,1.2],[283,.045,1.2],[447,.03,1],[716,.018,.7],[1120,.009,.45]],1);hitNoise(d,r,.021,2600,.008,1.2)});
const STONES=()=>sample(.5,(d,r)=>{for(let k=0;k<5;k++){const t=k?.03+Math.random()*.26:0,v=k?.3+Math.random()*.4:1;hitNoise(d,r,t,1800,.006,1.4*v);hitNoise(d,r,t,380,.028,1.8*v);ring(d,r,t,[[95+Math.random()*50,.04,1],[610+Math.random()*500,.008,.3]],v)}grains(d,r,.05,.45,40,3200,.8)});
const STEP_={
 grass:()=>sample(.26,(d,r)=>{hitNoise(d,r,.01,240,.035,4);grains(d,r,0,.2,60,2400,1.5);grains(d,r,.08,.24,26,1700,1.2)}),
 leaf:()=>sample(.3,(d,r)=>{hitNoise(d,r,.01,240,.032,3.4);grains(d,r,0,.22,46,2000,2.2);for(let k=0;k<4;k++){const t=.01+Math.random()*.2;hitNoise(d,r,t,5200,.0022,.8)}}),
 stone:()=>sample(.22,(d,r)=>{hitNoise(d,r,0,3000,.004,1.1);hitNoise(d,r,0,700,.013,1.6);ring(d,r,0,[[118,.022,1.1]],1);hitNoise(d,r,.066,2300,.0035,.6);hitNoise(d,r,.066,600,.01,.7);grains(d,r,.02,.14,12,4200,.5)}),
 wood:()=>sample(.3,(d,r)=>{hitNoise(d,r,0,1700,.005,.8);ring(d,r,0,[[105,.045,1],[192,.035,1],[318,.022,.7],[520,.012,.35]],1);ring(d,r,.075,[[104,.035,.6],[205,.02,.35]],1);hitNoise(d,r,.075,1300,.005,.35);if(Math.random()<.25){let q=0;for(let i=.05*r|0;i<.2*r;i++){q+=6.283*(210+70*Math.sin(i/r*31))/r;d[i]+=(Math.sin(q)>.92?.25:0)}}}),
 mud:()=>sample(.34,(d,r)=>{hitNoise(d,r,0,260,.04,2);let a=0,b=0;for(let i=.05*r|0;i<.27*r;i++){const t=(i/r-.05)/.22,f=380+900*t*t,w=6.283*f/r,x=nz()*(Math.random()<.5?1:.2);a+=w*b;b+=w*(x-b*.35-a);d[i]+=b*.22*Math.sin(t*Math.PI)}grains(d,r,.1,.3,16,1500,1)}),
 soft:()=>sample(.2,(d,r)=>{hitNoise(d,r,0,240,.03,2);ring(d,r,0,[[82,.035,1]],1);hitNoise(d,r,.06,420,.018,.5)}),
 metal:()=>sample(.36,(d,r)=>{hitNoise(d,r,0,2600,.004,.8);ring(d,r,0,[[96,.05,1.1],[318,.06,.5],[742,.05,.26],[1290,.03,.12]],1)})};
const quiet=f=>(...a)=>{if(ac)f(...a)};
const S={
 shot:quiet((id,to)=>{if(id==='coil'){N(0,.07,.5,'bandpass',500,4200,3,to);return}
   if(id==='widow'){thump(0,.07,.7,210,90,to);N(0,.03,.6,'bandpass',1900,900,2,to);for(const[f,v]of[[172,.4],[346,.18]])thump(.004,.22,v,f*jit(1,.04),f*.9,to);N(.02,.16,.18,'bandpass',2600,900,1.4,to);return}
   if(id==='cinder'){N(0,.16,.5,'lowpass',jit(900,.2),420,.8,to,.02);N(0,.12,.24,'bandpass',jit(2400,.3),1300,.8,to,.02);if(Math.random()<.4)thump(0,.12,.3,80,48,to);return}
   if(id==='ray'){play(bank('pew',4,PEW),1,jit(1,.05),to||blast_);if(!to)play(bank('pew',4,PEW),.35,.97,wet);return}
   if(id==='lamp'){N(0,.5,.7,'bandpass',500,2400,1.4,to,.04);thump(0,.45,.9,95,42,to);for(let i=0;i<6;i++)N(.05+i*.05,.09,.25,'bandpass',jit(900,.4),500,7,to);N(.05,1.1,.45,'lowpass',1500,200,1,wet);return}
   const q=GUNFIRE[id]?[id,1]:['pistol',1],g=GUNFIRE[q[0]],b=bank('gun-'+q[0],3,()=>gunshot(g));play(b,g.vol,jit(1,.05),to||blast_);if(!to)play(b,g.vol*.35,.9,wet)}),
 dry:quiet(()=>clack(0,.16,1.5)),
 magOut:quiet(()=>{clack(0,.16,.9);N(.03,.11,.08,'bandpass',1500,900,2)}),
 magIn:quiet(()=>{N(0,.05,.07,'bandpass',900,1600,2);clack(.05,.26,.75);thump(.05,.07,.25,150,70)}),
 rack:quiet(()=>{clack(0,.2,1.15);N(.02,.06,.09,'bandpass',2200,1500,3);clack(.11,.26,.95)}),
 shell:quiet(()=>{N(0,.04,.07,'bandpass',1300,1900,3);clack(.03,.17,.85)}),
 lid:quiet(()=>{clack(0,.2,.6);thump(0,.08,.2,130,60)}),
 equip:quiet(()=>{N(0,.12,.07,'bandpass',700,1700,1);clack(.12,.12,1.1)}),
 swing:quiet(()=>N(0,.2,.16,'bandpass',500,1500,1.4,null,.05)),
 stab:quiet(()=>{thump(0,.1,.8,130,55);N(0,.11,.7,'lowpass',1400,300,1);N(.03,.14,.14,'bandpass',800,420,2)}),
 flesh:quiet(h=>{thump(0,.06,h?.6:.4,h?210:150,60);N(0,h?.09:.05,h?.6:.32,'lowpass',h?3000:1500,350,1);if(h)N(.01,.05,.14,'bandpass',1700,900,3)}),
 ram:quiet(()=>{thump(0,.18,.9,105,40);N(0,.12,.22,'lowpass',800,200,1)}),
 step:quiet((run,x,z)=>{const s=surfaceAt(my()),b=bank('step-'+s,6,STEP_[s]);play(b,(run?.5:.3)*({stone:3,wood:1.7,metal:2,soft:2.2,mud:1.5,grass:.8,leaf:.75}[s]||1),jit(run?1.04:.96,.08));if(s==='stone'||s==='metal')play(b,run?.16:.09,1,wet)}),
 jump:quiet(()=>{N(0,.12,.16,'bandpass',500,1000,1,null,.03)}),
 land:quiet(k=>{thump(0,.14,.25*(k||1),100,45);N(0,.1,.14*(k||1),'lowpass',900,250,1)}),
 slam:quiet(()=>{thump(0,.5,.8,85,26);N(0,.35,.4,'lowpass',1400,120,1);N(0,.6,.3,'lowpass',900,120,1,wet)}),
 slide:quiet(()=>N(0,.6,.15,'bandpass',1300,420,.8,null,.06)),
 ouch:quiet(()=>{thump(0,.16,.5,120,45);N(0,.1,.25,'lowpass',1200,300,1);throat({dur:.3,f:[125,150,95],vol:.22,breath:.5,rough:9,growl:.03,att:.08})}),
 heart:quiet(()=>{thump(0,.13,.4,62,38);thump(.2,.15,.3,56,34)}),
 groan:quiet((x,z,fast)=>{const to=from(x,z,8),deep=Math.random();if(fast&&Math.random()<.6)return throat({dur:jit(1,.25),f:[190,jit(330,.2),150],vol:.62,breath:.9,rough:38,growl:.2,size:1.12,att:.12},to);
   deep<.55?throat({dur:jit(1.5,.35),f:[jit(74,.2),jit(92,.2),jit(58,.15)],vol:.8,breath:.45,rough:jit(19,.3),growl:.16,size:.92},to):deep<.85?throat({dur:jit(.9,.3),f:[jit(96,.2),jit(118,.2),70],vol:.7,breath:.9,rough:jit(28,.2),growl:.22,size:.98,att:.1},to):N(0,1.1,.32,'bandpass',700,380,2.2,to,.4)}),
 snarl:quiet((x,z)=>throat({dur:.5,f:[jit(130,.15),jit(185,.15),90],vol:.85,breath:.9,rough:34,growl:.28,size:1.04,att:.08},from(x,z,7))),
 die:quiet((x,z)=>{const to=from(x,z,8);throat({dur:jit(.75,.2),f:[jit(150,.2),jit(115,.2),52],vol:.65,breath:1,rough:26,growl:.2,att:.06},to);thump(.45,.14,.3,95,45,to)}),
 wood:quiet((x,z)=>{const to=from(x,z,14);N(0,.035,1.8,'bandpass',jit(1500,.2),800,1.5,to);N(.03,.16,1.6,'bandpass',jit(620,.2),260,3,to);for(let i=0;i<5;i++)N(.03+Math.random()*.2,.018,.3,'bandpass',900+Math.random()*2200,900,5,to);thump(0,.1,.6,170,70,to)}),
 clang:quiet((x,z)=>{const to=x===undefined?null:from(x,z,10);clack(0,.4,.42,to);thump(0,.22,.8,140,58,to);N(0,.25,.35,'bandpass',jit(1300,.2),700,6,to)}),
 lift:quiet(()=>{clack(0,.4,.6);N(.1,2.2,.3,'bandpass',180,260,3,null,.3);thump(.1,2.2,.35,48,44);for(let i=0;i<12;i++)clack(.2+i*.16,.06,.9);clack(2.3,.5,.5)}),
 giggle:quiet((x,z)=>{const to=from(x,z,12);for(let i=0;i<5;i++)throat({dur:.11,f:[jit(420,.1)-i*22,jit(520,.1)-i*26,340-i*18],vol:.4,breath:.4,rough:20,growl:.02,size:1.35,att:.02},to)}),
 splat:quiet((x,z,big)=>{const to=from(x,z,9);N(0,.16,big?1:.6,'lowpass',jit(1300,.3),220,1,to);for(let i=0;i<(big?7:4);i++)N(.02+Math.random()*.22,.04,.35,'bandpass',jit(620,.5),240,3,to);thump(0,.12,big?.7:.35,120,50,to)}),
 thunder:quiet((x,z)=>{for(let i=0;i<7;i++)N(i*.012+Math.random()*.02,.05,.9,'highpass',jit(1500,.6),700,.7,blast_);N(0,.4,1,'lowpass',5200,260,.8,blast_);thump(0,.6,1,130,30,blast_);for(let i=0;i<14;i++)N(.04+Math.random()*.34,.02,.34,'bandpass',900+Math.random()*4200,900,4,blast_);N(.05,2.2,.55,'lowpass',420,70,1,wet,.05);thump(.12,1.4,.4,58,26,wet)}),
 charged:quiet(()=>{play(bank('pew',4,PEW),.16,.55);thump(0,.18,.35,70,34)}),
 press:quiet(()=>{for(const t of[.45,1,1.55,2.1,2.65]){clack(t,.6,.5);thump(t,.3,.9,90,36);N(t,.3,.3,'bandpass',3200,1200,3)}N(0,3.2,.14,'lowpass',340,240,1,null,.4);N(3.05,.5,.4,'highpass',3200,5200,.7,null,.03)}),
 alien:quiet((x,z)=>{const to=from(x,z,14);play(bank('alien',4,ALIEN),1.05,jit(1,.06),to);play(bank('alien',4,ALIEN),.16,.85,wet)}),
 wisp:quiet((x,z)=>{const to=from(x,z,14);thump(0,.5,.8,120,34,to);N(0,.6,.7,'bandpass',1400,260,1,to);for(let i=0;i<7;i++)N(.05+Math.random()*.5,.12,.3,'bandpass',jit(1100,.5),600,8,to)}),
 crackle:quiet((x,z)=>{const to=from(x,z,12);for(let i=0;i<16;i++)N(Math.random()*.45,.025,.5,'highpass',2200+Math.random()*3500,1600,2,to);thump(0,.2,.5,190,60,to)}),
 bell:quiet((x,z)=>{const to=from(x,z,20);for(const[f,v]of[[164,.5],[328,.3],[392,.25],[655,.16],[985,.08]])thump(0,2.6,v,f,f*.995,to);N(0,.06,.6,'bandpass',2200,900,2,to);S.crash(x,z)}),
 stone:quiet((x,z)=>{const to=from(x,z,14);N(0,1.2,.5,'lowpass',420,160,1,to,.2);thump(.9,.4,.8,70,34,to);thump(0,1.8,.35,98,99,to)}),
 scrap:quiet((x,z)=>{const to=from(x,z,10);for(const t of[0,.16,.34]){clack(t,.5,.55+Math.random()*.3,to);thump(t,.1,.5,170,80,to);N(t,.12,.3,'bandpass',1900+Math.random()*900,900,5,to)}}),
 plank:quiet((x,z)=>play(bank('plank',4,PLANK),1.5,jit(.95,.07),from(x,z,9))),
 rocks:quiet((x,z)=>play(bank('rocks',4,STONES),1.3,jit(1,.1),from(x,z,9))),
 leaves:quiet((x,z)=>{const to=from(x,z,14);for(let i=0;i<4;i++)setTimeout(()=>ac&&play(bank('step-leaf',6,STEP_.leaf),1,jit(1.1,.2),to),i*90)}),
 thud:quiet((x,z)=>{const to=from(x,z,12);thump(0,.22,.9,105,38,to);N(0,.14,.4,'lowpass',900,180,1,to)}),
 creak:quiet((x,z)=>{const to=from(x,z,9);for(let i=0;i<13;i++)N(i*.045+Math.random()*.02,.03,.24,'bandpass',420+i*24+Math.random()*60,400+i*20,14,to);clack(0,.3,.6,to);thump(.62,.16,.5,95,45,to)}),
 crash:quiet((x,z)=>{const to=from(x,z,9);thump(0,.35,.8,95,35,to);for(let i=0;i<9;i++)N(Math.random()*.5,.09,.4,'bandpass',300+Math.random()*1500,250,2,to);N(0,.7,.3,'lowpass',900,160,1,to)}),
 pay:quiet(()=>{clack(0,.16,1.3);clack(.09,.16,1.1);N(.17,.14,.07,'bandpass',4800,4200,12);clack(.3,.2,.6)}),
 deny:quiet(()=>{thump(0,.09,.3,95,70);thump(.13,.12,.3,82,56)}),
 crate:quiet((x,z)=>{const to=from(x,z,9);for(let i=0;i<9;i++)N(i*.05,.035,.26,'bandpass',300+i*30,300+i*25,12,to);thump(.45,.2,.5,80,40,to)}),
 tumble:quiet((x,z)=>clack(0,.1,jit(.8,.25),from(x,z,9))),
 vend:quiet((x,z)=>{const to=from(x,z,5);clack(0,.2,1,to);N(.1,.5,.14,'bandpass',180,240,6,to,.1);thump(.62,.12,.7,130,55,to);clack(.62,.4,.7,to)}),
 cork:quiet(()=>{thump(0,.05,.35,420,130);N(0,.05,.12,'bandpass',1200,700,2)}),
 gulp:quiet(()=>{for(const t of[0,.3,.6]){thump(t,.1,.26,190,105);N(t+.03,.08,.09,'bandpass',520,900,4)}}),
 lighter:quiet(()=>{N(0,.05,.06,'highpass',3500,5200,1);N(.17,.05,.06,'highpass',3500,5200,1);N(.2,.5,.045,'lowpass',900,500,1,null,.05)}),
 inhale:quiet(()=>N(0,.6,.1,'bandpass',900,2100,1.3,null,.35)),
 exhale:quiet(()=>N(0,.9,.12,'bandpass',1500,480,1,null,.12)),
 drop:quiet((x,z)=>{const to=from(x,z,12);thump(0,1.2,.5,70,48,to);N(0,1.1,.2,'bandpass',500,1600,2,to,.7)}),
 power:quiet(()=>{thump(0,1.6,.6,58,30);N(0,.5,.2,'lowpass',2400,160,1);N(0,1.5,.4,'lowpass',900,150,1,wet);throat({at:.12,dur:1.1,f:[58,64,44],vol:.5,breath:.7,rough:15,growl:.1,size:.72,att:.2});throat({at:.12,dur:1.1,f:[58,64,44],vol:.3,breath:.7,rough:15,growl:.1,size:.72,att:.2},wet)}),
 round:quiet(()=>{for(const t of[0,.55,1.1]){thump(t,.7,.5,64,34);N(t,.25,.12,'lowpass',500,120,1,wet)}for(let i=0;i<3;i++)throat({at:1.3+i*.12,dur:1.9,f:[jit(82),jit(110),jit(62)],vol:.17,breath:.8,rough:17+i*4,growl:.12,size:.9},wet)}),
 truck:quiet(()=>{const t=ac.currentTime,o=ac.createOscillator(),b=ac.createOscillator(),v=ac.createGain(),f=ac.createBiquadFilter(),sh=ac.createWaveShaper();sh.curve=crush;o.type='sawtooth';b.type='square';for(const[x,k]of[[o,1],[b,.503]]){x.frequency.setValueAtTime(26*k,t);x.frequency.linearRampToValueAtTime(48*k,t+.9);x.frequency.linearRampToValueAtTime(38*k,t+1.3);x.frequency.linearRampToValueAtTime(66*k,t+3.2);x.connect(sh);x.start(t);x.stop(t+3.6)}f.type='lowpass';f.frequency.value=260;sh.connect(f);f.connect(v);env(v,t,.2,.3,3.2);v.connect(dry);N(0,3.2,.12,'lowpass',420,280,1,null,.4)}),
 blast:quiet((x,z)=>{const to=x===undefined?null:from(x,z,12);thump(0,.5,.8,110,28,to);N(0,.45,.6,'lowpass',2600,120,.8,to);N(0,1.2,.5,'lowpass',900,100,.8,wet)}),
 guns:quiet(()=>{const v=.1+Math.random()*.14;thump(0,1,v*1.8,52,24);N(0,1.6,v,'lowpass',240,60,.8,null,.03);N(0,2,v,'lowpass',420,80,.8,wet)}),
 pin:quiet(()=>{clack(0,.15,1.6);clack(.1,.1,2)}),
 tink:quiet((x,z)=>{const to=from(x,z,7);clack(0,.35,1.7,to);thump(0,.05,.3,180,90,to)}),
 drum:quiet((x,z)=>{const to=from(x,z,16);thump(0,.07,.55,260,170,to);N(0,.05,.25,'bandpass',2400,1800,1.5,to);clack(.1,.12,2.2,to)}),
 roar:quiet((x,z,k)=>{const to=from(x,z,22);k===3?(throat({dur:1.9,f:[52,72,38],vol:1,breath:.6,rough:13,growl:.25,size:.7,att:.15},to),thump(0,1.2,.6,60,30,to)):throat({dur:1.3,f:[260,jit(430,.1),210],vol:.85,breath:1.1,rough:44,growl:.22,size:1.18,att:.1},to)}),
 zap:quiet(()=>{thump(0,2.6,.5,40,120);N(0,2.8,.2,'bandpass',300,4200,3,null,1.6);for(let i=0;i<14;i++)N(Math.random()*2.6,.05,.2,'highpass',2500+Math.random()*3000,1800,2);N(2.6,.7,.4,'lowpass',3000,160,1,wet)}),
 crawl:quiet(()=>{clack(0,.3,.5);for(let i=0;i<7;i++){N(.3+i*.42,.22,.12,'lowpass',900,260,1,null,.05);thump(.3+i*.42,.09,.25,85,50)}}),
 walker:quiet(()=>{thump(0,.9,.35,48,22);N(0,.8,.1,'lowpass',300,70,1,wet)})
};
/* low wind under everything */
function wind(){const n=ac.sampleRate*4,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=v*.98+(Math.random()*2-1)*.02;d[i]=v*6*Math.min(1,i/9000,(n-i)/9000)}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),k=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=420;k.gain.value=.06;l.frequency.value=.09;lg.gain.value=.03;l.connect(lg).connect(k.gain);s.connect(f).connect(k).connect(dry);s.start();l.start()}
