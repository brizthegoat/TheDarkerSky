/* The field workshop that upgrades guns */
import { S } from '../audio/sounds.js';
import { cfg, keyName, padName } from '../core/config.js';
import { THREE } from '../core/lib.js';
import { P, area, fx, gunS, isHost, me, mv, my, setUpT, slots, upT, worldT } from '../core/state.js';
import { msg } from '../core/events.js';
import { REFILL, UPCOST } from '../data/upgrades.js';
import { send } from '../net/send.js';
import { MODELS, cloneGun } from '../player/gunmodels.js';
import { W, ammo, equip } from '../player/inventory.js';
import { spray } from '../render/effects.js';
import { UPBENCH, upGlow } from '../world/maps/front.js';

let upGun = null;
export const upNear = p => area === 1 && Math.hypot(p.x - UPBENCH[0], p.z - UPBENCH[1] - 0.9) < 1.9;
export const upPrompt = () =>
  upT > 0
    ? 'The press is working...'
    : 'Press ' +
      keyName(cfg.key.use) +
      ' (or ' +
      padName(cfg.pad.use) +
      ') to ' +
      (gunS.up ? 'refill the ' + W().name + ': ' + REFILL : 'upgrade the ' + W().name + ': ' + UPCOST) +
      ' points';
export function useWorkshop() {
  if (upT > 0 || fx.reload || mv.swapT) return;
  const re = !!gunS.up,
    c = re ? REFILL : UPCOST;
  if (my().points < c) {
    S.deny();
    return msg('You need ' + c + ' points');
  }
  if (isHost) workshopPay(me, re);
  else send({ t: 'up', re });
}
export function workshopPay(pi, re) {
  const p = P[pi],
    c = re ? REFILL : UPCOST;
  if (p.down || p.dead || !upNear(p) || p.points < c) return;
  p.points -= c;
  pi === me ? workshopGo(re) : send({ t: 'up', re });
}
export function workshopGo(re) {
  S.pay();
  if (re) {
    Object.assign(gunS, ammo(gunS.id, true));
    S.magIn();
    return;
  }
  setUpT(3.4);
  upGun = gunS;
  fx.reload = 0;
  fx.burst = 0;
  mv.ads = 0;
  if (workshopGo.m) upGlow.remove(workshopGo.m);
  const m = cloneGun(MODELS[gunS.id]);
  for (let i = m.children.length; i--;) if (m.children[i].name === 'arm' || m.children[i].isSprite) m.remove(m.children[i]);
  m.visible = true;
  m.scale.setScalar(1.2);
  m.rotation.set(0, Math.PI / 2, (Math.PI / 2) * 0);
  upGlow.add(m);
  workshopGo.m = m;
  S.press();
}
export function workshopTick(dt) {
  const on = upT > 0;
  upGlow.children[1].material.opacity = on ? 0.75 + Math.sin(worldT * 22) * 0.2 : 0.35;
  if (!on) return;
  const a = Math.floor(upT / 0.55);
  setUpT(upT - dt);
  const m = workshopGo.m;
  if (m) {
    m.position.y = -0.2 + Math.abs(Math.sin(worldT * 6)) * 0.03;
    if (Math.floor(upT / 0.55) !== a && upT > 0.3) {
      spray(new THREE.Vector3(UPBENCH[0] + 0.35, 1.2, UPBENCH[1] + 0.1), upSpark, 16, 3);
      mv.shake = Math.max(mv.shake || 0, 0.18);
    }
  }
  if (upT <= 0) {
    setUpT(0);
    if (m) upGlow.remove(m);
    workshopGo.m = null;
    const i = slots.indexOf(upGun);
    if (i >= 0) {
      slots[i] = ammo(upGun.id, true);
      equip(i);
      S.charged();
      msg('You are holding the ' + W().name, 4000);
    }
  }
}

/* filled in by bootWorkshop */
let upSpark;

export function bootWorkshop() {
  upSpark = new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false });
}
