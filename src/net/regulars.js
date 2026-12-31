/* Who dropped out of this game. Somebody who comes back under the same name gets back what they had */
const kept = new Map();
const KEEP = ['points', 'kills', 'heads', 'downs', 'revs', 'perks', 'order', 'spade'];
export const remember = p => p.name && kept.set(p.name, Object.fromEntries(KEEP.map(k => [k, p[k]])));
export function welcome(p) {
  const was = kept.get(p.name);
  kept.delete(p.name);
  if (was) Object.assign(p, was);
  return !!was;
}
