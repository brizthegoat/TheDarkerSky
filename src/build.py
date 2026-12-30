head='''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Draft Night</title><style>
body{margin:0;overflow:hidden;background:#000;color:#eee;font:16px system-ui,sans-serif}canvas{display:block}
[hidden]{display:none!important}.a{position:fixed;text-shadow:0 1px 3px #000;pointer-events:none}
#menu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
#card{max-height:92vh;overflow:auto;box-sizing:border-box;background:#14171a;border:1px solid #444;border-radius:12px;padding:24px;width:min(460px,92vw)}
h1{margin:0 0 8px;color:#d9482b}button,input{font:inherit;padding:10px 14px;margin:4px 4px 4px 0;border-radius:8px;border:1px solid #555;background:#262b30;color:#fff}
button{cursor:pointer}#board{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,92vw);background:rgba(12,13,14,.92);border:1px solid #5a4a30;border-radius:10px;padding:20px 26px;text-shadow:none}.bt table{width:100%;border-collapse:collapse;font-size:15px}.bt th{text-align:left;color:#a89a7a;font-weight:600;padding:6px 8px;border-bottom:1px solid #443a28}.bt td{padding:8px}.bt .me td{color:#e0b04a}#boardparts{display:flex;flex-wrap:wrap;gap:14px;margin-top:12px}.part{width:86px;text-align:center;font-size:12px;color:#ddd}.part img{display:block;width:56px;height:56px;margin:0 auto 4px}.part.no{color:#777}.part.no img{filter:grayscale(1) brightness(.45)}#scope{position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 38vh,#000 38.6vh)}#scope::before,#scope::after{content:"";position:absolute;background:#000}#scope::before{left:50%;top:12vh;bottom:12vh;width:1px}#scope::after{top:50%;left:calc(50% - 38vh);width:76vh;height:1px}details{border-top:1px solid #333;padding:8px 0}summary{cursor:pointer;font-weight:600}ul{margin:4px 0;padding-left:20px;color:#bbb;line-height:1.5}#newdot{background:#d9482b;color:#fff;border-radius:9px;padding:1px 8px;font-size:12px;margin-left:6px}.draftrow{position:relative;border:1px solid #6a5a3a;border-radius:6px;padding:10px 14px;margin:10px 0;overflow:hidden}.draftrow i{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(138,31,24,.35)}.draftrow b{position:relative}select{font:inherit;padding:8px;border-radius:8px;border:1px solid #555;background:#262b30;color:#fff}#perks img{width:44px;height:44px}#binds{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:4px;align-items:center;font-size:14px}#binds button{margin:0;padding:6px}input[type=range]{width:12em;vertical-align:middle}input[type=checkbox]{width:auto}#joincode{width:8em;text-transform:uppercase}#modlist button{font-size:13px;padding:6px 9px}#mods{max-height:80vh;overflow:auto}body::after{content:"";position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 180px 40px rgba(0,0,0,.65)}#code{font-size:24px;font-weight:700;margin:8px 0;user-select:all}
p{margin:8px 0;color:#bbb;line-height:1.5}
</style></head><body>
<div id="hud" hidden>
<div class="a" id="round" style="left:20px;bottom:54px;font-size:30px;color:#d9482b"></div>
<div class="a" id="points" style="left:20px;bottom:20px;font-size:22px"></div>
<div class="a" id="ammo" style="right:20px;bottom:20px;font-size:30px"></div>
<div class="a" id="mate" style="left:20px;top:20px"></div>
<div class="a" id="cross" style="left:50%;top:50%;transform:translate(-50%,-50%);font-size:22px">+</div>
<div class="a" style="left:50%;bottom:24px;transform:translateX(-50%);width:220px;height:7px;background:rgba(255,255,255,.15)"><div id="stam" style="height:100%;width:100%"></div></div>
<div class="a" id="hit" style="left:50%;top:50%;transform:translate(-50%,-50%);font-size:34px;color:#ff4a2a;opacity:0">&#10005;</div>
<div class="a" id="prompt" style="left:0;right:0;top:62%;text-align:center;font-size:20px"></div>
<div class="a" id="goal" style="left:0;right:0;top:14px;text-align:center;font-size:15px;color:#cfc7b0"></div>
<div class="a" id="perks" style="left:20px;bottom:96px;display:flex;gap:6px"></div>
<div class="a" id="powers" style="left:0;right:0;bottom:44px;text-align:center;font-size:20px;color:#e0b04a;white-space:pre"></div>
<div class="a" id="bag" style="right:20px;bottom:62px;font-size:16px;color:#cfc7b0;white-space:pre"></div>
<div class="a" id="draft" hidden style="left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,88vw);background:#cfc6a8;color:#2a2015;text-shadow:none;padding:22px 26px;border-radius:4px;box-shadow:0 10px 60px #000"><div style="font:700 26px Impact,sans-serif;letter-spacing:.04em">ORDER TO REPORT</div><p style="color:#3a2e1e">You have been selected for service. A truck is waiting at the end of your street. It leaves tonight.</p><div class="draftrow"><i id="drafta"></i><b>Hold <span id="dka"></span>: accept the draft</b><br><span style="position:relative">Go straight to the war woods with a free gun and one perk.</span></div><div class="draftrow"><i id="draftb"></i><b>Hold <span id="dkb"></span>: dodge the draft</b><br><span style="position:relative">Stay home, find five parts and hidden guns, and build your own way there.</span></div><p id="draftnote" style="color:#3a2e1e"></p></div>
<div class="a" id="msg" style="left:0;right:0;top:18%;text-align:center;font-size:34px;color:#d9482b"></div>
<div class="a" id="hurt" style="inset:0;box-shadow:inset 0 0 160px 60px #8b0000;opacity:0"></div>
</div>
<div class="a" id="flash" style="inset:0;background:#fff4d8;opacity:0"></div>
<div id="scope" hidden></div>
<div class="a" id="boss" hidden style="left:50%;top:44px;transform:translateX(-50%);width:min(520px,70vw);text-align:center;font-size:18px;color:#d8cfae">The Gatekeeper<div style="height:10px;background:rgba(0,0,0,.6);border:1px solid #6a5a3a;margin-top:4px"><div id="bosshp" style="height:100%;background:#a02a1c"></div></div></div>
<div id="board" class="bt" hidden><div style="display:flex;justify-content:space-between;gap:12px"><b style="font-size:20px;color:#d9482b">Draft Night</b><span id="boardinfo" style="color:#a89a7a"></span></div><div id="boardtable" style="margin-top:8px"></div><p style="color:#a89a7a;margin:14px 0 2px">Objective</p><div id="boardgoal" style="font-size:18px"></div><div id="boardparts"></div></div>
<div id="ending" class="bt" hidden style="position:fixed;inset:0;background:rgba(4,8,12,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;box-sizing:border-box"><h1 style="font-size:38px">You walked through</h1><p style="max-width:520px;text-align:center">The noise of the guns stops. Behind you the gate closes on the front, the woods and the street you grew up on. Nobody will believe any of it.</p><div id="endboard" style="width:min(720px,92vw)"></div><p id="endnote"></p></div>
<div class="a" id="shade" style="inset:0;background:#000;opacity:0;display:flex;align-items:center;justify-content:center"><div id="shadetext" style="font-size:30px;color:#cfc7b0"></div></div>
<div class="a" id="fps" style="right:12px;top:10px"></div>
<div id="mods" hidden style="position:fixed;left:16px;top:60px;width:300px;background:rgba(14,16,18,.95);border:1px solid #d9482b;border-radius:10px;padding:14px"><b>Host mod menu</b><p>Click for you. Double-click for you and your friend.</p><p><label>Difficulty: <select id="diff2"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label></p><p><label>Perks when down: <select id="perkrule2"><option value="all">Lose them all</option><option value="last">Lose the newest one</option><option value="keep">Keep them all</option></select></label></p><div id="modlist"></div><p id="modnote" aria-live="polite"></p><button id="modclose">Back to game</button></div>
<div id="menu"><div id="card"><div id="main"><h1>Draft Night</h1>
<div id="lobby"><p>One player hosts. The other types the room code.</p><p><label>Your name: <input id="pname" maxlength="16" placeholder="Name" autocomplete="off" style="width:10em"></label></p>
<p><label>Difficulty: <select id="diff"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label></p><p><label>When a player goes down, perks: <select id="perkrule"><option value="all">Lose them all</option><option value="last">Lose the newest one</option><option value="keep">Keep them all</option></select></label></p><button id="host">Host a game</button><br><input id="joincode" maxlength="5" placeholder="CODE" aria-label="Room code"><button id="join">Join</button></div>
<div id="code"></div><p id="status"></p><button id="resume" hidden>Resume</button><button id="gear">Settings</button><button id="guidebtn">Easter egg guide</button><button id="notesbtn">Patch notes<span id="newdot" hidden>New</span></button>
<p>Press Esc in game to open this menu. The host presses M for the mod menu. Controller players: click Resume with the mouse first.</p><p id="ver" style="font-size:13px"></p></div>
<div id="guide" hidden><h1>Easter egg guide</h1><p>Spoilers. The steps in order, with your progress when a game is running.</p><div id="guidelist"></div><button id="guidedone">Back</button></div>
<div id="notes" hidden><h1>Patch notes</h1><div id="notelist"></div><button id="notesdone">Back</button></div>
<div id="settings" hidden><h1>Graphics</h1><p><label>Quality <select id="quality"><option value="auto">Auto (recommended)</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><br><label>Brightness <input type="range" id="bright" min="0.7" max="1.8" step="0.05"></label><br><label>Color <input type="range" id="vivid" min="0.6" max="1.6" step="0.05"></label></p><p id="gpu" style="font-size:13px"></p><h1>Controls</h1><p>Click a control, then press what you want to use.</p>
<div id="binds"></div>
<p><label>Mouse sensitivity <input type="range" id="mouse" min="0.2" max="3" step="0.1"></label><br>
<label>Stick sensitivity <input type="range" id="stick" min="0.2" max="3" step="0.1"></label><br>
<label><input type="checkbox" id="invert"> Invert look up and down</label></p>
<p>Tap dive while moving to dolphin dive, hold it to lie down. The mouse wheel also switches guns. The right stick aims.</p>
<p id="note" aria-live="polite"></p><button id="guidebtn2">Easter egg guide</button><button id="done">Done</button><button id="defaults">Reset to default</button></div>
</div></div>
'''
# Rebuilds ../index.html. The bundled libraries (three.js and PeerJS) are carried over from the current index.html,
# so changing the game only needs: python3 src/build.py
import os,re
here=os.path.dirname(os.path.abspath(__file__));out=os.path.join(here,'..','index.html')
def read(name):
    text=open(os.path.join(here,name),encoding='utf-8').read()
    return re.sub(r'^//@include (\S+)$',lambda m:read(m.group(1)),text,flags=re.M)
page=open(out,encoding='utf-8').read()
first,last=page.index('<script>'),page.rindex('<script>')
libs=page[first:last]
assert libs.count('<script>')==2,'expected the two library scripts in index.html'
open(out,'w',encoding='utf-8').write(head+libs+'<script>'+read('game.js').replace('</script','<\\/script')+'</script>\n</body></html>')
print('wrote index.html')
