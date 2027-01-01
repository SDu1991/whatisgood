/** План мира: рельеф, дороги, названия мест, столкновения. */
import { clamp, lerp, ns, ss } from '../core/math';

export const HALF = 260,
  LIM = 236,
  WY = -1;
const ROADS: [number, number[][]][] = [
  // [полуширина, точки]
  [
    2.6,
    [
      [0, 0],
      [0, -30],
      [0, -56],
    ],
  ],
  [
    2.6,
    [
      [0, 0],
      [40, 2],
      [80, 0],
      [110, 0],
      [150, -5],
    ],
  ],
  [
    2.4,
    [
      [0, 0],
      [4, 40],
      [-4, 75],
      [-10, 108],
      [0, 122],
    ],
  ],
  [
    2.2,
    [
      [0, 0],
      [-40, 4],
      [-80, -8],
      [-125, -20],
      [-166, -30],
    ],
  ],
  [
    1.6,
    [
      [-80, -8],
      [-100, 30],
      [-118, 60],
    ],
  ],
  [
    1.6,
    [
      [44, 2],
      [60, -22],
    ],
  ],
  [
    1.4,
    [
      [60, 2],
      [66, 14],
    ],
  ],
  [
    1.05,
    [
      [0, -54],
      [14, -55],
      [26, -90],
      [12, -122],
      [-19, -146],
      [9, -172],
      [0, -200],
      [0, -222],
    ],
  ],
  [
    1.3,
    [
      [3.6, 44],
      [14, 58],
      [20, 72],
      [27.5, 76],
    ],
  ],
  [
    5.2,
    [
      [150, -5],
      [170, -45],
      [186, -92],
      [190, -150],
    ],
  ],
];
export function roadD(x: number, z: number) {
  let m = 99;
  for (const [w, p] of ROADS)
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i],
        b = p[i + 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1),
        d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - w;
      if (d < m) m = d;
    }
  return m;
}
export const FLAT = [
  [0, 0, 34],
  [150, -5, 34],
  [-8, 106, 24],
  [62, 34, 34],
  [60, -22, 16],
  [-168, -34, 14],
  [190, -145, 20],
  [34, 76, 12],
];
/** Двор героя: [x0, z0, x1, z1]. */
export const YARD = [-19, 24.6, -6, 38.4];
/** Часовня на лугу. */
export const CHAPEL = [34, 76];
/** Где не растёт трава: грядки, стол, стройка. */
export const bare = (x: number, z: number) =>
  (x > -18.4 && x < -6.6 && z > 29.4 && z < 37.8) || Math.hypot(x - CHAPEL[0], z - CHAPEL[1]) < 6.2;
const riverX = (z: number) => 95 + Math.sin(z * 0.02) * 10,
  CH = [0, -72];
export const zoneOf = (x: number, z: number) =>
  z < -108 && Math.abs(x) < 90
    ? 'Гора'
    : Math.hypot(x, z + 72) < 38
      ? 'Храм Доброго Пастыря'
      : Math.hypot(x, z) < 42
        ? 'Липовка'
        : Math.hypot(x - 150, z + 5) < 44
          ? 'Заречье'
          : Math.hypot(x + 8, z - 108) < 30
            ? 'Рыбачье'
            : Math.hypot(x - CHAPEL[0], z - CHAPEL[1]) < 15
              ? 'Часовня на лугу'
              : Math.hypot(x - 5, z - 172) < 54
                ? 'Озеро'
                : x > 142 && z < -40
                  ? 'Широкая дорога'
                  : x < -58
                    ? 'Тёмный лес'
                    : x > 36 && x < 92
                      ? 'Поля'
                      : 'Луга';
function hRaw(x: number, z: number) {
  let k = 1;
  for (const f of FLAT) k *= ss(f[2], f[2] + 26, Math.hypot(x - f[0], z - f[1]));
  let h = 0.5 + (ns(x * 0.013 + 3, z * 0.013) * 9 + ns(x * 0.05, z * 0.05 + 9) * 2.2 - 2.6) * k;
  h = Math.max(h, 0.35);
  const m = ss(-98, -200, z) * ss(105, 60, Math.abs(x));
  h = lerp(h, 5, ss(46, 27, Math.hypot(x - CH[0], z - CH[1])));
  if (m > 0) {
    const p = Math.max(0, roadD(x, z));
    h += m * 40 * ss(-98, -200, z) + Math.min(1, p / 11) * m * (6 + ns(x * 0.07, z * 0.07) * 17);
  }
  if (z < -176 && Math.abs(x) < 30) h = lerp(h, 44, ss(-176, -191, z) * ss(16, 8, Math.abs(x)));
  h += ss(214, 258, Math.max(Math.abs(x), Math.abs(z))) * 16 * (1 - m);
  const rv = Math.abs(x - riverX(z)),
    dr = z > -112 ? ss(17, 5, rv) : ss(17, 5, rv) * ss(-150, -112, z);
  h = lerp(h, -3.4, dr);
  h = lerp(h, -5, ss(56, 38, Math.hypot(x - 5, z - 174)));
  return h;
}
export const N = 360,
  CL = 520 / 360,
  HG = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HG[j * (N + 1) + i] = hRaw(i * CL - HALF, j * CL - HALF);
/** Сцена историй стоит далеко за краем мира, у неё своя земля. */
export const STAGE_X = 2000;
let floor: ((x: number, z: number) => number) | null = null;
export const setFloor = (f: typeof floor) => (floor = f);
export function hAt(x: number, z: number) {
  if (x > 1000) return floor ? floor(x - STAGE_X, z) : 0;
  let u = clamp((x + HALF) / CL, 0, N - 0.001),
    v = clamp((z + HALF) / CL, 0, N - 0.001);
  const i = u | 0,
    j = v | 0;
  u -= i;
  v -= j;
  const a = j * (N + 1) + i,
    b = a + N + 1;
  return u + v < 1
    ? HG[a] + (HG[a + 1] - HG[a]) * u + (HG[b] - HG[a]) * v
    : HG[b + 1] + (HG[b] - HG[b + 1]) * (1 - u) + (HG[a + 1] - HG[b + 1]) * (1 - v);
}
// помосты: мост и причал
const DECK = [
  [95, 0, 17, 2.6, 0.75],
  [0, 132, 1.6, 13, 0.35],
];
export const deckAt = (x: number, z: number) => {
  for (const d of DECK) if (Math.abs(x - d[0]) < d[2] && Math.abs(z - d[1]) < d[3]) return d[4];
  return -99;
};
export const inNave = (x: number, z: number) => Math.abs(x) < 8.5 && z > -88.8 && z < -55.2;
export const gy = (x: number, z: number) => Math.max(hAt(x, z), deckAt(x, z), inNave(x, z) ? 5.14 : -99);

/* ---------- столкновения ---------- */
export interface Collider {
  x: number;
  z: number;
  r?: number;
  w: number;
  d: number;
  c: number;
  s: number;
  h: number;
  thin?: number;
  off?: boolean;
}
const GRID = new Map<number, Collider[]>(),
  gk = (x: number, z: number) => (Math.floor(x / 8) + 99) * 999 + Math.floor(z / 8) + 99;
function reg(c: Collider, r: number) {
  for (let i = Math.floor((c.x - r) / 8); i <= Math.floor((c.x + r) / 8); i++)
    for (let j = Math.floor((c.z - r) / 8); j <= Math.floor((c.z + r) / 8); j++) {
      const k = (i + 99) * 999 + j + 99;
      const l = GRID.get(k);
      if (l) l.push(c);
      else GRID.set(k, [c]);
    }
  return c;
}
export const circ = (x: number, z: number, r: number) => reg({ x, z, r, w: 0, d: 0, c: 1, s: 0, h: 0 }, r + 1),
  obb = (x: number, z: number, w: number, d: number, a = 0, h = 5) =>
    reg({ x, z, w: w / 2, d: d / 2, c: Math.cos(a), s: Math.sin(a), h }, Math.hypot(w, d) / 2 + 1);
/** Убрать стены прошлой сцены. */
export function clearStage() {
  for (const [k, l] of GRID) if (l[0].x > 1000) GRID.delete(k);
}
const loc = (c: Collider, x: number, z: number) => {
  const dx = x - c.x,
    dz = z - c.z;
  return [dx * c.c - dz * c.s, dx * c.s + dz * c.c];
};
export function push(p: { x: number; z: number }, r: number) {
  const L = GRID.get(gk(p.x, p.z));
  if (L)
    for (const c of L) {
      if (c.off) continue;
      if (c.r) {
        const dx = p.x - c.x,
          dz = p.z - c.z,
          d = Math.hypot(dx, dz),
          m = c.r + r;
        if (d < m && d > 1e-4) {
          p.x = c.x + (dx / d) * m;
          p.z = c.z + (dz / d) * m;
        }
      } else {
        let [u, v] = loc(c, p.x, p.z);
        const a = c.w + r - Math.abs(u),
          b = c.d + r - Math.abs(v);
        if (a > 0 && b > 0) {
          if (a < b) u += Math.sign(u || 1) * a;
          else v += Math.sign(v || 1) * b;
          p.x = c.x + u * c.c + v * c.s;
          p.z = c.z - u * c.s + v * c.c;
        }
      }
    }
}
export function solid(x: number, y: number, z: number) {
  const L = GRID.get(gk(x, z));
  if (L)
    for (const c of L)
      if (!c.r && !c.thin) {
        const [u, v] = loc(c, x, z);
        if (Math.abs(u) < c.w + 0.3 && Math.abs(v) < c.d + 0.3 && y < gy(c.x, c.z) + c.h) return true;
      }
  return false;
}

export const GROT = [-27, -64];
/** Пол храма. */
export const FY = 5.12;
export const inCh = (x: number, z: number) => Math.abs(x) < 8.4 && z > -88.4 && z < -55.6;
