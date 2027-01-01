/* The use key: works out what is in front of you */
import { TRAPS } from '../data/extras.js';
import { bankNear, useBank } from '../economy/bank.js';
import { findNear, useFind } from '../quests/finds.js';
import { jarNear, useJar } from '../quests/souls.js';
import { snareNear, useSnare } from '../quests/traps.js';
import { S } from '../audio/sounds.js';
import {
  AREAS,
  area,
  draft,
  gunS,
  isHost,
  me,
  mv,
  my,
  rigDone,
  roll,
  slots,
  stashOpen,
  stashTaken,
  ride,
  extra,
  hasMod,
} from '../core/state.js';
import { msg } from '../core/events.js';
import { STAY, boxCost, buyBox, lidUp, nearBox, otherBox, startRoll } from '../economy/box.js';
import { buyPerk, perkCost, perkNear } from '../economy/perks.js';
import { buyWall, wallCost, wallNear } from '../economy/wallguns.js';
import { upNear, useWorkshop } from '../economy/workshop.js';
import { send } from '../net/send.js';
import { W, buyAmmo, gotAmmo, takeGun } from './inventory.js';
import { refillCost } from '../data/guns.js';
import { nearCrate } from './reload.js';
import { fairNear, playFair } from '../quests/fair.js';
import { oakNear, useOak } from '../quests/oldoak.js';
import { buildNear, useBuild } from '../quests/builds.js';
import { manNear, useMan } from '../quests/hideout.js';
import { partNear, partsLeft, rigNear, stashGun, stashNear, takePart, useRig } from '../quests/draft.js';
import { funNear, useFun } from '../quests/funland.js';
import { questNear, useQuest } from '../quests/mainquest.js';
import { deepNear, useDeep } from '../quests/station9.js';
import { DOORS, buyDoor, doorNear } from '../world/doors.js';
import { TRUCK } from '../world/maps/home.js';
import { linkNear, rideLink, rideTruck, truckNear } from '../world/travel.js';

export function useOnce() {
  const p = my();
  if (p.down || p.dead || !draft) return;
  const di = doorNear(p);
  if (di >= 0 && !DOORS[di].quest) {
    if (p.points < DOORS[di].cost) {
      S.deny();
      return msg('You need ' + DOORS[di].cost + ' points');
    }
    S.pay();
    if (isHost) buyDoor(me);
    else send({ t: 'door' });
    return;
  }
  const pk = perkNear(p);
  if (pk) {
    if (p.perks & (1 << pk.i)) return msg('You already had one');
    if (hasMod('sober')) return msg('Empty. It was last call');
    if (p.points < perkCost(pk.i)) {
      S.deny();
      return msg('You need ' + perkCost(pk.i) + ' points');
    }
    S.vend(pk.x, pk.z);
    if (isHost) buyPerk(me);
    else send({ t: 'perk' });
    return;
  }
  if (partNear(p)) return isHost ? takePart(me) : send({ t: 'part' });
  const sg = stashNear(p);
  if (sg >= 0) {
    if (!stashOpen.has(sg)) {
      stashOpen.add(sg);
      S.crate(p.x, p.z);
      return;
    }
    stashTaken.add(sg);
    return takeGun(stashGun(sg));
  }
  if (area === 3 && !ride && fairNear(p) && !funNear(p)) return playFair();
  if (findNear(p)) return isHost ? useFind(me) : send({ t: 'find' });
  if (jarNear(p) >= 0) return isHost ? useJar(me) : send({ t: 'jar' });
  const sn = snareNear(p);
  if (sn >= 0) {
    const q = extra.tr[sn];
    if (q.t > 0 || q.c > 0) return;
    if (p.points < TRAPS[sn].cost) {
      S.deny();
      return msg('You need ' + TRAPS[sn].cost + ' points');
    }
    return isHost ? useSnare(me) : send({ t: 'snare' });
  }
  if (bankNear(p) >= 0) return useBank();
  if (funNear(p)) return isHost ? useFun(me) : send({ t: 'fun' });
  if (deepNear(p)) return isHost ? useDeep(me) : send({ t: 'deep' });
  if (oakNear(p)) return isHost ? useOak(me) : send({ t: 'oak' });
  if (buildNear(p)) return isHost ? useBuild(me) : send({ t: 'build' });
  if (upNear(p)) return useWorkshop();
  if (questNear(p)) return isHost ? useQuest(me) : send({ t: 'quest' });
  if (manNear(p)) return manNear(p) === 'man' ? (isHost ? useMan(me) : send({ t: 'rig' })) : S.deny();
  if (rigNear(p)) {
    if (partsLeft()) return msg(partsLeft() + ' parts still missing');
    return isHost ? useRig(me) : send({ t: 'rig' });
  }
  if (linkNear(p) >= 0) return isHost ? rideLink(me) : send({ t: 'link' });
  const wg = AREAS[area].guns[wallNear(p)];
  if (wg) {
    const half = slots.some(s => s.id === wg.id),
      c = wallCost(wg);
    if (p.points < c) {
      S.deny();
      return msg('You need ' + c + ' points');
    }
    S.pay();
    if (isHost) buyWall(me, half);
    else send({ t: 'wall', half });
    return;
  }
  if (truckNear(p)) {
    if (rigDone) return msg('You are on the deserter list now. The machine is your only way');
    if (p.points < TRUCK.cost) return msg('You need ' + TRUCK.cost + ' points for the truck');
    if (isHost) rideTruck(me);
    else send({ t: 'truck' });
    return;
  }
  if (nearBox()) {
    if (otherBox()) return;
    if (roll.gun) {
      if (roll.by === me && roll.t <= STAY && roll.gun !== 'doll') {
        takeGun(roll.gun);
        roll.gun = null;
        send({ t: 'took' });
      }
      return;
    }
    if (roll.wait || lidUp()) return;
    if (p.points < boxCost()) {
      S.deny();
      return msg('You need ' + boxCost() + ' points');
    }
    const held = slots.map(g_ => g_.id);
    if (isHost) {
      const id = buyBox(me, held);
      if (id) {
        startRoll(id, me);
        send({ t: 'roll', gun: id, by: me });
      }
    } else {
      roll.wait = 2;
      send({ t: 'box', held });
    }
    return;
  }
  if (!nearCrate()) return;
  if (mv.blade || !slots.includes(gunS)) return msg('Hold the gun you want ammo for');
  const c = refillCost(gunS.id);
  if (gunS.mag >= W().mag && gunS.res >= W().res) return msg('The ' + W().name + ' is full');
  if (p.points < c) return msg('You need ' + c.toLocaleString('en-US') + ' points');
  if (isHost) {
    if (buyAmmo(me, gunS.id)) gotAmmo(false, gunS.id);
  } else send({ t: 'buy', g: gunS.id });
}
