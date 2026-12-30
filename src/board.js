/* ---------- leaderboard: the best runs on this computer. Rounds skipped with the mod menu do not count ---------- */
let skipped=0,runId=Date.now().toString(36)+Math.random().toString(36).slice(2,6),runs=[],wasOver=false;
try{const r=JSON.parse(localStorage.getItem('dn-runs')||'[]');if(Array.isArray(r))runs=r.filter(q=>q&&Number.isFinite(q.r)&&typeof q.n==='string').slice(0,20)}catch(e){}
const realRound=()=>Math.max(0,round-skipped);
function saveRun(){const r=realRound();if(r<1)return;const on=P.filter(p=>p.on),q={id:runId,n:on.map((p,i)=>p.name||(P.indexOf(p)?'Friend':'Host')).join(' and ').slice(0,40),r,k:on.reduce((n,p)=>n+(p.kills|0),0),h:on.reduce((n,p)=>n+(p.heads|0),0),d:diff,t:Date.now()},old=runs.findIndex(x=>x.id===runId);
  if(old>=0){if(runs[old].r>r)Object.assign(q,{r:runs[old].r});runs.splice(old,1)}runs.push(q);runs.sort((a,b)=>b.r-a.r||b.k-a.k||a.t-b.t);runs=runs.slice(0,20);try{localStorage.setItem('dn-runs',JSON.stringify(runs))}catch(e){}}
function drawRuns(el,n){el.textContent='';if(!runs.length){const p=document.createElement('p');p.textContent='No runs yet. Survive a round and it shows up here';el.appendChild(p);return}
  const t=document.createElement('table'),row=(c,tag,hot)=>{const r=document.createElement('tr');if(hot)r.className='hot';c.forEach(x=>{const d=document.createElement(tag);d.textContent=x;r.appendChild(d)});t.appendChild(r)};row(['','Players','Round','Kills','Headshots','Mode'],'th');let list=runs.slice(0,n).map((q,i)=>[q,i]);const mine=runs.findIndex(q=>q.id===runId);if(mine>=n)list.push([runs[mine],mine]);
  list.forEach(([q,i])=>row([i+1,q.n,q.r,q.k|0,q.h|0,{easy:'Easy',normal:'Normal',hard:'Hard'}[q.d]||''],'td',q.id===runId));el.appendChild(t)}
function boardWatch(){if(over!==wasOver){wasOver=over;$('fallen').hidden=!over;if(over){saveRun();const r=realRound();$('fallenhead').textContent='You made it to round '+r;$('fallensub').textContent=(skipped?skipped+' skipped round'+(skipped>1?'s':'')+' not counted. ':'')+'You wake up at the start of round '+Math.max(1,round);drawRuns($('fallenruns'),8)}else drawRuns($('menuruns'),5)}}
drawRuns($('menuruns'),5);
addEventListener('pagehide',()=>{if(running&&round>1)saveRun()});
