/* Paint for guns. Every pattern is a picture that repeats without a seam, laid over the gun from three sides, so it has the same
   size on a pistol and on a rocket tube. Pictures are drawn the first time somebody wears them */
import { TAU } from '../core/math.js';
import { CAMOS } from '../data/camos.js';
import { canvasTex } from './textures.js';

const S = 256;
/* its own dice: the maps' dice must not move */
let seed = 1;
const R = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/* draws a thing nine times, so what leaves on one side comes back on the other */
const around = (g, x, y, r, f) => {
  for (const a of [-S, 0, S])
    for (const b of [-S, 0, S]) {
      if (x + a + r < 0 || x + a - r > S || y + b + r < 0 || y + b - r > S) continue;
      g.save();
      g.translate(x + a, y + b);
      f(g);
      g.restore();
    }
};
const flood = (g, c) => {
  g.fillStyle = c;
  g.fillRect(0, 0, S, S);
};
const blobs = (g, colors, n, r) => {
  for (const c of colors)
    for (let i = 0; i < n; i++) {
      const x = R() * S,
        y = R() * S,
        q = r * (0.5 + R()),
        turn = R() * TAU,
        pts = [...Array(9)].map((_, k) => [
          Math.cos((k / 9) * TAU) * q * (0.5 + R() * 0.8) * 1.5,
          Math.sin((k / 9) * TAU) * q * (0.5 + R() * 0.7),
        ]);
      around(g, x, y, q * 2.2, h => {
        h.rotate(turn);
        h.fillStyle = c;
        h.beginPath();
        pts.forEach((p, k) => {
          const o = pts[(k + 1) % 9],
            m = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2];
          k ? h.quadraticCurveTo(...p, ...m) : h.moveTo(...m);
        });
        h.quadraticCurveTo(...pts[0], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
        h.fill();
      });
    }
};
/* a line that wanders, a few times over */
const cracks = (g, n, colors, wide, len = 7, step = 26) => {
  for (let i = 0; i < n; i++) {
    const x = R() * S,
      y = R() * S,
      p = [[0, 0]];
    let a = R() * TAU;
    for (let k = 0; k < len; k++) {
      a += (R() - 0.5) * 1.7;
      const q = p[p.length - 1];
      p.push([q[0] + Math.cos(a) * step, q[1] + Math.sin(a) * step]);
    }
    around(g, x, y, len * step, h => {
      h.lineCap = h.lineJoin = 'round';
      colors.forEach((c, k) => {
        h.strokeStyle = c;
        h.lineWidth = wide / (1 + k * 1.6);
        h.beginPath();
        p.forEach(q => h.lineTo(...q));
        h.stroke();
      });
    });
  }
};
const dots = (g, n, r, f) => {
  for (let i = 0; i < n; i++) {
    const q = r * (0.3 + R() * 0.9),
      c = f(i);
    around(g, R() * S, R() * S, q, h => {
      h.fillStyle = c;
      h.beginPath();
      h.arc(0, 0, q, 0, TAU);
      h.fill();
    });
  }
};
const grime = (g, c, n = 26) => {
  for (let i = 0; i < n; i++) {
    const q = 14 + R() * 40;
    around(g, R() * S, R() * S, q, h => {
      const f = h.createRadialGradient(0, 0, 0, 0, 0, q);
      f.addColorStop(0, c);
      f.addColorStop(1, 'rgba(0,0,0,0)');
      h.fillStyle = f;
      h.fillRect(-q, -q, 2 * q, 2 * q);
    });
  }
};
const flower = (h, r, petal, eye) => {
  h.fillStyle = petal;
  for (let k = 0; k < 6; k++) {
    h.beginPath();
    h.ellipse(Math.cos((k / 6) * TAU) * r * 0.6, Math.sin((k / 6) * TAU) * r * 0.6, r * 0.5, r * 0.34, (k / 6) * TAU, 0, TAU);
    h.fill();
  }
  h.fillStyle = eye;
  h.beginPath();
  h.arc(0, 0, r * 0.28, 0, TAU);
  h.fill();
};
const bone = (h, l) => {
  h.lineWidth = l * 0.2;
  h.beginPath();
  h.moveTo(-l / 2, 0);
  h.lineTo(l / 2, 0);
  h.stroke();
  for (const [x, y] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    h.beginPath();
    h.arc((x * l) / 2, y * l * 0.09, l * 0.13, 0, TAU);
    h.fill();
  }
};
/* color pictures, and for the glowing ones what shines: [color, light] */
const DRAW = {
  woods: g => (flood(g, '#5c6440'), blobs(g, ['#38422a', '#776a48', '#24281c'], 9, 26)),
  sand: g => (flood(g, '#b39a70'), blobs(g, ['#94764c', '#cdb88e', '#6f583a'], 8, 24)),
  snow: g => (flood(g, '#dfe4e6'), blobs(g, ['#b4c0c6', '#f6f8f8', '#6d7a82'], 8, 22)),
  tiger: g => {
    flood(g, '#c9721f');
    grime(g, 'rgba(240,190,110,.5)', 14);
    for (let i = 0; i < 15; i++) {
      const w = 5 + R() * 9,
        l = 60 + R() * 70,
        b = 12 - R() * 24,
        t = R() * 0.5 - 0.25;
      around(g, R() * S, (i / 15) * S, 140, h => {
        h.rotate(t);
        h.fillStyle = '#14100c';
        h.beginPath();
        h.moveTo(-l / 2, 0);
        h.quadraticCurveTo(0, b - w, l / 2, 0);
        h.quadraticCurveTo(0, b + w, -l / 2, 0);
        h.fill();
      });
    }
  },
  blood: g => {
    flood(g, '#cfc7b8');
    grime(g, 'rgba(90,70,50,.25)');
    dots(g, 90, 6, i => (i % 3 ? '#7a0c08' : '#4d0705'));
    for (let i = 0; i < 7; i++) {
      const q = 12 + R() * 16,
        n = 10,
        p = [...Array(n)].map(() => q * (1 + R() * 1.6));
      around(g, R() * S, R() * S, q * 3, h => {
        h.fillStyle = h.strokeStyle = i % 2 ? '#8e100a' : '#5e0906';
        h.beginPath();
        h.arc(0, 0, q, 0, TAU);
        h.fill();
        p.forEach((l, k) => {
          h.lineWidth = q * 0.22;
          h.beginPath();
          h.moveTo(0, 0);
          h.lineTo(Math.cos((k / n) * TAU) * l, Math.sin((k / n) * TAU) * l);
          h.stroke();
        });
      });
    }
  },
  carbon: g => {
    flood(g, '#0c0e11');
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const f = g.createLinearGradient(x * 16, y * 16, x * 16 + ((x + y) % 2 ? 16 : 0), y * 16 + ((x + y) % 2 ? 0 : 16));
        f.addColorStop(0, '#0b0d10');
        f.addColorStop(0.5, '#3a4048');
        f.addColorStop(1, '#0b0d10');
        g.fillStyle = f;
        g.fillRect(x * 16, y * 16, 16, 16);
      }
  },
  gold: g => (flood(g, '#e0a32c'), grime(g, 'rgba(255,225,130,.5)'), grime(g, 'rgba(120,66,8,.35)', 14)),
  copper: g => (flood(g, '#b4643a'), grime(g, 'rgba(235,160,110,.4)'), grime(g, 'rgba(60,140,118,.75)', 13)),
  chrome: g => (flood(g, '#dfe6ea'), grime(g, 'rgba(120,135,145,.4)', 12)),
  letter: g => {
    flood(g, '#d9cda9');
    grime(g, 'rgba(120,90,40,.28)', 20);
    g.fillStyle = '#2c2a26';
    g.font = '700 15px "Special Elite", Typed, monospace';
    const words = ['YOU ARE HEREBY', 'ORDERED TO', 'REPORT AT ONCE', 'C COMPANY', 'NOTICE OF DRAFT', 'BRING NOTHING', 'BY ORDER'];
    for (let y = 0; y < 13; y++) g.fillText(words[y % 7] + '  ' + words[(y * 3 + 2) % 7], (y % 2) * -22, 16 + y * 19.7);
    around(g, 176, 92, 60, h => {
      h.rotate(-0.3);
      h.strokeStyle = h.fillStyle = 'rgba(160,24,16,.85)';
      h.lineWidth = 5;
      h.strokeRect(-46, -17, 92, 34);
      h.font = '800 25px sans-serif';
      h.textAlign = 'center';
      h.fillText('1 - A', 0, 9);
    });
  },
  rust: g => {
    flood(g, '#4b4b48');
    grime(g, 'rgba(120,62,24,.95)', 26);
    grime(g, 'rgba(176,92,36,.8)', 20);
    dots(g, 130, 3.4, i => (i % 2 ? '#2f1a10' : '#c27238'));
  },
  bones: g => {
    flood(g, '#1c1917');
    grime(g, 'rgba(90,76,58,.5)');
    for (let i = 0; i < 26; i++) {
      const l = 30 + R() * 26,
        t = R() * TAU;
      around(g, R() * S, R() * S, l, h => {
        h.rotate(t);
        h.strokeStyle = h.fillStyle = ['#d8cdb2', '#b9ab8c', '#e8dfc8'][i % 3];
        bone(h, l);
      });
    }
  },
  blue: g => {
    flood(g, '#1d4a78');
    g.strokeStyle = 'rgba(210,232,250,.3)';
    for (let i = 0; i < 16; i++) {
      g.lineWidth = i % 4 ? 0.8 : 2;
      g.strokeRect(i * 16, -2, 0.01, S + 4);
      g.strokeRect(-2, i * 16, S + 4, 0.01);
    }
    for (let i = 0; i < 9; i++) {
      const q = 12 + R() * 18;
      around(g, R() * S, R() * S, q * 1.8, h => {
        h.strokeStyle = '#e6f2fb';
        h.lineWidth = 2.4;
        h.beginPath();
        if (i % 3 === 0) h.arc(0, 0, q, 0, TAU);
        else if (i % 3 === 1) h.rect(-q, -q * 0.6, q * 2, q * 1.2);
        else for (let k = 0; k <= 6; k++) h.lineTo(Math.cos((k / 6) * TAU) * q, Math.sin((k / 6) * TAU) * q);
        h.stroke();
        h.lineWidth = 1.2;
        h.beginPath();
        h.moveTo(-q * 1.5, 0);
        h.lineTo(q * 1.5, 0);
        h.moveTo(0, -q * 1.5);
        h.lineTo(0, q * 1.5);
        h.stroke();
      });
    }
  },
  ticket: g => {
    flood(g, '#c8482c');
    g.font = '800 17px "Barlow", sans-serif';
    g.textAlign = 'center';
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 2; x++) {
        const at = (x * 128 + (y % 2) * 64) % S;
        around(g, at + 64, y * 64 + 32, 70, h => {
          h.fillStyle = (x + y) % 2 ? '#f0dfae' : '#e8c66a';
          h.fillRect(-58, -26, 116, 52);
          h.fillStyle = '#c8482c';
          for (const s of [-58, 58]) {
            h.beginPath();
            h.arc(s, 0, 9, 0, TAU);
            h.fill();
          }
          h.fillStyle = '#7c1c10';
          h.fillText('ADMIT ONE', 0, 6);
        });
      }
  },
  circus: g => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#ece2cc' : '#b01d17';
      g.beginPath();
      for (const [x, y] of [
        [0, 0],
        [32, 0],
        [32 + S, S],
        [S, S],
      ])
        g.lineTo(x + i * 32 - S, y);
      g.fill();
      g.beginPath();
      for (const [x, y] of [
        [0, 0],
        [32, 0],
        [32 + S, S],
        [S, S],
      ])
        g.lineTo(x + i * 32, y);
      g.fill();
    }
    grime(g, 'rgba(50,30,16,.35)');
    for (let i = 0; i < 6; i++)
      around(g, (i * 97) % S, (i * 61) % S, 16, h => {
        h.fillStyle = '#e8b93a';
        h.beginPath();
        for (let k = 0; k < 10; k++) h.lineTo(Math.cos((k / 10) * TAU) * (k % 2 ? 6 : 14), Math.sin((k / 10) * TAU) * (k % 2 ? 6 : 14));
        h.fill();
      });
  },
  frost: g => {
    flood(g, '#8fb9cc');
    grime(g, 'rgba(235,248,255,.7)');
    cracks(g, 26, ['rgba(255,255,255,.8)'], 1.8, 5, 20);
    for (let i = 0; i < 12; i++) {
      const q = 10 + R() * 16;
      around(g, R() * S, R() * S, q, h => {
        h.strokeStyle = '#f4fbff';
        h.lineWidth = 1.7;
        for (let k = 0; k < 6; k++) {
          h.rotate(TAU / 6);
          h.beginPath();
          h.moveTo(0, 0);
          h.lineTo(q, 0);
          h.moveTo(q * 0.55, 0);
          h.lineTo(q * 0.8, q * 0.24);
          h.moveTo(q * 0.55, 0);
          h.lineTo(q * 0.8, -q * 0.24);
          h.stroke();
        }
      });
    }
  },
  couch: g => {
    flood(g, '#b9a678');
    for (let i = 0; i < 26; i++) {
      const t = R() * TAU;
      around(g, R() * S, R() * S, 16, h => {
        h.rotate(t);
        h.fillStyle = i % 2 ? '#5d6b3a' : '#79803f';
        h.beginPath();
        h.ellipse(0, 0, 15, 5, 0, 0, TAU);
        h.fill();
      });
    }
    for (let i = 0; i < 15; i++) {
      const q = 13 + R() * 11;
      around(g, R() * S, R() * S, q * 1.3, h => flower(h, q, ['#a8432f', '#cf8f3e', '#e4d3ac'][i % 3], '#4b2c18'));
    }
  },
  cream: g => {
    flood(g, '#f3a9bd');
    grime(g, 'rgba(255,240,235,.8)', 18);
    const c = ['#f7f3e6', '#7fd0c0', '#f2d25c', '#b9423e', '#6f93d8'];
    for (let i = 0; i < 90; i++) {
      const t = R() * TAU;
      around(g, R() * S, R() * S, 8, h => {
        h.rotate(t);
        h.strokeStyle = c[i % 5];
        h.lineWidth = 4;
        h.lineCap = 'round';
        h.beginPath();
        h.moveTo(-5, 0);
        h.lineTo(5, 0);
        h.stroke();
      });
    }
  },
  static: g => {
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const v = (R() * R() * 255 * (y % 9 < 2 ? 0.35 : 1)) | 0;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + ((v * 1.05) | 0) + ')';
        g.fillRect(x * 4, y * 4, 4, 4);
      }
  },
  ember: [
    g => (flood(g, '#17110e'), grime(g, 'rgba(70,34,18,.6)')),
    g => (cracks(g, 11, ['#7a1c02', '#ff5a10', '#ffd060'], 11), dots(g, 30, 3, () => '#ff7a20')),
  ],
  storm: [g => (flood(g, '#10151d'), grime(g, 'rgba(40,64,92,.6)')), g => cracks(g, 9, ['#0d3a78', '#3f9cff', '#e8f6ff'], 9, 9, 19)],
  stars: [
    g => (flood(g, '#0b0a1c'), grime(g, 'rgba(82,42,120,.7)', 14), grime(g, 'rgba(28,72,130,.7)', 14)),
    g => (
      grime(g, 'rgba(70,30,110,.45)', 10),
      grime(g, 'rgba(20,60,120,.45)', 10),
      dots(g, 130, 1.7, i => ['#ffffff', '#a8c8ff', '#ffe2b0'][i % 3])
    ),
  ],
  plague: [
    g => (flood(g, '#1c2412'), grime(g, 'rgba(86,110,30,.6)')),
    g => {
      dots(g, 32, 17, i => (i % 2 ? '#2f6a0c' : '#54a812'));
      dots(g, 32, 7, () => '#c8ff50');
    },
  ],
  void: [
    g => (flood(g, '#0a070b'), grime(g, 'rgba(60,8,16,.6)', 14)),
    g => {
      cracks(g, 8, ['#4a0410', '#d4142a', '#ffb0a0'], 8, 8, 24);
      g.font = '700 30px serif';
      g.textAlign = 'center';
      for (let i = 0; i < 9; i++)
        around(g, (i * 91 + 30) % S, (i * 57 + 40) % S, 30, h => {
          h.fillStyle = i % 2 ? '#ff4a38' : '#8a0c18';
          h.fillText(['I', 'X', 'II', 'V', 'IX', 'III', 'X', 'VI', 'X'][i], 0, 10);
        });
    },
  ],
  brick: g => {
    const c = ['#c23326', '#e0ad20', '#3f7fd0', '#56913c', '#e8e4d8', '#30363c'];
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 3; x++) {
        const X = x * 128 + (y % 2) * 64,
          Y = y * 64;
        g.fillStyle = c[Math.abs(x * 3 + y * 5 + 7) % 6];
        g.fillRect(X + 1, Y + 1, 126, 62);
        for (const i of [32, 96])
          for (const [k, r] of [
            ['rgba(0,0,0,.28)', 20],
            ['rgba(255,255,255,.22)', 17],
          ]) {
            g.fillStyle = k;
            g.beginPath();
            g.arc(X + i, Y + 33, r, 0, TAU);
            g.fill();
          }
      }
  },
  lava: [
    g => (flood(g, '#1a0f0b'), grime(g, 'rgba(60,30,20,.7)'), blobs(g, ['#0d0807'], 10, 20)),
    g => (grime(g, 'rgba(255,70,10,.75)', 16), cracks(g, 16, ['#a02402', '#ff6a14', '#ffe08a'], 16, 8, 22)),
  ],
  oil: g => (flood(g, '#15161b'), grime(g, 'rgba(60,64,80,.5)')),
  hive: [
    g => {
      flood(g, '#3a2207');
      grime(g, 'rgba(150,90,14,.5)');
    },
    g => {
      const r = S / 8 / 1.5;
      for (let x = 0; x < 8; x++)
        for (let y = 0; y < 5; y++) {
          const h = S / 5,
            cx = (x + 0.5) * r * 1.5,
            cy = (y + (x % 2) / 2 + 0.25) * h,
            f = 90 + R() * 130;
          around(g, cx, cy, r + 4, k => {
            k.fillStyle = 'rgb(' + (f + 30) + ',' + ((f * 0.62) | 0) + ',10)';
            k.strokeStyle = '#ffcf5a';
            k.lineWidth = 2.4;
            k.beginPath();
            for (let i = 0; i < 6; i++) k.lineTo(Math.cos((i / 6) * TAU) * r * 0.84, Math.sin((i / 6) * TAU) * h * 0.47);
            k.closePath();
            k.fill();
            k.stroke();
          });
        }
    },
  ],
  arcade: [
    g => (flood(g, '#0c0a1e'), grime(g, 'rgba(60,20,110,.6)')),
    g => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#ff2ec4' : '#22d8ff';
        g.fillRect(i * 32, 0, 2.5, S);
        g.fillRect(0, i * 32, S, 2.5);
      }
      const inv = ['0010100', '0111110', '1101011', '1111111', '1011101', '0100010'];
      for (let n = 0; n < 6; n++) {
        const c = ['#7dff5a', '#ffe14a', '#ff5a8a'][n % 3];
        around(g, ((n * 96) % S) + 24, ((n * 64) % S) + 24, 24, k => {
          k.fillStyle = c;
          inv.forEach((l, y) => [...l].forEach((q, x) => q === '1' && k.fillRect(x * 4 - 14, y * 4 - 12, 4, 4)));
        });
      }
    },
  ],
  ghost: [
    g => (flood(g, '#5a666c'), grime(g, 'rgba(190,214,222,.45)')),
    g => (grime(g, 'rgba(150,210,230,.6)', 18), cracks(g, 5, ['rgba(220,245,255,.6)'], 3, 9, 20)),
  ],
  runes: [
    g => (flood(g, '#101a14'), grime(g, 'rgba(40,70,52,.7)')),
    g => {
      const l = ['\u16A0', '\u16B1', '\u16C7', '\u16DF', '\u16A8', '\u16BE', '\u16D2', '\u16C9'];
      g.font = '700 27px serif';
      g.textAlign = 'center';
      for (let x = 0; x < 8; x++)
        for (let y = 0; y < 8; y++) {
          const k = R();
          g.fillStyle = k > 0.8 ? '#e4ffe8' : 'rgba(80,255,150,' + (0.12 + k * 0.7) + ')';
          g.fillText(l[(R() * 8) | 0], x * 32 + 16, y * 32 + 25);
        }
    },
  ],
  snowfall: [g => (flood(g, '#17324e'), grime(g, 'rgba(70,120,160,.6)')), g => dots(g, 90, 3.1, i => ['#ffffff', '#cfe8ff'][i % 2])],
  candle: [
    g => (flood(g, '#d8c9a0'), grime(g, 'rgba(255,240,200,.7)'), grime(g, 'rgba(140,90,40,.35)', 12)),
    g => {
      for (let i = 0; i < 12; i++)
        around(g, R() * S, R() * S, 40, k => {
          for (const [r, c] of [
            [38, 'rgba(255,110,20,.28)'],
            [20, 'rgba(255,170,50,.6)'],
            [8, '#fff0b8'],
          ]) {
            k.fillStyle = c;
            k.beginPath();
            k.ellipse(0, 0, r * 0.5, r, 0, 0, TAU);
            k.fill();
          }
        });
    },
  ],
  pulse: [
    g => (flood(g, '#3a0a0c'), grime(g, 'rgba(120,20,24,.7)'), grime(g, 'rgba(20,2,4,.6)', 14)),
    g => cracks(g, 15, ['#5a0408', '#d01820', '#ff8a7a'], 9, 9, 20),
  ],
};
const pics = new Map();
function pictures(id) {
  if (pics.has(id)) return pics.get(id);
  const f = [].concat(DRAW[id]);
  seed = 7 + CAMOS.findIndex(q => q.id === id) * 7919;
  const l = f.map(draw =>
    canvasTex(S, g => {
      flood(g, '#000');
      draw(g);
    }),
  );
  pics.set(id, l);
  return l;
}
/* a picture for the menu */
const urls = {};
export function swatch(n) {
  const id = CAMOS[n].id;
  if (id === 'none') return '';
  if (urls[id]) return urls[id];
  const [a, b] = pictures(id),
    c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.drawImage(a.image, 0, 0, 170, 170, 0, 0, 128, 128);
  if (b) {
    g.globalCompositeOperation = 'lighter';
    g.drawImage(b.image, 0, 0, 170, 170, 0, 0, 128, 128);
  }
  return (urls[id] = c.toDataURL('image/jpeg', 0.85));
}

/* ---------- on the gun ---------- */
const clock = { value: 0 },
  shine = {
    gold: [1, 0.24, 1.3],
    chrome: [1, 0.12, 1.7],
    copper: [0.95, 0.34, 1.1],
    carbon: [0.45, 0.35, 0.8],
    frost: [0.3, 0.3, 0.8],
    void: [0.7, 0.35, 0.8],
    oil: [0.9, 0.16, 1.4],
    snowfall: [0.2, 0.12, 1],
    arcade: [0.3, 0.25, 0.8],
  };
export const camoTick = t => (clock.value = t);
const made = new Map();
/* like: the plain material it covers. fire: the picture an upgraded gun has burning in it, or nothing */
export function camoPaint(n, like, fire) {
  const q = CAMOS[n],
    key = n + (fire ? 'u' : '') + like.uuid;
  if (made.has(key)) return made.get(key);
  const [color, light] = pictures(q.id),
    [metalness, roughness, env] = shine[q.id] || [0.12, 0.62, 0.4],
    m = like.clone();
  Object.assign(m, { metalness, roughness, envMapIntensity: env });
  m.color.set(0xffffff);
  if (like.defines && like.defines.WORN !== undefined) m.defines.WORN = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {
      camoA: { value: color },
      camoB: { value: light || fire || color },
      camoGlow: { value: light ? q.glow * 1.5 : fire ? 1.6 : 0 },
      camoT: clock,
      camoMove: { value: q.moves || 0 },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCamo;varying vec3 vCamoN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamo=position;vCamoN=normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCamo;varying vec3 vCamoN;
        uniform sampler2D camoA;uniform sampler2D camoB;uniform float camoGlow;uniform float camoT;uniform float camoMove;
        vec3 camoSlide=vec3(0.);
        vec3 camoLay(sampler2D t,vec3 w){
          vec3 p=vCamo*3.4;
          p+=camoSlide;
          return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz+.37).rgb*w.y+texture2D(t,p.xy+.71).rgb*w.z;}
        vec3 camoW(){vec3 w=pow(abs(normalize(vCamoN))+.001,vec3(5.));return w/(w.x+w.y+w.z);}`,
      )
      /* what was there stays as wear: scratches, grain */
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=camoLay(camoA,camoW())*(.62+.6*diffuseColor.g);')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if(camoGlow>0.){
          vec3 q=vCamo;float t=camoT,k=.8+.3*sin(t*2.+q.z*9.);
          /* lava creeps and boils, runes and snow come down, a wave runs through the hive, a bright line through the arcade,
             the ghost breathes, candles flicker, and a heart beats twice and rests */
          if(camoMove==1.){camoSlide=vec3(sin(q.z*14.+t*.5)*.05,cos(q.z*11.-t*.4)*.05,t*.045);k=.75+.45*sin(t*1.3+q.z*13.+sin(q.y*30.+t)*1.5);}
          else if(camoMove==3.)k=.18+1.7*pow(.5+.5*sin(q.z*11.-t*3.4+q.y*8.),5.);
          else if(camoMove==4.)k=.5+2.4*(1.-smoothstep(0.,.07,abs(fract(q.z*.8+t*.32)-.5)*1.25))+.12*sin(t*24.);
          else if(camoMove==5.)k=.25+1.1*pow(.5+.5*sin(t*1.1+q.z*2.),2.);
          else if(camoMove==6.){camoSlide=vec3(0.,floor(t*5.)*.0245,0.);k=.35+1.2*pow(.5+.5*sin(q.y*26.+t*3.+floor(q.z*27.)*2.4),3.);}
          else if(camoMove==7.){camoSlide=vec3(sin(t*.7+q.y*9.)*.03,t*.16,0.);k=1.1;}
          else if(camoMove==8.)k=.8+.28*sin(t*11.+q.z*4.)*sin(t*7.3+q.y*5.)+.14*sin(t*23.);
          else if(camoMove==9.){float b=fract(t*.95-q.z*.12);k=.22+1.5*exp(-pow((b-.12)*17.,2.))+1.05*exp(-pow((b-.32)*15.,2.));}
          totalEmissiveRadiance+=camoLay(camoB,camoW())*camoGlow*k;
          if(camoMove==5.){float f=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vec3(.5,.85,1.)*f*f*.7;}
        }
        /* oil on water: the color turns with the way you look at it */
        if(camoMove==2.){float f=dot(normalize(vViewPosition),normal);
          vec3 h=.5+.5*cos(6.2832*(f*1.6+vCamo.z*1.3+sin(vCamo.y*21.+camoT*.35)*.12+vec3(0.,.33,.67)));
          diffuseColor.rgb=mix(diffuseColor.rgb,h,.72);totalEmissiveRadiance+=h*h*.09;}`,
      );
  };
  /* one program for all of them */
  m.customProgramCacheKey = () => 'camo';
  made.set(key, m);
  return m;
}
