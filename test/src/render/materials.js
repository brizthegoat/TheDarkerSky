/* M: every material the maps are built from */
import { THREE } from '../core/lib.js';
import { TAU } from '../core/math.js';
import { sr } from '../core/rng.js';
import {
  bagTex,
  barkT,
  bumpy,
  canvasTex,
  file,
  grassTex,
  grime,
  ironTex,
  mudTex,
  needleTex,
  octaves,
  plank,
  shingle,
  slab,
  speckle,
  std,
  stoneTex,
  streaks,
  tiles,
  wallpaper,
  weather,
} from './textures.js';

const tints = new Map();
export function tint(m, color) {
  const k = m.uuid + color;
  if (!tints.has(k)) {
    const c = m.clone();
    c.color.set(color);
    tints.set(k, c);
  }
  return tints.get(k);
}

/* a surface photographed in the real world, from Poly Haven (CC0). times: how often it repeats */
const pictures = new Map();
const picture = (name, color, times) => {
  const k = name + times;
  if (!pictures.has(k)) pictures.set(k, file('surfaces/' + name + '.jpg', color, times, times));
  return pictures.get(k);
};
const scanned = (name, times, o) =>
  std(
    Object.assign(
      {
        map: picture(name, true, times),
        normalMap: picture(name + '_n', false, times),
        roughness: 0.95,
      },
      o,
    ),
  );

/* filled in by bootMaterials */
export let M;

export function bootMaterials() {
  M = {
    brick: scanned('brick', 1),
    floor: scanned('floor', 1, { roughness: 0.6 }),
    grass: scanned('grass', 70),
    wall: std({ map: wallpaper, roughness: 0.95 }),
    paintA: bumpy(streaks('#8d9a92', '#75827a', '#a5b0a8', 90, 1), 0.004),
    paintB: bumpy(streaks('#a89778', '#8f7f63', '#baaa8c', 90, 1), 0.004),
    paintC: bumpy(streaks('#6f86a0', '#5b718a', '#86a0b8', 90, 1), 0.004),
    paintD: bumpy(streaks('#9c7f78', '#836861', '#b3978f', 90, 1), 0.004),
    plaster: bumpy(speckle('#a39f94', ['#8f8b80', '#b5b1a6'], 7000, 5), 0.01, { roughness: 1 }),
    tileK: bumpy(tiles('#a79f8c', '#6f6657', '#3d372d', 6), 0.006, { roughness: 0.4 }),
    tileB: bumpy(tiles('#b8c4c4', '#aebcbc', '#5d6a6a', 8), 0.006, { roughness: 0.25 }),
    carpet: std({ map: weather(speckle('#5d5648', ['#463f33', '#746c5b'], 14000, 2)), roughness: 1 }),
    rug: std({
      map: canvasTex(256, (g, s) => {
        g.fillStyle = '#5b1f1c';
        g.fillRect(0, 0, s, s);
        for (const [i, c] of [
          [10, '#b08a4c'],
          [22, '#2b2434'],
          [40, '#8c5a34'],
          [70, '#4a1613'],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = 7;
          g.strokeRect(i, i, s - 2 * i, s - 2 * i);
        }
        g.strokeStyle = '#b08a4c';
        g.lineWidth = 4;
        for (let r = 10; r < 50; r += 12) {
          g.beginPath();
          g.ellipse(128, 128, r * 0.8, r, 0, 0, TAU);
          g.stroke();
        }
        grime(g, s, 30, '#120a04');
      }),
      roughness: 1,
    }),
    asphalt: std({ map: weather(speckle('#303134', ['#55575a', '#141517', '#5d5c56'], 9000, 3)), roughness: 0.9 }),
    slab: bumpy(slab, 0.01),
    stone: bumpy(stoneTex, 0.05),
    wood: bumpy(plank, 0.012, { roughness: 0.75 }),
    dark: bumpy(plank, 0.012, { color: 0x7a6656 }),
    white: bumpy(plank, 0.006, { color: 0xffffff, map: streaks('#c9c6bc', '#97938a', '#dedbd2', 160, 1) }),
    bark: bumpy(barkT, 0.06, { roughness: 1 }),
    cloth: std({ map: weather(speckle('#5c332d', ['#3b201c', '#7c483f'], 9000, 2)), roughness: 1 }),
    blue: std({ map: weather(speckle('#39485e', ['#26324a', '#4c5e78'], 9000, 2)), roughness: 1 }),
    linen: std({ map: weather(speckle('#9a968a', ['#77736a', '#bbb7aa'], 6000, 2)), roughness: 1 }),
    paper: std({ color: 0xc9c0a6 }),
    army: std({
      map: weather(
        canvasTex(512, (g, s) => {
          const a = octaves(s, [
              [7, 0.6],
              [17, 0.35],
              [60, 0.12],
            ]),
            b = octaves(s, [
              [6, 0.6],
              [15, 0.35],
              [60, 0.12],
            ]),
            w = octaves(s, [[170, 1]]),
            d = g.createImageData(s, s),
            C = [
              [74, 82, 54],
              [44, 50, 32],
              [98, 106, 72],
              [56, 52, 36],
            ];
          for (let i = 0; i < s * s; i++) {
            const c = C[a[i] > 0.54 ? 1 : b[i] > 0.56 ? 2 : a[i] + b[i] < 0.86 ? 3 : 0],
              k = 0.86 + w[i] * 0.28;
            d.data[i * 4] = c[0] * k;
            d.data[i * 4 + 1] = c[1] * k;
            d.data[i * 4 + 2] = c[2] * k;
            d.data[i * 4 + 3] = 255;
          }
          g.putImageData(d, 0, 0);
        }),
      ),
      roughness: 0.9,
      color: 0xb4ac98,
    }),
    canvas: std({ map: speckle('#6a6749', ['#4b492f', '#7f7c5b'], 9000, 3), roughness: 1, side: THREE.DoubleSide }),
    metal: std({ color: 0x8a9096, metalness: 0.7, roughness: 0.4 }),
    chrome: std({ color: 0xb8c0c6, metalness: 0.6, roughness: 0.25 }),
    black: std({ color: 0x14161a, roughness: 0.6 }),
    rust: bumpy(ironTex, 0.03, { metalness: 0.35, roughness: 0.7 }),
    rubber: std({ color: 0x111112, roughness: 0.95 }),
    white2: std({ color: 0xc8ccca, roughness: 0.3 }),
    red: std({ color: 0x5c100c, roughness: 0.5 }),
    green: std({ color: 0x33502c, roughness: 0.8 }),
    yellow: std({ color: 0xa8842a, roughness: 0.6 }),
    orange: std({ color: 0xb9541c, roughness: 0.6 }),
    teal: std({ color: 0x2c6a6c, roughness: 0.5 }),
    bread: std({ color: 0x9a6430, roughness: 0.9 }),
    meat: std({ color: 0x7c3f1c, roughness: 0.5 }),
    cheese: std({ color: 0xc98f35, roughness: 0.6 }),
    chain: std({
      map: (() => {
        const c = canvasTex(64, (g, s) => {
          g.clearRect(0, 0, s, s);
          g.strokeStyle = '#a9b0b4';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(s, s);
          g.moveTo(s, 0);
          g.lineTo(0, s);
          g.stroke();
        });
        return c;
      })(),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      metalness: 0.4,
      roughness: 0.5,
    }),
    hay: bumpy(streaks('#a88a48', '#6a5220', '#d0b068', 700, 1), 0.03, { roughness: 1 }),
    plank2: bumpy(streaks('#b08a5a', '#7a5630', '#d0aa78', 300), 0.01, { roughness: 0.8 }),
    void: new THREE.MeshBasicMaterial({ color: 0x020202 }),
    leaf: bumpy(
      canvasTex(512, (g, s) => {
        g.fillStyle = '#2c2a1c';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 5200; i++) {
          g.fillStyle = ['#3d3a24', '#1d1c12', '#4c4226', '#2f3a22', '#5a4a2a'][i % 5];
          g.globalAlpha = 0.25 + sr() * 0.5;
          g.beginPath();
          g.ellipse(sr() * s, sr() * s, 1.5 + sr() * 5, 1 + sr() * 2.4, sr() * 3, 0, TAU);
          g.fill();
        }
        g.globalAlpha = 1;
      }),
      0.03,
      { roughness: 1 },
    ),
    mud: bumpy(mudTex, 0.08, { roughness: 0.92 }),
    wet: std({ color: 0x16130f, roughness: 0.08, metalness: 0.2 }),
    bag: bumpy(bagTex, 0.02, { roughness: 1 }),
    roof: std({ color: 0x2a2624, roughness: 1 }),
    shingle: bumpy(shingle, 0.04, { roughness: 1, color: 0x8a8078 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x26384a,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.3,
      depthWrite: false,
    }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffdc9c, toneMapped: false }),
    plague: new THREE.MeshBasicMaterial({ color: 0x86e03a, toneMapped: false }),
    ash: std({ color: 0x15130f, roughness: 1 }),
    tube: new THREE.MeshBasicMaterial({ color: 0xffdc9c, toneMapped: false }),
    night: new THREE.MeshBasicMaterial({ color: 0x2a4468 }),
    sight: new THREE.MeshBasicMaterial({ color: 0x9fc8d8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
    pane: std({ color: 0x0d141c, roughness: 0.12, metalness: 0.4 }),
    lit: new THREE.MeshBasicMaterial({ color: 0xd08a3a, toneMapped: false }),
    ember: new THREE.MeshBasicMaterial({ color: 0xff6a1c, toneMapped: false }),
    redlit: new THREE.MeshBasicMaterial({ color: 0xf0301c, toneMapped: false }),
    rune: new THREE.MeshBasicMaterial({ color: 0x3fb4ea, toneMapped: false }),
    /* leaves have no shine, and there are thousands of them behind each other: the cheap kind of light will do */
    needles: new THREE.MeshLambertMaterial({ map: needleTex, alphaTest: 0.35, side: THREE.DoubleSide, color: 0xb4a88c }),
    tuft: new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, color: 0x55583f }),
    paleTuft: new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, color: 0x6e6a5a }),
    deadTuft: new THREE.MeshLambertMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, color: 0x6e5c42 }),
  };
  /* leaf cards are lit the same from both sides, otherwise half of them turn black */
  for (const m of [M.needles, M.tuft, M.deadTuft, M.paleTuft]) {
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'),
      );
    };
    m.customProgramCacheKey = () => 'leaf';
  }
  /* photographed surfaces over the drawn ones. The drawn ones are still made: their dice decide where things stand on the maps */
  for (const [k, times, o] of [
    ['stone', 1],
    ['wood', 1],
    ['dark', 1],
    ['plank2', 1],
    ['slab', 1, { roughness: 0.8 }],
    ['asphalt', 1, { roughness: 0.85 }],
    ['mud', 1],
    ['leaf', 1],
    ['plaster', 1],
    ['shingle', 1],
    ['bark', 1],
    ['rust', 1, { roughness: 0.7, metalness: 0.3 }],
  ])
    M[k].copy(scanned(k, times, o));
  M.paint = scanned('paint', 1, { roughness: 0.42, metalness: 0.35 });
  /* painted wood, pale so every house tints its own. Made by tools/surfaces.py */
  M.siding = scanned('siding', 1, { roughness: 0.78 });
  M.siding.userData.square = true;
  /* all white woodwork */
  M.white.copy(scanned('trim', 1, { roughness: 0.68 }));
  /* the rooms: one painted wall in four colors, wallpaper and tiles */
  for (const [k, c] of [
    ['paintA', 0xb0c0b6],
    ['paintB', 0xd2bd96],
    ['paintC', 0x8ba8c8],
    ['paintD', 0xc39f96],
  ])
    M[k].copy(scanned('wallpaint', 1, { color: c }));
  M.wall.copy(scanned('wallpaper', 1));
  M.tileK.copy(scanned('tile_kitchen', 1, { roughness: 0.45 }));
  M.tileB.copy(scanned('tile_bath', 1, { roughness: 0.3 }));
  /* cloth keeps its colors and gets threads */
  for (const k of ['carpet', 'cloth', 'blue', 'linen', 'canvas', 'army', 'rug']) M[k].normalMap = picture('weave_n', false, 3);
  M.trim = scanned('trim', 1, { roughness: 0.68 });
  M.enamel = scanned('enamel', 1, { roughness: 0.34, metalness: 0.2 });
  M.gutter = std({ color: 0x7d8284, metalness: 0.55, roughness: 0.5 });
  M.brass = std({ color: 0x9a7638, metalness: 0.7, roughness: 0.35 });
  /* things that give light are brighter than anything lit, so only they glow in the camera */
  for (const [k, v] of [
    ['lamp', 2.4],
    ['lit', 1.7],
    ['ember', 2.2],
    ['redlit', 2.2],
    ['rune', 2.2],
    ['plague', 1.8],
  ])
    M[k].color.multiplyScalar(v);
  /* changes color with the power, so it is never joined with another lamp */
  M.tube.userData.alone = true;
  /* how much rain stands on it */
  M.asphalt.userData.wet = 1;
  /* the ground of the woods and of the fair: the same leaves, each with its own paths worn into it (render/trail.js) */
  M.forest = M.leaf.clone();
  M.fair = M.leaf.clone();
  M.forest.userData = { wet: 0.6 };
  M.fair.userData = { wet: 0.5 };
  M.grass.userData = { wet: 0.5 };
  /* rain in a hollow. Round discs only: the edge frays from the middle out */
  M.puddle = M.mud.clone();
  M.puddle.color.set(0x8a7862);
  M.puddle.userData = { wet: 1, fray: 1, puddle: 1 };
  /* deep mud around the water: dark and slick, and it holds on to your boots. The same earth as M.mud at its ragged edge */
  M.mire = M.mud.clone();
  M.mire.color.setRGB(0.65, 0.55, 0.446);
  M.mire.userData = { wet: 1, fray: 1, mire: 1 };
  /* what is ground, and how many meters one picture of it covers. bank: it also stands up as a wall of earth */
  for (const [k, l] of [
    ['mud', 3.4],
    ['puddle', 3.4],
    ['mire', 3.4],
    ['leaf', 6.5],
    ['forest', 6.5],
    ['fair', 6.5],
    ['grass', 5],
  ])
    M[k].userData.soil = l;
  M.mud.userData.bank = 1;
  /* the front's ground where it is level */
  M.level = M.mud.clone();
  M.level.userData = { soil: M.mud.userData.soil, flat: 1, surf: 'mud' };
  /* what each floor sounds like underfoot */
  for (const [k, l] of Object.entries({
    wood: ['floor', 'wood', 'dark'],
    stone: ['slab', 'stone', 'asphalt', 'tileK', 'tileB', 'brick'],
    soft: ['carpet', 'rug', 'cloth', 'linen', 'blue'],
    mud: ['mud', 'puddle', 'mire', 'wet'],
    metal: ['rust', 'metal'],
  }))
    for (const m of l) M[m].userData.surf = k;
}
