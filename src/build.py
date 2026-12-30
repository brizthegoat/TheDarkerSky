head='''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Draft Night - 2 player test</title><style>
body{margin:0;overflow:hidden;background:#000;color:#eee;font:16px system-ui,sans-serif}canvas{display:block}
[hidden]{display:none!important}.a{position:fixed;text-shadow:0 1px 3px #000;pointer-events:none}
#menu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6)}
#card{background:#14171a;border:1px solid #444;border-radius:12px;padding:24px;width:min(460px,92vw)}
h1{margin:0 0 8px;color:#d9482b}button,input{font:inherit;padding:10px 14px;margin:4px 4px 4px 0;border-radius:8px;border:1px solid #555;background:#262b30;color:#fff}
button{cursor:pointer}input{width:8em;text-transform:uppercase}#code{font-size:24px;font-weight:700;margin:8px 0;user-select:all}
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
<div class="a" id="msg" style="left:0;right:0;top:18%;text-align:center;font-size:34px;color:#d9482b"></div>
<div class="a" id="hurt" style="inset:0;box-shadow:inset 0 0 160px 60px #8b0000;opacity:0"></div>
</div>
<div class="a" id="fps" style="right:12px;top:10px"></div>
<div id="menu"><div id="card"><h1>Draft Night</h1>
<div id="lobby"><p>One player hosts. The other types the room code.</p>
<button id="host">Host a game</button><br><input id="joincode" maxlength="5" placeholder="CODE" aria-label="Room code"><button id="join">Join</button></div>
<div id="code"></div><p id="status"></p><button id="resume" hidden>Resume</button>
<p><b>Keyboard:</b> WASD move, mouse shoot, right-click aim, Shift sprint any direction, C crouch (slide while sprinting), Z lie down, Q dolphin dive, Space jump (twice to double jump), R reload, F melee, E use or revive, V first/third person, Esc menu.<br>
<b>Controller:</b> sticks move and aim, RT shoot, R3 melee, LT aim, L3 sprint, tap B crouch or slide, hold B dive or lie down, X reload, use or revive, Y view, A jump. Click Resume with the mouse first.</p>
</div></div>
'''
def lib(p): return '<script>'+open(p).read().replace('</script','<\\/script')+'</script>\n'
open('draft-night-test.html','w').write(head+lib('node_modules/three/build/three.min.js')+lib('node_modules/peerjs/dist/peerjs.min.js')+lib('game.js')+'</body></html>')
