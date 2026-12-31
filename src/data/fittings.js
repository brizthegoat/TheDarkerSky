/* What you can bolt onto a gun. Each is earned on each gun by itself, with kills. One in every slot. The order is what is saved
   and what friends send each other as bits, so new ones go at the end */
export const FITTINGS = [
  { id: 'dot', slot: 'Sight', name: 'Red dot sight', say: 'A clean dot, nothing in the way', kills: 30 },
  { id: 'ring', slot: 'Sight', name: 'Ring sight', say: 'A wide window with a ring', kills: 120 },
  { id: 'long', slot: 'Magazine', name: 'Long magazine', say: 'Half as many bullets again', kills: 60 },
  { id: 'taped', slot: 'Magazine', name: 'Taped magazines', say: 'Reloads a third faster', kills: 180 },
  { id: 'angled', slot: 'Grip', name: 'Angled grip', say: 'A third less kick', kills: 90 },
  { id: 'pad', slot: 'Grip', name: 'Padded stock', say: 'Up to the eye faster, and it wanders less to the side', kills: 150 },
];
export const bit = n => 1 << n;
/* one of them on, and whatever else sat in that slot off. n: which, on: put it there or take it away */
export const swapIn = (bits, n, on) =>
  FITTINGS.reduce((b, q, i) => (q.slot === FITTINGS[n].slot ? b & ~bit(i) : b), bits) | (on ? bit(n) : 0);
/* a gun's numbers with what is on it */
export function fitted(q, bits) {
  if (!bits) return q;
  const o = { ...q },
    on = id => bits & bit(FITTINGS.findIndex(f => f.id === id));
  if (on('long')) o.mag = Math.round(q.mag * 1.5);
  if (on('taped')) o.reload = q.reload * 0.68;
  if (on('angled')) o.kick = q.kick * 0.67;
  if (on('pad')) {
    o.ads = q.ads * 1.3;
    if (q.sway) o.sway = [q.sway[0] * 0.55, q.sway[1], q.sway[2] * 0.55];
  }
  if (on('dot') || on('ring')) o.zoom = q.zoom + 3;
  return o;
}
