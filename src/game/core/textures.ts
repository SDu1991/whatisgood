/** Рисованные на лету текстуры: земля, кора, листва. Файлов с картинками нет. */
import * as T from 'three';
import { clamp, lerp, mul, PI, ss } from './math';

/* ---------- бесшовный шум ---------- */
const H = new Float32Array(65536);
{
  const R = mul(4242);
  for (let i = 0; i < 65536; i++) H[i] = R();
}
const hash = (x: number, y: number, s: number) => H[(x * 157 + y * 113 * 7 + s * 9973) & 65535];
/** Шум с периодом p клеток, x и y в клетках. */
function tn(x: number, y: number, p: number, s: number) {
  const a = Math.floor(x),
    b = Math.floor(y);
  let u = x - a,
    v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const m = (k: number) => ((k % p) + p) % p,
    A = m(a),
    B = m(b),
    A1 = m(a + 1),
    B1 = m(b + 1);
  return lerp(lerp(hash(A, B, s), hash(A1, B, s), u), lerp(hash(A, B1, s), hash(A1, B1, s), u), v);
}
/** Сумма октав, u и v от 0 до 1. */
function fbm(u: number, v: number, p: number, s: number, oct = 4) {
  let a = 0,
    k = 0.5;
  for (let o = 0; o < oct; o++) {
    a += tn(u * p, v * p, p, s + o) * k;
    p *= 2;
    k *= 0.5;
  }
  return a / (1 - k * 2 || 1);
}

/* ---------- поверхности: цвет вокруг серого и высота в альфе ---------- */
export const LAYER = {
  grass: 0,
  soil: 1,
  litter: 2,
  rock: 3,
  plaster: 4,
  wood: 5,
  cobble: 6,
  masonry: 7,
  brick: 8,
  thatch: 9,
};
const LAYERS = 10;
const S = 512;
type Px = [number, number, number, number];
/** Раскидать камешки, листья или травинки по бесшовному холсту. */
function scatter(
  n: number,
  seed: number,
  draw: (x: CanvasRenderingContext2D, R: () => number, i: number) => void,
  bg: string,
) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  const R = mul(seed);
  for (let i = 0; i < n; i++) {
    const px = R() * S,
      py = R() * S,
      an = R() * 6.3,
      keep = R() * 1e9;
    for (const ox of [0, S, -S])
      for (const oy of [0, S, -S]) {
        if (px + ox < -46 || px + ox > S + 46 || py + oy < -46 || py + oy > S + 46) continue;
        x.save();
        x.translate(px + ox, py + oy);
        x.rotate(an);
        draw(x, mul(keep), i);
        x.restore();
      }
  }
  return x.getImageData(0, 0, S, S).data;
}
const leafPath = (x: CanvasRenderingContext2D, l: number, w: number) => {
  x.beginPath();
  x.moveTo(-l / 2, 0);
  x.quadraticCurveTo(-l * 0.1, -w, l / 2, 0);
  x.quadraticCurveTo(-l * 0.1, w, -l / 2, 0);
};
export const surfaces = (() => {
  const data = new Uint8Array(S * S * 4 * LAYERS);
  const fill = (layer: number, f: (u: number, v: number, i: number) => Px) => {
    let k = layer * S * S * 4;
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const p = f(i / S, j / S, (j * S + i) * 4);
        for (let q = 0; q < 4; q++) data[k++] = clamp(p[q], 0, 1) * 255;
      }
  };
  const grass = scatter(
    7200,
    11,
    (x, R) => {
      const l = 12 + R() * 22,
        g = 80 + R() * 110,
        b = R() * 14;
      x.strokeStyle = `rgb(${g * (0.9 + R() * 0.3)},${g},${g * 0.72})`;
      x.lineWidth = 1.2 + R() * 1.6;
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(l * 0.5, b, l, b * 0.4);
      x.stroke();
    },
    '#545b3c',
  );
  const litter = scatter(
    1500,
    23,
    (x, R, i) => {
      if (i % 3 === 0) {
        x.strokeStyle = ['#8a7358', '#5b4a3a', '#a08a68'][(R() * 3) | 0];
        x.lineWidth = 1 + R() * 2.4;
        x.beginPath();
        x.moveTo(-14 - R() * 18, 0);
        x.lineTo(14 + R() * 14, R() * 8);
        x.stroke();
        return;
      }
      const l = 9 + R() * 14;
      leafPath(x, l, l * 0.42);
      x.fillStyle = ['#a4875a', '#8d6a42', '#b59a62', '#75603f', '#8a8a4c', '#9b7650'][(R() * 6) | 0];
      x.shadowColor = 'rgba(0,0,0,.6)';
      x.shadowBlur = 3;
      x.fill();
    },
    '#55483a',
  );
  const pebbles = scatter(
    620,
    37,
    (x, R) => {
      const r = 2 + R() * R() * 11,
        g = 140 + R() * 70;
      x.beginPath();
      x.ellipse(0, 0, r, r * (0.6 + R() * 0.35), 0, 0, 7);
      x.fillStyle = `rgb(${g * 1.03},${g},${g * 0.93})`;
      x.shadowColor = 'rgba(0,0,0,.7)';
      x.shadowBlur = 4;
      x.shadowOffsetY = 1;
      x.fill();
    },
    '#6a6a6a',
  );
  const px = (d: Uint8ClampedArray, i: number): Px => [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, 0];
  fill(LAYER.grass, (u, v, i) => {
    const p = px(grass, i),
      n = 0.82 + fbm(u, v, 6, 3, 3) * 0.36,
      l = (p[0] + p[1]) / 2;
    return [p[0] * n, p[1] * n, p[2] * n, l * 0.9];
  });
  fill(LAYER.litter, (u, v, i) => {
    const p = px(litter, i),
      n = 0.84 + fbm(u, v, 5, 9, 3) * 0.34;
    return [p[0] * n * 1.06, p[1] * n * 1.06, p[2] * n * 1.1, (p[0] + p[1]) * 0.55];
  });
  fill(LAYER.soil, (u, v, i) => {
    const p = px(pebbles, i),
      f = fbm(u, v, 9, 17, 5),
      stone = ss(0.47, 0.58, p[0]) * 0.9,
      n = 0.34 + f * 0.34;
    return [
      lerp(n, p[0] * 0.78, stone),
      lerp(n, p[1] * 0.78, stone),
      lerp(n, p[2] * 0.78, stone),
      lerp(n * 0.7, p[0], stone),
    ];
  });
  fill(LAYER.rock, (u, v) => {
    const w = fbm(u, v, 4, 31, 3) * 0.5,
      a = fbm(u + w * 0.25, v + w * 0.25, 6, 41, 6),
      crack = 1 - Math.pow(1 - Math.abs(fbm(u + w * 0.2, v, 5, 53, 4) * 2 - 1), 14) * 0.75,
      h = a * crack,
      c = 0.22 + h * 0.58;
    return [c * 1.01, c, c * 0.98, h];
  });
  fill(LAYER.plaster, (u, v) => {
    const a = fbm(u, v, 5, 61, 6),
      b = fbm(u, v, 32, 71, 3),
      c = 0.5 + (a - 0.5) * 0.24 + (b - 0.5) * 0.1;
    return [c, c * 0.995, c * 0.985, 0.4 * a + 0.6 * b];
  });
  fill(LAYER.wood, (u, v) => {
    // волокно вдоль v
    const w = fbm(u, v, 3, 83, 3) * 0.14,
      g = fbm(u * 8 + w * 8, v, 8, 89, 4),
      ring = 0.5 + 0.5 * Math.sin((u + w) * 2 * PI * 14 + g * 3),
      fine = tn(u * 128, v * 10, 128, 97),
      c = 0.34 + ring * 0.1 + g * 0.16 + fine * 0.12;
    return [c * 1.03, c, c * 0.95, c];
  });
  // брусчатка: камни со швами
  const P = 9;
  fill(LAYER.cobble, (u, v) => {
    let d1 = 9,
      d2 = 9,
      id = 0;
    const X = u * P,
      Y = v * P;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const cx = Math.floor(X) + a,
          cy = Math.floor(Y) + b,
          m = ((cx % P) + P) % P,
          n = ((cy % P) + P) % P,
          dx = cx + 0.25 + hash(m, n, 5) * 0.5 - X,
          dy = cy + 0.25 + hash(m, n, 6) * 0.5 - Y,
          d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = hash(m, n, 7);
        } else if (d < d2) d2 = d;
      }
    const e = ss(0.03, 0.2, d2 - d1),
      f = fbm(u, v, 12, 101, 4),
      c = lerp(0.24, 0.44 + id * 0.2 + (f - 0.5) * 0.2, e);
    return [c * 1.02, c, c * 0.96, e * (0.7 + id * 0.3) + f * 0.1];
  });
  // бутовая кладка: вытянутые камни в рядах, швы из раствора
  const MX = 5,
    MY = 9;
  fill(LAYER.masonry, (u, v) => {
    const wob = (fbm(u, v, 6, 131, 2) - 0.5) * 0.5,
      X = u * MX,
      Y = v * MY + wob;
    let d1 = 9,
      d2 = 9,
      id = 0;
    for (let a = -2; a < 3; a++)
      for (let b = -1; b < 2; b++) {
        const cy = Math.floor(Y) + b,
          n = ((cy % MY) + MY) % MY,
          cx = Math.floor(X) + a,
          m = ((cx % MX) + MX) % MX,
          dx = cx + 0.5 + (n % 2) * 0.5 + (hash(m, n, 15) - 0.5) * 0.55 - X,
          dy = cy + 0.5 + (hash(m, n, 16) - 0.5) * 0.3 - Y,
          // квадратная мера делает камни угловатыми
          d = Math.pow(Math.abs(dx * 0.95) ** 2.6 + Math.abs(dy * 1.1) ** 2.6, 1 / 2.6);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = hash(m, n, 17);
        } else if (d < d2) d2 = d;
      }
    const e = ss(0.03, 0.15, d2 - d1),
      f = fbm(u, v, 14, 141, 5),
      c = lerp(0.46 + (f - 0.5) * 0.16, 0.34 + id * 0.24 + (f - 0.5) * 0.34, e),
      warm = (hash((id * 99) | 0, 3, 9) - 0.5) * 0.09 * e;
    return [c * (1.02 + warm), c, c * (0.95 - warm), e * (0.62 + id * 0.25) + f * 0.16];
  });
  // кирпич: 4 на 12 в метре, перевязка через ряд
  fill(LAYER.brick, (u, v) => {
    const wob = (fbm(u, v, 8, 151, 2) - 0.5) * 0.05,
      Y = v * 12 + wob,
      r = Math.floor(Y),
      X = u * 4 + (((r % 2) + 2) % 2) * 0.5 + wob,
      k = Math.floor(X),
      fx = X - k,
      fy = Y - r,
      id = hash(((k % 4) + 4) % 4, ((r % 12) + 12) % 12, 21),
      e = ss(0.015, 0.05, Math.min(fx, 1 - fx)) * ss(0.05, 0.16, Math.min(fy, 1 - fy)),
      f = fbm(u, v, 20, 161, 4),
      c = 0.3 + id * 0.17 + (f - 0.5) * 0.24;
    return [lerp(0.5, c * 1.5, e), lerp(0.48, c * 0.86, e), lerp(0.44, c * 0.66, e), e * (0.7 + id * 0.2) + f * 0.14];
  });
  // солома: пучки стеблей вдоль v, уложенные рядами
  fill(LAYER.thatch, (u, v) => {
    const row = v * 5,
      r = Math.floor(row),
      q = row - r,
      a = tn(u * 96 + r * 13, v * 6, 96, 171),
      b = tn(u * 40 + r * 7, v * 3, 40, 181),
      edge = ss(0, 0.1, q),
      c = (0.24 + a * 0.24 + b * 0.16) * lerp(0.6, 1, edge);
    return [c * 1.06, c, c * 0.84, (a * 0.5 + b * 0.25) * edge + q * 0.2];
  });
  const t = new T.DataArrayTexture(data, S, S, LAYERS);
  t.format = T.RGBAFormat;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
})();

/* ---------- атлас растений ---------- */
const A = 2048;
/** Колонки коры слева, клетки листвы справа: номер клетки 0..7. */
export const BARK = { oak: 0, birch: 1, pine: 2, dead: 3 };
export const CELL = { oak: 0, birch: 1, fir: 2, fern: 3, bush: 4, grass: 5, flowers: 6, misc: 7 };
/** Углы клетки: [u0, v0, u1, v1], v вверх. */
export const cellUV = (c: number, sub = -1): [number, number, number, number] => {
  const u = 0.5 + (c % 2) * 0.25,
    v = 1 - Math.floor(c / 2) * 0.25,
    e = 0.004;
  if (sub < 0) return [u + e, v - 0.25 + e, u + 0.25 - e, v - e];
  const a = u + (sub % 2) * 0.125,
    b = v - Math.floor(sub / 2) * 0.125;
  return [a + e, b - 0.125 + e, a + 0.125 - e, b - e];
};
export const atlas = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = A;
  const x = c.getContext('2d', { willReadFrequently: true })!,
    R = mul(2026),
    rgb = (r: number, g: number, b: number) => `rgb(${r | 0},${g | 0},${b | 0})`;
  /** Лист с прожилкой и тенью. */
  const leaf = (l: number, w: number, r: number, g: number, b: number) => {
    x.beginPath();
    x.moveTo(0, 0);
    x.bezierCurveTo(l * 0.25, -w, l * 0.7, -w * 0.8, l, 0);
    x.bezierCurveTo(l * 0.7, w * 0.8, l * 0.25, w, 0, 0);
    const q = x.createLinearGradient(0, -w, 0, w);
    q.addColorStop(0, rgb(r * 1.22, g * 1.18, b * 1.1));
    q.addColorStop(0.49, rgb(r, g, b));
    q.addColorStop(0.51, rgb(r * 0.82, g * 0.84, b * 0.8));
    q.addColorStop(1, rgb(r * 0.95, g * 0.96, b * 0.9));
    x.fillStyle = q;
    x.fill();
    x.strokeStyle = rgb(r * 1.35 + 14, g * 1.25 + 14, b * 1.2 + 6);
    x.lineWidth = Math.max(1, w * 0.1);
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(l * 0.93, 0);
    x.stroke();
    x.lineWidth = 0.7;
    for (let k = 1; k < 5; k++)
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(l * k * 0.17, 0);
        x.lineTo(l * (k * 0.17 + 0.16), s * w * 0.62);
        x.stroke();
      }
  };
  const box = (cell: number, f: () => void) => {
    const [u, , , v1] = cellUV(cell);
    x.save();
    x.translate((u - 0.004) * A, (1 - v1 - 0.004) * A);
    x.beginPath();
    x.rect(0, 0, 512, 512);
    x.clip();
    f();
    x.restore();
  };
  const twig = (pts: number[], w: number, col: string) => {
    x.strokeStyle = col;
    x.lineCap = 'round';
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    x.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    x.stroke();
  };
  /** Ветка с листьями: растёт снизу из середины во все стороны. */
  const spray = (n: number, l: number, w: number, base: number[], wood: string, rad = 200) => {
    for (let k = 0; k < 9; k++) {
      const a = -PI / 2 + (k - 4) * 0.42,
        r = rad * (0.75 + R() * 0.3);
      twig(
        [
          256,
          440,
          256 + Math.cos(a) * r * 0.5,
          330 + Math.sin(a) * r * 0.4,
          256 + Math.cos(a) * r,
          268 + Math.sin(a) * r,
        ],
        4,
        wood,
      );
    }
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = R() * 6.3,
        r = Math.sqrt(R()) * (rad + 18),
        px = 256 + Math.cos(a) * r,
        py = 262 + Math.sin(a) * r * 0.98,
        k = 0.5 + t * 0.62 + (R() - 0.5) * 0.24,
        y = (R() - 0.4) * 34;
      x.save();
      x.translate(px, py);
      x.rotate(Math.atan2(py - 400, px - 256) + (R() - 0.5) * 1.7);
      const q = 0.75 + R() * 0.5;
      leaf(l * q, w * q * (0.7 + R() * 0.4), (base[0] + y) * k, (base[1] + y * 0.5) * k, base[2] * k);
      x.restore();
    }
  };
  box(CELL.oak, () => spray(300, 62, 17, [104, 138, 48], '#5c4a38'));
  box(CELL.birch, () => spray(420, 40, 14, [132, 160, 62], '#6a5a4c'));
  box(CELL.bush, () => spray(340, 46, 16, [88, 126, 52], '#5c4a38', 206));
  // еловая лапа: ствол ветки идёт снизу вверх
  box(CELL.fir, () => {
    const needles = (x0: number, y0: number, x1: number, y1: number, len: number, d: number) => {
      const L = Math.hypot(x1 - x0, y1 - y0),
        an = Math.atan2(y1 - y0, x1 - x0),
        n = (L / 2.1) | 0;
      twig([x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1], 3.4, '#5b4734');
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1]) {
          const t = i / n,
            a = an + s * (0.62 + R() * 0.4),
            l = len * (1 - t * 0.35) * (0.7 + R() * 0.45),
            k = d * (0.62 + R() * 0.6 + t * 0.25),
            X = x0 + (x1 - x0) * t,
            Y = y0 + (y1 - y0) * t;
          x.strokeStyle = rgb(58 * k, 92 * k, 56 * k);
          x.lineWidth = 2.3;
          x.beginPath();
          x.moveTo(X, Y);
          x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l);
          x.stroke();
        }
    };
    for (let k = 0; k < 11; k++)
      for (const s of [-1, 1]) {
        const y = 488 - k * 42 - (s > 0 ? 18 : 0),
          l = (1 - k / 12.5) * (190 + R() * 34) + 20,
          t = 0.5 + R() * 0.16;
        needles(256, y, 256 + s * l * 0.88, y - l * t, 15, 0.82 + R() * 0.34);
        if (l > 70)
          for (const q of [0.34, 0.62])
            for (const e of [0.34, -0.02])
              needles(
                256 + s * l * 0.88 * q,
                y - l * t * q,
                256 + s * l * (0.88 * q + (e > 0 ? 0.12 : 0.3)),
                y - l * (t * q + e),
                12,
                1.05,
              );
      }
    needles(256, 506, 256, 14, 17, 1.1);
  });
  // папоротник: один лист снизу вверх
  box(CELL.fern, () => {
    twig([256, 508, 262, 260, 256, 12], 6, '#6d7c3a');
    for (let k = 0; k < 21; k++)
      for (const s of [-1, 1]) {
        const t = k / 21,
          y = 478 - t * 458,
          l = Math.sin(Math.min(1, t * 1.9 + 0.22) * PI * 0.5) * (1 - t * t * 0.96) * 222 + 7,
          m = Math.max(3, (l / 9) | 0);
        for (let i = 0; i < m; i++)
          for (const e of [-1, 1]) {
            const u = (i + 0.4) / m,
              X = 256 + s * l * u,
              Y = y - l * u * 0.34 - u * u * 8,
              k2 = 0.66 + R() * 0.4 + t * 0.2;
            x.save();
            x.translate(X, Y);
            x.rotate(e * 1.15 * s + (s < 0 ? PI : 0) - 0.3 * s);
            leafPath(x, 17 * (1.1 - u * 0.66), 7);
            x.fillStyle = rgb(98 * k2, 140 * k2, 56 * k2);
            x.fill();
            x.restore();
          }
      }
  });
  // травяной куст
  box(CELL.grass, () => {
    for (let i = 0; i < 150; i++) {
      const px = 256 + (R() - 0.5) * 190,
        h = 210 + R() * 285,
        b = (R() - 0.5) * 230,
        k = 0.6 + R() * 0.55,
        w = 4 + R() * 5;
      x.beginPath();
      x.moveTo(px - w, 512);
      x.quadraticCurveTo(px + b * 0.18 - w * 0.6, 512 - h * 0.6, px + b, 512 - h);
      x.quadraticCurveTo(px + b * 0.18 + w, 512 - h * 0.55, px + w, 512);
      const q = x.createLinearGradient(0, 512, 0, 512 - h);
      q.addColorStop(0, rgb(70 * k, 92 * k, 40 * k));
      q.addColorStop(1, rgb(168 * k, 186 * k, 88 * k));
      x.fillStyle = q;
      x.fill();
    }
  });
  // полевые цветы: мак, василёк, ромашка, люпин
  box(CELL.flowers, () => {
    const stem = (X: number, top: number, b: number) => {
      twig([X, 256, X + b * 0.3, 190, X + b, top], 5, '#7d9a48');
      for (let k = 0; k < 4; k++) {
        x.save();
        x.translate(X + b * 0.2 * k * 0.5, 244 - k * 30);
        x.rotate(k % 2 ? -0.5 : PI + 0.5);
        leafPath(x, 40, 8);
        x.fillStyle = rgb(108, 142, 62);
        x.fill();
        x.restore();
      }
    };
    for (let f = 0; f < 4; f++) {
      x.save();
      x.translate((f % 2) * 256, Math.floor(f / 2) * 256);
      for (let i = 0; i < 9; i++) {
        const X = 40 + i * 22 + R() * 8,
          b = (R() - 0.5) * 44,
          top = 34 + R() * 96,
          cx = X + b,
          r = 13 + R() * 6;
        stem(X, top, b);
        if (f === 0)
          for (let k = 0; k < 5; k++) {
            x.beginPath();
            x.ellipse(
              cx + Math.cos(k * 1.26) * r * 0.45,
              top + Math.sin(k * 1.26) * r * 0.36,
              r * 0.8,
              r * 0.62,
              k,
              0,
              7,
            );
            x.fillStyle = rgb(196 + R() * 36, 46 + R() * 26, 34);
            x.fill();
          }
        else if (f === 1)
          for (let k = 0; k < 14; k++) {
            x.save();
            x.translate(cx, top);
            x.rotate(k * 0.45);
            leafPath(x, r * 2, 3.4);
            x.fillStyle = rgb(70 + R() * 26, 96 + R() * 30, 206);
            x.fill();
            x.restore();
          }
        else if (f === 2)
          for (let k = 0; k < 12; k++) {
            x.save();
            x.translate(cx, top);
            x.rotate((k * PI) / 6);
            x.beginPath();
            x.ellipse(r * 0.62, 0, r * 0.5, r * 0.2, 0, 0, 7);
            x.fillStyle = k % 2 ? '#f6f3ea' : '#e6e2d6';
            x.fill();
            x.restore();
          }
        else
          for (let k = 0; k < 26; k++) {
            x.beginPath();
            x.ellipse(cx + (R() - 0.5) * (6 + k * 0.5), top - 18 + k * 3.6, 5.6, 4.6, 0, 0, 7);
            x.fillStyle = rgb(118 + R() * 46, 84 + R() * 36, 178 + R() * 30);
            x.fill();
          }
        if (f === 2 || f === 0) {
          x.beginPath();
          x.arc(cx, top, r * 0.27, 0, 7);
          x.fillStyle = f ? '#e8b530' : '#2c2622';
          x.fill();
        }
      }
      x.restore();
    }
  });
  // прочее: спил, белое пятно для раскрашенных мелочей, сухая веточка, плющ
  box(CELL.misc, () => {
    x.fillStyle = '#c69a68';
    x.fillRect(0, 0, 256, 256);
    for (let k = 26; k > 0; k--) {
      x.beginPath();
      for (let a = 0; a <= 40; a++) {
        const t = (a / 40) * 2 * PI,
          r = k * 4.9 * (1 + 0.035 * Math.sin(t * 3 + 1) + 0.02 * Math.sin(t * 7 + k * 0.3));
        x.lineTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r);
      }
      x.fillStyle = k > 24 ? '#5a4634' : k % 2 ? rgb(206 - k, 164 - k, 112 - k) : rgb(178 - k, 134 - k, 86 - k);
      x.fill();
    }
    x.strokeStyle = 'rgba(70,46,28,.6)';
    for (let k = 0; k < 7; k++) {
      x.lineWidth = 1 + R() * 2;
      x.beginPath();
      x.moveTo(128, 128);
      x.lineTo(128 + Math.cos(k * 0.9 + 0.3) * (50 + R() * 66), 128 + Math.sin(k * 0.9 + 0.3) * (50 + R() * 66));
      x.stroke();
    }
    x.fillStyle = '#fff';
    x.fillRect(256, 0, 256, 256);
    x.save();
    x.translate(0, 256);
    for (let i = 0; i < 130; i++) {
      const k = 0.6 + R() * 0.5;
      x.save();
      x.translate(128 + (R() - 0.5) * 200 * (1 - R() * 0.3), 6 + Math.pow(R(), 1.4) * 236);
      x.rotate(R() * 6.3);
      leafPath(x, 24, 11);
      x.fillStyle = rgb(66 * k, 104 * k, 48 * k);
      x.fill();
      x.restore();
    }
    x.translate(256, 0);
    for (let i = 0; i < 9; i++) {
      const a = -PI / 2 + (i - 4) * 0.23;
      twig(
        [
          128,
          250,
          128 + Math.cos(a) * 110,
          170 + Math.sin(a) * 60,
          128 + Math.cos(a) * 200 * (0.6 + R() * 0.4),
          250 + Math.sin(a) * 236 * (0.7 + R() * 0.3),
        ],
        2.4 + R() * 2,
        '#6b5848',
      );
    }
    x.restore();
  });
  const im = x.getImageData(0, 0, A, A),
    d = im.data;
  // под прозрачным оставить цвет листвы, иначе вдали появится чёрная кайма
  for (let cy = 0; cy < 4; cy++)
    for (let cx = 0; cx < 2; cx++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      const X0 = 1024 + cx * 512,
        Y0 = cy * 512;
      for (let j = Y0; j < Y0 + 512; j += 3)
        for (let i = X0; i < X0 + 512; i += 3) {
          const k = (j * A + i) * 4;
          if (d[k + 3] > 200) {
            r += d[k];
            g += d[k + 1];
            b += d[k + 2];
            n++;
          }
        }
      for (let j = Y0; j < Y0 + 512; j++)
        for (let i = X0; i < X0 + 512; i++) {
          const k = (j * A + i) * 4;
          if (d[k + 3] < 24) {
            d[k] = r / n;
            d[k + 1] = g / n;
            d[k + 2] = b / n;
          }
        }
    }
  // кора: бесшовна по кругу и вверх
  const W = 256,
    bark: ((u: number, v: number) => number[])[] = [
      // дуб: глубокие трещины вдоль ствола
      (u, v) => {
        const w = fbm(u, v, 4, 3, 3) * 0.22,
          r = Math.abs(fbm(u + w, v * 0.5 + w * 0.2, 8, 11, 4) * 2 - 1),
          ridge = ss(0, 0.34, r),
          f = fbm(u, v, 24, 19, 3),
          k = (0.34 + ridge * 0.66) * (0.72 + f * 0.56);
        return [132 * k, 110 * k, 88 * k];
      },
      // берёза: белая кора с чёрными чечевичками
      (u, v) => {
        const f = fbm(u, v, 6, 23, 4),
          band = tn(u * 5, v * 42, 5, 29) * tn(u * 9, v * 84, 9, 31),
          m = ss(0.42, 0.55, band),
          knot = ss(0.72, 0.78, tn(u * 3, v * 9, 3, 37)),
          k = 0.84 + f * 0.24;
        const c = [226 * k, 220 * k, 208 * k],
          t = Math.max(m, knot * 0.9);
        return c.map((q, i) => lerp(q, [52, 46, 42][i], t));
      },
      // сосна и ель: рыжеватые чешуйки
      (u, v) => {
        const w = fbm(u, v, 5, 43, 3) * 0.2,
          p = Math.abs(fbm(u + w, v + w, 10, 47, 3) * 2 - 1),
          e = ss(0.02, 0.2, p),
          f = fbm(u, v, 30, 53, 2),
          k = (0.4 + e * 0.6) * (0.74 + f * 0.5);
        return [148 * k, 106 * k, 78 * k];
      },
      // сухостой: серое волокно
      (u, v) => {
        const g = fbm(u + fbm(u, v, 3, 57, 2) * 0.1, v * 0.25, 12, 59, 4),
          c = ss(0.46, 0.5, g) * ss(0.56, 0.52, g),
          k = (0.62 + g * 0.6) * (1 - c * 0.5);
        return [150 * k, 138 * k, 122 * k];
      },
    ];
  for (let q = 0; q < 4; q++)
    for (let j = 0; j < A; j += 2)
      for (let i = 0; i < W; i += 1) {
        const c0 = bark[q](i / W, j / A);
        for (const e of [0, 1]) {
          const k = ((j + e) * A + q * W + i) * 4;
          d[k] = c0[0];
          d[k + 1] = c0[1];
          d[k + 2] = c0[2];
          d[k + 3] = 255;
        }
      }
  // DataTexture хранит снизу вверх
  const out = new Uint8Array(A * A * 4);
  for (let j = 0; j < A; j++) out.set(d.subarray(j * A * 4, (j + 1) * A * 4), (A - 1 - j) * A * 4);
  const t = new T.DataTexture(out, A, A, T.RGBAFormat);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
})();
