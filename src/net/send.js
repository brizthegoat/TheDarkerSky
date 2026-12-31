/* The lines to the others. The host has one to every friend, by their place in P. A friend has one, to the host, at 0 */
import { isHost } from '../core/state.js';

export const lines = [null, null, null, null];
const say = (l, o) => l && l.open && l.send(o);
/* to one of them */
export const sendTo = (i, o) => say(lines[i], o);
/* a friend: to the host. The host: to everybody, or to everybody except one */
export function send(o, not) {
  if (!isHost) return say(lines[0], o);
  for (let i = 1; i < lines.length; i++) if (i !== not) say(lines[i], o);
}
