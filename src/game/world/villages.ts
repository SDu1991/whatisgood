/** Деревни: дома, заборы, колодец, рынки, лодки, мельница. */
import { lerp, PI, RJ, sg } from '../core/math';
import { C, earthy } from '../core/paint';
import { KIND, M4 } from '../core/shapes';
import { boat, haystack, pot, stall, tablecloth, well, wood } from './yard';
import { house, type House } from './house';
import { bridge } from './bridge';
import { B, W } from './kit';
import { mill } from './mill';
import { circ, hAt, obb, WY, type Collider } from './layout';

const B0 = B;

export { house };
export const Hs: [number, number, number, House][] = [
  [-22, 20, 2.4, { r: 0x5fa3ab, s: 0xe0798a }],
  [-27, -8, 1.4, {}],
  [20, -20, -0.5, { r: 0xa983b0, w: 6 }],
  [25, 17, -2.2, { r: 0xd9775c }],
  [-17, -25, 0.6, { w: 6, d: 5, r: 0xb0b06e }],
  [14.5, 27, PI, { w: 8, r: 0xe09a55 }],
  [166, -24, -0.5, { w: 12, d: 8, h: 4.2, r: 0xb0607a, c: 0xfffaf0 }],
  [136, 14, 2.2, { r: 0x7a96c0 }],
  [168, 12, -2, { r: 0x92b574, w: 6 }],
  [130, -18, 0.8, { r: 0xd9775c }],
  [158.8, 25, PI, { r: 0xa983b0 }],
  [-26, 100, 1.4, { r: 0x78aace, w: 6, d: 5, c: 0xf0f7f4 }],
  [12, 100, -1.2, { r: 0x78aace, w: 6, d: 5, c: 0xf0f7f4 }],
  [1.8, 89.5, 0.1, { r: 0x5fa3ab, w: 6, d: 5, c: 0xfaf1e2 }],
  [-172, -40, 0.5, { w: 4.6, d: 4.4, h: 2.5, r: 0x93a068, c: 0xcfb08a }],
];
Hs.forEach((h, i) => {
  // первый дом принадлежит герою: его можно перекрасить, поэтому он строится отдельно
  if (i) house(...h);
  const { w = 7, d = 6, h: high = 3.1 } = h[3];
  obb(h[0], h[1], w + 0.4, d + 0.4, h[2], high + 3);
});
export function fence(pts: number[][], c = 0xc79f72, B = B0) {
  const walls: Collider[] = [],
    grey = earthy(c, 0.5, 0.56);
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
      B.as(KIND.wood, () => {
        // расколотые жерди и столбы из кругляка
        const t = RJ();
        B.cyl(
          0.065,
          0.085,
          1.45,
          0,
          0.5,
          -L,
          grey.clone().multiplyScalar(0.8 + t * 0.3),
          9,
          (RJ() - 0.5) * 0.1,
          t * 6,
          (RJ() - 0.5) * 0.1,
        );
        for (const q of [0.42, 0.72, 1.0]) {
          const e = (RJ() - 0.5) * 0.07,
            r = 0.036 + RJ() * 0.014;
          B.tube(
            [
              [0.07, q + e, -L - 0.18],
              [0.075, q - 0.02, 0],
              [0.07, q - e, L + 0.18],
            ],
            r,
            r * 0.8,
            grey.clone().multiplyScalar(0.85 + RJ() * 0.4),
            { n: 6, m: 5 },
          );
        }
      });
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
  well(B, 1.15, 0x5fa3ab);
  B.m = null;
  circ(0, 0, 1.5);
  const shop = (x: number, z: number, ry: number, c: number) => {
    stall(B.at(x, hAt(x, z), z, ry), c, 'fruit', 3.6, x);
    B.m = null;
    obb(x, z, 3.8, 1.4, ry, 1);
  };
  shop(9, 7, -0.7, 0xe87b8b);
  shop(156, 2, -1.2, 0x7f9ad8);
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
  // улица к костёлу: низкий бордюр по обе стороны мостовой
  B.as(KIND.cut, () => {
    for (let z = -13.5; z > -44; z -= 1.12)
      for (const s of sg) {
        const x = s * 2.85;
        B.box(
          0.26,
          0.3,
          1.08,
          x + (RJ() - 0.5) * 0.03,
          hAt(x, z) + 0.02,
          z,
          C(0xb9ae9c).multiplyScalar(0.84 + RJ() * 0.26),
          Math.atan2(hAt(x, z - 0.5) - hAt(x, z + 0.5), 1),
          (RJ() - 0.5) * 0.03,
          0,
          0.03,
          0.04,
        );
      }
  });
  // причал и мост
  bridge();
  {
    const [w, d, h, z] = [1.6, 13, 0.35, 132];
    const n = Math.ceil((d * 2) / 0.26);
    for (let k = 0; k < n; k++)
      wood(
        B,
        w * 2 + (RJ() - 0.5) * 0.12,
        0.07,
        0.245,
        (RJ() - 0.5) * 0.04,
        h - 0.04 + RJ() * 0.012,
        z - d + ((k + 0.5) * d * 2) / n,
        [0x8f7a60, 0x9a8468, 0x82705a][k % 3],
      );
    for (const s of sg) wood(B, 0.16, 0.2, d * 2, s * 1.1, h - 0.18, z, 0x6b5846);
    B.as(KIND.wood, () => {
      for (let k = 0; k < 6; k++)
        for (const s of sg) {
          const q = z + ((k / 5) * 2 - 1) * d * 0.96;
          B.cyl(0.12, 0.15, 5.4, s * w, h - 1.95, q, 0x75624e, 14, 0, RJ() * 6, (RJ() - 0.5) * 0.05);
          // верёвка на столбе
          for (const e of [0.42, 0.48, 0.54]) B.torus(0.135, 0.022, s * w, h + e, q, 0xb9a888, PI / 2);
        }
    });
  }
  [
    [4, 131, 0.2, 0xe87b8b],
    [-5, 136, 2.6, 0x78aace],
    [14, 142, 1, 0xf0b45e],
  ].forEach(([x, z, a, c]) => {
    B.at(x, WY + 0.2, z, a);
    boat(B, c);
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
  mill();
  // телега и стог
  for (const [x, z] of [
    [46, -10],
    [-120, 56],
  ]) {
    const y = hAt(x, z);
    B.at(x, y, z);
    for (let k = 0; k < 8; k++) wood(B, 0.26, 0.06, 3.4, -0.96 + k * 0.275, 1.02, 0, k % 2 ? 0x8a6c4c : 0x7a5e42);
    for (const q of [-1.3, 0, 1.3]) wood(B, 2.3, 0.12, 0.12, 0, 0.93, q, 0x5f4632);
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
    B.m!.multiply(M4(0, 0.95, -0.2));
    haystack(B, x, [0.52, 0.42, 0.78]);
    B.m = null;
    circ(x, z, 1.8);
  }
  for (const [x, z] of [
    [53, -16],
    [90, 30],
    [40, 24],
  ]) {
    haystack(B.at(x, hAt(x, z), z), x);
    B.m = null;
    circ(x, z, 1.6);
  }
  // стол в саду купца и скамьи
  const ty = hAt(156, -14);
  B.at(156, ty, -14);
  for (let k = 0; k < 6; k++) wood(B, 5.5, 0.07, 0.3, 0, 0.98, -0.77 + k * 0.308, 0x8a6c4c);
  tablecloth(B, 5.55, 1.92, 1.03, 0xeee6d8);
  for (const s of sg) {
    B.box(0.22, 0.95, 1.3, s * 2.2, 0.48, 0, 0xa8784e, 0, 0, 0, 0.03, 0.08);
    B.box(5, 0.14, 0.5, 0, 0.55, s * 1.6, 0xc0905f, 0, 0, 0, 0.03, 0.06);
    for (const q of sg) B.cyl(0.07, 0.08, 0.5, q * 2.2, 0.27, s * 1.6, 0xa8784e);
  }
  B.m = null;
  obb(156, -14, 5.4, 1.8, 0, 1);
  // литейная
  const ky = hAt(141, 10);
  B.at(141, ky, 10);
  B.as(KIND.brick, () => {
    B.box(1.7, 1, 1.7, 0, 0.5, 0, 0xd8c4b4, 0, 0, 0, 0.02, 0);
    for (const q of sg) {
      B.box(1.7, 0.16, 0.2, 0, 1.08, q * 0.75, 0xcfbaa8, 0, 0, 0, 0.02, 0);
      B.box(0.2, 0.16, 1.3, q * 0.75, 1.08, 0, 0xcfbaa8, 0, 0, 0, 0.02, 0);
    }
  });
  W.m = B.m;
  for (let k = 0; k < 90; k++) {
    const r = 0.58 * Math.sqrt(RJ()),
      a = RJ() * 7,
      hot = r < 0.34 && RJ() < 0.75;
    (hot ? W : B).blob(
      0.05 + RJ() * 0.035,
      Math.cos(a) * r,
      1.06 + (0.58 - r) * 0.25 * RJ(),
      Math.sin(a) * r,
      hot ? [0xff7a30, 0xff5a20, 0xffa850][k % 3] : 0x1c1917,
      { d: 1, a: 0.3, j: -1 },
    );
  }
  B.m = W.m = null;
  B.at(143.5, ky, 11);
  B.as(KIND.iron, () => {
    B.box(0.62, 0.15, 0.2, 0, 1.03, 0, 0x4b4d52, 0, 0, 0, 0, 0.02);
    B.cyl(0.015, 0.085, 0.4, 0.5, 1.045, 0, 0x4b4d52, 14, 0, 0, -PI / 2);
    B.box(0.24, 0.14, 0.15, 0, 0.9, 0, 0x44464a, 0, 0, 0, 0, 0.03);
    B.box(0.42, 0.08, 0.28, 0, 0.82, 0, 0x44464a, 0, 0, 0, 0, 0.03);
    B.box(0.16, 0.07, 0.07, -0.1, 1.15, 0.02, 0x3a3b3e, 0, 0.5, 0, 0, 0.01);
  });
  B.as(KIND.wood, () => {
    B.tube(
      [
        [-0.1, 1.15, 0.02],
        [0.25, 1.15, 0.24],
      ],
      0.014,
      0.012,
      0x8a6c4c,
      { n: 7, m: 1 },
    );
    B.cyl(0.29, 0.33, 0.8, 0, 0.38, 0, 0x5f4a38, 16);
  });
  B.cyl(0.27, 0.27, 0.02, 0, 0.785, 0, 0x9a7a56, 16);
  B.m = null;
  circ(141, 10, 1.3);
  circ(143.5, 11, 0.6);
  // гончарный двор
  for (let k = 0; k < 9; k++) {
    const x = 17 + (k % 3) * 0.8,
      z = 12 + ((k / 3) | 0) * 0.8;
    pot(B, x, hAt(x, z), z, 1.35 + (k % 3) * 0.2, [0xd98a60, 0xc97a55, 0xe0a070][k % 3]);
  }
}
