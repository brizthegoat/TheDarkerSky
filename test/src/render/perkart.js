/* Badges for the perks: what they do in front, what they come out of behind it */
import { TAU } from '../core/math.js';
import { PERKS } from '../data/perks.js';

const css = c => '#' + c.toString(16).padStart(6, '0');
const LIGHT = '#fbf4e2';
const INK = '#17120d';

/* every sign is drawn in a box from -24 to 24 */
const SIGNS = {
  /* double health: two hearts */
  whiskey(g) {
    const heart = (x, y, s, f) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.beginPath();
      g.moveTo(0, 15);
      g.bezierCurveTo(-26, -4, -12, -21, 0, -8);
      g.bezierCurveTo(12, -21, 26, -4, 0, 15);
      g.fillStyle = f;
      g.fill();
      g.stroke();
      g.restore();
    };
    heart(8, -5, 0.95, '#c9352a');
    heart(-6, 5, 1.05, '#ff5a45');
  },
  /* a magazine and an arrow round it */
  smokes(g) {
    g.lineWidth = 5;
    g.strokeStyle = LIGHT;
    g.beginPath();
    g.arc(0, 0, 19, -0.9, 3.9);
    g.stroke();
    tri(g, -13, -16, 0.9, 9, LIGHT);
    g.fillStyle = '#ffce5a';
    for (const x of [-8, 0, 8]) bullet(g, x, 1, 1);
  },
  /* a running shoe with speed lines */
  vape(g) {
    g.fillStyle = LIGHT;
    g.beginPath();
    g.moveTo(-10, -12);
    g.lineTo(2, -12);
    g.quadraticCurveTo(5, -2, 21, 3);
    g.quadraticCurveTo(25, 10, 20, 11);
    g.lineTo(-11, 11);
    g.closePath();
    g.fill();
    g.fillStyle = INK;
    g.fillRect(-11, 8, 33, 4);
    line(g, -24, -8, -14, -8, 4);
    line(g, -26, 0, -14, 0, 4);
    line(g, -23, 8, -14, 8, 4);
  },
  /* a medic's cross and an arrow up */
  beer(g) {
    g.fillStyle = LIGHT;
    g.fillRect(-20, -7, 24, 14);
    g.fillRect(-15, -12, 14, 24);
    g.fillStyle = '#d23a2c';
    g.fillRect(-17, -3.5, 18, 7);
    g.fillRect(-11.5, -9, 7, 18);
    line(g, 14, 18, 14, -10, 6);
    tri(g, 14, -14, 0, 11, LIGHT);
  },
  /* three rounds one after another */
  shine(g) {
    g.save();
    g.rotate(Math.PI / 2);
    g.fillStyle = '#ffce5a';
    for (const [x, y] of [
      [-12, -8],
      [0, 0],
      [12, -8],
    ])
      bullet(g, x, y, 1.05);
    g.restore();
    line(g, -24, -12, -12, -12, 3.5);
    line(g, -24, 0, -18, 0, 3.5);
    line(g, -24, 12, -12, 12, 3.5);
  },
  /* a sight on a skull */
  cigar(g) {
    g.fillStyle = LIGHT;
    g.beginPath();
    g.arc(0, -3, 11, 0, TAU);
    g.fill();
    g.fillRect(-6, 4, 12, 8);
    g.fillStyle = INK;
    for (const s of [-1, 1]) disc(g, s * 4.4, -3, 3);
    g.strokeStyle = '#ff5a33';
    g.lineWidth = 3.6;
    g.beginPath();
    g.arc(0, 0, 18, 0, TAU);
    g.stroke();
    for (const [x, y] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ])
      line(g, x * 14, y * 14, x * 25, y * 25, 3.6, '#ff5a33');
  },
  /* somebody landing in a blast */
  absinthe(g) {
    g.fillStyle = '#ff9a2e';
    star(g, 0, 9, 24, 10, 9);
    g.fillStyle = '#ffe08a';
    star(g, 0, 9, 14, 6, 9);
    line(g, 0, -24, 0, -6, 7);
    tri(g, 0, 2, Math.PI, 13, LIGHT);
  },
  live(g) {
    g.fillStyle = '#ffe45a';
    g.beginPath();
    for (const [x, y] of [
      [4, -25],
      [-14, 4],
      [-2, 4],
      [-6, 25],
      [15, -7],
      [3, -7],
      [11, -25],
    ])
      g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.stroke();
  },
  /* three guns, one under another */
  mule(g) {
    for (let i = 0; i < 3; i++) {
      const y = -18 + i * 14;
      g.fillStyle = i === 2 ? '#ffce5a' : LIGHT;
      g.fillRect(-20, y, 40, 5);
      g.fillRect(-20, y, 13, 9);
      g.fillRect(-3, y + 3, 5, 7);
    }
  },
  wine(g) {
    g.strokeStyle = LIGHT;
    g.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) line(g, 0, 0, Math.cos((i / 8) * TAU) * 24, Math.sin((i / 8) * TAU) * 24, 2.4);
    for (const r of [8, 15, 22]) {
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * TAU,
          m = a - TAU / 16;
        i ? g.quadraticCurveTo(Math.cos(m) * r * 0.72, Math.sin(m) * r * 0.72, Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0);
      }
      g.stroke();
    }
    disc(g, 6, -4, 5, INK);
    disc(g, 6, 2, 3.4, INK);
  },
  /* a box of rounds falling out of the sky */
  chew(g) {
    g.fillStyle = '#ffce5a';
    g.fillRect(-15, -2, 30, 20);
    g.fillStyle = INK;
    g.fillRect(-15, 4, 30, 3);
    g.fillStyle = LIGHT;
    for (const x of [-9, 0, 9]) bullet(g, x, -12, 0.8);
  },
  /* sand running slowly */
  hookah(g) {
    g.fillStyle = LIGHT;
    g.fillRect(-15, -24, 30, 5);
    g.fillRect(-15, 19, 30, 5);
    g.beginPath();
    g.moveTo(-12, -18);
    g.lineTo(12, -18);
    g.lineTo(2, 0);
    g.lineTo(12, 18);
    g.lineTo(-12, 18);
    g.lineTo(-2, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#e8a03a';
    g.beginPath();
    g.moveTo(-7, -11);
    g.lineTo(7, -11);
    g.lineTo(0, -1);
    g.lineTo(0, 10);
    g.lineTo(9, 17);
    g.lineTo(-9, 17);
    g.lineTo(0, 10);
    g.closePath();
    g.fill();
  },
  /* a drop of blood that heals */
  brandy(g) {
    g.fillStyle = '#ff4a38';
    g.beginPath();
    g.moveTo(0, -25);
    g.bezierCurveTo(5, -10, 18, -2, 17, 9);
    g.arc(0, 8, 17, 0.05, Math.PI - 0.05);
    g.bezierCurveTo(-18, -2, -5, -10, 0, -25);
    g.fill();
    g.stroke();
    g.fillStyle = LIGHT;
    g.fillRect(-10, 5, 20, 7);
    g.fillRect(-3.5, -1.5, 7, 20);
  },
  /* a fist */
  gin(g) {
    g.fillStyle = LIGHT;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.roundRect(-16 + i * 8, -15, 7.4, 17, 3.4);
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.roundRect(-16, -3, 31.5, 17, 5);
    g.fill();
    g.stroke();
    g.beginPath();
    g.roundRect(-19, -2, 20, 8, 4);
    g.fill();
    g.stroke();
    g.fillRect(-10, 13, 19, 8);
  },
  /* a gravestone with a heart that still beats */
  mead(g) {
    g.fillStyle = LIGHT;
    g.beginPath();
    g.moveTo(-15, 20);
    g.lineTo(-15, -6);
    g.arc(0, -6, 15, Math.PI, 0);
    g.lineTo(15, 20);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#c9352a';
    g.beginPath();
    g.moveTo(0, 10);
    g.bezierCurveTo(-18, -3, -8, -14, 0, -6);
    g.bezierCurveTo(8, -14, 18, -3, 0, 10);
    g.fill();
  },
  /* a bullet that goes off */
  snuff(g) {
    g.fillStyle = '#ff8a2a';
    star(g, 0, 0, 24, 11, 9);
    g.fillStyle = '#ffd86a';
    star(g, 0, 0, 15, 7, 9);
    g.fillStyle = INK;
    bullet(g, 0, 0, 1.1);
  },
  /* a snowflake */
  schnapps(g) {
    g.strokeStyle = LIGHT;
    g.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(c * 21, s * 21);
      for (const k of [-0.6, 0.6]) {
        g.moveTo(c * 12, s * 12);
        g.lineTo(c * 12 + Math.cos(a + k) * 8, s * 12 + Math.sin(a + k) * 8);
      }
      g.stroke();
    }
  },
  /* a shield with rivets */
  stout(g) {
    g.fillStyle = '#9fb0b8';
    g.beginPath();
    g.moveTo(-17, -18);
    g.lineTo(17, -18);
    g.lineTo(17, 2);
    g.quadraticCurveTo(15, 15, 0, 22);
    g.quadraticCurveTo(-15, 15, -17, 2);
    g.closePath();
    g.fill();
    g.stroke();
    for (const [x, y] of [
      [-11, -12],
      [11, -12],
      [-11, 2],
      [11, 2],
      [0, 14],
    ])
      disc(g, x, y, 2.6, INK);
  },
  /* half a question mark box, half a coin */
  bitters(g) {
    disc(g, 0, 0, 20, '#ffce5a');
    g.stroke();
    g.fillStyle = INK;
    g.font = '900 32px Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('?', 0, 2);
  },
  /* an owl's eyes */
  cognac(g) {
    for (const x of [-10, 10]) {
      disc(g, x, 0, 10.5, LIGHT);
      disc(g, x, 0, 5.5, INK);
      disc(g, x + 2, -2, 1.8, LIGHT);
    }
    tri(g, 0, 10, Math.PI / 2, 5, '#ffce5a');
  },
};
function line(g, a, b, c, d, w, color) {
  g.strokeStyle = color || LIGHT;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(c, d);
  g.stroke();
}
function disc(g, x, y, r, f) {
  if (f) g.fillStyle = f;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
function tri(g, x, y, a, r, f) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = f;
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(r, r * 0.6);
  g.lineTo(-r, r * 0.6);
  g.fill();
  g.restore();
}
function star(g, x, y, r, q, n) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI - 1.57,
      k = i % 2 ? q : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.fill();
}
function bullet(g, x, y, k) {
  g.beginPath();
  g.moveTo(x - 3.2 * k, y + 10 * k);
  g.lineTo(x - 3.2 * k, y - 4 * k);
  g.quadraticCurveTo(x, y - 14 * k, x + 3.2 * k, y - 4 * k);
  g.lineTo(x + 3.2 * k, y + 10 * k);
  g.fill();
}
/* what it is sold as, dark behind the sign */
function vessel(g, p) {
  g.fillStyle = 'rgba(0,0,0,.34)';
  if (p.act === 'smoke' && p.item !== 'tin' && p.item !== 'hookah') {
    g.save();
    g.rotate(-0.7);
    g.fillRect(-40, -6, 80, 12);
    g.restore();
  } else if (p.item === 'tin') disc(g, 0, 4, 30);
  else {
    g.fillRect(-7, -42, 14, 20);
    g.beginPath();
    g.moveTo(-7, -26);
    g.quadraticCurveTo(-22, -20, -22, -6);
    g.lineTo(-22, 40);
    g.lineTo(22, 40);
    g.lineTo(22, -6);
    g.quadraticCurveTo(22, -20, 7, -26);
    g.fill();
  }
}
const made = {};
export function perkIcon(i) {
  if (made[i]) return made[i];
  const p = PERKS[i],
    c = document.createElement('canvas');
  c.width = c.height = 112;
  const g = c.getContext('2d');
  g.scale(112 / 96, 112 / 96);
  g.beginPath();
  g.roundRect(3, 3, 90, 90, 16);
  g.fillStyle = css(p.color);
  g.fill();
  g.save();
  g.clip();
  const q = g.createLinearGradient(0, 0, 0, 96);
  q.addColorStop(0, 'rgba(255,255,255,.2)');
  q.addColorStop(1, 'rgba(0,0,0,.42)');
  g.fillStyle = q;
  g.fillRect(0, 0, 96, 96);
  g.translate(48, 48);
  vessel(g, p);
  g.scale(1.42, 1.42);
  g.lineJoin = g.lineCap = 'round';
  g.shadowColor = 'rgba(0,0,0,.75)';
  g.shadowBlur = 5;
  g.strokeStyle = INK;
  g.lineWidth = 2;
  SIGNS[p.id](g);
  g.restore();
  g.lineWidth = 4;
  g.strokeStyle = '#efe6cf';
  g.beginPath();
  g.roundRect(3, 3, 90, 90, 16);
  g.stroke();
  return (made[i] = c.toDataURL());
}
