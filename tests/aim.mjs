/* Do shots land where you see the dead? Every body, walking, running, hitting and crawling, from the front and the side:
   lines are shot at what is drawn, and compared with what the game counts.   Then the same
   with the modifiers that change their size.   node tests/aim.mjs [folder]. ONLY=mods: that part alone */
import path from 'node:path';
import { ROOT, serve, browser, open, run, checks } from './lib/harness.mjs';
const web = await serve(path.resolve(process.argv[2] || ROOT)),
  b = await browser(),
  { p, errors } = await open(b, web.url, {
    wait: 9000,
    size: { width: 320, height: 180 },
    init: () => {
      window.requestAnimationFrame = () => 0;
      window.setInterval = () => 0;
    },
  }),
  t = checks('Aim');
const rows = await run(
  p,
  only => {
    begin(0);
    paused = false;
    $('menu').hidden = true;
    draft = 1;
    between = 1e9;
    toSpawn = 0;
    P[0].god = true;
    /* the bodies move, nothing is painted */
    renderer.render = () => {};
    const V3 = THREE.Vector3,
      out = [],
      dice = Math.random,
      ray = new THREE.Ray(),
      hit = new THREE.Vector3();
    const looks = [
      ['sister', 1, 0, 0.1],
      ['butcher', 1, 0, 0.5],
      ['sack', 1, 0, 0.9],
      ['clown', 3, 0, 0.1],
      ['gasmask', 1, 3, 0.5],
    ];
    for (const mods of only ? [['big'], ['tiny'], ['giant'], ['big', 'tiny']] : [[], ['big'], ['tiny'], ['giant'], ['big', 'tiny']])
      for (const [name, a, kind, roll] of looks)
        for (const [how, speed, act] of [
          ['walk', 1.2, 0],
          ['run', 4.5, 0],
          ['hit', 0, 1],
          ['crawl', 0.6, 0],
        ]) {
          if (kind && how === 'crawl') continue;
          if (mods.length && (how === 'run' || how === 'hit')) continue;
          extra.m = mods;
          const S = zSize(kind) * (mods.includes('big') ? 1.15 : 1);
          if (area !== a) setArea(a);
          for (const k of [...Z.keys()]) dropZombie(k);
          Object.assign(P[0], { x: 0, z: 35.5, yaw: 0, pitch: 0 });
          Math.random = () => roll;
          const z = addZombie(9e5, kind);
          Math.random = dice;
          let seen = 0,
            missed = 0,
            skull = 0,
            skullOk = 0,
            air = 0,
            shot = 0;
          if (how === 'crawl') cripple(z);
          for (let k = 0; k < 15; k++) {
            Object.assign(z, { x: 0, z: 31, y: 0, yaw: Math.PI, face: Math.PI, speed, act, gs: speed, kd: 0, flinch: 0 });
            z.ox = z.x;
            z.oz = z.z - speed * 0.066;
            render(0.066);
            if (k < 8 || k % 3) continue;
            const m = z.c.skin,
              g = m.geometry,
              n = g.attributes.position.count,
              v = [];
            z.c.root.updateMatrixWorld(true);
            m.skeleton.update();
            for (let i = 0; i < n; i++)
              v.push(m.boneTransform(i, new V3().fromBufferAttribute(g.attributes.position, i)).applyMatrix4(m.matrixWorld));
            const iHead = m.skeleton.bones.findIndex(q => q === z.c.b.head),
              sk = (i, j) => [g.attributes.skinIndex.getX(i), g.attributes.skinIndex.getY(i)][j],
              ofHead = i => sk(i, 0) === iHead && g.attributes.skinWeight.getX(i) > 0.7,
              idx = g.index.array,
              spots = targets(z);
            for (const side of [0, 1]) {
              const eye = side ? new THREE.Vector3(z.x + 5, 1.6, z.z) : new THREE.Vector3(z.x, 1.6, z.z + 5);
              for (let u = -0.5 * S; u <= 0.5 * S; u += 0.125 * S)
                for (let h = 0.05; h < 2.1 * S; h += 0.1 * S) {
                  ray.origin.copy(eye);
                  /* through a grid that stands where the body is */
                  const cx = side ? z.x : z.x + u,
                    cz = side ? z.z + u * 1.6 : z.z;
                  ray.direction.set(cx - eye.x, h - eye.y, cz - eye.z).normalize();
                  let near = 1e9,
                    tri = -1;
                  const many = idx.length;
                  for (let i = 0; i < many; i += 3) {
                    if (ray.intersectTriangle(v[idx[i]], v[idx[i + 1]], v[idx[i + 2]], false, hit)) {
                      const d = hit.distanceTo(eye);
                      if (d < near) {
                        near = d;
                        tri = idx[i];
                      }
                    }
                  }
                  const q = struck(ray, spots, 90),
                    got = q ? q.d : 1e9,
                    head = q && q.head;
                  if (tri >= 0) {
                    seen++;
                    if (got > 1e8) missed++;
                    if (ofHead(tri)) {
                      skull++;
                      if (head) skullOk++;
                    }
                  } else if (got < 1e8) air++;
                  if (got < 1e8) shot++;
                }
            }
          }
          out.push([
            [name, ...mods].join(' + '),
            how,
            seen,
            +(missed / seen).toFixed(3),
            skull,
            +(skullOk / (skull || 1)).toFixed(3),
            +(air / (shot || 1)).toFixed(3),
          ]);
        }
    extra.m = [];
    return out;
  },
  process.env.ONLY === 'mods',
);
const same = await run(p, () => {
  for (const k of [...Z.keys()]) dropZombie(k);
  const z = addZombie(9e5, 0),
    m = z.c.skin,
    was = [m.geometry, m.material[0], m.geometry.attributes.position];
  cripple(z);
  return {
    other: m.geometry !== was[0],
    cloth: m.material[0] === was[1],
    points: m.geometry.attributes.position === was[2],
    lighter: m.geometry.index.count < was[0].index.count,
  };
});
t.ok('legs off: the same body and cloth, only fewer triangles', Object.values(same).every(Boolean), same);
for (const [name, how, seen, missed, skull, ok, air] of rows)
  t.ok(name + ', ' + how, seen > 40 && missed < 0.15 && skull > 3 && ok > 0.85, { seen, missed, skull, ok, air });
t.ok('clean console', !errors.length, errors);
t.end?.();
await b.close();
web.close();
