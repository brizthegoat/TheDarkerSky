/* ---------- sound: everything is built from noise, thumps and voices, no beeps ---------- */
let ac=null,dry=null,wet=null,hiss=null,crush=null;
function audioStart(ctx){
  ac=ctx||new AudioContext();const n=ac.sampleRate,comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.18;
  dry=ac.createGain();dry.gain.value=.85;dry.connect(comp);comp.connect(ac.destination);
  hiss=ac.createBuffer(1,n*2,n);{const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const ir=ac.createBuffer(2,n*2.2|0,n);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const t=i/d.length;lp+=((Math.random()*2-1)-lp)*(.5-.42*t);d[i]=lp*Math.pow(1-t,3.2)*(i<n*.012?0:1)}}
  const conv=ac.createConvolver();conv.buffer=ir;wet=ac.createGain();wet.gain.value=.5;wet.connect(conv);conv.connect(comp);
  crush=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;crush[i]=Math.tanh(x*3.2)}
  if(!ctx)wind();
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
/* crack: brightness, boom: low end, len: how long the air moves */
const VOICE={pistol:{v:.55,crack:5200,boom:150,len:.13,tail:.5},smg:{v:.4,crack:6000,boom:165,len:.085,tail:.3},rifle:{v:.55,crack:5400,boom:120,len:.14,tail:.6},shotgun:{v:.85,crack:3300,boom:88,len:.26,tail:1},ballista:{v:.5,crack:6400,boom:95,len:.22,tail:1.3},lmg:{v:.55,crack:4600,boom:105,len:.13,tail:.5}};
const quiet=f=>(...a)=>{if(ac)f(...a)};
const S={
 shot:quiet((id,to)=>{if(id==='ray'){N(0,.35,.35,'bandpass',2600,260,3,to);thump(0,.3,.5,230,38,to);N(.02,.5,.14,'highpass',5000,2500,1,to);N(0,.7,.3,'lowpass',1800,200,1,wet);return}
   const w=VOICE[id]||VOICE.pistol,g={...w,v:w.v*2.1},c=jit(g.crack);N(0,.016,g.v*1.1,'highpass',c*.5,c*.35,.5,to);N(0,g.len,g.v,'lowpass',c,320,.8,to);N(.004,g.len*1.6,g.v*.55,'bandpass',jit(900),190,.8,to);thump(0,g.len*1.2,g.v*1.1,jit(g.boom),36,to);N(.006,g.len*2,g.v*g.tail*.7,'lowpass',2600,240,.6,wet);if(!to)clack(.05,.05,1.2)}),
 dry:quiet(()=>clack(0,.16,1.5)),
 magOut:quiet(()=>{clack(0,.16,.9);N(.03,.11,.08,'bandpass',1500,900,2)}),
 magIn:quiet(()=>{N(0,.05,.07,'bandpass',900,1600,2);clack(.05,.26,.75);thump(.05,.07,.25,150,70)}),
 rack:quiet(()=>{clack(0,.2,1.15);N(.02,.06,.09,'bandpass',2200,1500,3);clack(.11,.26,.95)}),
 shell:quiet(()=>{N(0,.04,.07,'bandpass',1300,1900,3);clack(.03,.17,.85)}),
 lid:quiet(()=>{clack(0,.2,.6);thump(0,.08,.2,130,60)}),
 brass:quiet(()=>{for(let i=0;i<2;i++)N(.38+i*.09+Math.random()*.05,.05,.02,'bandpass',jit(6200,.15),5600,18)}),
 equip:quiet(()=>{N(0,.12,.07,'bandpass',700,1700,1);clack(.12,.12,1.1)}),
 swing:quiet(()=>N(0,.2,.16,'bandpass',500,1500,1.4,null,.05)),
 stab:quiet(()=>{thump(0,.1,.8,130,55);N(0,.11,.7,'lowpass',1400,300,1);N(.03,.14,.14,'bandpass',800,420,2)}),
 flesh:quiet(h=>{thump(0,.06,h?.6:.4,h?210:150,60);N(0,h?.09:.05,h?.6:.32,'lowpass',h?3000:1500,350,1);if(h)N(.01,.05,.14,'bandpass',1700,900,3)}),
 ram:quiet(()=>{thump(0,.18,.9,105,40);N(0,.12,.22,'lowpass',800,200,1)}),
 step:quiet(run=>{const war=area>0,inside=!war&&my().z>-.2&&Math.abs(my().x)<9.2&&my().z<14.2;const v=run?.17:.09;if(inside){thump(0,.06,v*2,jit(140),70);N(0,.03,v,'lowpass',900,400,1)}else{N(0,.07,v*1.3,'lowpass',jit(war?700:1300),260,.8);N(.05,.05,v*.6,'bandpass',jit(1900,.2),1100,1);thump(0,.05,v,90,55)}}),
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
 hammer:quiet((x,z)=>{const to=from(x,z,8);for(const t of[0,.15]){N(t,.022,.7,'bandpass',2500,1500,3,to);thump(t,.07,.4,250,120,to);N(t,.06,.2,'bandpass',700,500,5,to)}}),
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
