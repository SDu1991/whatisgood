/** Звери и птицы: тело по сечениям, шерсть, грива, перья. Метры. */
import * as T from 'three';
import { lerp, mul, PI, RJ, sg, ss } from '../core/math';
import { C, type Col } from '../core/paint';
import { curve, G2, K, Mesher, noise, type P3 } from './human/sheet';
import { humanM } from './human/skin';
import type { Model, Paws, Wings } from './creatures';

type Paint = (p: P3, up: number) => T.Color;
/** Тело вдоль линии: строки [z, y, полуширина, полувысота]; x общий или свой в пятом столбце. */
function limb(
  m: Mesher,
  rows: number[][],
  color: Paint,
  o: { n?: number; m?: number; kind?: number; x?: number; rough?: number; seed?: number } = {},
) {
  const L = [0];
  for (let i = 1; i < rows.length; i++)
    L.push(
      L[i - 1] +
        Math.hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1], (rows[i][4] ?? 0) - (rows[i - 1][4] ?? 0)),
    );
  const all = L[L.length - 1],
    f = curve(rows.map((r, i) => [L[i] / all, r[0], r[1], r[2], r[3], r[4] ?? 0]));
  const x0 = o.x ?? 0,
    rough = o.rough ?? 0,
    fat = Math.max(...rows.map((r) => r[2] + r[3]));
  const end = 0.04;
  const at = (u: number, v: number): P3 => {
    // края закруглены
    const t = v,
      cap = Math.min(
        1,
        Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - v / end) ** 2)),
        Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (1 - v) / end) ** 2)),
      );
    const e = 0.01,
      a = Math.max(0, t - e),
      b = Math.min(1, t + e),
      dz = f(b, 1) - f(a, 1),
      dy = f(b, 2) - f(a, 2),
      l = Math.hypot(dz, dy) || 1,
      q = u * 2 * PI,
      w = Math.max(0, f(t, 3)) * cap,
      h = Math.max(0, f(t, 4)) * cap,
      sx = Math.sin(q),
      cy = Math.cos(q),
      r =
        1 + (rough ? rough * (noise(q * 3.2 + (o.seed ?? 0), t * all * 16) + 0.7 * noise(q * 7, t * all * 34 + 5)) : 0);
    // нормаль к линии в плоскости yz
    return [x0 + f(t, 5) + sx * w * r, f(t, 2) + cy * h * r * (dz / l), f(t, 1) - cy * h * r * (dy / l)];
  };
  m.sheet({
    n: o.n ?? 26,
    m: o.m ?? 30,
    wrap: true,
    kind: o.kind ?? K.fur,
    weight: [0, 1],
    // у чешуи счёт идёт в чешуйках
    uv: o.kind === K.scale ? [Math.max(24, Math.round(fat * 46)), all * Math.max(11, 6 / fat)] : [fat * PI, all],
    at,
    color: (u, _, p) => color(p, Math.cos(u * 2 * PI)),
  });
}
/** Прядь: плоская лента от корня к кончику. */
function tuft(m: Mesher, pts: P3[], w: number, c: T.Color, out: P3 = [1, 0, 0]) {
  const n = pts.length - 1;
  m.sheet({
    n: 3,
    m: 4,
    kind: K.hair,
    weight: [0, 1],
    uv: [w * 2, 0.1],
    color: (_, v) => c.clone().multiplyScalar(lerp(0.8, 1.15, v)),
    at: (u, v) => {
      const k = v * n,
        i = Math.min(n - 1, Math.floor(k)),
        f = k - i,
        q = w * (1 - v ** 2 * 0.94) * (u * 2 - 1),
        h = Math.cos((u - 0.5) * PI) * w * 0.35;
      return [0, 1, 2].map((j) => lerp(pts[i][j], pts[i + 1][j], f) + out[j] * q + (j === 1 ? h : 0)) as P3;
    },
  });
}
const dark = C(0x1c1512),
  BONE = C(0xb9a88a);
const mixc = (a: T.Color, b: T.Color, k: number) => a.clone().lerp(b, Math.max(0, Math.min(1, k)));
const eyes = (m: Mesher, x: number, y: number, z: number, r: number, lid: T.Color, iris = 0x2a1a10) => {
  for (const s of sg) {
    m.ball([r * 0.8, r, r], [s * x, y, z], C(iris), [0, 1], K.gem, 14);
    m.sheet({
      n: 10,
      m: 4,
      kind: K.fur,
      weight: [0, 1],
      uv: [0.05, 0.02],
      flip: s > 0,
      color: (_, v) => mixc(lid, dark, v < 0.1 ? 0.75 : 0.15),
      at: (u, v) => {
        // веко полукругом сверху
        const a = lerp(-1.25, 1.25, u),
          e = lerp(0.42, 1.35, v),
          q = r * 1.13;
        return [
          s * (x + Math.cos(a) * Math.cos(e) * q * 0.85),
          y + Math.sin(e) * q,
          z + Math.sin(a) * Math.cos(e) * q * 1.1,
        ];
      },
    });
  }
};
/** Ухо листом: корень, направление, длина, ширина. */
const ear = (m: Mesher, s: number, p: P3, d: P3, len: number, w: number, c: T.Color, tip = 1.6) => {
  const D = new T.Vector3(s * d[0], d[1], d[2]).normalize(),
    X = new T.Vector3(s, 0.1, 0.25).addScaledVector(D, -D.dot(new T.Vector3(s, 0.1, 0.25))).normalize(),
    N = new T.Vector3().crossVectors(D, X);
  const inner = mixc(c, C(0xb78a7c), 0.6);
  for (const side of [0, 1])
    m.sheet({
      n: 8,
      m: 10,
      kind: side ? K.skin : K.fur,
      weight: [0, 1],
      uv: [w, len],
      flip: !!side,
      color: (_, v) => (side ? inner : mixc(c, dark, ss(0.7, 1, v) * 0.35)),
      at: (u, v) => {
        const e = (u * 2 - 1) * (side ? 0.84 : 1),
          q = w * Math.pow(Math.sin(PI * Math.pow(0.12 + v * 0.88, 1 / tip) * 0.999), 0.8) * e,
          cup = (e * e - 1) * w * 0.55 * (1 - v * 0.6) + (side ? 0.003 : 0);
        return [
          s * p[0] + D.x * v * len + X.x * q + N.x * cup * s,
          p[1] + D.y * v * len + X.y * q + N.y * cup * s,
          p[2] + D.z * v * len + X.z * q + N.z * cup * s,
        ];
      },
    });
};
const meshOf = (f: (m: Mesher) => void, x = 0, y = 0, z = 0) => {
  const m = new Mesher(1);
  f(m);
  const g = m.geo();
  g.deleteAttribute('skinIndex');
  g.deleteAttribute('skinWeight');
  const q = new T.Mesh(g, humanM);
  q.castShadow = q.receiveShadow = true;
  q.position.set(x, y, z);
  return q;
};
interface Quad {
  /** Высота бедра и плеча, толщина ноги, где стоят ноги по z и x. */
  leg: { h: number; t: number; front: number; hind: number; x: number; paw?: boolean; thigh?: number };
  /** Основание шеи. */
  neck: [number, number];
  coat: Paint;
  foot: T.Color;
  shank?: Paint;
  body: (m: Mesher) => void;
  head: (m: Mesher) => void;
}
function quad(o: Quad): Model<Paws> {
  const g = new T.Group();
  g.add(meshOf(o.body));
  const head = meshOf(o.head, 0, o.neck[0], o.neck[1]);
  g.add(head);
  const { h, t, x, paw } = o.leg,
    TH = o.leg.thigh ?? 1;
  const legs: T.Mesh[] = [];
  const shank = o.shank ?? o.coat;
  for (let i = 0; i < 4; i++) {
    const front = i < 2,
      s = i % 2 ? 1 : -1;
    const leg = meshOf(
      (m) => {
        const col: Paint = (p, up) => shank([p[0], p[1] + h, p[2] + (front ? o.leg.front : o.leg.hind)], up);
        const k = (r: number[][]) => r.map(([z, y, a, b]) => [z * h, y * h, a * t, b * t]);
        limb(
          m,
          front
            ? k([
                [-0.02, 0.1, 1.1 * TH, 2 * TH],
                [-0.02, -0.06, 1.5 * TH, 2.1 * TH],
                [0, -0.26, 1.15, 1.5],
                [0.012, -0.44, 1, 1.12],
                [0.018, -0.52, 1.02, 1.14],
                [0.006, -0.6, 0.76, 0.84],
                [0, -0.78, 0.68, 0.76],
                [0.0, -0.86, 0.84, 0.94],
                [0.022, -0.93, 0.74, 0.8],
                [0.03, -0.97, 0.8, 0.9],
              ])
            : k([
                [-0.02, 0.12, 1.5 * TH, 3 * TH],
                [0, -0.06, 1.9 * TH, 3.2 * TH],
                [0.03, -0.24, 1.45 * TH, 2.3 * TH],
                [-0.03, -0.38, 1.05, 1.5],
                [-0.1, -0.5, 0.92, 1.25],
                [-0.1, -0.58, 0.78, 0.98],
                [-0.075, -0.76, 0.7, 0.8],
                [-0.06, -0.86, 0.84, 0.96],
                [-0.035, -0.93, 0.74, 0.8],
                [-0.025, -0.97, 0.8, 0.9],
              ]),
          col,
          { n: 14, m: 26 },
        );
        const z = (front ? 0.045 : -0.01) * h;
        if (paw) {
          m.ball([t * 1.15, t * 0.62, t * 1.5], [0, -h + t * 0.58, z + t * 0.3], o.foot, [0, 1], K.fur, 14);
          for (const q of [-1, 0, 1])
            m.ball(
              [t * 0.42, t * 0.42, t * 0.55],
              [q * t * 0.62, -h + t * 0.4, z + t * (1.5 - Math.abs(q) * 0.2)],
              o.foot,
              [0, 1],
              K.fur,
              8,
            );
        } else
          m.sheet({
            n: 16,
            m: 5,
            wrap: true,
            kind: K.leather,
            weight: [0, 1],
            uv: [0.15, 0.06],
            color: (u, v) => o.foot.clone().multiplyScalar(0.8 + 0.3 * v + (Math.abs(u) < 0.02 ? -0.3 : 0)),
            at: (u, v) => {
              const a = u * 2 * PI,
                r = lerp(1.12, 0.82, v) * (v > 0.99 ? 0.1 : 1);
              return [
                Math.sin(a) * t * r,
                lerp(-h, -h * 0.94 + t * 0.1, v),
                z + Math.cos(a) * t * r * 1.2 - v * t * 0.5,
              ];
            },
          });
      },
      s * x,
      h,
      front ? o.leg.front : o.leg.hind,
    );
    g.add(leg);
    legs.push(leg);
  }
  return Object.assign(g, { parts: { legs, head } });
}
const scaleRows = (r: number[][], kz: number, y0: number, ky: number, kw: number, kh: number) =>
  r.map(([z, y, a, b]) => [z * kz, y0 + y * ky, a * kw, b * kh]);
/** Корпус копытного: z от крупа к груди, y от середины бока. */
const HOOFED = [
  [-0.76, 0.05, 0.05, 0.06],
  [-0.71, 0.05, 0.16, 0.17],
  [-0.53, 0.04, 0.245, 0.25],
  [-0.26, 0, 0.27, 0.275],
  [0.04, -0.01, 0.275, 0.285],
  [0.3, 0.02, 0.24, 0.285],
  [0.5, 0.06, 0.19, 0.24],
  [0.62, 0.1, 0.11, 0.15],
  [0.66, 0.11, 0.03, 0.05],
];
const hue = (c: Col, k = 0.72) => {
  const q = C(c),
    h = { h: 0, s: 0, l: 0 };
  q.getHSL(h, T.SRGBColorSpace);
  return q.setHSL(h.h, h.s * (h.l > 0.85 ? 0.3 : 0.62), h.l * k, T.SRGBColorSpace);
};
const mane = (m: Mesher, rows: [number, number][], c: T.Color, len: number, n: number, seed = 3, stand = 1) => {
  const R = mul(seed);
  const f = curve(rows.map(([z, y], i) => [i / (rows.length - 1), z, y]));
  for (let i = 0; i < n; i++) {
    const t = (i + R()) / n,
      z = f(t, 1),
      y = f(t, 2),
      s = R() * 2 - 1,
      L = len * (0.75 + R() * 0.4) * (0.55 + 0.45 * Math.sin(t * PI));
    tuft(
      m,
      [
        [s * 0.012, y - 0.02, z],
        [s * 0.022, y + L * 0.6 * stand, z - L * 0.16],
        [s * 0.05 + s * (1 - stand) * 0.1, y + L * (stand * 1.5 - 0.5), z - L * 0.35],
      ],
      0.016,
      c.clone().multiplyScalar(0.75 + R() * 0.5),
      [0.5, 0, 0.86],
    );
  }
};
const tail = (m: Mesher, root: P3, len: number, c: T.Color, tuftC: T.Color, bush = 0) => {
  const [, y, z] = root;
  const rows = bush
    ? [
        [z + 0.04, y, 0.03, 0.03],
        [z - len * 0.3, y - len * 0.16, 0.05 * bush, 0.055 * bush],
        [z - len * 0.62, y - len * 0.5, 0.068 * bush, 0.075 * bush],
        [z - len * 0.78, y - len * 0.84, 0.05 * bush, 0.055 * bush],
        [z - len * 0.8, y - len, 0.01, 0.012],
      ]
    : [
        [z + 0.05, y, 0.03, 0.035],
        [z - len * 0.14, y - len * 0.1, 0.026, 0.028],
        [z - len * 0.2, y - len * 0.5, 0.018, 0.018],
        [z - len * 0.18, y - len * 0.75, 0.013, 0.013],
      ];
  limb(m, rows, (p) => mixc(c, tuftC, ss(y - len * 0.5, y - len * 0.9, p[1])), { n: 12, m: 16, rough: bush ? 0.1 : 0 });
  const R = mul(9);
  if (!bush)
    for (let i = 0; i < 22; i++) {
      const a = R() * 7,
        q = 0.012,
        X = Math.sin(a),
        Z = Math.cos(a);
      tuft(
        m,
        [
          [X * q, y - len * 0.62, z - len * 0.19 + Z * q],
          [X * q * 2.4, y - len * 0.85, z - len * 0.19 + Z * q * 2],
          [X * q * 1.2, y - len * (1.05 + R() * 0.12), z - len * 0.17 + Z * q],
        ],
        0.014,
        tuftC.clone().multiplyScalar(0.8 + R() * 0.4),
        [Z, 0, -X],
      );
    }
  else
    for (let i = 0; i < 40; i++) {
      const t = R() * 0.85,
        a = R() * 7,
        f = curve(rows.map((r, j) => [j / 4, ...r])),
        r = f(t, 3) * 0.95,
        X = Math.sin(a) * r,
        Y = Math.cos(a) * r;
      tuft(
        m,
        [
          [X, f(t, 2) + Y, f(t, 1)],
          [X * 1.25, f(t, 2) + Y * 1.2 - 0.03, f(t, 1) - 0.035],
          [X * 1.3, f(t, 2) + Y * 1.1 - 0.075, f(t, 1) - 0.05],
        ],
        0.014,
        c.clone().multiplyScalar(0.8 + R() * 0.4),
        [Y > 0 ? 1 : -1, 0, 0],
      );
    }
};
/** Мохнатость: короткие пряди назад по телу. */
const shag = (m: Mesher, rows: number[][], c: Paint, n: number, len: number, seed: number, under = 0.3) => {
  const R = mul(seed),
    f = curve(rows.map((r, i) => [i / (rows.length - 1), ...r]));
  for (let i = 0; i < n; i++) {
    const t = 0.1 + R() * 0.86,
      a = (R() * 2 - 1) * PI * (1 - under * 0.4),
      w = f(t, 3) * 0.985,
      h = f(t, 4) * 0.985,
      X = Math.sin(a) * w,
      Y = f(t, 2) + Math.cos(a) * h,
      Z = f(t, 1),
      nx = Math.sin(a),
      ny = Math.cos(a),
      L = len * (0.6 + R() * 0.7);
    const col = c([X, Y, Z], ny).multiplyScalar(0.82 + R() * 0.4);
    tuft(
      m,
      [
        [X, Y, Z + L * 0.3],
        [X + nx * 0.014, Y + ny * 0.014 - L * 0.12, Z - L * 0.4],
        [X + nx * 0.02, Y + ny * 0.01 - L * 0.4, Z - L],
      ],
      0.011,
      col,
      [ny, -nx, 0],
    );
  }
};
const horn = (m: Mesher, rows: number[][], r0: number, r1: number) => {
  for (const s of sg)
    m.tube(
      rows.map(([x, y, z]) => [s * x, y, z] as P3),
      r0,
      r1,
      BONE,
      [0, 1],
      K.leather,
      10,
      22,
    );
};

function donkey() {
  const c = C(0x6f655f),
    pale = C(0xb8ab9b),
    black = C(0x2b2624);
  const coat: Paint = (p, up) =>
    mixc(mixc(c, pale, ss(-0.25, -0.85, up) * 0.85), black, 0.6 * G2(p[0] / 0.022, 0) * ss(0.5, 0.9, up));
  const body = scaleRows(HOOFED, 1, 1.05, 1, 1, 1);
  const g = quad({
    leg: { h: 1.02, t: 0.047, front: 0.42, hind: -0.53, x: 0.135 },
    neck: [1.16, 0.5],
    coat,
    foot: C(0x2e2824),
    shank: (p) =>
      mixc(
        mixc(c, black, 0.35 * ss(0.2, 0.6, Math.sin(p[1] * 75)) * ss(0.3, 0.45, p[1]) * ss(0.85, 0.7, p[1])),
        pale,
        ss(0.32, 0.18, p[1]) * 0.4,
      ),
    body: (m) => {
      limb(m, body, coat, { n: 34, m: 40 });
      tail(m, [0, 1.16, -0.72], 0.72, c, black);
      // попона и седло
      const red = C(0x8f2f36),
        blue = C(0x3d5588);
      m.sheet({
        n: 30,
        m: 14,
        kind: K.cloth,
        weight: [0, 1],
        uv: [1.2, 0.9],
        color: (u, v) =>
          (v < 0.05 || v > 0.95 || u < 0.03 || u > 0.97 ? C(0xb08a48) : blue)
            .clone()
            .multiplyScalar(0.85 + 0.15 * noise(u * 14, v * 9)),
        at: (u, v) => {
          const a = lerp(-1.95, 1.95, u),
            z = lerp(-0.42, 0.3, v);
          return [
            Math.sin(a) * 0.29,
            1.045 + Math.cos(a) * 0.3 - (Math.abs(a) > 1.5 ? (Math.abs(a) - 1.5) * 0.12 : 0),
            z + 0.01 * Math.sin(a * 5),
          ];
        },
      });
      m.sheet({
        n: 24,
        m: 16,
        kind: K.leather,
        weight: [0, 1],
        uv: [0.7, 0.5],
        color: (u, v) => red.clone().multiplyScalar(0.8 + 0.2 * noise(u * 9, v * 9)),
        at: (u, v) => {
          const a = lerp(-1.15, 1.15, u),
            z = lerp(-0.27, 0.19, v),
            e = (v - 0.45) * 2;
          return [
            Math.sin(a) * 0.315,
            1.05 + Math.cos(a) * 0.318 + 0.055 * e * e * Math.cos(a) * ss(0, 0.05, Math.min(v, 1 - v)),
            z,
          ];
        },
      });
      m.sheet({
        n: 40,
        m: 3,
        wrap: true,
        kind: K.leather,
        weight: [0, 1],
        uv: [1.6, 0.05],
        color: C(0x3a2618),
        at: (u, v) => [Math.sin(u * 2 * PI) * 0.296, 1.04 + Math.cos(u * 2 * PI) * 0.306, 0.02 + v * 0.045],
      });
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.18, -0.12, 0.17, 0.2],
          [-0.02, 0, 0.14, 0.21],
          [0.14, 0.18, 0.1, 0.165],
          [0.26, 0.36, 0.078, 0.125],
          [0.33, 0.46, 0.05, 0.08],
        ],
        (p, up) => mixc(mixc(c, pale, ss(-0.4, -0.9, up) * 0.6), black, ss(0.8, 0.97, up) * 0.5),
        { n: 26, m: 24 },
      );
      const face: Paint = (p) => {
        const d = (p[2] - 0.3) * 0.8 - (p[1] - 0.45) * 0.6;
        return mixc(mixc(c, pale, ss(0.3, 0.4, d)), black, ss(0.5, 0.56, d) * 0.35 * ss(-0.2, 0.2, p[1]));
      };
      limb(
        m,
        [
          [0.2, 0.44, 0.05, 0.07],
          [0.27, 0.45, 0.083, 0.115],
          [0.38, 0.37, 0.085, 0.122],
          [0.5, 0.26, 0.064, 0.09],
          [0.62, 0.15, 0.053, 0.066],
          [0.69, 0.085, 0.055, 0.06],
          [0.735, 0.045, 0.036, 0.036],
        ],
        face,
        { n: 26, m: 34 },
      );
      for (const s of sg) m.ball([0.008, 0.014, 0.012], [s * 0.042, 0.118, 0.722], dark, [0, 1], K.fur, 10);
      m.tube(
        [
          [-0.045, 0.035, 0.668],
          [0, 0.028, 0.705],
          [0.045, 0.035, 0.668],
        ],
        0.0035,
        0.0035,
        dark,
        [0, 1],
        K.skin,
        5,
        10,
      );
      eyes(m, 0.074, 0.432, 0.392, 0.021, c);
      for (const s of sg) ear(m, s, [0.045, 0.53, 0.245], [0.3, 1, -0.12], 0.3, 0.042, c, 1.3);
      mane(
        m,
        [
          [-0.1, 0.15],
          [0.03, 0.32],
          [0.15, 0.49],
          [0.27, 0.565],
        ],
        black,
        0.085,
        60,
      );
      const strap = C(0x4a2c1c);
      for (const [z, y, w, h] of [
        [0.52, 0.245, 0.064, 0.09],
        [0.325, 0.41, 0.089, 0.124],
      ])
        m.sheet({
          n: 26,
          m: 2,
          wrap: true,
          kind: K.leather,
          weight: [0, 1],
          uv: [0.5, 0.03],
          color: strap,
          at: (u, v) => [
            Math.sin(u * 2 * PI) * (w + 0.006),
            y + Math.cos(u * 2 * PI) * (h + 0.006) * 0.73 + v * 0.012,
            z + Math.cos(u * 2 * PI) * (h + 0.006) * 0.67 - v * 0.015,
          ],
        });
    },
  });
  return g;
}
function ox(col: Col = 0xd9a878) {
  const c = hue(col, 0.62),
    pale = mixc(c, C(0xd8c8ac), 0.6),
    body = scaleRows(HOOFED, 1.18, 1.0, 1.1, 1.3, 1.24);
  const coat: Paint = (p, up) => mixc(mixc(c, pale, ss(-0.3, -0.9, up) * 0.7), dark, ss(0.2, 0.75, p[2]) * 0.3);
  return quad({
    leg: { h: 0.92, t: 0.062, front: 0.52, hind: -0.62, x: 0.185, thigh: 1.15 },
    neck: [1.08, 0.62],
    coat,
    foot: C(0x2a221e),
    body: (m) => {
      limb(m, body, coat, { n: 34, m: 40 });
      tail(m, [0, 1.16, -0.87], 0.85, c, dark);
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.25, -0.06, 0.24, 0.3],
          [0, 0.02, 0.19, 0.28],
          [0.2, 0.1, 0.14, 0.21],
          [0.34, 0.14, 0.1, 0.13],
        ],
        (p, up) => mixc(c, dark, 0.3 * ss(0.2, -0.9, up)),
        { n: 26, m: 20 },
      );
      limb(
        m,
        [
          [0.24, 0.24, 0.07, 0.07],
          [0.32, 0.22, 0.125, 0.135],
          [0.44, 0.13, 0.118, 0.14],
          [0.58, 0.01, 0.086, 0.105],
          [0.69, -0.085, 0.082, 0.082],
          [0.755, -0.135, 0.06, 0.055],
        ],
        (p) => mixc(c, pale, ss(0.1, -0.06, p[1]) * 0.8),
        { n: 26, m: 30 },
      );
      m.ball([0.062, 0.042, 0.04], [0, -0.085, 0.755], C(0x3a2c28), [0, 1], K.skin, 14);
      for (const s of sg) m.ball([0.013, 0.013, 0.01], [s * 0.034, -0.075, 0.788], dark, [0, 1], K.skin, 8);
      eyes(m, 0.107, 0.185, 0.46, 0.024, c);
      for (const s of sg) ear(m, s, [0.115, 0.25, 0.3], [1, -0.05, -0.2], 0.19, 0.05, c);
      horn(
        m,
        [
          [0.085, 0.315, 0.3],
          [0.2, 0.34, 0.3],
          [0.29, 0.42, 0.33],
          [0.3, 0.55, 0.37],
        ],
        0.034,
        0.006,
      );
      mane(
        m,
        [
          [0.26, 0.33],
          [0.33, 0.33],
          [0.38, 0.3],
        ],
        mixc(c, dark, 0.3),
        0.07,
        26,
        5,
        0.5,
      );
    },
  });
}
function goat() {
  const c = C(0xbfae94),
    brown = C(0x6b5038),
    body = scaleRows(HOOFED, 0.72, 0.68, 0.62, 0.66, 0.72);
  const coat: Paint = (p, up) => mixc(c, brown, ss(0.1, 0.75, noise(p[2] * 4 + 3, p[1] * 5 + 1) * 0.6 + up * 0.5));
  return quad({
    leg: { h: 0.63, t: 0.031, front: 0.3, hind: -0.38, x: 0.095 },
    neck: [0.76, 0.36],
    coat,
    foot: C(0x2e2620),
    shank: (p) => mixc(c, brown, ss(0.3, 0.1, p[1]) * 0.8),
    body: (m) => {
      limb(m, body, coat, { n: 30, m: 32, rough: 0.02 });
      shag(m, body, coat, 260, 0.085, 21);
      tuft(
        m,
        [
          [0, 0.82, -0.5],
          [0, 0.9, -0.55],
          [0, 0.95, -0.54],
        ],
        0.035,
        c,
      );
      tuft(
        m,
        [
          [0, 0.82, -0.5],
          [0, 0.88, -0.58],
          [0, 0.9, -0.6],
        ],
        0.03,
        brown,
      );
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.13, -0.08, 0.11, 0.14],
          [0, 0.02, 0.085, 0.125],
          [0.09, 0.15, 0.062, 0.09],
          [0.14, 0.24, 0.04, 0.05],
        ],
        coat,
        { n: 22, m: 18, rough: 0.03 },
      );
      limb(
        m,
        [
          [0.08, 0.27, 0.03, 0.035],
          [0.125, 0.27, 0.054, 0.064],
          [0.19, 0.225, 0.054, 0.066],
          [0.27, 0.165, 0.037, 0.046],
          [0.325, 0.12, 0.031, 0.036],
          [0.35, 0.1, 0.02, 0.02],
        ],
        (p) => mixc(brown, c, ss(0.02, 0.012, Math.abs(p[0])) * 0.8 + ss(0.28, 0.33, p[2]) * 0.6),
        { n: 22, m: 26 },
      );
      m.ball([0.018, 0.012, 0.012], [0, 0.13, 0.348], dark, [0, 1], K.skin, 10);
      eyes(m, 0.049, 0.262, 0.2, 0.0125, brown, 0x9a7a30);
      for (const s of sg) ear(m, s, [0.048, 0.29, 0.1], [1, 0.12, -0.25], 0.13, 0.028, brown);
      horn(
        m,
        [
          [0.024, 0.33, 0.12],
          [0.032, 0.42, 0.08],
          [0.05, 0.47, -0.01],
          [0.075, 0.45, -0.1],
        ],
        0.016,
        0.004,
      );
      const R = mul(4);
      for (let i = 0; i < 26; i++) {
        const x = (R() - 0.5) * 0.04;
        tuft(
          m,
          [
            [x, 0.115, 0.27 + R() * 0.03],
            [x * 1.2, 0.05, 0.285],
            [x * 0.5, -0.02 - R() * 0.04, 0.275],
          ],
          0.008,
          c.clone().multiplyScalar(0.8 + R() * 0.4),
        );
      }
    },
  });
}
function sheep() {
  const wool = C(0xcfc5b0),
    c = C(0x3c322c);
  const body = [
    [-0.55, 0.6, 0.06, 0.07],
    [-0.5, 0.6, 0.2, 0.21],
    [-0.3, 0.6, 0.27, 0.26],
    [0, 0.59, 0.285, 0.275],
    [0.25, 0.61, 0.255, 0.25],
    [0.42, 0.66, 0.18, 0.19],
    [0.5, 0.69, 0.07, 0.08],
  ];
  const coat: Paint = (p, up) =>
    wool
      .clone()
      .multiplyScalar(
        0.78 + 0.16 * up + 0.2 * noise(p[0] * 34 + p[2] * 20, p[1] * 34) + 0.12 * noise(p[2] * 12, p[1] * 9 + p[0] * 8),
      );
  return quad({
    leg: { h: 0.46, t: 0.033, front: 0.26, hind: -0.32, x: 0.12, thigh: 0.9 },
    neck: [0.68, 0.38],
    coat,
    foot: C(0x1e1814),
    shank: () => c.clone(),
    body: (m) => {
      limb(m, body, coat, { n: 72, m: 64, kind: K.wool, rough: 0.075 });
      limb(
        m,
        [
          [-0.5, 0.66, 0.05, 0.05],
          [-0.57, 0.58, 0.055, 0.05],
          [-0.58, 0.46, 0.03, 0.03],
        ],
        coat,
        { n: 14, m: 12, kind: K.wool, rough: 0.12 },
      );
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.12, -0.04, 0.15, 0.17],
          [0, 0.03, 0.13, 0.15],
          [0.08, 0.1, 0.1, 0.115],
          [0.13, 0.16, 0.075, 0.07],
          [0.155, 0.19, 0.03, 0.03],
        ],
        coat,
        { n: 40, m: 30, kind: K.wool, rough: 0.085, seed: 4 },
      );
      limb(
        m,
        [
          [0.06, 0.2, 0.03, 0.035],
          [0.12, 0.18, 0.058, 0.07],
          [0.19, 0.125, 0.056, 0.068],
          [0.265, 0.06, 0.041, 0.047],
          [0.315, 0.02, 0.034, 0.035],
          [0.335, 0, 0.02, 0.018],
        ],
        () => c.clone(),
        { n: 22, m: 26 },
      );
      limb(
        m,
        [
          [0.04, 0.24, 0.045, 0.03],
          [0.1, 0.255, 0.065, 0.045],
          [0.155, 0.225, 0.04, 0.03],
        ],
        coat,
        { n: 24, m: 14, kind: K.wool, rough: 0.12 },
      );
      eyes(m, 0.052, 0.158, 0.2, 0.0135, c, 0x6a5020);
      for (const s of sg) ear(m, s, [0.055, 0.185, 0.1], [1, -0.18, -0.15], 0.12, 0.03, c);
    },
  });
}
/** Волчье или собачье сложение. */
function canine(o: {
  k: number;
  coat: Paint;
  c: T.Color;
  pale: T.Color;
  iris: number;
  flop?: boolean;
  shag: number;
  tail: number;
  collar?: boolean;
}) {
  const k = o.k;
  const S = (r: number[][]) => r.map((q) => q.map((v) => v * k));
  const body = S([
    [-0.56, 0.68, 0.04, 0.05],
    [-0.5, 0.67, 0.115, 0.125],
    [-0.34, 0.655, 0.14, 0.15],
    [-0.1, 0.635, 0.135, 0.15],
    [0.14, 0.62, 0.155, 0.19],
    [0.32, 0.64, 0.145, 0.195],
    [0.45, 0.68, 0.09, 0.13],
    [0.5, 0.69, 0.03, 0.05],
  ]);
  return quad({
    leg: { h: 0.62 * k, t: 0.036 * k, front: 0.3 * k, hind: -0.4 * k, x: 0.095 * k, paw: true },
    neck: [0.66 * k, 0.38 * k],
    coat: o.coat,
    foot: o.pale,
    shank: (p) => mixc(o.coat(p, 0), o.pale, ss(0.45 * k, 0.15 * k, p[1])),
    body: (m) => {
      limb(m, body, o.coat, { n: 30, m: 34, rough: 0.02 });
      shag(m, body, o.coat, 330, o.shag, 7, 0.1);
      tail(m, [0, 0.73 * k, -0.54 * k], o.tail * k, o.c, mixc(o.c, dark, 0.35), 0.9 * k);
    },
    head: (m) => {
      const neck = S([
        [-0.16, -0.06, 0.13, 0.16],
        [0, 0.02, 0.115, 0.15],
        [0.1, 0.13, 0.09, 0.115],
        [0.16, 0.2, 0.05, 0.06],
      ]);
      const neckC: Paint = (p, up) => mixc(o.coat([p[0], p[1] + 0.6 * k, p[2]], up), o.pale, ss(0, -0.7, up) * 0.8);
      limb(m, neck, neckC, { n: 26, m: 18, rough: 0.03 });
      shag(m, neck, neckC, 130, o.shag * 1.1, 13, 0);
      limb(
        m,
        S([
          [0.075, 0.24, 0.045, 0.05],
          [0.12, 0.25, 0.085, 0.078],
          [0.19, 0.235, 0.083, 0.08],
          [0.255, 0.195, 0.05, 0.053],
          [0.33, 0.17, 0.037, 0.04],
          [0.39, 0.157, 0.031, 0.032],
          [0.41, 0.15, 0.015, 0.016],
        ]),
        (p, up) =>
          mixc(
            mixc(o.c, o.pale, Math.max(ss(0.25, -0.4, up), ss(0.055 * k, 0.08 * k, Math.abs(p[0])) * 0.55)),
            dark,
            0.25 * G2(p[0] / (0.02 * k), 0) * ss(0.4, 0.9, up),
          ),
        { n: 28, m: 34 },
      );
      m.ball([0.02 * k, 0.016 * k, 0.014 * k], [0, 0.178 * k, 0.408 * k], dark, [0, 1], K.leather, 12);
      for (const s of sg)
        m.tube(
          S([
            [s * 0.006, 0.142, 0.402],
            [s * 0.03, 0.138, 0.355],
            [s * 0.043, 0.148, 0.28],
          ]) as P3[],
          0.0028 * k,
          0.0028 * k,
          dark,
          [0, 1],
          K.skin,
          5,
          10,
        );
      eyes(m, 0.046 * k, 0.247 * k, 0.243 * k, 0.0135 * k, mixc(o.c, dark, 0.45), o.iris);
      for (const s of sg)
        if (o.flop)
          ear(m, s, [0.07 * k, 0.3 * k, 0.115 * k], [0.75, -0.75, 0.1], 0.15 * k, 0.042 * k, mixc(o.c, dark, 0.35));
        else ear(m, s, [0.05 * k, 0.295 * k, 0.12 * k], [0.25, 1, 0.05], 0.12 * k, 0.038 * k, mixc(o.c, dark, 0.25), 1);
      if (o.collar) {
        m.sheet({
          n: 26,
          m: 3,
          wrap: true,
          kind: K.leather,
          weight: [0, 1],
          uv: [0.5, 0.03],
          color: C(0x8f2f30),
          at: (u, v) => [
            Math.sin(u * 2 * PI) * 0.108 * k,
            (0.085 + v * 0.02 + Math.cos(u * 2 * PI) * 0.085) * k,
            (0.085 + v * 0.018 - Math.cos(u * 2 * PI) * 0.1) * k,
          ],
        });
        m.ball(0.014 * k, [0, -0.01 * k, 0.2 * k], C(0xb98a34), [0, 1], K.metal, 10);
      }
    },
  });
}
function pig() {
  const c = C(0xc98f80),
    pale = C(0xd8a898);
  const coat: Paint = (p, up) =>
    mixc(c, C(0x6a4a3c), ss(-0.2, -0.95, up) * 0.35 + 0.2 * ss(0.1, 0.7, noise(p[2] * 6, p[1] * 7)));
  return quad({
    leg: { h: 0.4, t: 0.038, front: 0.34, hind: -0.38, x: 0.13, thigh: 1.15 },
    neck: [0.52, 0.42],
    coat,
    foot: C(0x4a3830),
    body: (m) => {
      limb(
        m,
        [
          [-0.6, 0.55, 0.05, 0.06],
          [-0.55, 0.54, 0.18, 0.18],
          [-0.32, 0.52, 0.235, 0.25],
          [0, 0.5, 0.25, 0.27],
          [0.3, 0.52, 0.225, 0.25],
          [0.48, 0.54, 0.16, 0.18],
          [0.54, 0.54, 0.05, 0.06],
        ],
        coat,
        { n: 32, m: 34, kind: K.skin },
      );
      const t: P3[] = [];
      for (let i = 0; i <= 14; i++)
        t.push([Math.sin(i * 0.7) * 0.028, 0.6 + Math.cos(i * 0.7) * 0.028 - i * 0.003, -0.58 - i * 0.008]);
      m.tube(t, 0.011, 0.006, c, [0, 1], K.skin, 7, 40);
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.1, 0.02, 0.19, 0.22],
          [0.06, 0.02, 0.165, 0.185],
          [0.18, -0.02, 0.125, 0.14],
          [0.27, -0.07, 0.075, 0.085],
          [0.35, -0.105, 0.058, 0.06],
          [0.37, -0.112, 0.055, 0.056],
        ],
        coat,
        { n: 28, m: 30, kind: K.skin },
      );
      m.ball([0.06, 0.05, 0.016], [0, -0.112, 0.368], pale, [0, 1], K.skin, 16);
      for (const s of sg) m.ball([0.011, 0.016, 0.006], [s * 0.021, -0.11, 0.383], C(0x4a2420), [0, 1], K.skin, 8);
      eyes(m, 0.105, 0.045, 0.2, 0.0135, c, 0x3a3428);
      for (const s of sg) ear(m, s, [0.1, 0.14, 0.1], [0.45, 0.5, 0.75], 0.16, 0.062, c);
    },
  });
}
function hare() {
  const c = C(0x8a6e50),
    pale = C(0xcfc0a8);
  const coat: Paint = (p, up) =>
    mixc(c, pale, ss(-0.2, -0.8, up)).multiplyScalar(0.9 + 0.2 * noise(p[2] * 60, p[1] * 60));
  const body = [
    [-0.2, 0.15, 0.02, 0.03],
    [-0.17, 0.155, 0.075, 0.09],
    [-0.06, 0.165, 0.09, 0.1],
    [0.06, 0.16, 0.07, 0.08],
    [0.14, 0.18, 0.045, 0.05],
    [0.17, 0.19, 0.015, 0.02],
  ];
  return quad({
    leg: { h: 0.16, t: 0.017, front: 0.09, hind: -0.11, x: 0.045, paw: true, thigh: 1.5 },
    neck: [0.19, 0.12],
    coat,
    foot: pale,
    body: (m) => {
      limb(m, body, coat, { n: 24, m: 24 });
      shag(m, body, coat, 120, 0.035, 5);
      m.ball(0.032, [0, 0.19, -0.2], C(0xe8e0d0), [0, 1], K.wool, 12);
    },
    head: (m) => {
      limb(
        m,
        [
          [-0.04, -0.01, 0.045, 0.05],
          [0.02, 0.05, 0.043, 0.052],
          [0.06, 0.06, 0.044, 0.048],
          [0.11, 0.045, 0.029, 0.033],
          [0.135, 0.035, 0.012, 0.014],
        ],
        coat,
        { n: 20, m: 22 },
      );
      m.ball([0.008, 0.006, 0.005], [0, 0.046, 0.135], C(0x6a4038), [0, 1], K.skin, 8);
      eyes(m, 0.038, 0.072, 0.072, 0.0115, c);
      for (const s of sg) ear(m, s, [0.018, 0.1, 0.035], [0.18, 1, -0.3], 0.16, 0.022, c, 1.3);
    },
  });
}
/** Перо: лист с серединной жилкой. */
const feather = (m: Mesher, p: P3, d: P3, side: P3, L: number, w: number, c: T.Color, bend = 0.1) =>
  m.sheet({
    n: 4,
    m: 6,
    kind: K.cloth,
    weight: [0, 1],
    uv: [w, L],
    color: (u, v) => c.clone().multiplyScalar((Math.abs(u - 0.5) < 0.1 ? 0.75 : 1) * lerp(0.82, 1.1, v)),
    at: (u, v) => {
      const e = u * 2 - 1,
        q = w * 0.5 * e * Math.pow(Math.sin(PI * Math.min(0.97, 0.12 + v * 0.88)), 0.5),
        l = v * L;
      return [
        p[0] + d[0] * l + side[0] * q,
        p[1] + d[1] * l + side[1] * q - bend * L * v * v - Math.abs(e) * w * 0.12,
        p[2] + d[2] * l + side[2] * q,
      ];
    },
  });
/** Птичье оперение: чешуйки перьев назад по телу. */
const plumage = (m: Mesher, rows: number[][], c: Paint, n: number, L: number, seed: number) => {
  const R = mul(seed),
    f = curve(rows.map((r, i) => [i / (rows.length - 1), ...r]));
  for (let i = 0; i < n; i++) {
    const t = 0.12 + 0.8 * ((i + R()) / n),
      a = (R() * 2 - 1) * PI,
      X = Math.sin(a),
      Y = Math.cos(a);
    const p: P3 = [X * f(t, 3), f(t, 2) + Y * f(t, 4), f(t, 1)];
    feather(
      m,
      p,
      [X * 0.14, Y * 0.14, -0.98],
      [Y, -X, 0],
      L * (0.8 + R() * 0.4),
      L * 0.62,
      c(p, Y).multiplyScalar(0.85 + R() * 0.3),
      0,
    );
  }
};
function hen() {
  const g = new T.Group();
  const c = C(RJ() < 0.35 ? 0x8a4a28 : 0xd6cdbb),
    tip = mixc(c, dark, 0.45),
    red = C(0xa82420),
    leg = C(0xb98a3c);
  const body = [
    [-0.2, 0.34, 0.03, 0.04],
    [-0.14, 0.31, 0.085, 0.09],
    [-0.02, 0.27, 0.115, 0.115],
    [0.09, 0.28, 0.1, 0.105],
    [0.15, 0.36, 0.062, 0.07],
    [0.17, 0.44, 0.042, 0.045],
    [0.185, 0.49, 0.036, 0.038],
    [0.21, 0.51, 0.02, 0.02],
  ];
  const coat: Paint = () => c.clone();
  g.add(
    meshOf((m) => {
      limb(m, body, coat, { n: 24, m: 30, kind: K.cloth });
      plumage(m, body, coat, 150, 0.055, 3);
      for (let i = 0; i < 13; i++) {
        const a = (i / 12 - 0.5) * 1.5;
        feather(
          m,
          [Math.sin(a) * 0.03, 0.34, -0.16],
          [Math.sin(a) * 0.35, 0.72, -0.62],
          [0.35, 0.1, -0.2 + a * 0.5],
          0.17 + 0.05 * Math.cos(a * 2),
          0.055,
          tip,
          0.35,
        );
      }
      for (const s of sg) {
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 6; i++)
            feather(
              m,
              [s * (0.108 + 0.006 * r), 0.335 - i * 0.012 - r * 0.004, 0.07 - i * 0.022 - r * 0.02],
              [s * 0.05, -0.18 - i * 0.03, -0.97],
              [s * 0.1, 0.95, -0.2],
              0.1 + r * 0.03,
              0.045,
              r ? tip : c,
              0,
            );
        m.ball([0.007, 0.009, 0.009], [s * 0.032, 0.508, 0.2], C(0x8a4a14), [0, 1], K.gem, 10);
        m.ball([0.009, 0.02, 0.01], [s * 0.014, 0.46, 0.22], red, [0, 1], K.skin, 10);
        m.tube(
          [
            [s * 0.05, 0.2, 0],
            [s * 0.055, 0.1, -0.012],
            [s * 0.055, 0.015, 0.01],
          ],
          0.0095,
          0.0075,
          leg,
          [0, 1],
          K.leather,
          7,
          8,
        );
        for (const k of [-1, 0, 1, 3])
          m.tube(
            [
              [s * 0.055, 0.014, 0.008],
              [s * 0.055 + k * 0.022 * (k < 3 ? 1 : 0), 0.008, k < 3 ? 0.065 - Math.abs(k) * 0.008 : -0.03],
            ],
            0.0065,
            0.003,
            leg,
            [0, 1],
            K.leather,
            6,
            3,
          );
      }
      m.sheet({
        n: 18,
        m: 4,
        kind: K.skin,
        weight: [0, 1],
        color: red,
        at: (u, v) => {
          const z = lerp(0.165, 0.235, u);
          return [
            0.004 * (v - 0.5),
            lerp(0.515, 0.545 + 0.02 * Math.abs(Math.sin(u * PI * 4)) * Math.sin(u * PI), v),
            z,
          ];
        },
      });
      m.tube(
        [
          [0, 0.497, 0.21],
          [0, 0.494, 0.232],
          [0, 0.485, 0.248],
        ],
        0.0125,
        0.002,
        leg,
        [0, 1],
        K.leather,
        8,
        8,
      );
    }),
  );
  return g;
}
function raven(col: Col = 0x5c5668, col2: Col = 0x6d667c): Model<Wings> {
  const g = new T.Group();
  const night = col === 0x5c5668,
    c = night ? C(0x17161c) : hue(col, 0.85),
    c2 = night ? C(0x1e1d28) : hue(col2, 0.78),
    beak = night ? C(0x141216) : C(0x8a6a58);
  const body = [
    [-0.24, 0.27, 0.03, 0.025],
    [-0.16, 0.275, 0.07, 0.065],
    [-0.02, 0.28, 0.1, 0.1],
    [0.1, 0.32, 0.085, 0.09],
    [0.17, 0.4, 0.058, 0.062],
    [0.215, 0.445, 0.05, 0.052],
    [0.255, 0.45, 0.03, 0.032],
    [0.27, 0.45, 0.014, 0.014],
  ];
  g.add(
    meshOf((m) => {
      limb(m, body, () => c.clone(), { n: 22, m: 30, kind: K.cloth });
      plumage(m, body, () => c.clone(), 150, 0.06, 8);
      for (let i = -3; i <= 3; i++)
        feather(
          m,
          [i * 0.012, 0.28, -0.18],
          [i * 0.07, -0.12, -0.98],
          [1, 0, i * 0.07],
          0.25 - Math.abs(i) * 0.012,
          0.055,
          c2,
          0,
        );
      m.tube(
        [
          [0, 0.447, 0.24],
          [0, 0.447, 0.3],
          [0, 0.427, 0.352],
        ],
        0.022,
        0.003,
        beak,
        [0, 1],
        K.leather,
        9,
        12,
      );
      for (const s of sg) {
        m.ball([0.007, 0.01, 0.01], [s * 0.042, 0.463, 0.235], C(0x0c0a08), [0, 1], K.gem, 10);
        m.tube(
          [
            [s * 0.04, 0.21, 0],
            [s * 0.045, 0.1, -0.015],
            [s * 0.045, 0.015, 0.005],
          ],
          0.01,
          0.0075,
          beak,
          [0, 1],
          K.leather,
          7,
          8,
        );
        for (const k of [-1, 0, 1, 3])
          m.tube(
            [
              [s * 0.045, 0.013, 0.004],
              [s * 0.045 + (k < 3 ? k * 0.022 : 0), 0.006, k < 3 ? 0.06 : -0.035],
            ],
            0.0065,
            0.003,
            beak,
            [0, 1],
            K.leather,
            6,
            3,
          );
      }
    }),
  );
  const w = sg.map((s) => {
    const q = meshOf(
      (m) => {
        m.tube(
          [
            [0, 0, 0.03],
            [s * 0.16, 0.015, 0.075],
            [s * 0.34, 0.005, 0.03],
          ],
          0.026,
          0.01,
          c,
          [0, 1],
          K.cloth,
          8,
          14,
        );
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 12; i++) {
            const t = i / 11,
              a = lerp(0.1, 1.15, t ** 1.6),
              L = [0.24, 0.14, 0.08][r] * lerp(0.85, 1.15, t);
            feather(
              m,
              [s * t * 0.34, 0.012 + r * 0.004, 0.03 + 0.045 * Math.sin(t * PI)],
              [s * Math.sin(a), 0, -Math.cos(a)],
              [Math.cos(a), 0, s * Math.sin(a)],
              L,
              0.05,
              r ? c : c2,
              0.03,
            );
          }
      },
      s * 0.07,
      0.34,
      0.02,
    );
    g.add(q);
    return q;
  });
  return Object.assign(g, { parts: { wings: w } });
}
/** Кость или палец по точкам в пространстве. */
function bone(m: Mesher, pts: P3[], r0: number, r1: number, c: T.Color, kind = K.scale, n = 10, k = 12) {
  const way = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
    L = way.getLength(),
    up = new T.Vector3(0.3, 1, 0.2).normalize(),
    d = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    o = new T.Vector3();
  m.sheet({
    n,
    m: k,
    wrap: true,
    kind,
    weight: [0, 1],
    uv: kind === K.scale ? [Math.max(3, Math.round(r0 * 60)), L * 11] : [r0 * 6, L],
    color: (u, v) => c.clone().multiplyScalar(0.85 + 0.2 * Math.cos(u * 2 * PI) + 0.1 * v),
    at: (u, v) => {
      way.getTangent(v, d);
      a.crossVectors(up, d).normalize();
      b.crossVectors(d, a);
      way.getPoint(v, o);
      const q = u * 2 * PI,
        r = lerp(r0, r1, v) * (v > 0.995 ? 0.05 : 1);
      return [
        o.x + (a.x * Math.sin(q) + b.x * Math.cos(q)) * r,
        o.y + (a.y * Math.sin(q) + b.y * Math.cos(q)) * r,
        o.z + (a.z * Math.sin(q) + b.z * Math.cos(q)) * r,
      ];
    },
  });
}
/** Змей: чешуя, перепончатые крылья, рога, когти. Длина около восьми метров. */
function dragon() {
  const back = C(0x2f3a28),
    side = C(0x59603a),
    belly = C(0xa08a5c),
    horn = C(0x8a7a5e),
    web = C(0x7a4a36);
  const coat: Paint = (p, up) => {
    // пятна и полосы поперёк тела, как у ящериц
    const spot = ss(0.45, 0.75, noise(p[2] * 3.1, p[0] * 4 + p[1] * 3)),
      band = ss(0.3, 0.9, Math.sin(p[2] * 7 + 2 * noise(p[2] * 2, p[1] * 2))) * ss(-0.5, 0.1, up);
    return mixc(
      mixc(mixc(side, belly, ss(-0.35, -0.75, up)), C(0x3a3320), 0.45 * spot + 0.3 * band),
      back,
      ss(0.15, 0.8, up) * (0.72 + 0.3 * noise(p[2] * 2.2, p[0] * 3 + p[1])),
    );
  };
  const spine: number[][] = [
    [-5.3, 0.2, 0.02, 0.02, 1.1],
    [-4.6, 0.19, 0.08, 0.08, 0.72],
    [-3.7, 0.24, 0.16, 0.17, -0.1],
    [-2.8, 0.42, 0.26, 0.28, -0.32],
    [-2, 0.78, 0.4, 0.42, -0.08],
    [-1.2, 1.08, 0.62, 0.64, 0],
    [-0.35, 1.2, 0.76, 0.76, 0],
    [0.5, 1.25, 0.74, 0.78, 0],
    [1.1, 1.5, 0.52, 0.58, 0],
    [1.5, 1.95, 0.36, 0.4, 0],
    [1.75, 2.45, 0.29, 0.31, 0],
    [2.05, 2.85, 0.26, 0.26, 0],
    [2.35, 3.02, 0.2, 0.2, 0],
  ];
  const body = meshOf((m) => {
    limb(m, spine, coat, { n: 40, m: 96, kind: K.scale });
    // гребень вдоль хребта
    const f = curve(spine.map((r, i) => [i / (spine.length - 1), ...r]));
    for (let k = 0; k < 34; k++) {
      const t = 0.1 + (k / 33) * 0.84,
        e = 0.01,
        [z, y, h, x] = [f(t, 1), f(t, 2), f(t, 4), f(t, 5)],
        [dz, dy] = [f(t + e, 1) - f(t - e, 1), f(t + e, 2) - f(t - e, 2)],
        l = Math.hypot(dz, dy) || 1,
        [uz, uy] = [-dy / l, dz / l],
        len = 0.1 + 0.26 * Math.sin(Math.min(1, t * 1.05) * PI) ** 0.8;
      const [oz, oy] = [z + uz * h * 0.94, y + uy * h * 0.94];
      bone(
        m,
        [
          [x, oy, oz],
          [x, oy + uy * len * 0.6 - (dy / l) * len * 0.15, oz + uz * len * 0.6 - (dz / l) * len * 0.15],
          [x, oy + uy * len - (dy / l) * len * 0.5, oz + uz * len - (dz / l) * len * 0.5],
        ],
        0.055 + len * 0.16,
        0.006,
        horn,
        K.leather,
        7,
        5,
      );
    }
    for (const s of sg) {
      // ноги: бедро, голень, стопа с когтями
      for (const [pts, r] of [
        [
          [
            [0.5, 1.2, 0.75],
            [0.92, 0.82, 0.5],
            [0.95, 0.45, 0.72],
            [0.96, 0.14, 0.9],
          ],
          0.24,
        ],
        [
          [
            [0.42, 1.15, -0.95],
            [0.95, 0.95, -0.62],
            [1.0, 0.48, -1.12],
            [1.02, 0.14, -0.9],
          ],
          0.32,
        ],
      ] as [P3[], number][]) {
        const P = pts.map(([x, y, z]) => [x * s, y, z] as P3);
        bone(m, P, r, 0.1, mixc(side, back, 0.5), K.scale, 18, 24);
        const [fx, , fz] = P[3];
        for (const q of [-1, 0, 1]) {
          const dx = q * 0.17;
          bone(
            m,
            [
              [fx, 0.13, fz - 0.05],
              [fx + dx * 0.7, 0.12, fz + 0.17],
              [fx + dx * 1.15, 0.05, fz + 0.34],
            ],
            0.085,
            0.05,
            mixc(side, back, 0.6),
            K.scale,
            10,
            8,
          );
          bone(
            m,
            [
              [fx + dx * 1.15, 0.06, fz + 0.31],
              [fx + dx * 1.25, 0.065, fz + 0.41],
              [fx + dx * 1.3, 0.01, fz + 0.49],
            ],
            0.034,
            0.004,
            C(0x2a241c),
            K.leather,
            7,
            5,
          );
        }
      }
      // крыло: плечо, кисть, четыре пальца и перепонка между ними
      const root: P3 = [s * 0.5, 1.75, 0.45],
        elbow: P3 = [s * 1.05, 2.45, -0.35],
        wrist: P3 = [s * 1.4, 3.2, 0.25],
        tips: P3[] = [
          [s * 2.75, 3.35, -1.1],
          [s * 2.6, 2.45, -2.1],
          [s * 1.95, 1.72, -2.55],
          [s * 1.1, 1.4, -2.2],
          [s * 0.42, 1.55, -1.2],
        ];
      bone(m, [root, elbow], 0.15, 0.1, back, K.scale, 12, 10);
      bone(m, [elbow, wrist], 0.1, 0.07, back, K.scale, 12, 10);
      bone(m, [wrist, [s * 1.48, 3.42, 0.35], [s * 1.5, 3.52, 0.28]], 0.035, 0.004, C(0x2a241c), K.leather, 7, 5);
      tips.forEach((t, i) => {
        const o = i < 3 ? wrist : elbow;
        if (i < 4)
          bone(
            m,
            [o, [(o[0] + t[0]) / 2 + s * 0.1, (o[1] + t[1]) / 2 + 0.2, (o[2] + t[2]) / 2], t],
            0.045,
            0.008,
            mixc(back, web, 0.4),
            K.leather,
            8,
            12,
          );
        if (!i) return;
        const p = tips[i - 1],
          po = i - 1 < 3 ? wrist : elbow;
        m.sheet({
          n: 12,
          m: 12,
          kind: K.leather,
          weight: [0, 1],
          uv: [0.8, 1.2],
          color: (u, v) => mixc(web, back, 0.25 + 0.4 * (1 - v) + 0.2 * noise(u * 9 + i * 7, v * 5)),
          at: (u, v) => {
            // между пальцами перепонка провисает, а край вырезан дугой
            const cut = 1 - 0.17 * Math.sin(u * PI) * v,
              w = v * cut,
              arch = Math.sin(w * PI) * 0.18,
              sag = Math.sin(u * PI) * Math.sin(v * PI * 0.8) * -0.1;
            return [0, 1, 2].map(
              (k) =>
                lerp(lerp(po[k], p[k], w), lerp(o[k], t[k], w), u) +
                (k === 1 ? arch + sag : k === 0 ? s * arch * 0.5 : 0),
            ) as P3;
          },
        });
      });
    }
  });
  const head = meshOf(
    (m) => {
      limb(
        m,
        [
          [-0.25, -0.05, 0.2, 0.2],
          [0.02, 0.04, 0.28, 0.25],
          [0.28, 0.06, 0.29, 0.23],
          [0.55, 0.0, 0.215, 0.155],
          [0.85, -0.05, 0.165, 0.11],
          [1.08, -0.05, 0.15, 0.105],
          [1.2, -0.07, 0.07, 0.05],
        ],
        (p, up) => mixc(side, back, ss(-0.2, 0.6, up) * 0.9),
        { n: 30, m: 40, kind: K.scale },
      );
      limb(
        m,
        [
          [-0.05, -0.16, 0.2, 0.1],
          [0.35, -0.24, 0.2, 0.075],
          [0.75, -0.26, 0.145, 0.055],
          [1.05, -0.25, 0.1, 0.045],
          [1.12, -0.24, 0.03, 0.02],
        ],
        (p, up) => mixc(mixc(side, back, 0.55), belly, ss(-0.1, -0.85, up) * 0.75),
        { n: 20, m: 20, kind: K.scale },
      );
      eyes(m, 0.225, 0.17, 0.36, 0.062, back, 0xd89a18);
      for (const s of sg) {
        // надбровье, ноздря, рога, зубы
        bone(
          m,
          [
            [s * 0.16, 0.27, 0.55],
            [s * 0.26, 0.29, 0.34],
            [s * 0.26, 0.25, 0.12],
          ],
          0.05,
          0.04,
          back,
          K.scale,
          8,
          8,
        );
        m.ball([0.022, 0.016, 0.03], [s * 0.085, 0.05, 1.08], dark, [0, 1], K.leather, 8);
        for (const [x, y, z, l, r] of [
          [0.17, 0.2, -0.02, 0.85, 0.07],
          [0.25, 0.06, -0.1, 0.42, 0.045],
          [0.22, -0.1, -0.1, 0.26, 0.035],
        ])
          bone(
            m,
            [
              [s * x, y, z],
              [s * (x + l * 0.22), y + l * 0.3, z - l * 0.45],
              [s * (x + l * 0.2), y + l * 0.75, z - l * 0.9],
            ],
            r,
            0.006,
            horn,
            K.leather,
            9,
            10,
          );
        for (let k = 0; k < 7; k++) {
          const z = 0.48 + k * 0.095,
            x = s * (0.19 - k * 0.011);
          bone(
            m,
            [
              [x, -0.1, z],
              [x * 1.02, -0.15, z],
              [x, -0.2, z + 0.01],
            ],
            0.016,
            0.002,
            C(0xe6dcc4),
            K.leather,
            6,
            3,
          );
        }
      }
    },
    0,
    3.02,
    2.3,
  );
  const g = new T.Group();
  g.add(body, head);
  return Object.assign(g, { parts: { head } });
}
/** Рыба головой вперёд по +z, длиной один метр. */
const FISH = new Map<number, T.Mesh>();
function fish(c: number) {
  let q = FISH.get(c);
  if (!q) {
    const top = mixc(hue(c, 0.5), C(0x3a4a50), 0.45),
      low = C(0xd8d6c8),
      mid = mixc(hue(c, 0.85), C(0x9aa6a8), 0.3);
    q = meshOf((m) => {
      limb(
        m,
        [
          [-0.42, 0, 0.012, 0.045],
          [-0.28, 0, 0.035, 0.07],
          [-0.08, 0, 0.075, 0.135],
          [0.14, 0, 0.09, 0.15],
          [0.32, 0, 0.078, 0.115],
          [0.44, -0.005, 0.05, 0.065],
          [0.5, -0.01, 0.02, 0.025],
        ],
        (_, up) => mixc(mixc(mid, low, ss(-0.1, -0.7, up)), top, ss(0.2, 0.7, up)),
        { n: 24, m: 34, kind: K.scale },
      );
      eyes(m, 0.052, 0.035, 0.39, 0.017, top, 0x1a1a18);
      const fin = (a: P3, b: P3, e: P3, d: P3) =>
        m.sheet({
          n: 10,
          m: 6,
          kind: K.leather,
          weight: [0, 1],
          uv: [0.3, 0.2],
          color: (u, v) => mixc(mid, top, 0.4 + 0.3 * Math.sin(u * 40) * v),
          at: (u, v) =>
            [0, 1, 2].map(
              (k) => lerp(lerp(a[k], b[k], u), lerp(d[k], e[k], u), v) + (k === 0 ? Math.sin(u * 20) * 0.003 * v : 0),
            ) as P3,
        });
      fin([0, 0, -0.4], [0, 0.03, -0.41], [0, 0.17, -0.6], [0, 0, -0.52]);
      fin([0, 0, -0.4], [0, -0.03, -0.41], [0, -0.17, -0.6], [0, 0, -0.52]);
      fin([0, 0.13, 0.2], [0, 0.1, -0.16], [0, 0.17, -0.22], [0, 0.24, 0.06]);
      for (const s of sg)
        fin([s * 0.07, -0.05, 0.24], [s * 0.07, -0.08, 0.19], [s * 0.2, -0.13, 0.06], [s * 0.19, -0.06, 0.12]);
    });
    FISH.set(c, q);
  }
  return q.clone();
}
const WOLF = C(0x77746e),
  DOG = C(0x9a6a3e);
export const BEAST = {
  dragon,
  fish,
  sheep,
  goat,
  pig,
  ox,
  hare,
  donkey,
  hen,
  raven,
  wolf: () =>
    canine({
      k: 1.12,
      c: WOLF,
      pale: C(0xb8b0a2),
      iris: 0xa87a20,
      shag: 0.085,
      tail: 0.52,
      coat: (p, up) =>
        mixc(
          mixc(WOLF, C(0xb8b0a2), ss(0, -0.8, up)),
          C(0x2c2a2a),
          ss(0.25, 0.95, up) * 0.55 + 0.2 * noise(p[2] * 14, p[1] * 10),
        ),
    }),
  dog: () =>
    canine({
      k: 0.86,
      c: DOG,
      pale: C(0xd8c6a8),
      iris: 0x4a2c14,
      flop: true,
      collar: true,
      shag: 0.07,
      tail: 0.44,
      coat: (p, up) =>
        mixc(
          mixc(DOG, C(0xd8c6a8), ss(0, -0.7, up)),
          C(0x4a2c18),
          ss(0.3, 1, up) * 0.4 + 0.12 * noise(p[2] * 12, p[1] * 9),
        ),
    }),
};
