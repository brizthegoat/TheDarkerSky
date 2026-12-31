import {serve,browser,open,run} from '/home/claude/thedarkersky/tests/lib/harness.mjs';import fs from 'fs';
const [,,tag,part,W=1600,H=900]=process.argv;
const w=await serve('/home/claude/thedarkersky'),b=await browser(),{p,errors}=await open(b,w.url,{size:{width:+W,height:+H},init:()=>{localStorage.setItem('dn-name','Brizz');localStorage.setItem('dn-seen','0.43');localStorage.setItem('dn-runs',JSON.stringify([{id:'a',n:'Brizz and Al',r:14,k:400,h:120,d:'normal',m:0,t:1,c:2500,s:[20,140,200,320]},{id:'b',n:'Brizz',r:9,k:200,h:60,d:'hard',m:2,t:1}]))}});
await p.addStyleTag({content:fs.readFileSync('/tmp/w/ui2/new.css','utf8')});await p.addScriptTag({content:fs.readFileSync('/tmp/w/ui2/new.js','utf8')});
const S=async n=>{await p.waitForTimeout(500);await p.screenshot({path:`/tmp/w/ui2/${tag}-${n}.png`})},C=s=>p.evaluate(s=>document.querySelector(s).click(),s);
const page=(k,h)=>run(p,([k,h])=>{isHost=h;__host(h);showPage(k);$('code').textContent='TESTR';P[0].on=true;P[0].name='Brizz';P[1].on=!h;P[1].name='Al';showCrew();__face(k);$('status').textContent=k==='game'?'Paused. The game waits for you, for everybody.':h?'':'Waiting for Brizz to start the game.'},[k,h]);
if(part==='a'||part==='all'){
 await S('01-host');await C('.folders button:nth-child(2)');await p.focus('#joincode');await S('02-join');
 await page('lobby',true);await S('03-lobby');
 await C('[data-panel=mods]');await run(p,()=>{const l=[...document.querySelectorAll('#modpick button')];for(const i of [0,3,6,16])l[i]&&l[i].click()});await S('04-modifiers');
 await C('[data-panel=tune]');await S('05-difficulty');await C('[data-panel=runs]');await S('06-runs');await C('[data-panel=runs]');
}
if(part==='b'){
 await C('#gear');for(const [i,t] of ['keys','cross','look','screen','sound'].entries()){await C(`[data-tab=${t}]`);await S('1'+i+'-settings-'+t)}await C('#done');
 await C('#armbtn');await p.waitForTimeout(1500);await run(p,()=>{const l=[...document.querySelectorAll('#armguns button')];l.find(q=>/Marauder/.test(q.textContent)).click()});await p.waitForTimeout(2500);await S('20-guns');await C('[data-arm=feats]');await S('21-achievements');await C('#armclose');
 await C('#guidebtn');await run(p,()=>document.querySelectorAll('#guidelist details')[1].open=true);await S('22-guide');await C('#guidedone');await C('#perksbtn');await S('23-perks');await C('#perksdone');await C('#notesbtn');await S('24-notes');await C('#notesdone');await C('#reportbtn');await S('25-report');
}
if(part==='c'){
 await page('lobby',false);await run(p,()=>showPicks({df:'normal',pr:'last',n:2,m:MODIFIERS.slice(0,4).map(q=>q[0])}));await S('07-friend-lobby');
 await run(p,()=>{isHost=true;begin(0);draft=1;paused=false;between=1e9;P[0].god=true;P[0].points=4350;P[0].kills=88;P[0].heads=31;torchOn=true});await p.waitForTimeout(3500);
 await page('game',true);await run(p,()=>{$('menu').hidden=false;P[1].on=false});await S('08-pause');
 await run(p,()=>{$('menu').hidden=true;paused=false;openMods();document.querySelector('#modlist details').open=true});await S('30-modmenu');await run(p,()=>{closeMods();$('menu').hidden=true;keys.score=true;boardTickS.t=0;boardTick()});await S('31-scores');
 await run(p,()=>{keys.score=false;boardTickS.t=0;boardTick();round=9;skipped=0;over=true;overT=99});await run(p,()=>{$('menu').hidden=true});await p.waitForTimeout(1500);await S('32-over');
}
console.log(errors);await b.close();w.close();
