/* Army paint: olive over steel, chipped and rusty. For tanks, guns, cabinets, crates and the generator */
import { canvasTex, std } from '../render/textures.js';

/* olive paint over steel: chipped at the edges, rust running down, mud up to the knees */
export const plate = (base, rusty) =>
  std({
    roughness: 0.62,
    metalness: 0.35,
    map: canvasTex(1024, (g, s) => {
      let q = 977;
      const n = () => (q = (q * 48271) % 2147483647) / 2147483647;
      g.fillStyle = base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = 'rgba(' + (n() < 0.5 ? '18,18,10,' : '170,164,130,') + (0.015 + n() * 0.05) + ')';
        g.beginPath();
        g.arc(n() * s, n() * s, 4 + n() * 44, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 150 * rusty; i++) {
        const x = n() * s,
          y = n() * s,
          l = 40 + n() * 300,
          k = g.createLinearGradient(0, y, 0, y + l);
        k.addColorStop(0, 'rgba(96,44,16,' + (0.25 + n() * 0.4) + ')');
        k.addColorStop(1, 'rgba(96,44,16,0)');
        g.fillStyle = k;
        g.fillRect(x, y, 2 + n() * 11, l);
      }
      for (let i = 0; i < 420 * rusty; i++) {
        const x = n() * s,
          y = n() * s,
          r = 1 + n() * n() * n() * 17;
        g.fillStyle = 'rgba(52,34,22,.85)';
        g.beginPath();
        for (let a = 0; a < 9; a++) g.lineTo(x + Math.cos(a * 0.7) * r * (0.5 + n() * 0.7), y + Math.sin(a * 0.7) * r * (0.5 + n() * 0.7));
        g.fill();
        g.fillStyle = 'rgba(150,146,130,.35)';
        g.fillRect(x - r * 0.6, y - r * 0.7, r, 1.5);
      }
    }),
  });
let paint;
export const olivePaint = () => (paint = paint || plate('#6a664e', 1));
