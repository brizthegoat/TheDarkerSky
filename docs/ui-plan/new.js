(()=>{const $=i=>document.getElementById(i),E=(t,p,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.innerHTML=x;if(p)p.appendChild(e);return e};
const svg=(b,v='0 0 24 24')=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${v}'>${b}</svg>`)}")`;
let teeth='';for(let i=0;i<8;i++)teeth+=`<rect x='10' y='1' width='4' height='5' rx='.8' transform='rotate(${i*45} 12 12)'/>`;
const I={gear:`<path fill-rule='evenodd' d='M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16zm0 4.6a3.4 3.4 0 1 1 0 6.8a3.4 3.4 0 0 1 0-6.8z'/>${teeth}`,
armbtn:`<path d='M1 7h20.5v1.2H23v3H13.5l-1 1.6c-.3.5-.8.8-1.4.8H8.6L7 19.4H2.6L4.4 13H2.6L1 11.2z'/>`,
guidebtn:`<path d='M2 4.5c3.4-.9 6.6-.6 9.3 1.2v14.6C8.6 18.700 5.400 18.400 2 19.300zM22 4.500c-3.400-.9-6.600-.6-9.300 1.200v14.600c2.700-1.600 5.900-1.900 9.300-1z'/>`,
perksbtn:`<path d='M12 1.500l2.600 5.200L12 9.800 9.400 6.700zM12 22.500l2.600-5.200L12 14.200l-2.600 3.100zM1.500 12l5.200-2.600L9.800 12l-3.100 2.600zM22.500 12l-5.200-2.600L14.200 12l3.100 2.600z'/>`,
notesbtn:`<path fill-rule='evenodd' d='M4.500 1.500h10l5 5v16h-15zM7.500 10v1.800h9V10zm0 3.800v1.800h9v-1.800zm0 3.800v1.800h6v-1.800zm0-11.400V8h4V6.200z'/>`,
reportbtn:`<path d='M12 6.500c3.300 0 5.200 2.600 5.200 6.500s-1.900 8-5.200 8-5.200-4.100-5.200-8 1.900-6.500 5.200-6.500zM8.500 6a3.500 3.500 0 0 1 7 0z'/><path fill='none' stroke='black' stroke-width='1.700' d='M7 11L2.500 8.500M6.800 14H1.800M7.300 17.500L3.200 20.500M17 11l4.500-2.500M17.200 14h5M16.700 17.500l4.100 3M9 3.500L7.500 1.500M15 3.500l1.500-2'/>`};
for(const k in I)$(k).style.setProperty('--i',svg(I[k]));
document.documentElement.style.setProperty('--copy',svg(`<path fill='none' stroke='%23cfd6d4' stroke-width='2' d='M8 8h12v13H8zM4 16V3h12'/>`.replace('%23','#')));
const top=$('menutop'),who=E('div',top);who.id='who';who.innerHTML=`<label for="pname">Player</label><svg viewBox="0 0 46 60"><defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4e6e4"/><stop offset=".5" stop-color="#9aa09f"/><stop offset="1" stop-color="#cfd2cf"/></linearGradient></defs><path d="M29 11C31 2 40 1 42 7" fill="none" stroke="#aeb4b3" stroke-width="1.6" stroke-dasharray="1.500 1.500"/><g transform="rotate(20 23 32)"><rect x="11" y="9" width="24" height="44" rx="11" fill="url(#tg)" stroke="#5a605f"/><circle cx="23" cy="15" r="2.300" fill="#1a2023"/><path d="M16 25h14M16 30h14M16 35h10M16 40h12" stroke="#6b7170" stroke-width="1.700"/></g></svg>`;
who.insertBefore($('pname'),who.lastChild);E('span',who,'','Online');
const way=E('div',null,'folders');way.innerHTML='<button class="on">Host a game</button><button style="--c:#ece6d3">Join a friend</button>';$('front').insertBefore(way,$('ways'));$('front').dataset.way='host';
[...way.children].forEach((b,i)=>b.onclick=()=>{$('front').dataset.way=i?'join':'host';[...way.children].forEach(q=>q.classList.toggle('on',q===b))});
const card=E('div',null);card.id='roomcard';const head=E('h2',card);
const foot=E('div',$('main'));foot.id='foot';foot.innerHTML='<div><kbd>Esc</kbd>Menu <kbd>M</kbd>Map <kbd>Tab</kbd>Scores <kbd>L</kbd>Flashlight <kbd>N</kbd>Host mod menu</div><span></span>';foot.lastChild.appendChild($('ver'));
// roster and soldier captions
$('crew').before(E('p',null,'cap','Squad roster'));$('lookhint').className='cap';
for(const s of ['diff','perkrule']){const w=E('div',null,'pick'),l=document.querySelector(`label[for=${s}]`);l.before(w);l.textContent=(s==='diff'?'Difficulty:':'When down:');w.append(l,$(s))}
const two=E('div',$('rules'),'two');two.append($('launch'));
window.__face=k=>{const st=$('start');if(k!=='front'){st.prepend(card);card.append($('roombox'),$('rules'),$('whohold'),$('status'),document.querySelector('.nav'));head.textContent=k==='lobby'?(isHostNow()?'Host lobby':'Lobby'):'Paused';$('pname').disabled=true;
 if(k==='lobby'&&isHostNow())two.append($('leave'));else{const t2=$('two2')||E('div',null,'two');t2.id='two2';t2.style.gridTemplateColumns='1fr';t2.replaceChildren($('leave'));if(k==='game'){t2.replaceChildren($('restart'),$('leave'));t2.style.gridTemplateColumns='1fr 1fr';head.after($('resume'));$('resume').style.margin='16px 0 4px'}$('whohold').after(t2)}}};
let host=true;window.isHostNow=()=>host;window.__host=v=>host=v;
$('paneltabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const p=$('panel'),same=p.classList.contains('open')&&p.dataset.at===b.dataset.panel;p.classList.toggle('open',!same);p.dataset.at=b.dataset.panel});
// pages
const sheet=(els,whole)=>{const s=E('div',null,'sheet'+(whole?' whole':''));els[0].before(s);s.append(...els);return s};
for(const id of ['settabs','armtabs'])$(id).classList.add('folders');
sheet([...$('settings').querySelectorAll(':scope>section')]);sheet([$('armsee'),$('armfeatpage')]);sheet([$('guidelist')],1);sheet([$('perklist')],1);sheet([$('notelist')],1);
{const r=[...$('reportpage').children].filter(e=>e.tagName!=='H1'&&!e.classList.contains('back'));sheet(r,1)}
$('modclose').textContent='Back to game';})();
