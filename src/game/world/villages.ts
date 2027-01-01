/** Деревни: дома, заборы, колодец, рынки, лодки, мельница. */
import { lerp, PI, RJ, sg, ss } from '../core/math';
import { C } from '../core/paint';
import { M4, normals, TILE_G, V3 } from '../core/shapes';
import { B, FLW, W } from './kit';
import { circ, hAt, obb, WY, type Collider } from './layout';

const B0 = B;
const W0 = W;

interface House {
  w?: number;
  d?: number;
  h?: number;
  c?: number;
  r?: number;
  s?: number;
}
export function house(x: number, z: number, ry: number, o: House = {}, B = B0, W = W0) {
  const w = o.w || 7,
    d = o.d || 6,
    h = o.h || 3.1,
    y = hAt(x, z),
    wall = o.c || 0xfdf1dc,
    roof = o.r || 0xd9775c,
    wood = 0x9a6e4a,
    H = 2.5;
  B.at(x, y, z, ry);
  B.box(w + 0.3, 0.9, d + 0.3, 0, 0.1, 0, 0xb8b0a4, 0, 0, 0, 0.02, 0.16);
  // камни цоколя
  for (const s of sg) {
    const n = Math.round(w / 0.75);
    for (let k = 0; k < n; k++)
      if (s < 0 || Math.abs(-w / 2 + ((k + 0.5) * w) / n) > 0.8)
        B.ball(0.3, -w / 2 + ((k + 0.5) * w) / n, 0.26, s * (d / 2 + 0.12), 0xbdb5aa, V3(1.25, 0.85, 0.55), 2, 0.07);
    const m = Math.round(d / 0.75);
    for (let k = 0; k < m; k++)
      B.ball(0.3, s * (w / 2 + 0.12), 0.26, -d / 2 + ((k + 0.5) * d) / m, 0xbdb5aa, V3(0.55, 0.85, 1.25), 2, 0.07);
  }
  B.box(w, h, d, 0, h / 2 + 0.4, 0, wall, 0, 0, 0, 0.02, 0.2);
  B.prism(d - 0.1, H - 0.05, w - 0.16, 0, h + 0.32, 0, wall, PI / 2, 0.02);
  B.roof(w + 1.1, d, H, h + 0.42, roof);
  for (const s of sg) {
    for (const q of sg) B.cyl(0.15, 0.17, h, (s * w) / 2, h / 2 + 0.4, (q * d) / 2, wood);
    B.cyl(0.12, 0.12, d + 0.1, s * (w / 2 + 0.03), h + 0.42, 0, wood, 0, PI / 2);
    const X = s * (w / 2 + 0.03);
    B.torus(0.36, 0.08, X, h + 1.4, 0, 0xfff8ea, 0, PI / 2);
    B.box(0.12, 0.05, 0.66, X, h + 1.4, 0, 0xfff8ea);
    B.box(0.12, 0.66, 0.05, X, h + 1.4, 0, 0xfff8ea);
    W.m = B.m;
    W.cyl(0.34, 0.34, 0.08, X, h + 1.4, 0, 0xffe2a0, 0, 0, 0, PI / 2, 0.01);
    W.box(0.08, 1, 0.9, X, 1.95, 0, 0xffe2a0, 0, 0, 0, 0.02, 0.03);
    for (const q of sg) {
      B.box(0.16, 1.22, 0.12, X, 1.95, q * 0.5, 0xfff8ea);
      B.box(0.16, 0.12, 1.1, X, 1.95 + q * 0.55, 0, 0xfff8ea);
      B.box(0.12, 1.16, 0.4, X, 1.95, q * 0.78, o.s || 0x5fa8a8, 0, 0, 0, 0.03, 0.05);
    }
    B.box(0.12, 1, 0.06, X, 1.95, 0, 0xfff8ea);
    B.box(0.12, 0.06, 0.9, X, 2.05, 0, 0xfff8ea);
    W.m = null;
  }
  // дверь с круглым верхом, козырёк, ступень
  const D = d / 2;
  B.box(1.55, 1.9, 0.16, 0, 1.3, D + 0.02, 0xfff3df, 0, 0, 0, 0.02, 0.07);
  B.cyl(0.775, 0.775, 0.16, 0, 2.2, D + 0.02, 0xfff3df, 0, PI / 2);
  B.box(1.2, 1.75, 0.2, 0, 1.25, D + 0.05, 0xa8734c, 0, 0, 0, 0.03, 0.08);
  B.cyl(0.6, 0.6, 0.2, 0, 2.12, D + 0.05, 0xa8734c, 0, PI / 2);
  for (const s of sg) B.box(0.03, 1.9, 0.03, s * 0.2, 1.45, D + 0.16, 0x8a5c3a);
  B.ball(0.07, 0.42, 1.35, D + 0.2, 0xffd25a);
  B.box(1.9, 0.14, 0.8, 0, 3.02, D + 0.3, roof, 0.32, 0, 0, 0.03, 0.06);
  B.box(1.8, 0.28, 1, 0, 0.42, D + 0.5, 0xcfc7ba, 0, 0, 0, 0.03, 0.12);
  B.box(0.85, 1.7, 0.85, w * 0.28, h + 2.45, -d * 0.12, 0xc9a390, 0, 0, 0, 0.03, 0.14);
  B.box(1.08, 0.24, 1.08, w * 0.28, h + 3.3, -d * 0.12, 0xe3cdbb, 0, 0, 0, 0.03, 0.1);
  B.cyl(0.22, 0.26, 0.35, w * 0.28, h + 3.55, -d * 0.12, 0xb98870);
  W.m = B.m;
  for (const s of sg) {
    const X = s * w * 0.32,
      sh = o.s || 0x5fa8a8;
    W.box(0.98, 1.08, 0.1, X, 1.95, D + 0.04, 0xffe2a0, 0, 0, 0, 0.02, 0.04);
    for (const q of sg) {
      B.box(0.13, 1.3, 0.2, X + q * 0.55, 1.95, D + 0.05, 0xfff8ea, 0, 0, 0, 0.02, 0.05);
      B.box(1.2, 0.13, 0.2, X, 1.95 + q * 0.6, D + 0.05, 0xfff8ea, 0, 0, 0, 0.02, 0.05);
      B.box(0.42, 1.24, 0.12, X + q * 0.86, 1.95, D + 0.05, sh, 0, 0, 0, 0.03, 0.05);
      for (let k = 0; k < 4; k++)
        B.box(0.3, 0.09, 0.06, X + q * 0.86, 1.55 + k * 0.27, D + 0.12, C(sh).offsetHSL(0, 0, 0.05));
    }
    B.box(0.06, 1.1, 0.1, X, 1.95, D + 0.08, 0xfff8ea);
    B.box(0.98, 0.06, 0.1, X, 2.05, D + 0.08, 0xfff8ea);
    B.box(1.45, 0.28, 0.36, X, 1.2, D + 0.22, wood, 0, 0, 0, 0.03, 0.09);
    for (let k = 0; k < 6; k++) {
      B.ball(0.13, X - 0.55 + k * 0.22, 1.4, D + 0.22, 0x8cc46a, V3(1, 0.8, 1), 2, 0.1);
      B.flower(X - 0.58 + k * 0.23, 1.5 + (k % 2) * 0.06, D + 0.28, FLW[(k + (s > 0 ? 1 : 0)) % 4], 1.15);
    }
  }
  B.m = W.m = null;
}
export const Hs: [number, number, number, House][] = [
  [-22, 20, 2.4, { r: 0x5fa3ab, s: 0xe0798a }],
  [-27, -8, 1.4, {}],
  [20, -20, -0.5, { r: 0xa983b0, w: 6 }],
  [25, 17, -2.2, { r: 0xd9775c }],
  [-17, -25, 0.6, { w: 6, d: 5, r: 0xb0b06e }],
  [3, 27, PI, { w: 8, r: 0xe09a55 }],
  [166, -24, -0.5, { w: 12, d: 8, h: 4.2, r: 0xb0607a, c: 0xfffaf0 }],
  [136, 14, 2.2, { r: 0x7a96c0 }],
  [168, 12, -2, { r: 0x92b574, w: 6 }],
  [130, -18, 0.8, { r: 0xd9775c }],
  [148, 20, PI, { r: 0xa983b0 }],
  [-26, 100, 1.4, { r: 0x78aace, w: 6, d: 5, c: 0xf0f7f4 }],
  [12, 100, -1.2, { r: 0x78aace, w: 6, d: 5, c: 0xf0f7f4 }],
  [-8, 93, 0.1, { r: 0x5fa3ab, w: 6, d: 5, c: 0xfaf1e2 }],
  [-172, -40, 0.5, { w: 4.6, d: 4.4, h: 2.5, r: 0x93a068, c: 0xcfb08a }],
];
Hs.forEach((h, i) => {
  // первый дом принадлежит герою: его можно перекрасить, поэтому он строится отдельно
  if (i) house(...h);
  const { w = 7, d = 6, h: high = 3.1 } = h[3];
  obb(h[0], h[1], w + 0.4, d + 0.4, h[2], high + 3);
});
export function fence(pts: number[][], c = 0xc79f72, B = B0) {
  const walls: Collider[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(l / 2),
      an = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < n; k++) {
      const x = lerp(a[0], b[0], (k + 0.5) / n),
        z = lerp(a[1], b[1], (k + 0.5) / n),
        y = hAt(x, z),
        L = l / n / 2;
      B.at(x, y, z, an);
      B.cyl(0.1, 0.12, 1.3, 0, 0.55, -L, c, 0, 0, 0, (RJ() - 0.5) * 0.08);
      B.ball(0.12, 0, 1.2, -L, c, V3(1, 0.7, 1), 2);
      for (const q of [0.45, 0.9])
        B.tube(
          [
            [0, q, -L - 0.12],
            [0.02, q - 0.03, 0],
            [0, q, L + 0.12],
          ],
          0.055,
          0.055,
          c,
          { n: 8 },
        );
      B.m = null;
    }
    const wall = obb((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.3, l, an, 1);
    wall.thin = 1;
    walls.push(wall);
  }
  return walls;
}
{
  // площадь Липовки: колодец
  const y = hAt(0, 0);
  B.at(0, y, 0);
  B.cyl(1.12, 1.2, 1, 0, 0.5, 0, 0xb5ada2);
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 14; k++)
      B.box(
        0.56,
        0.34,
        0.34,
        Math.sin(((k + (r % 2) * 0.5) / 14) * 2 * PI) * 1.17,
        0.2 + r * 0.33,
        Math.cos(((k + (r % 2) * 0.5) / 14) * 2 * PI) * 1.17,
        0xc4bcb0,
        0,
        ((k + (r % 2) * 0.5) / 14) * 2 * PI,
        0,
        0.08,
        0.1,
      );
  B.torus(1.16, 0.16, 0, 1.06, 0, 0xd6cec2, PI / 2);
  B.cyl(0.98, 0.98, 0.06, 0, 1.06, 0, 0x6fb6cc);
  for (const s of sg) B.cyl(0.1, 0.12, 2.4, s * 1.15, 1.9, 0, 0xa8784e);
  B.roof(3.1, 2.2, 0.85, 2.85, 0x5fa3ab, { ts: 0.45, ov: 0.25 });
  B.cyl(0.12, 0.12, 2.4, 0, 2.3, 0, 0xb98a5c, 0, 0, 0, PI / 2);
  for (let k = 0; k < 5; k++) B.torus(0.14, 0.035, -0.18 + k * 0.08, 2.3, 0, 0xe6d3a8, 0, PI / 2);
  B.cyl(0.018, 0.018, 0.7, 0, 1.95, 0.12, 0xe6d3a8);
  B.cyl(0.2, 0.15, 0.32, 0, 1.5, 0.12, 0xb98a5c);
  B.torus(0.19, 0.02, 0, 1.6, 0.12, 0x8f949c, PI / 2);
  B.m = null;
  circ(0, 0, 1.5);
  const stall = (x: number, z: number, ry: number, c: number) => {
    const y = hAt(x, z);
    B.at(x, y, z, ry);
    B.box(3.6, 1, 1.2, 0, 0.55, 0, 0xc0905f, 0, 0, 0, 0.03, 0.12);
    B.box(3.8, 0.12, 1.4, 0, 1.06, 0, 0xd8ae7c, 0, 0, 0, 0.03, 0.05);
    for (const s of sg) for (const q of [-0.9, 0.9]) B.cyl(0.08, 0.09, 2.7, s * 1.75, 1.35, q, 0xa8784e);
    for (let k = 0; k < 7; k++) {
      const X = -1.65 + k * 0.55,
        cc = k % 2 ? 0xfffaf0 : c;
      B.box(0.58, 0.12, 2.5, X, 2.8, 0, cc, 0.24, 0, 0, 0.02, 0.05);
      B.cyl(0.29, 0.29, 0.09, X, 2.46, 1.2, cc, 0, PI / 2);
    }
    for (let k = 0; k < 4; k++) {
      const X = -1.32 + k * 0.88;
      B.box(0.76, 0.2, 0.8, X, 1.2, 0, 0xb07f50, 0, 0, 0, 0.03, 0.06);
      for (let i = 0; i < 9; i++) {
        B.ball(
          0.13,
          X - 0.22 + (i % 3) * 0.22,
          1.36 + (i === 4 ? 0.09 : 0),
          -0.2 + ((i / 3) | 0) * 0.22,
          [0xf07a68, 0xffb45e, 0xa6cf6e, 0xf2d385][k],
          V3(1, 0.93, 1),
          3,
          0.05,
        );
        if (k !== 3)
          B.cyl(
            0.008,
            0.012,
            0.06,
            X - 0.22 + (i % 3) * 0.22,
            1.49 + (i === 4 ? 0.09 : 0),
            -0.2 + ((i / 3) | 0) * 0.22,
            0x8a6242,
          );
      }
    }
    B.m = null;
    obb(x, z, 3.8, 1.4, ry, 1);
  };
  stall(9, 7, -0.7, 0xe87b8b);
  stall(156, 2, -1.2, 0x7f9ad8);
  fence([
    [-44, 18],
    [-30, 30],
    [-37, 42],
    [-52, 31],
    [-44, 18],
  ]);
  fence([
    [66, 2.8],
    [78, 3.5],
    [78, 13],
    [66, 13],
  ]);
  // причал, мост, лодки
  const dk = (x: number, z: number, w: number, d: number, h: number, al: number) => {
    const n = Math.ceil(((al ? w : d) * 2) / 0.62);
    for (let k = 0; k < n; k++) {
      const q = -(al ? w : d) + ((k + 0.5) * (al ? w : d) * 2) / n;
      B.box(
        al ? 0.58 : w * 2,
        0.14,
        al ? d * 2 : 0.58,
        x + (al ? q : 0),
        h - 0.07,
        z + (al ? 0 : q),
        0xcfa273,
        0,
        0,
        0,
        0.07,
        0.06,
      );
    }
    for (let k = 0; k < 5; k++)
      for (const s of sg) {
        const q = ((k / 4) * 2 - 1) * (al ? w : d) * 0.96;
        B.cyl(0.14, 0.17, al ? 6 : 5, x + (al ? q : s * w), al ? h - 1.8 : h - 2, z + (al ? s * d : q), 0x9a6e4a);
        B.ball(0.17, x + (al ? q : s * w), al ? h + 1.2 : h + 0.5, z + (al ? s * d : q), 0xb98a5c, V3(1, 0.75, 1));
      }
    if (al)
      for (const s of sg) {
        for (let k = 0; k < 4; k++) {
          const a = x + ((k / 4) * 2 - 1) * w * 0.96,
            b = a + w * 0.48;
          B.tube(
            [
              [a, h + 1.02, z + s * d],
              [(a + b) / 2, h + 0.86, z + s * d],
              [b, h + 1.02, z + s * d],
            ],
            0.055,
            0.055,
            0xe6d3a8,
            { n: 8, m: 8 },
          );
        }
        obb(x, z + s * (d + 0.1), w * 2, 0.2, 0, 1).thin = 1;
      }
  };
  dk(95, 0, 17, 2.6, 0.75, 1);
  dk(0, 132, 1.6, 13, 0.35, 0);
  // корпус лодки: гнутая скорлупа
  const hull = (() => {
    const p: number[] = [],
      ix: number[] = [],
      U = 18,
      V = 10;
    for (const q of [1, 0.86])
      for (let i = 0; i <= U; i++)
        for (let j = 0; j <= V; j++) {
          const t = (i / U) * 2 - 1,
            w = Math.pow(Math.max(0, 1 - t * t * t * t * 0.98 - 0.0 * t), 0.6) * (1 - 0.25 * Math.max(0, t)),
            a = (((j / V) * 2 - 1) * PI) / 2;
          p.push(
            Math.sin(a) * 0.78 * w * q,
            (-Math.cos(a) * 0.5 * (1 - 0.3 * t * t) + 0.34 + 0.24 * t * t) * (q === 1 ? 1 : 0.96) +
              (q === 1 ? 0 : 0.05),
            t * 1.95 * q,
          );
        }
    for (const q of [0, 1])
      for (let i = 0; i < U; i++)
        for (let j = 0; j < V; j++) {
          const o = q * (U + 1) * (V + 1),
            a = o + i * (V + 1) + j,
            b = a + V + 1;
          q ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1);
        }
    const P = new Float32Array(p);
    return { p: P, n: normals(P, ix), i: ix };
  })();
  [
    [4, 131, 0.2, 0xe87b8b],
    [-5, 136, 2.6, 0x78aace],
    [14, 142, 1, 0xf0b45e],
  ].forEach(([x, z, a, c]) => {
    B.at(x, WY + 0.2, z, a);
    B.put(hull, null, c, 0.02);
    for (const s of sg)
      B.tube(
        [-1.9, -1.2, -0.4, 0.4, 1.2, 1.85].map((t) => {
          const k = t / 1.95;
          return [
            s * 0.78 * Math.pow(Math.max(0, 1 - k ** 4 * 0.98), 0.6) * (1 - 0.25 * Math.max(0, k)),
            0.36 + 0.24 * k * k,
            t,
          ];
        }),
        0.05,
        0.05,
        0xfff3df,
        { n: 8 },
      );
    for (const q of [-0.7, 0.5]) B.box(1.2, 0.09, 0.36, 0, 0.32, q, 0xd8ae7c, 0, 0, 0, 0.03, 0.04);
    B.tube(
      [
        [0.2, 0.42, -1.2],
        [0.5, 0.5, 1.1],
      ],
      0.03,
      0.03,
      0xd8ae7c,
    );
    B.ball(0.12, 0.53, 0.51, 1.3, 0xd8ae7c, V3(0.9, 0.3, 2));
    B.m = null;
  });
  for (let k = 0; k < 3; k++) B.cyl(0.07, 0.08, 1.9, 4.5 + k * 2, hAt(6, 115) + 0.9, 115, 0xa8784e);
  for (let k = 0; k < 2; k++) {
    for (let q = 0; q < 6; q++)
      B.tube(
        [0, 0.5, 1, 1.5, 2].map((t) => [
          4.5 + k * 2 + t,
          hAt(6, 115) + 0.55 + q * 0.23 - Math.sin((t / 2) * PI) * 0.13,
          115,
        ]),
        0.014,
        0.014,
        0xeef4ee,
        { n: 5 },
      );
    for (let q = 1; q < 9; q++)
      B.tube(
        [
          [4.5 + k * 2 + q * 0.22, hAt(6, 115) + 0.55 - Math.sin(q * 0.11 * PI) * 0.13, 115],
          [4.5 + k * 2 + q * 0.22, hAt(6, 115) + 1.7 - Math.sin(q * 0.11 * PI) * 0.13, 115],
        ],
        0.014,
        0.014,
        0xeef4ee,
        { n: 5, m: 2 },
      );
    for (let q = 0; q < 4; q++)
      B.ball(
        0.09,
        4.8 + k * 2 + q * 0.45,
        hAt(6, 115) + 1.68 - Math.sin(((q + 0.7) / 4) * PI) * 0.1,
        115,
        q % 2 ? 0xff9f8a : 0xfff4e0,
      );
  }
  // мельница
  const my = hAt(62, -28);
  B.lathe(
    [
      [0, 0],
      [3.25, 0],
      [3.28, 0.5],
      [3, 2],
      [2.6, 4.4],
      [2.3, 6.4],
      [2.2, 7.4],
      [0, 7.5],
    ],
    62,
    my,
    -28,
    0xfdf1dc,
    { n: 36 },
  );
  for (const [r, h] of [
    [3.3, 0.35],
    [2.72, 3.8],
    [2.3, 7.35],
  ])
    B.torus(r - 0.02, 0.12, 62, my + h, -28, 0xb98a5c, PI / 2);
  for (let r = 0; r < 8; r++) {
    const R = 2.75 * (1 - r / 8) + 0.12,
      q = Math.max(6, Math.round((R * 2 * PI) / 0.6));
    for (let k = 0; k < q; k++) {
      const t = ((k + (r % 2) * 0.5) / q) * 2 * PI;
      B.put(
        TILE_G,
        M4(
          62 + Math.sin(t) * (R - 0.36),
          my + 7.62 + (r + 1) * 0.31,
          -28 + Math.cos(t) * (R - 0.36),
          0.72,
          t,
          0,
          V3(((R * 2 * PI) / q) * 1.08, 0.6, 0.62),
        ),
        0xc76d84,
        0.06,
      );
    }
  }
  B.lathe(
    [
      [0, 0],
      [2.65, 0],
      [1.3, 1.35],
      [0.2, 2.5],
      [0, 2.55],
    ],
    62,
    my + 7.5,
    -28,
    0xb0607a,
    { n: 32, k: 2 },
  );
  B.ball(0.24, 62, my + 10.25, -28, 0xffd25a);
  B.box(1.5, 2.1, 0.4, 62, my + 1.05, -25.1, 0xfff3df, 0, 0, 0, 0.02, 0.1);
  B.cyl(0.75, 0.75, 0.4, 62, my + 2.05, -25.1, 0xfff3df, 0, PI / 2);
  B.box(1.15, 1.9, 0.46, 62, my + 1, -25.06, 0xa8734c, 0, 0, 0, 0.02, 0.08);
  B.cyl(0.575, 0.575, 0.46, 62, my + 1.95, -25.06, 0xa8734c, 0, PI / 2);
  B.torus(0.4, 0.08, 62, my + 4.9, -25.42, 0xfff8ea);
  W.cyl(0.38, 0.38, 0.1, 62, my + 4.9, -25.46, 0xffe2a0, 0, PI / 2);
  circ(62, -28, 3.4);
  // телега и стог
  for (const [x, z] of [
    [46, -10],
    [-120, 56],
  ]) {
    const y = hAt(x, z);
    B.at(x, y, z);
    B.box(2.2, 0.2, 3.4, 0, 1, 0, 0xc0905f, 0, 0, 0, 0.03, 0.07);
    for (const s of sg) {
      for (let k = 0; k < 2; k++) B.box(0.1, 0.22, 3.4, s * 1.1, 1.24 + k * 0.26, 0, 0xd0a070, 0, 0, 0, 0.04, 0.045);
      for (const q of sg) {
        B.torus(0.52, 0.09, s * 1.28, 0.6, q, 0x9a6e4a, 0, PI / 2);
        B.cyl(0.12, 0.12, 0.26, s * 1.28, 0.6, q, 0xb98a5c, 0, 0, 0, PI / 2);
        for (let k = 0; k < 4; k++) {
          const a = (k * PI) / 4;
          B.tube(
            [
              [s * 1.28, 0.6 - Math.cos(a) * 0.5, q - Math.sin(a) * 0.5],
              [s * 1.28, 0.6 + Math.cos(a) * 0.5, q + Math.sin(a) * 0.5],
            ],
            0.035,
            0.035,
            0xb98a5c,
            { n: 6, m: 1 },
          );
        }
      }
      B.tube(
        [
          [s * 0.5, 1, 1.6],
          [s * 0.45, 0.85, 2.6],
          [s * 0.42, 0.35, 3.4],
        ],
        0.06,
        0.05,
        0xb98a5c,
      );
    }
    B.blob(1, 0, 1.35, -0.2, 0xf5d888, { s: V3(0.95, 0.55, 1.4), a: 0.12 });
    B.m = null;
    circ(x, z, 1.8);
  }
  for (const [x, z] of [
    [53, -16],
    [90, 30],
    [40, 24],
  ]) {
    const y = hAt(x, z);
    B.lathe(
      [
        [0, 0],
        [1.75, 0],
        [1.95, 0.5],
        [1.75, 1.3],
        [1.1, 2.2],
        [0.35, 2.8],
        [0, 2.85],
      ],
      x,
      y,
      z,
      0xf5d888,
      { n: 40, fold: [13, 0.03], all: 1 },
    );
    for (let k = 0; k < 40; k++) {
      const a = RJ() * 7,
        h = RJ() * 2,
        r = lerp(1.95, 1.1, ss(0.4, 2.2, h));
      B.tube(
        [
          [x + Math.cos(a) * r * 0.97, y + h, z + Math.sin(a) * r * 0.97],
          [x + Math.cos(a) * (r + 0.14), y + h - 0.3, z + Math.sin(a) * (r + 0.14)],
        ],
        0.025,
        0.015,
        0xffe7a6,
        { n: 5, m: 1 },
      );
    }
    B.tube(
      [
        [x, y + 2.6, z],
        [x + 0.05, y + 3.4, z],
      ],
      0.05,
      0.04,
      0xb98a5c,
    );
    circ(x, z, 1.6);
  }
  // стол в саду купца и скамьи
  const ty = hAt(156, -14);
  B.at(156, ty, -14);
  B.box(5.5, 0.14, 1.9, 0, 1.01, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.06);
  for (let k = 0; k < 11; k++)
    for (const s of sg) B.cyl(0.25, 0.25, 0.05, -2.5 + k * 0.5, 0.96, s * 0.93, 0xfffaf0, 0, PI / 2);
  for (const s of sg) {
    B.box(0.22, 0.95, 1.3, s * 2.2, 0.48, 0, 0xa8784e, 0, 0, 0, 0.03, 0.08);
    B.box(5, 0.14, 0.5, 0, 0.55, s * 1.6, 0xc0905f, 0, 0, 0, 0.03, 0.06);
    for (const q of sg) B.cyl(0.07, 0.08, 0.5, q * 2.2, 0.27, s * 1.6, 0xa8784e);
  }
  B.m = null;
  obb(156, -14, 5.4, 1.8, 0, 1);
  // литейная
  const ky = hAt(141, 10);
  B.box(1.7, 1.1, 1.7, 141, ky + 0.55, 10, 0xb3aaa4, 0, 0, 0, 0.02, 0.2);
  for (let k = 0; k < 8; k++)
    B.blob(0.24, 141 + Math.cos(k * 0.8) * 0.8, ky + 1.1, 10 + Math.sin(k * 0.8) * 0.8, 0xc4bab2, { d: 3 });
  for (let k = 0; k < 9; k++)
    W.ball(0.17, 140.6 + (k % 3) * 0.4, ky + 1.12, 9.6 + ((k / 3) | 0) * 0.4, k % 2 ? 0xffb070 : 0xff8f66);
  B.box(0.8, 0.26, 0.5, 143.5, ky + 1.06, 11, 0x8a92a4, 0, 0, 0, 0.02, 0.09);
  B.cyl(0.02, 0.16, 0.5, 143.95, ky + 1.09, 11, 0x8a92a4, 0, 0, 0, -PI / 2);
  B.cyl(0.18, 0.26, 0.3, 143.5, ky + 0.86, 11, 0x8a92a4);
  B.cyl(0.36, 0.42, 0.8, 143.5, ky + 0.4, 11, 0xb07f50);
  circ(141, 10, 1.3);
  circ(143.5, 11, 0.6);
  // гончарный двор
  for (let k = 0; k < 9; k++) {
    const x = 17 + (k % 3) * 0.8,
      z = 12 + ((k / 3) | 0) * 0.8;
    B.lathe(
      [
        [0, 0],
        [0.15, 0],
        [0.25, 0.2],
        [0.2, 0.42],
        [0.13, 0.5],
        [0.17, 0.58],
        [0.13, 0.57],
        [0.1, 0.45],
        [0, 0.4],
      ],
      x,
      hAt(x, z),
      z,
      [0xe09a78, 0xd98a70, 0xeab58c][k % 3],
      { n: 20, s: 0.9 + (k % 3) * 0.12 },
    );
  }
}
