/** План мира: рельеф, дороги, названия мест, столкновения. */
import { clamp, lerp, mul, ns, ss } from '../core/math';

export const HALF = 380,
  LIM = 352,
  WY = -1;
/** Праздник за широкими вратами: середина и радиус. */
export const FAIR = [196, -234, 62];
/** Дальние деревни на тропах к святым: [x, z, высота площадки]. */
export interface Hamlet {
  name: string;
  x: number;
  z: number;
  y: number;
}
export const HAMLETS: Hamlet[] = [
  { name: 'Ельники', x: -196, z: 90, y: 2.5 },
  { name: 'Каменка', x: -254, z: -79, y: 5 },
  { name: 'Медовка', x: -168, z: 303, y: 2.5 },
  { name: 'Вербы', x: 136, z: 212, y: 0.6 },
  { name: 'Холмовка', x: 226, z: 64, y: 3.5 },
];
/** Мельница: середина, высота оси крыльев и насколько она впереди башни. */
export const MILL = { x: 62, z: -28, hub: 10.3, out: 3.3 };
/** Каменный мост: середина, половина длины и ширины. */
export const BRIDGE = { x: 95, half: 17, w: 2.7 };
export const bridgeY = (x: number) => {
  const u = Math.min(1, Math.abs(x - BRIDGE.x) / BRIDGE.half);
  return 0.62 + 1.45 * Math.cos((u * Math.PI) / 2) ** 2;
};
/** Пшеничное поле за домом героя: [x0, z0, x1, z1]. */
export const FIELD = [-48.5, 42.5, -12, 86];
/** Широкая дорога: от площади Заречья через врата до праздника. */
const WIDE = [
  [158, -5],
  [180, -8],
  [197, -28],
  [201, -60],
  [192, -96],
  [190, -128],
  [190, -160],
  [194, -195],
];
const LINES: [number, number[][]][] = [
  // [полуширина, точки]
  [
    2.6,
    [
      [0, 0],
      [0, -30],
      [0, -52],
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
  [5.4, WIDE],
  // тропа к полю за домом
  [
    1.1,
    [
      [-12, 13],
      [-16.5, 14.5],
    ],
  ],
  // дальние тропы к образам святых
  [
    0.95,
    [
      [-118, 60],
      [-121, 74],
      [-120, 80],
    ],
  ],
  [
    0.95,
    [
      [-118, 60],
      [-170, 82],
      [-232, 98],
      [-312, 108],
    ],
  ],
  [
    0.95,
    [
      [-166, -30],
      [-226, -58],
      [-280, -100],
      [-314, -118],
    ],
  ],
  [
    0.95,
    [
      [-280, -100],
      [-242, -190],
      [-212, -256],
      [-188, -306],
    ],
  ],
  [
    0.95,
    [
      [-10, 108],
      [-58, 142],
      [-84, 212],
      [-94, 288],
    ],
  ],
  [
    0.95,
    [
      [-94, 288],
      [-170, 304],
      [-236, 300],
      [-300, 316],
    ],
  ],
  [
    0.95,
    [
      [27.5, 76],
      [50, 98],
      [69, 122],
    ],
  ],
  [
    0.95,
    [
      [150, -5],
      [152, 40],
      [146, 130],
      [132, 222],
      [122, 312],
    ],
  ],
  [
    0.95,
    [
      [132, 222],
      [200, 256],
      [254, 262],
      [312, 286],
    ],
  ],
  [
    0.95,
    [
      [152, 40],
      [222, 64],
      [306, 83],
    ],
  ],
  [
    0.95,
    [
      [252, -238],
      [306, -246],
    ],
  ],
  [
    0.95,
    [
      [188, -288],
      [164, -308],
      [138, -317],
    ],
  ],
];
/** Сгладить ломаную в плавную линию. */
const curve = (p: number[][]) => {
  if (p.length < 3) return p;
  const out: number[][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]],
      n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 7));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (q: number) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
};
/** Точки широкой дороги для фонарей и бордюра. */
export const WIDE_ROAD = curve(WIDE);
/** Отрезки дорог разложены по клеткам, чтобы быстро находить ближайший. */
const REACH = 26,
  CELL = 20,
  SEGS = new Map<number, number[][]>(),
  sk = (x: number, z: number) => Math.floor(x / CELL) * 999 + Math.floor(z / CELL);
for (const [w, p] of LINES) {
  const q = curve(p);
  for (let i = 0; i < q.length - 1; i++) {
    const s = [...q[i], ...q[i + 1], w],
      e = REACH + w;
    for (let a = Math.floor((Math.min(s[0], s[2]) - e) / CELL); a <= Math.floor((Math.max(s[0], s[2]) + e) / CELL); a++)
      for (
        let b = Math.floor((Math.min(s[1], s[3]) - e) / CELL);
        b <= Math.floor((Math.max(s[1], s[3]) + e) / CELL);
        b++
      ) {
        const k = a * 999 + b,
          l = SEGS.get(k);
        if (l) l.push(s);
        else SEGS.set(k, [s]);
      }
  }
}
/** Расстояние до края ближайшей дороги: на дороге меньше нуля, далеко от дорог 26. */
export function roadD(x: number, z: number) {
  let m = REACH;
  const l = SEGS.get(sk(x, z));
  if (l)
    for (const [ax, az, bx, bz, w] of l) {
      const dx = bx - ax,
        dz = bz - az,
        t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        d = Math.hypot(x - ax - dx * t, z - az - dz * t) - w;
      if (d < m) m = d;
    }
  return m;
}
export const FLAT = [
  [0, 0, 34],
  [150, -5, 34],
  [-8, 106, 24],
  [62, 34, 30],
  [60, -22, 16],
  [-168, -34, 14],
  [190, -142, 22],
  [FAIR[0], FAIR[1], 64],
  [34, 76, 12],
  [-30, 64, 27],
  ...HAMLETS.map((v) => [v.x, v.z, 31]),
];
/** Двор героя: [x0, z0, x1, z1]. */
export const YARD = [-19, 24.6, -6, 38.4];
/** Часовня на лугу. */
export const CHAPEL = [34, 76];
export const inField = (x: number, z: number, e = 0) =>
  x > FIELD[0] - e && x < FIELD[2] + e && z > FIELD[1] - e && z < FIELD[3] + e;
/** Где не растёт трава: грядки, стол, стройка, пшеница, площади. */
export const bare = (x: number, z: number) =>
  (x > -18.4 && x < -6.6 && z > 29.4 && z < 37.8) ||
  Math.hypot(x - CHAPEL[0], z - CHAPEL[1]) < 6.2 ||
  inField(x, z, 0.5) ||
  Math.hypot(x, z) < 13 ||
  Math.hypot(x - 150, z + 5) < 12 ||
  HAMLETS.some((v) => Math.hypot(x - v.x, z - v.z) < 7.5) ||
  (Math.abs(x) < 11.5 && z > -58 && z < -45) ||
  Math.hypot(x - FAIR[0], z - FAIR[1]) < 44;
const riverX = (z: number) => 95 + Math.sin(z * 0.02) * 10,
  CH = [0, -72];
/** Лес: 0 открытое место, 1 чаща. */
export const woods = (x: number, z: number) => {
  const west = ss(-50, -70, x + ns(x * 0.04, z * 0.04) * 18),
    r = Math.hypot(x, z),
    grove = ss(0.56, 0.66, ns(x * 0.013 + 7, z * 0.013 + 3)) * ss(150, 200, r);
  let w = Math.max(west, grove);
  if (Math.abs(x) < 130) w *= ss(-176, -130, z + ss(40, 110, Math.abs(x)) * -60);
  // вокруг дальних деревень лес расчищен под луг
  for (const v of HAMLETS) w *= ss(25, 40, Math.hypot(x - v.x, z - v.z));
  return w * ss(70, 92, Math.hypot(x - FAIR[0], z - FAIR[1]));
};
const near = (x: number, z: number, a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r;
export const zoneOf = (x: number, z: number) =>
  near(x, z, FAIR[0], FAIR[1], 70)
    ? 'Город Довольства'
    : z < -108 && Math.abs(x) < 90
      ? 'Гора'
      : near(x, z, 0, -72, 38)
        ? 'Храм Доброго Пастыря'
        : inField(x, z, 1)
          ? 'Пшеничное поле'
          : near(x, z, 0, 0, 42)
            ? 'Липовка'
            : near(x, z, 150, -5, 44)
              ? 'Заречье'
              : near(x, z, -8, 108, 30)
                ? 'Рыбачье'
                : HAMLETS.some((v) => near(x, z, v.x, v.z, 34))
                  ? HAMLETS.find((v) => near(x, z, v.x, v.z, 34))!.name
                  : near(x, z, CHAPEL[0], CHAPEL[1], 15)
                    ? 'Часовня на лугу'
                    : near(x, z, 5, 172, 54)
                      ? 'Озеро'
                      : x > 142 && x < 240 && z < -40 && z > -172
                        ? 'Широкая дорога'
                        : x < -215
                          ? 'Глухая чаща'
                          : x < -58
                            ? 'Тёмный лес'
                            : woods(x, z) > 0.5
                              ? 'Роща'
                              : x > 215
                                ? 'Восточные холмы'
                                : z > 215
                                  ? 'Южные луга'
                                  : x > 36 && x < 92
                                    ? 'Мельничный луг'
                                    : 'Луга';
/** Ямы и овраги: [x, z, радиус, глубина, вытянутость, поворот]. Пруды глубже воды. */
export const PITS: number[][] = [];
function hBase(x: number, z: number) {
  let k = 1;
  for (const f of FLAT) k *= ss(f[2], f[2] + 24, Math.hypot(x - f[0], z - f[1]));
  const off = ss(0.5, 15, roadD(x, z)),
    wild = ss(60, 190, Math.hypot(x, z)),
    // крупные холмы, средние бугры, мелкие кочки
    big = ns(x * 0.013 + 3, z * 0.013) * 9 + ns(x * 0.0075 + 21, z * 0.0075 + 5) * 13 * wild,
    mid = ns(x * 0.031 + 8, z * 0.031 + 2) * 4.2 * (0.35 + 0.65 * off),
    low = ns(x * 0.085, z * 0.085 + 9) * 1.5 * off + ns(x * 0.21 + 5, z * 0.21) * 0.45 * off,
    // уступы: крутой склон и ровная полка наверху
    step = ss(0.6, 0.69, ns(x * 0.021 + 40, z * 0.021 + 17)) * 4.6 * off * ss(45, 85, Math.hypot(x, z));
  let h = 0.5 + (big + mid + low + step - 4.4 - 3 * wild) * k;
  h = Math.max(h, 0.35 + 0.3 * low * k);
  for (const v of HAMLETS) {
    const d = Math.hypot(x - v.x, z - v.z);
    if (d < 58) h += v.y * ss(58, 27, d);
  }
  const m = ss(-98, -200, z) * ss(112, 62, Math.abs(x));
  h = lerp(h, 5, ss(46, 27, Math.hypot(x - CH[0], z - CH[1])));
  if (m > 0) {
    const p = Math.max(0, roadD(x, z));
    h += m * 40 * ss(-98, -200, z) + Math.min(1, p / 11) * m * (6 + ns(x * 0.07, z * 0.07) * 17);
    // за вратами встают вершины
    h += m * ss(-215, -300, z) * (20 + ns(x * 0.03, z * 0.03 + 4) * 46 + ns(x * 0.11, z * 0.11) * 9);
  }
  if (z < -176 && z > -230 && Math.abs(x) < 30) h = lerp(h, 44, ss(-176, -191, z) * ss(16, 8, Math.abs(x)));
  h += ss(HALF - 46, HALF - 3, Math.max(Math.abs(x), Math.abs(z))) * (18 + ns(x * 0.02, z * 0.02) * 16) * (1 - m);
  const rv = Math.abs(x - riverX(z)),
    dr = z > -112 ? ss(17, 5, rv) : ss(17, 5, rv) * ss(-150, -112, z);
  h = lerp(h, -3.4, dr);
  h = lerp(h, -5, ss(56, 38, Math.hypot(x - 5, z - 174)));
  return h;
}
{
  const R = mul(77);
  for (let i = 0; i < 1400 && PITS.length < 46; i++) {
    const x = R() * 660 - 330,
      z = R() * 660 - 330,
      r = 3.6 + R() * 5.5,
      h = hBase(x, z);
    if (
      h < 1.6 ||
      (z < -95 && Math.abs(x) < 125) ||
      roadD(x, z) < r + 4 ||
      FLAT.some((f) => Math.hypot(x - f[0], z - f[1]) < f[2] + r + 5) ||
      Math.hypot(x, z + 72) < 48 + r ||
      PITS.some((p) => Math.hypot(x - p[0], z - p[1]) < 34)
    )
      continue;
    PITS.push([x, z, r, Math.min(r * 0.42 + R(), h - 0.1), 1 + R() * 0.9, R() * 3.1]);
  }
  // три лесных и луговых пруда
  for (const [x, z, r] of [
    [-150, 118, 11],
    [250, 96, 13],
    [-62, 236, 12],
  ])
    PITS.push([x, z, r, -2.4, 1.3, 0.6]);
}
function hRaw(x: number, z: number) {
  let h = hBase(x, z);
  for (const [a, b, r, d, e, t] of PITS) {
    const dx = x - a,
      dz = z - b;
    if (Math.abs(dx) > 34 || Math.abs(dz) > 34) continue;
    const u = (dx * Math.cos(t) + dz * Math.sin(t)) / e,
      v = -dx * Math.sin(t) + dz * Math.cos(t),
      q = Math.hypot(u, v) / r;
    if (d < 0) h = lerp(h, d, ss(1.5, 0.55, q));
    // вал по краю, потом крутой спуск
    else h += 0.35 * ss(1.9, 1.15, q) - (d + 0.35) * ss(1.12, 0.35, q);
  }
  return h;
}
export const N = 540,
  CL = (HALF * 2) / N,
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
export const deckAt = (x: number, z: number) =>
  Math.abs(x - BRIDGE.x) < BRIDGE.half + 0.5 && Math.abs(z) < BRIDGE.w
    ? bridgeY(x)
    : Math.abs(x) < 1.6 && Math.abs(z - 132) < 13
      ? 0.35
      : -99;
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
export function push(p: { x: number; z: number; y?: number }, r: number) {
  const L = GRID.get(gk(p.x, p.z));
  if (L)
    for (const c of L) {
      // перила моста не мешают тому, кто плывёт под ним
      if (c.off || (c.thin && (p.y ?? 0) < -1)) continue;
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
/** Кладбище под церковным холмом, в стороне от тропы: середина и половины сторон. Калитка смотрит на храм. */
export const GRAVES = { x: 48, z: -76, w: 8, d: 6.5, gate: 1.5 };
/** Пол храма. */
export const FY = 5.12;
export const inCh = (x: number, z: number) => Math.abs(x) < 8.4 && z > -88.4 && z < -55.6;

/** За вершиной горы пути нет: дальше можно только через узкие врата. */
export const beyond = (x: number, z: number) => z < -196.4 && Math.abs(x) < 118;
