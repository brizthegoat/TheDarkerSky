/* Tell a player something, or everybody at once */
import { S } from '../audio/sounds.js';
import { me } from '../core/state.js';
import { msg } from '../core/events.js';
import { send, sendTo } from './send.js';

export function say(pi, t) {
  pi === me ? msg(t, 3000) : sendTo(pi, { t: 'say', m: t });
}
export function tellAll(t) {
  msg(t, 6000);
  send({ t: 'say', m: t });
}
export const both = (k, ...a) => {
  S[k](...a);
  send({ t: 'sfx', k, x: a[0], z: a[1] });
};
