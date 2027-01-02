/* Real models for the things you see all the time. They are loaded before the maps are built, so they become part of them.
   All from Poly Haven, public domain (CC0). If one does not arrive, the code-built version stands in */
import { M } from './materials.js';
import { THREE } from '../core/lib.js';
import { put } from '../world/kit.js';
import { std } from './textures.js';

/* how shiny each one is */
const NAMES = {
  covered_car: [0.75, 0],
  barrel_01: [0.5, 0.45],
  barrel_03: [0.5, 0.45],
  wooden_crate_01: [0.85, 0],
  old_military_crate: [0.75, 0],
  television_01: [0.45, 0],
  sofa_01: [0.9, 0],
  armchair_01: [0.85, 0],
  concrete_road_barrier_02: [0.95, 0],
  wooden_lantern_01: [0.7, 0],
  vintage_day_bed: [0.9, 0],
  moon_rock_02: [1, 0],
  metal_jerrycan_green: [0.5, 0.4],
  old_tyre: [0.95, 0],
  dead_tree_trunk: [1, 0],
  ammo_box: [0.6, 0.3],
  horse_statue_01: [0.6, 0],
  painted_wooden_bench: [0.9, 0],
  wooden_picnic_table: [0.95, 0],
  gothiccommode_01: [0.6, 0],
  gothiccabinet_01: [0.6, 0],
  painted_wooden_cabinet: [0.8, 0],
  wooden_bookshelf_worn: [0.85, 0],
  vintage_grandfather_clock_01: [0.55, 0],
  rockingchair_01: [0.75, 0],
  classicnightstand_01: [0.65, 0],
  side_table_01: [0.7, 0],
  electric_stove: [0.5, 0.1],
  painted_wooden_chair_01: [0.8, 0],
  metal_trash_can: [0.55, 0.4],
  steel_frame_shelves_01: [0.6, 0.4],
  metal_tool_chest: [0.5, 0.3],
  metal_office_desk: [0.6, 0.2],
  metal_stool_01: [0.55, 0.4],
  cardboard_box_01: [0.95, 0],
  trashbag: [0.45, 0],
  vintage_suitcase: [0.7, 0],
  brass_pot_01: [0.35, 0.7],
  wicker_basket_01: [0.9, 0],
  ornate_mirror_01: [0.3, 0.3],
  wall_clock: [0.5, 0],
  medical_box: [0.6, 0.1],
  wheelchair_01: [0.5, 0.4],
  old_gas_mask: [0.7, 0],
  garden_gnome: [0.6, 0],
  watering_can_metal_01: [0.5, 0.5],
  rubber_boots: [0.5, 0],
  baseball_bat: [0.6, 0],
  american_football: [0.75, 0],
  utility_box_01: [0.6, 0.2],
  fire_hydrant: [0.6, 0.1],
  barrel_stove: [0.6, 0.5],
  portable_generator: [0.6, 0.2],
  propane_tank: [0.5, 0.2],
  plastic_monobloc_chair_01: [0.6, 0],
  vintage_crutches_01: [0.7, 0],
  picke_dirty_01: [0.8, 0],
  sledgehammer_01: [0.7, 0.1],
  wooden_axe: [0.7, 0],
  dartboard: [0.9, 0],
  ukulele_01: [0.45, 0],
  stone_fire_pit: [0.95, 0],
  tree_stump_01: [1, 0],
};
/* the mirror comes with white glass, made for scenes with real reflections. Here it is old silver: dark, blotchy, blind at the edges */
function silvered(map) {
  const s = 256,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.drawImage(map.image, 0, 0, s, s);
  const d = g.getImageData(0, 0, s, s),
    q = d.data;
  for (let i = 0; i < q.length; i += 4) {
    const hi = Math.max(q[i], q[i + 1], q[i + 2]),
      lo = Math.min(q[i], q[i + 1], q[i + 2]);
    if (hi < 110 || hi - lo > hi * 0.16) continue;
    const x = (i / 4) % s,
      y = (i / 4 / s) | 0,
      blot = Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) * Math.sin(y * 0.09 + Math.sin(x * 0.05) * 2),
      k = 0.2 + 0.05 * blot + (blot > 0.72 ? 0.07 : 0);
    q[i] *= k * 0.92;
    q[i + 1] *= k;
    q[i + 2] *= k * 1.04;
  }
  g.putImageData(d, 0, 0);
  const t = map.clone();
  t.image = c;
  t.needsUpdate = true;
  return t;
}
const ready = new Map();
/* things that come in several materials and keep them: for each one a list of pieces by material */
const THINGS = ['jeep', 'tv_legs', 'tv_small', 'frog_body', 'frog_head'],
  things = new Map();
async function loadThing(from, name) {
  const g = await from.loadAsync('assets/models/things/' + name + '.glb'),
    bins = new Map(),
    all = new THREE.Box3();
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld),
      n = o.material.name;
    if (!bins.has(n)) bins.set(n, [o.material, []]);
    bins.get(n)[1].push(geo);
    geo.computeBoundingBox();
    all.union(geo.boundingBox);
  });
  for (const [n, q] of bins)
    q[0] = std({
      map: q[0].map,
      normalMap: q[0].normalMap,
      /* the olive comes out nearly black at night */
      color: n === 'Paint_Olive' || n === 'Canvas' ? new THREE.Color(1.9, 1.9, 1.7) : q[0].color,
      roughness: /Window|Screen|Button/.test(n) ? 0.12 : /Chrome|Brass/.test(n) ? 0.35 : 0.8,
      metalness: /Chrome|Brass/.test(n) ? 0.6 : 0,
    });
  things.set(name, { all, bins });
}
/* stands it in g, looking towards z, its biggest side on the floor that long. Without long it stays as big and where it was made. lit: what its screen is made of when it is on.
   Gives nothing if it never loaded */
export function thing(g, name, long, lit) {
  const t = things.get(name);
  if (!t) return null;
  const { all, bins } = t,
    size = all.getSize(new THREE.Vector3()),
    k = (long || 1) / Math.max(size.x, size.z),
    q = new THREE.Group();
  for (const [n, [m, list]] of bins) for (const geo of list) put(geo, lit && n === 'Screen' ? lit : m, 0, 0, 0, q);
  g.add(q);
  if (!long) return q;
  q.scale.setScalar(k);
  q.position.set((-k * (all.min.x + all.max.x)) / 2, -k * all.min.y, (-k * (all.min.z + all.max.z)) / 2);
  return q;
}
/* cars, the log truck and the mower, cut down by tools/vehicles.mjs. Their meshes are called paint, bright, glass, or after their color */
const RIDES = ['sedan', 'coupe', 'wagon', 'pickup', 'log_truck', 'mower'],
  rides = new Map(),
  dull = new Map();
async function loadRide(from, name) {
  const g = await from.loadAsync('assets/models/vehicles/' + name + '.glb'),
    list = [],
    all = new THREE.Box3();
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    all.union(o.geometry.boundingBox);
    const n = o.material.name;
    if (n[0] === 'c' && !dull.has(n)) {
      const [r, gr, b] = n
        .slice(1)
        .split('_')
        .map(v => (v / 252) ** 2);
      dull.set(n, std({ color: new THREE.Color(r, gr, b), roughness: 0.7 }));
    }
    list.push([n, o.geometry]);
  });
  rides.set(name, { list, all });
}
/* stands one in g, nose towards x, that long, the paint in this material. Gives nothing if it never loaded */
export function vehicle(g, name, long, paint) {
  const r = rides.get(name);
  if (!r) return null;
  const { list, all } = r,
    k = long / (all.max.z - all.min.z),
    q = new THREE.Group();
  for (const [n, geo] of list)
    put(geo, n === 'paint' ? paint : n === 'bright' ? M.chrome : n === 'glass' ? M.pane : dull.get(n), 0, 0, 0, q);
  q.scale.setScalar(k);
  q.rotation.y = Math.PI / 2;
  q.position.set((-k * (all.min.z + all.max.z)) / 2, -k * all.min.y, 0);
  g.add(q);
  return q;
}
const PATIENCE = 12000;
export async function loadModels() {
  const from = new THREE.GLTFLoader(),
    late = new Promise(r => setTimeout(r, PATIENCE)),
    one = async name => {
      const g = await from.loadAsync('assets/models/' + name + '.glb');
      g.scene.updateMatrixWorld(true);
      let m = null;
      g.scene.traverse(o => (m = m || (o.isMesh ? o : null)));
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
      geo.computeBoundingBox();
      const b = geo.boundingBox;
      /* standing on the floor, in the middle */
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      for (const t of [m.material.map, m.material.normalMap]) if (t) t.anisotropy = 8;
      ready.set(name, {
        geo,
        size: b.getSize(new THREE.Vector3()),
        mat: std({
          map: name === 'ornate_mirror_01' ? silvered(m.material.map) : m.material.map,
          normalMap: m.material.normalMap,
          roughness: NAMES[name][0],
          metalness: NAMES[name][1],
        }),
      });
    };
  await Promise.race([
    Promise.allSettled([...Object.keys(NAMES).map(one), ...THINGS.map(n => loadThing(from, n)), ...RIDES.map(n => loadRide(from, n))]),
    late,
  ]);
}
/* stretch a model to a size (0 keeps its own shape on that side) and stand it somewhere. Gives nothing if it never loaded */
export function model(name, w, h, d, x, y, z, ry, parent, m) {
  const q = ready.get(name);
  if (!q) return null;
  const known = [w / q.size.x, h / q.size.y, d / q.size.z].find(v => v > 0) || 1,
    o = put(q.geo, m || q.mat, x, y, z, parent);
  o.scale.set(w ? w / q.size.x : known, h ? h / q.size.y : known, d ? d / q.size.z : known);
  o.rotation.y = ry || 0;
  return o;
}
/* the bumps of a model with a paint of your own */
export function relief(name, color) {
  const q = ready.get(name);
  return q ? std({ color: color.clone().multiplyScalar(0.42), normalMap: q.mat.normalMap, roughness: 0.55 }) : null;
}
/* a boulder of radius r, for anything that used to be a ball with corners */
export function rock(r) {
  const q = ready.get('moon_rock_02');
  if (!q) return new THREE.DodecahedronGeometry(r, 1);
  const g = q.geo.clone(),
    k = (2 * r) / Math.max(q.size.x, q.size.z);
  g.translate(0, -q.size.y / 2, 0);
  return g.scale(k, k * 1.1, k);
}
