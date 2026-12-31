/* Who dropped out of this game. Somebody who comes back gets back what they had: known by their browser, or by their name
   when they sit at another PC. The host keeps this for as long as the game runs */
const kept = new Map();
const KEEP = ['points', 'kills', 'heads', 'downs', 'revs', 'perks', 'order', 'spade', 'pan', 'shield', 'enlisted', 'kit'];
const keys = p => [p.id && 'id ' + p.id.split('.')[0], p.name && 'name ' + p.name.toLowerCase()].filter(Boolean);
export function remember(p) {
  const it = Object.fromEntries(KEEP.map(k => [k, p[k]]));
  for (const k of keys(p)) kept.set(k, it);
}
export function welcome(p) {
  const it = keys(p)
    .map(k => kept.get(k))
    .find(Boolean);
  if (!it) return false;
  for (const [k, v] of kept) if (v === it) kept.delete(k);
  Object.assign(p, it);
  return true;
}
