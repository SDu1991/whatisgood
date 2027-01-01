/** Праздник за широкими вратами: карусели, колесо, горки, шатёр, гирлянды. */
import * as T from 'three';
import { lerp, mul, PI, sg, ss } from '../core/math';
import { mat, matL } from '../core/paint';
import { coarse, sc } from '../core/render';
import { GB, V3 } from '../core/shapes';
import { matB } from '../core/solid';
import { winM } from './buildings';
import { circ, FAIR, hAt, obb, WIDE_ROAD } from './layout';

const [FX, FZ] = FAIR;
/** Высота площади: она ровная. */
export const GY = hAt(FX, FZ);
const RED = 0xd8443c,
  CREAM = 0xfff3dc,
  GOLD = 0xe8b23c,
  TEAL = 0x2f9c9a,
  BLUE = 0x3f6fc4,
  PINK = 0xe86a96,
  PLUM = 0x7a4a9c;
const GAY = [RED, GOLD, TEAL, PINK, BLUE, 0x7fb84a, PLUM, 0xf08a3c];
const all = new T.Group();
sc.add(all);
/** Местные координаты: ноль в середине площади. */
const at = (g: T.Object3D, x: number, z: number, y = 0, ry = 0) => {
  g.position.set(FX + x, GY + y, FZ + z);
  g.rotation.y = ry;
  all.add(g);
  return g;
};
/** Твёрдое и светящееся вместе. */
function pair(f: (b: GB, l: GB) => void, m: T.Material = mat) {
  const b = new GB(),
    l = new GB(),
    g = new T.Group();
  f(b, l);
  if (b.q.length) g.add(b.mesh(true, m));
  if (l.q.length) g.add(l.mesh(false, matL));
  return g;
}
const bulb = (l: GB, x: number, y: number, z: number, i: number, r = 0.09) =>
  l.ball(r, x, y, z, [0xffd98a, 0xfff2cf, 0xffb46a][i % 3], 1, 1, -1);

/* ---------- карусель с лошадками ---------- */
export const CAROUSEL = { x: 0, z: 0, n: 10, r: 4.3 };
const spin = new T.Group();
const horses: T.Group[] = [];
{
  const base = pair((b, l) => {
    b.cyl(6.1, 6.3, 0.5, 0, 0.25, 0, 0xb8443c, 48);
    b.torus(6.15, 0.12, 0, 0.5, 0, GOLD, PI / 2);
    for (let k = 0; k < 40; k++) bulb(l, Math.cos(k * 0.157) * 6.28, 0.28, Math.sin(k * 0.157) * 6.28, k);
  });
  at(base, 0, 0);
  const top = pair((b, l) => {
    b.cyl(5.8, 5.8, 0.12, 0, 0.56, 0, 0xc99a66, 48);
    b.cyl(1.25, 1.35, 5, 0, 3, 0, CREAM, 24);
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785;
      b.box(0.72, 2.4, 0.1, Math.sin(a) * 1.3, 2.6, Math.cos(a) * 1.3, [0x9fd0e6, PINK][k % 2], 0, a, 0, 0.02, 0.04);
      b.torus(0.4, 0.05, Math.sin(a) * 1.34, 4, Math.cos(a) * 1.34, GOLD, 0, a);
    }
    // полосатый шатёр: клинья через один
    for (let k = 0; k < 20; k++)
      b.lathe(
        [
          [6.3, 0],
          [4, 1.25],
          [1.6, 2.3],
          [0.3, 2.9],
        ],
        0,
        5.3,
        0,
        k % 2 ? CREAM : RED,
        { n: 3, k: 3, phi: [k * 0.314, (k + 1) * 0.314], j: 0.01 },
      );
    for (let k = 0; k < 20; k++) {
      const a = (k + 0.5) * 0.314;
      b.ball(0.42, Math.sin(a) * 6.15, 5.15, Math.cos(a) * 6.15, k % 2 ? GOLD : TEAL, V3(1, 0.9, 1), 3);
      bulb(l, Math.sin(a) * 6.34, 5.4, Math.cos(a) * 6.34, k, 0.11);
      bulb(l, Math.sin(a) * 4.1, 6.62, Math.cos(a) * 4.1, k, 0.08);
    }
    b.cyl(0.05, 0.07, 1.6, 0, 8.8, 0, GOLD);
    b.prism(0.9, 0.5, 0.03, 0.46, 9.1, 0, RED);
  });
  spin.add(top);
  const horse = (c: number, s: number) =>
    pair((b) => {
      b.ball(0.42, 0, 0, 0, c, V3(0.72, 0.8, 1.45), 4, 0.01);
      b.tube(
        [
          [0, 0.1, 0.5],
          [0, 0.55, 0.78],
          [0, 0.92, 0.86],
        ],
        0.24,
        0.17,
        c,
      );
      b.ball(0.17, 0, 0.96, 1.04, c, V3(0.8, 0.85, 1.6), 3);
      for (const e of sg) {
        b.ball(0.05, e * 0.07, 1.16, 0.84, c, V3(0.6, 1.9, 0.6), 2);
        b.ball(0.025, e * 0.12, 1, 1.1, 0x2a2430, 1, 1);
        b.tube(
          [
            [e * 0.2, -0.15, 0.42],
            [e * 0.22, -0.5, 0.72],
            [e * 0.22, -0.82, 0.55],
          ],
          0.1,
          0.06,
          c,
        );
        b.tube(
          [
            [e * 0.2, -0.15, -0.42],
            [e * 0.22, -0.55, -0.62],
            [e * 0.22, -0.88, -0.86],
          ],
          0.11,
          0.06,
          c,
        );
        for (const q of [
          [0.55, -0.84],
          [-0.88, -0.9],
        ])
          b.ball(0.085, e * 0.22, q[1], q[0], 0x4a3a34, V3(1, 0.7, 1.1), 2);
      }
      for (let k = 0; k < 8; k++)
        b.ball(0.11, 0, 1.06 - k * 0.11, 0.76 - k * 0.055 - Math.sin(k) * 0.02, GAY[s % 8], V3(0.6, 1, 1), 2);
      b.tube(
        [
          [0, 0.12, -0.6],
          [0, 0.2, -0.86],
          [0, -0.35, -1],
        ],
        0.11,
        0.03,
        GAY[s % 8],
      );
      b.ball(0.3, 0, 0.32, -0.02, GAY[(s + 3) % 8], V3(1, 0.34, 1.05), 3);
      b.cyl(0.035, 0.035, 5, 0, 1.6, 0.18, GOLD, 10);
    });
  for (let k = 0; k < CAROUSEL.n; k++) {
    const h = horse([0xf4efe6, 0xc98a55, 0x8f8a92, 0xf2dcb6][k % 4], k);
    spin.add(h);
    horses.push(h);
  }
  at(spin, 0, 0);
  circ(FX, FZ, 6.3);
}
/* ---------- колесо обозрения ---------- */
export const WHEEL = { x: -27, z: -27, r: 12.5, h: 15, n: 12 };
const wheel = new T.Group();
const cabins: T.Group[] = [];
{
  const { x, z, r, h, n } = WHEEL;
  at(
    pair((b) => {
      for (const s of sg)
        for (const e of sg)
          b.tube(
            [
              [e * 6.2, 0, s * 2.6],
              [e * 0.3, h, s * 1.5],
            ],
            0.34,
            0.2,
            TEAL,
            { n: 12 },
          );
      b.cyl(0.42, 0.42, 4.2, 0, h, 0, GOLD, 24, PI / 2);
      b.box(15, 0.7, 7.4, 0, 0.2, 0, 0xbfae94, 0, 0, 0, 0.02, 0.16);
      for (const s of sg) b.box(13, 0.3, 0.3, 0, 4.4, s * 2.35, TEAL, 0, 0, 0, 0.02, 0.1);
      b.box(3.6, 0.3, 1.7, 0, 0.25, 4.3, 0xc99a66, 0, 0, 0, 0.03, 0.08);
    }),
    x,
    z,
  );
  const rim = pair((b, l) => {
    for (const s of sg) {
      b.torus(r, 0.13, 0, 0, s * 1.05, CREAM);
      b.torus(r * 0.62, 0.08, 0, 0, s * 1.05, GOLD);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 2 * PI;
        b.tube(
          [
            [0, 0, s * 1.05],
            [Math.cos(a) * r, Math.sin(a) * r, s * 1.05],
          ],
          0.075,
          0.075,
          k % 2 ? RED : CREAM,
          { n: 6, m: 1 },
        );
        for (let q = 2; q < 9; q++)
          bulb(l, (Math.cos(a) * r * q) / 9, (Math.sin(a) * r * q) / 9, s * 1.18, k + q, 0.085);
      }
      for (let k = 0; k < 60; k++) bulb(l, Math.cos(k * 0.1047) * r, Math.sin(k * 0.1047) * r, s * 1.24, k, 0.11);
      b.cyl(1.1, 1.1, 0.2, 0, 0, s * 1.2, GOLD, 30, PI / 2);
    }
    for (let k = 0; k < n; k++)
      b.cyl(0.07, 0.07, 2.1, Math.cos((k / n) * 2 * PI) * r, Math.sin((k / n) * 2 * PI) * r, 0, GOLD, 8, PI / 2);
  });
  wheel.add(rim);
  at(wheel, x, z, h);
  for (let k = 0; k < n; k++) {
    const g = pair((b) => {
      const c = GAY[k % 8];
      b.lathe(
        [
          [0, 0],
          [0.7, 0],
          [0.95, 0.35],
          [1, 0.9],
          [0.94, 0.95],
          [0.86, 0.4],
          [0, 0.18],
        ],
        0,
        -2.1,
        0,
        c,
        { n: 24, k: 2 },
      );
      for (let q = 0; q < 4; q++)
        b.cyl(0.04, 0.04, 1.3, Math.cos(q * 1.57 + 0.78) * 0.88, -0.6, Math.sin(q * 1.57 + 0.78) * 0.88, GOLD, 8);
      b.lathe(
        [
          [1.15, 0],
          [0.8, 0.3],
          [0.1, 0.52],
          [0, 0.54],
        ],
        0,
        -0.1,
        0,
        c,
        { n: 24, k: 2 },
      );
      b.torus(1.13, 0.05, 0, -0.1, 0, CREAM, PI / 2);
      b.cyl(0.05, 0.05, 0.4, 0, 0.2, 0, GOLD);
      b.box(1.3, 0.1, 0.4, 0, -1.55, -0.5, CREAM, 0, 0, 0, 0.02, 0.04);
    });
    all.add(g);
    cabins.push(g);
  }
  obb(FX + x, FZ + z, 15, 7.4, 0, 1).thin = 1;
}
/* ---------- цепочная карусель ---------- */
export const SWING = { x: 27, z: -27, n: 12 };
const twirl = new T.Group();
const chairs: T.Group[] = [];
{
  at(
    pair((b, l) => {
      b.cyl(3.4, 3.6, 0.5, 0, 0.2, 0, PLUM, 40);
      b.lathe(
        [
          [1.1, 0],
          [0.8, 1],
          [0.55, 4],
          [0.55, 9],
        ],
        0,
        0.3,
        0,
        CREAM,
        { n: 24 },
      );
      for (let k = 0; k < 26; k++) {
        const t = k / 26;
        b.ball(
          0.13,
          Math.cos(t * 19) * lerp(0.9, 0.58, t),
          0.8 + t * 7.4,
          Math.sin(t * 19) * lerp(0.9, 0.58, t),
          RED,
          1,
          1,
        );
      }
      for (let k = 0; k < 24; k++) bulb(l, Math.cos(k * 0.2618) * 3.62, 0.3, Math.sin(k * 0.2618) * 3.62, k);
    }),
    SWING.x,
    SWING.z,
  );
  twirl.add(
    pair((b, l) => {
      for (let k = 0; k < 16; k++)
        b.lathe(
          [
            [3.9, 0],
            [4.1, 0.5],
            [2, 1.5],
            [0.2, 2.2],
          ],
          0,
          0,
          0,
          k % 2 ? CREAM : PLUM,
          { n: 3, k: 3, phi: [k * 0.3927, (k + 1) * 0.3927], j: 0.01 },
        );
      b.cyl(3.9, 1, 0.6, 0, -0.3, 0, GOLD, 32);
      b.ball(0.35, 0, 2.3, 0, GOLD);
      for (let k = 0; k < 32; k++) bulb(l, Math.cos(k * 0.19635) * 4.12, 0.3, Math.sin(k * 0.19635) * 4.12, k, 0.1);
    }),
  );
  at(twirl, SWING.x, SWING.z, 9.4);
  for (let k = 0; k < SWING.n; k++) {
    // подвес сверху, сиденье внизу
    const g = pair((b) => {
      for (const e of sg) for (const q of [-0.2, 0.25]) b.cyl(0.018, 0.018, 5.4, e * 0.28, -2.7, q, 0x8a8f9a, 5);
      b.box(0.66, 0.09, 0.56, 0, -5.45, 0, GAY[k % 8], 0, 0, 0, 0.02, 0.03);
      b.box(0.66, 0.5, 0.08, 0, -5.2, -0.27, GAY[k % 8], 0, 0, 0, 0.02, 0.03);
    });
    twirl.add(g);
    chairs.push(g);
  }
  circ(FX + SWING.x, FZ + SWING.z, 3.7);
}
/* ---------- горки ---------- */
const coasterPts = [
  [31, 1.4, 25],
  [33, 1.4, 12],
  [35, 4.5, 2],
  [39, 9.4, -7],
  [46, 10.6, -10],
  [51, 8.2, -4],
  [52, 2.4, 6],
  [47, 5.8, 13],
  [41, 7.4, 9],
  [39, 4.2, 16],
  [46, 2.6, 22],
  [51, 5.6, 29],
  [44, 6.4, 36],
  [36, 2.6, 34],
].map(([x, y, z]) => V3(x, y, z));
const track = new T.CatmullRomCurve3(coasterPts, true, 'centripetal');
const TRACK = track.getLength();
const cars: T.Group[] = [];
{
  const b = new GB(),
    M = Math.round(TRACK / 0.95),
    p = V3(0, 0, 0),
    t = V3(0, 0, 0),
    side = V3(0, 0, 0),
    L: number[][][] = [[], [], []];
  for (let i = 0; i < M; i++) {
    track.getPointAt(i / M, p);
    track.getTangentAt(i / M, t);
    side.set(t.z, 0, -t.x).normalize();
    L[0].push([p.x + side.x * 0.5, p.y, p.z + side.z * 0.5]);
    L[1].push([p.x - side.x * 0.5, p.y, p.z - side.z * 0.5]);
    L[2].push([p.x, p.y - 0.3, p.z]);
    b.tube(
      [
        [p.x + side.x * 0.62, p.y - 0.06, p.z + side.z * 0.62],
        [p.x, p.y - 0.28, p.z],
        [p.x - side.x * 0.62, p.y - 0.06, p.z - side.z * 0.62],
      ],
      0.045,
      0.045,
      CREAM,
      { n: 5, m: 2 },
    );
    if (i % 5 === 0) {
      for (const e of sg)
        b.tube(
          [
            [p.x, p.y - 0.3, p.z],
            [p.x + side.x * e * (0.3 + p.y * 0.12), 0, p.z + side.z * e * (0.3 + p.y * 0.12)],
          ],
          0.09,
          0.11,
          0xf2ead8,
          { n: 7, m: 1 },
        );
      if (p.y > 3)
        b.tube(
          [
            [p.x + side.x * 0.35, p.y * 0.5, p.z + side.z * 0.35],
            [p.x - side.x * 0.35, p.y * 0.5, p.z - side.z * 0.35],
          ],
          0.05,
          0.05,
          0xf2ead8,
          { n: 5, m: 1 },
        );
      circ(FX + p.x, FZ + p.z, 0.4);
    }
  }
  for (const [k, l] of L.entries()) {
    l.push(l[0]);
    b.tube(l, k === 2 ? 0.14 : 0.075, k === 2 ? 0.14 : 0.075, k === 2 ? BLUE : RED, { n: 7, m: M * 2 });
  }
  // платформа
  b.box(3, 1, 9, 29.2, 0.4, 20, 0xc99a66, 0, 0, 0, 0.03, 0.1);
  b.at(29.2, 0, 20);
  for (const s of sg) for (const q of sg) b.cyl(0.1, 0.1, 3, s * 1.3, 2.2, q * 4, BLUE);
  b.roof(9.4, 3.4, 0.9, 3.6, RED, { ts: 0.5, ov: 0.3 });
  b.m = null;
  at(b.mesh(), 0, 0);
  obb(FX + 29.2, FZ + 20, 3, 9, 0, 3.5).thin = 1;
  for (let k = 0; k < 4; k++) {
    const g = pair((b, l) => {
      b.box(1.05, 0.55, 1.5, 0, 0.35, 0, GAY[k + 1], 0, 0, 0, 0.02, 0.18);
      b.box(0.9, 0.7, 0.16, 0, 0.8, -0.6, GAY[k + 1], 0, 0, 0, 0.02, 0.07);
      for (const s of sg)
        for (const q of sg) b.cyl(0.14, 0.14, 0.1, s * 0.5, 0.06, q * 0.5, 0x3a3a46, 14, 0, 0, PI / 2);
      if (!k) {
        b.ball(0.5, 0, 0.42, 0.85, GOLD, V3(0.95, 0.7, 0.9), 4);
        for (const s of sg) bulb(l, s * 0.24, 0.5, 1.24, 1, 0.1);
      }
    });
    all.add(g);
    cars.push(g);
  }
}
/* ---------- корабль-качели ---------- */
export const SHIP = { x: 16.5, z: 3, h: 7.4, l: 5.9 };
const ship = new T.Group();
{
  at(
    pair((b) => {
      b.box(8.6, 0.5, 4.6, 0, 0.2, 0, 0xc99a66, 0, 0, 0, 0.03, 0.14);
      for (const s of sg)
        for (const e of sg)
          b.tube(
            [
              [e * 3.6, 0.3, s * 2],
              [0, SHIP.h, s * 1.7],
            ],
            0.24,
            0.16,
            GOLD,
            { n: 12 },
          );
      b.cyl(0.22, 0.22, 3.9, 0, SHIP.h, 0, RED, 20, PI / 2);
    }),
    SHIP.x,
    SHIP.z,
    0,
    PI / 2,
  );
  const y = -SHIP.l;
  ship.add(
    pair((b, l) => {
      // корпус ладьи: сечения от носа к корме
      for (const s of sg) {
        for (let q = 0; q < 4; q++)
          b.tube(
            Array.from({ length: 9 }, (_, i) => {
              const u = i / 4 - 1;
              return [
                u * (3.3 + q * 0.16),
                y - 0.5 + q * 0.34 + u * u * (0.5 + q * 0.16),
                s * Math.sqrt(1 - u * u * 0.96) * (0.62 + q * 0.17),
              ];
            }),
            0.2,
            0.2,
            q === 3 ? GOLD : q % 2 ? 0xa8643c : 0x8a4f32,
            { n: 10, m: 24 },
          );
        b.tube(
          [
            [0, 0, s * 1.45],
            [s * 0.1, y + 0.9, s * 1.25],
          ],
          0.09,
          0.09,
          CREAM,
          { n: 8, m: 1 },
        );
        for (const e of sg)
          b.tube(
            [
              [0, 0, s * 1.45],
              [e * 2.4, y + 1.1, s * 0.8],
            ],
            0.07,
            0.07,
            CREAM,
            { n: 8, m: 1 },
          );
      }
      b.box(5, 0.16, 1.3, 0, y - 0.45, 0, 0xc99a66, 0, 0, 0, 0.03, 0.06);
      for (let k = 0; k < 5; k++) b.box(0.4, 0.14, 1.6, -2 + k, y + 0.1, 0, k % 2 ? TEAL : RED, 0, 0, 0, 0.02, 0.05);
      b.tube(
        [
          [3.3, y + 0.6, 0],
          [3.9, y + 1.5, 0],
          [3.7, y + 2.3, 0],
        ],
        0.26,
        0.14,
        GOLD,
      );
      b.ball(0.34, 3.85, y + 2.45, 0, GOLD, V3(1.3, 0.9, 0.8), 4);
      for (let k = 0; k < 17; k++)
        for (const s of sg) {
          const u = k / 8 - 1;
          bulb(l, u * 3.75, y + 0.75 + u * u * 1, s * (Math.sqrt(1 - u * u * 0.96) * 1.13 + 0.2), k, 0.08);
        }
    }),
  );
  ship.rotation.order = 'YXZ';
  at(ship, SHIP.x, SHIP.z, SHIP.h, PI / 2);
  obb(FX + SHIP.x, FZ + SHIP.z, 4.6, 8.6, 0, 1).thin = 1;
}
/* ---------- горка-маяк: скатиться по спирали ---------- */
export const SLIDE = { x: -14.5, z: -12, h: 9.6 };
const slideAt = (u: number): [number, number, number, number] => {
  const a = u * 4 * PI + 0.6,
    r = lerp(2.1, 3.1, u);
  return [SLIDE.x + Math.sin(a) * r, lerp(SLIDE.h, 0.35, u), SLIDE.z + Math.cos(a) * r, a + PI / 2];
};
{
  const b = new GB(),
    l = new GB();
  for (let k = 0; k < 12; k++)
    b.lathe(
      [
        [2, 0],
        [1.25, 9.4],
      ],
      SLIDE.x,
      0.1,
      SLIDE.z,
      k % 2 ? CREAM : BLUE,
      { n: 3, k: 1, phi: [k * 0.5236, (k + 1) * 0.5236], j: 0.01 },
    );
  b.cyl(2.1, 2.1, 0.2, SLIDE.x, SLIDE.h, SLIDE.z, GOLD, 32);
  for (let k = 0; k < 10; k++)
    b.cyl(
      0.05,
      0.05,
      1,
      SLIDE.x + Math.cos(k * 0.628) * 1.95,
      SLIDE.h + 0.55,
      SLIDE.z + Math.sin(k * 0.628) * 1.95,
      CREAM,
      8,
    );
  for (let k = 0; k < 4; k++)
    b.cyl(
      0.08,
      0.08,
      2.3,
      SLIDE.x + Math.cos(k * 1.57 + 0.78) * 1.3,
      SLIDE.h + 1.2,
      SLIDE.z + Math.sin(k * 1.57 + 0.78) * 1.3,
      GOLD,
      10,
    );
  for (let k = 0; k < 12; k++)
    b.lathe(
      [
        [2, 0],
        [1, 0.9],
        [0.1, 2.3],
      ],
      SLIDE.x,
      SLIDE.h + 2.3,
      SLIDE.z,
      k % 2 ? CREAM : RED,
      { n: 3, k: 2, phi: [k * 0.5236, (k + 1) * 0.5236], j: 0.01 },
    );
  b.ball(0.25, SLIDE.x, SLIDE.h + 4.7, SLIDE.z, GOLD);
  const lane = (off: number, up: number) =>
    Array.from({ length: 64 }, (_, i) => {
      const [x, y, z] = slideAt(i / 63),
        dx = x - SLIDE.x,
        dz = z - SLIDE.z,
        r = Math.hypot(dx, dz);
      return [SLIDE.x + (dx / r) * (r + off), y + up, SLIDE.z + (dz / r) * (r + off)];
    });
  for (let q = -2; q < 3; q++) b.tube(lane(q * 0.2, Math.abs(q) * 0.05), 0.13, 0.13, 0xf6c24a, { n: 7, m: 130 });
  for (const s of sg) b.tube(lane(s * 0.56, 0.28), 0.1, 0.1, RED, { n: 8, m: 130 });
  for (let k = 0; k < 44; k++) {
    const [x, y, z] = slideAt(k / 43);
    bulb(l, SLIDE.x + (x - SLIDE.x) * 1.26, y + 0.4, SLIDE.z + (z - SLIDE.z) * 1.26, k, 0.08);
  }
  const g = new T.Group();
  g.add(b.mesh(), l.mesh(false, matL));
  at(g, 0, 0);
  circ(FX + SLIDE.x, FZ + SLIDE.z, 3.7);
}
/* ---------- столики под зонтами и скамейки ---------- */
{
  const b = new GB();
  for (const [x, z, c] of [
    [-6, 19, RED],
    [-10.5, 15.5, TEAL],
    [7, 18.5, GOLD],
    [21, -13, PINK],
    [12, -31, BLUE],
  ]) {
    b.cyl(0.85, 0.85, 0.08, x, 0.95, z, CREAM, 28);
    b.cyl(0.07, 0.3, 0.9, x, 0.45, z, 0x6a5a50, 16);
    b.cyl(0.045, 0.045, 1.9, x, 1.9, z, CREAM, 10);
    for (let k = 0; k < 10; k++)
      b.lathe(
        [
          [1.9, 0],
          [1, 0.42],
          [0.05, 0.62],
        ],
        x,
        2.45,
        z,
        k % 2 ? CREAM : c,
        { n: 3, k: 2, phi: [k * 0.6283, (k + 1) * 0.6283], j: 0.01 },
      );
    for (let k = 0; k < 3; k++) {
      const X = x + Math.cos(k * 2.1 + x) * 1.35,
        Z = z + Math.sin(k * 2.1 + x) * 1.35;
      b.cyl(0.3, 0.26, 0.1, X, 0.55, Z, c, 20);
      b.cyl(0.05, 0.16, 0.5, X, 0.25, Z, 0x6a5a50, 10);
      b.lathe(
        [
          [0, 0],
          [0.1, 0],
          [0.13, 0.2],
          [0, 0.18],
        ],
        x + Math.cos(k * 2.1 + x) * 0.5,
        1,
        z + Math.sin(k * 2.1 + x) * 0.5,
        GAY[(k + 2) % 8],
        { n: 12 },
      );
    }
    circ(FX + x, FZ + z, 1.2);
  }
  at(b.mesh(), 0, 0);
}
/* ---------- шатёр вечного праздника ---------- */
export const TENT = { x: 0, z: -44 };
{
  const b = new GB(),
    l = new GB(),
    R = 11;
  for (let k = 0; k < 28; k++) {
    const phi = [k * 0.2244, (k + 1) * 0.2244],
      c = k % 2 ? CREAM : RED,
      mid = (phi[0] + phi[1]) / 2;
    b.lathe(
      [
        [R + 0.7, 0],
        [7.4, 2.6],
        [3.4, 5.2],
        [0.4, 8.2],
      ],
      0,
      5,
      0,
      c,
      { n: 4, k: 4, phi, j: 0.01 },
    );
    if (Math.cos(mid) < 0.955)
      b.lathe(
        [
          [R, 0],
          [R, 5.1],
        ],
        0,
        0,
        0,
        k % 2 ? 0xf6e6c8 : 0xc43a34,
        { n: 4, k: 1, phi, j: 0.01 },
      );
    b.ball(0.5, Math.sin(mid) * (R + 0.6), 4.95, Math.cos(mid) * (R + 0.6), k % 2 ? GOLD : TEAL, V3(1, 1.1, 1), 3);
    bulb(l, Math.sin(mid) * (R + 0.85), 5.3, Math.cos(mid) * (R + 0.85), k, 0.14);
    bulb(l, Math.sin(mid) * 7.5, 7.75, Math.cos(mid) * 7.5, k, 0.11);
  }
  // занавес у входа
  for (const s of sg) {
    b.lathe(
      [
        [0.5, 0],
        [0.34, 1.9],
        [0.62, 4.9],
      ],
      s * 2.5,
      0,
      10.9,
      PLUM,
      { n: 18, fold: [7, 0.12], all: 1 },
    );
    b.torus(0.4, 0.07, s * 2.5, 2, 10.9, GOLD, PI / 2);
    b.cyl(0.2, 0.2, 7, s * 3.2, 3.5, 11.6, GOLD, 16);
    l.ball(0.42, s * 3.2, 7.3, 11.6, 0xffd98a, 1, 3, -1);
  }
  l.box(5, 5, 0.1, 0, 2.5, 9.6, 0xffc46a, 0, 0, 0, -1, 0.02);
  for (const [x, y, z, c] of [
    [0, 13.2, 0, GOLD],
    [-4, 9.9, 0, TEAL],
    [4, 9.9, 0, PINK],
  ] as number[][]) {
    b.cyl(0.07, 0.09, 3, x, y + 1.2, z, GOLD);
    b.prism(1.7, 0.9, 0.04, x + 0.88, y + 1.8, z, c);
  }
  const g = new T.Group();
  g.add(b.mesh(), l.mesh(false, matL));
  at(g, TENT.x, TENT.z);
  for (let k = 1; k < 16; k++) {
    const a = 0.32 + (k / 16) * (2 * PI - 0.64);
    obb(FX + Math.sin(a) * R, FZ + TENT.z + Math.cos(a) * R, 4.4, 0.8, a, 9);
  }
}
/* ---------- лавки, сцена, шары, гирлянды ---------- */
const booth = (x: number, z: number, ry: number, c: number, f: (b: GB, l: GB) => void) => {
  const g = pair((b, l) => {
    b.box(4.2, 1, 1.5, 0, 0.5, 0.4, c, 0, 0, 0, 0.02, 0.1);
    b.box(4.5, 0.12, 1.8, 0, 1.05, 0.4, CREAM, 0, 0, 0, 0.02, 0.05);
    b.box(4.2, 3, 0.16, 0, 1.5, -1.3, 0xf2dcb8, 0, 0, 0, 0.02, 0.05);
    for (const s of sg) {
      b.cyl(0.1, 0.1, 3.1, s * 2.1, 1.55, 1.2, GOLD);
      b.box(0.14, 3, 1.4, s * 2.1, 1.5, -0.6, 0xf2dcb8, 0, 0, 0, 0.02, 0.05);
    }
    for (let k = 0; k < 9; k++) {
      b.box(0.53, 0.1, 3.5, -2.12 + k * 0.53, 3.25, 0.15, k % 2 ? CREAM : c, 0.2, 0, 0, 0.01, 0.04);
      b.cyl(0.265, 0.265, 0.08, -2.12 + k * 0.53, 2.85, 1.86, k % 2 ? CREAM : c, 16, PI / 2);
      bulb(l, -2.12 + k * 0.53, 3.02, 1.95, k, 0.08);
    }
    f(b, l);
  });
  at(g, x, z, 0, ry);
  obb(FX + x, FZ + z, 4.6, 3.2, ry, 3.4);
};
/** Где стоят лавки: x, z, поворот к площади. */
export const BOOTHS = { sweet: [-15, 27, 2.6], rings: [15.5, 27, -2.6], luck: [-30, 6, 1.45], toys: [-26, 19, 2.1] };
booth(BOOTHS.sweet[0], BOOTHS.sweet[1], BOOTHS.sweet[2], PINK, (b) => {
  for (let k = 0; k < 7; k++) {
    // сахарная вата и яблоки в карамели
    b.cyl(0.02, 0.02, 0.5, -1.7 + k * 0.56, 1.35, 0.7, 0xe8d6b0, 6);
    b.blob(0.27, -1.7 + k * 0.56, 1.78, 0.7, [0xffb7d0, 0xbfe3f5, 0xfff0c8][k % 3], { d: 3, a: 0.14 });
    b.ball(0.15, -1.7 + k * 0.56, 1.25, 0.1, 0xb8261e, 1, 3);
  }
  b.ball(0.7, 0, 4, 0.2, 0xffb7d0, V3(1, 0.9, 1), 4);
  b.cyl(0.03, 0.18, 1, 0, 3.2, 0.2, 0xe2b070, 12);
});
booth(BOOTHS.rings[0], BOOTHS.rings[1], BOOTHS.rings[2], TEAL, (b) => {
  for (let k = 0; k < 5; k++) {
    b.lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.15, 0.4],
        [0.05, 0.62],
        [0.06, 0.8],
        [0, 0.8],
      ],
      -1.5 + k * 0.75,
      1.1,
      -0.7,
      GAY[k],
      { n: 16 },
    );
    b.torus(0.2, 0.035, -1.2 + k * 0.6, 1.16, 0.75, GOLD, PI / 2);
  }
  for (let k = 0; k < 4; k++)
    b.blob(0.3, -1.4 + k * 0.95, 2.35, -1.05, [0xc98a55, 0xf2dcb6, 0x8f8a92, PINK][k], { d: 3, a: 0.06 });
});
booth(BOOTHS.luck[0], BOOTHS.luck[1], BOOTHS.luck[2], PLUM, (b, l) => {
  for (let k = 0; k < 12; k++)
    b.lathe(
      [
        [0, 0],
        [1.05, 0],
        [1.05, 0.08],
        [0, 0.08],
      ],
      0,
      2.05,
      -1.12,
      k % 2 ? CREAM : GAY[k % 8],
      { n: 2, k: 1, phi: [k * 0.5236, (k + 1) * 0.5236], rx: PI / 2 },
    );
  b.ball(0.14, 0, 2.05, -0.98, GOLD);
  for (let k = 0; k < 12; k++) bulb(l, Math.cos(k * 0.5236) * 1.12, 2.05 + Math.sin(k * 0.5236) * 1.12, -1.05, k);
  for (let k = 0; k < 14; k++)
    b.cyl(0.11, 0.11, 0.03, -1.6 + (k % 5) * 0.16, 1.13 + Math.floor(k / 5) * 0.035, 0.6 + (k % 3) * 0.14, GOLD, 14);
});
booth(BOOTHS.toys[0], BOOTHS.toys[1], BOOTHS.toys[2], BLUE, (b) => {
  for (let k = 0; k < 9; k++)
    b.lathe(
      [
        [0, 0],
        [0.16, 0],
        [0.2, 0.18],
        [0.1, 0.34],
        [0.13, 0.46],
        [0, 0.58],
      ],
      -1.7 + k * 0.42,
      1.1,
      0.4 + (k % 2) * 0.4,
      GAY[k % 8],
      { n: 14 },
    );
  for (let k = 0; k < 6; k++) b.cyl(0.02, 0.02, 0.6, -1.5 + k * 0.6, 2.2, -1.1, 0xe8d6b0, 6);
  for (let k = 0; k < 6; k++)
    for (let q = 0; q < 4; q++)
      b.ball(
        0.12,
        -1.5 + k * 0.6 + Math.cos(q * 1.57) * 0.13,
        2.5 + Math.sin(q * 1.57) * 0.13,
        -1.08,
        GAY[(k + q) % 8],
        V3(1, 1, 0.3),
        2,
      );
});
/** Помост музыкантов. */
export const STAGE = { x: -40, z: 30 };
{
  const g = pair((b, l) => {
    b.box(9, 0.9, 5.5, 0, 0.4, 0, 0xa8734c, 0, 0, 0, 0.03, 0.1);
    for (let k = 0; k < 18; k++) b.cyl(0.25, 0.25, 0.7, -4.25 + k * 0.5, 0.35, 2.72, k % 2 ? CREAM : RED, 14);
    for (const s of sg) {
      b.cyl(0.14, 0.16, 5, s * 4.2, 2.9, 2.3, GOLD);
      b.cyl(0.14, 0.16, 5, s * 4.2, 2.9, -2.3, GOLD);
      b.lathe(
        [
          [0.5, 0],
          [0.3, 2],
          [0.6, 4.2],
        ],
        s * 4.1,
        0.9,
        -1.9,
        RED,
        { n: 18, fold: [7, 0.12], all: 1 },
      );
    }
    b.box(8.6, 4.2, 0.1, 0, 3, -2.5, 0x3a4a86, 0, 0, 0, 0.01, 0.03);
    for (let k = 0; k < 26; k++)
      l.ball(0.05 + (k % 3) * 0.03, Math.sin(k * 5.1) * 4, 1.6 + ((k * 0.618) % 1) * 3, -2.42, 0xffe6a8, 1, 1, -1);
    b.roof(9.4, 5.8, 1.5, 5.3, TEAL, { ts: 0.6, ov: 0.3 });
    for (let k = 0; k < 15; k++) bulb(l, -4.3 + k * 0.615, 5.15, 2.75, k, 0.1);
    // барабан и пюпитр
    b.cyl(0.55, 0.55, 0.7, 2.4, 1.3, -0.6, RED, 26);
    b.cyl(0.57, 0.57, 0.06, 2.4, 1.68, -0.6, CREAM, 26);
  });
  at(g, STAGE.x, STAGE.z, 0, 2.2);
  obb(FX + STAGE.x, FZ + STAGE.z, 9, 5.5, 2.2, 6);
}
/** Воздушный шар на привязи. */
const balloon = pair((b) => {
  for (let k = 0; k < 16; k++)
    b.lathe(
      [
        [0.9, 0],
        [2.4, 2],
        [3.5, 4.6],
        [2.9, 7],
        [1.2, 8.2],
        [0, 8.4],
      ],
      0,
      2.4,
      0,
      GAY[k % 8],
      { n: 3, k: 4, phi: [k * 0.3927, (k + 1) * 0.3927], j: 0.01 },
    );
  b.box(1.5, 1, 1.5, 0, 0, 0, 0xb07f50, 0, 0, 0, 0.03, 0.14);
  b.torus(0.9, 0.08, 0, 0.5, 0, 0x8a5c3a, PI / 2);
  for (const s of sg)
    for (const q of sg)
      b.tube(
        [
          [s * 0.7, 0.45, q * 0.7],
          [s * 0.66, 2.5, q * 0.66],
        ],
        0.03,
        0.03,
        0xe8d6b0,
        { n: 5, m: 1 },
      );
});
at(balloon, 42, -46, 9);
{
  const b = new GB(),
    l = new GB(),
    N = 14,
    R = 37,
    post = (k: number) => [Math.sin((k / N) * 2 * PI + 0.22) * R, Math.cos((k / N) * 2 * PI + 0.22) * R];
  const line = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    sag: number,
    n: number,
    i: number,
  ) => {
    const p = (t: number) => [lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * PI) * sag, lerp(z0, z1, t)];
    b.tube([p(0), p(0.25), p(0.5), p(0.75), p(1)], 0.02, 0.02, 0x6a5a50, { n: 4, m: 10 });
    const a = Math.atan2(x1 - x0, z1 - z0) + PI / 2;
    for (let k = 1; k < n; k++) {
      const [x, y, z] = p(k / n);
      if (k % 2) b.prism(0.44, -0.5, 0.02, x, y, z, GAY[(k + i) % 8], a);
      else bulb(l, x, y - 0.1, z, k, 0.1);
    }
  };
  for (let k = 0; k < N; k++) {
    const [x, z] = post(k),
      [u, v] = post(k + 1);
    b.cyl(0.11, 0.15, 5.6, x, 2.8, z, k % 2 ? RED : TEAL, 14);
    b.ball(0.26, x, 5.7, z, GOLD);
    circ(FX + x, FZ + z, 0.25);
    if (k !== N - 1) line(x, 5.5, z, u, 5.5, v, 1, 16, k);
    line(x, 5.5, z, Math.sin((k / N) * 2 * PI + 0.22) * 5.6, 6.9, Math.cos((k / N) * 2 * PI + 0.22) * 5.6, 2.1, 30, k);
  }
  // клумбы вокруг площади
  const Q = mul(5);
  for (let k = 0; k < 22; k++) {
    const a = k * 0.2856 + 0.1,
      r = 41 + Q() * 3,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    if (z > 30 && Math.abs(x) < 12) continue;
    for (let q = 0; q < 16; q++) {
      const X = x + (Q() - 0.5) * 2.4,
        Z = z + (Q() - 0.5) * 2.4;
      b.ball(0.2, X, 0.1, Z, 0x4f7f3a, V3(1.2, 0.9, 1.2), 1, 0.1);
      b.flower(X, 0.34, Z, GAY[(k + (q % 2) * 3) % 8], 2.4);
    }
  }
  const g = new T.Group();
  g.add(b.mesh(), l.mesh(false, matL));
  at(g, 0, 0);
}
/* ---------- связка шаров у продавца ---------- */
export const BALLOONS = [8, 35];
const bunch = pair((b) => {
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4,
      r = 0.22 * Math.sqrt(k),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = 3.3 - r * r * 0.7 + (k % 3) * 0.2;
    b.ball(0.3, x, y, z, GAY[k % 8], V3(0.9, 1.12, 0.9), 3, 0);
    b.tube(
      [
        [x, y - 0.33, z],
        [x * 0.3, 1.9, z * 0.3],
        [0, 1.1, 0],
      ],
      0.008,
      0.008,
      0xe8e0d0,
      { n: 3, m: 4 },
    );
  }
});
at(bunch, BALLOONS[0] + 0.45, BALLOONS[1]);

/* ---------- широкая дорога и врата ---------- */
{
  const b = new GB(),
    l = new GB();
  // фонари, бордюр и клумбы идут точно вдоль дороги
  let run = 0;
  for (let i = 1; i < WIDE_ROAD.length; i++) {
    const [p, q] = [WIDE_ROAD[i - 1], WIDE_ROAD[i]],
      L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      dx = (q[0] - p[0]) / L,
      dz = (q[1] - p[1]) / L,
      a = Math.atan2(dx, dz);
    for (let d = 0; d < L; d += 1.55) {
      const x = p[0] + dx * d,
        z = p[1] + dz * d;
      for (const s of sg) {
        const X = x - dz * s * 5.5,
          Z = z + dx * s * 5.5,
          // у площади Заречья и развилок бордюр не мешает ходить
          y = hAt(X, Z);
        if (Math.hypot(X - 150, Z + 5) < 14 || Math.abs(Z + 146) < 2) continue;
        b.box(0.4, 0.34, 1.42, X, y + 0.05, Z, 0xd8ccb6, 0, a, 0, 0.05, 0.08);
      }
    }
    run += L;
    if (run > 13) {
      run = 0;
      for (const s of sg) {
        const X = q[0] - dz * s * 6.6,
          Z = q[1] + dx * s * 6.6;
        if (Math.hypot(X - 150, Z + 5) < 20 || Math.abs(Z + 146) < 5) continue;
        const y = hAt(X, Z);
        b.lathe(
          [
            [0, 0],
            [0.34, 0],
            [0.28, 0.25],
            [0.11, 0.5],
            [0.09, 3.6],
            [0.2, 3.75],
            [0, 3.8],
          ],
          X,
          y,
          Z,
          0x39404e,
          { n: 16, k: 2 },
        );
        for (const e of sg) {
          b.tube(
            [
              [X, y + 3.3, Z],
              [X + dz * e * 0.5, y + 3.75, Z - dx * e * 0.5],
              [X + dz * e * 0.8, y + 3.5, Z - dx * e * 0.8],
            ],
            0.04,
            0.03,
            0x39404e,
            { n: 6 },
          );
          l.ball(0.22, X + dz * e * 0.8, y + 3.25, Z - dx * e * 0.8, 0xffd98a, V3(1, 1.15, 1), 2, -1);
        }
        // вымпел с золотой каймой
        b.box(
          0.06,
          1.7,
          0.8,
          X - dz * s * 0.1,
          y + 2.2,
          Z + dx * s * 0.1,
          [RED, PLUM, TEAL][i % 3],
          0,
          a + PI / 2,
          0,
          0.01,
          0.02,
        );
        b.ball(0.5, X + dx * 1.2, y + 0.1, Z + dz * 1.2, 0x4f7f3a, V3(1.3, 0.7, 1.3), 2, 0.1);
        for (let k = 0; k < 7; k++)
          b.flower(
            X + dx * 1.2 + Math.cos(k * 2.4) * 0.45,
            y + 0.46,
            Z + dz * 1.2 + Math.sin(k * 2.4) * 0.45,
            GAY[(i + k) % 8],
            2.4,
          );
        circ(X, Z, 0.3);
      }
    }
  }
  sc.add(b.chunks(50, matB), l.mesh(false, winM));
  // вывеска на арке
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 160;
  const x = c.getContext('2d')!;
  x.fillStyle = '#7a2f3c';
  x.fillRect(0, 0, 1024, 160);
  x.strokeStyle = '#f2c65a';
  x.lineWidth = 12;
  x.strokeRect(10, 10, 1004, 140);
  const text = () => {
    x.fillStyle = '#7a2f3c';
    x.fillRect(22, 22, 980, 116);
    x.fillStyle = '#ffe3a0';
    x.font = '700 84px Philosopher, Georgia, serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('ГОРОД ДОВОЛЬСТВА', 512, 84);
  };
  text();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  document.fonts?.load('700 84px Philosopher').then(() => {
    text();
    t.needsUpdate = true;
  });
  const g = new T.Group();
  for (const s of sg) {
    const m = new T.Mesh(new T.PlaneGeometry(10.4, 1.62), new T.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    m.position.z = s * 0.12;
    m.rotation.y = s > 0 ? 0 : PI;
    g.add(m);
  }
  g.position.set(190, hAt(190, -146) + 10.6, -146);
  sc.add(g);
}

/* ---------- салют и конфетти ---------- */
const N = coarse ? 360 : 900;
const fp = new Float32Array(N * 3).fill(-99);
const fc = new Float32Array(N * 3);
const fv = Array.from({ length: N }, () => [0, 0, 0, 0, 0]);
const fg = new T.BufferGeometry();
fg.setAttribute('position', new T.BufferAttribute(fp, 3));
fg.setAttribute('color', new T.BufferAttribute(fc, 3));
const fire = new T.Points(
  fg,
  new T.PointsMaterial({
    size: 0.5,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  }),
);
fire.frustumCulled = false;
sc.add(fire);
let nextP = 0;
let boomIn = 1;
const tint = new T.Color();
function burst(dark: number) {
  const x = FX + (Math.random() - 0.5) * 70,
    z = FZ - 20 + (Math.random() - 0.5) * 60,
    y = GY + 24 + Math.random() * 16,
    hue = Math.random(),
    n = Math.round(N / 7);
  for (let i = 0; i < n; i++) {
    const k = (nextP = (nextP + 1) % N),
      u = Math.random() * 2 - 1,
      a = Math.random() * 6.3,
      v = (7 + Math.random() * 2.4) * (i % 5 ? 1 : 0.5),
      w = Math.sqrt(1 - u * u);
    fp.set([x, y, z], k * 3);
    fv[k] = [Math.cos(a) * w * v, u * v, Math.sin(a) * w * v, 1.5 + Math.random() * 0.8, 0];
    tint.setHSL((hue + (i % 2) * 0.12) % 1, 0.9, 0.6).multiplyScalar(0.5 + dark * 2.4);
    fc.set([tint.r, tint.g, tint.b], k * 3);
  }
}

/** Где место на аттракционе в этот миг: x, y, z и куда лицом. */
const v1 = V3(0, 0, 0),
  v2 = V3(0, 0, 0);
const CAR = 7.2;
const carU = (t: number, k: number) => {
  // медленно в гору, быстро вниз
  const u = (((t * CAR) / TRACK) % 1) + 1 - (k * 1.75) / TRACK;
  return u % 1;
};
export const seats = {
  carousel(t: number, k = 0) {
    const a = t * 0.55 + (k / CAROUSEL.n) * 2 * PI;
    return [
      FX + Math.cos(a) * CAROUSEL.r,
      GY + 1.52 + Math.sin(t * 2.1 + k * 1.7) * 0.32,
      FZ + Math.sin(a) * CAROUSEL.r,
      -a,
    ];
  },
  wheel(t: number, k = 0) {
    const a = t * 0.17 + (k / WHEEL.n) * 2 * PI - PI / 2;
    return [FX + WHEEL.x + Math.cos(a) * WHEEL.r, GY + WHEEL.h + Math.sin(a) * WHEEL.r - 1.75, FZ + WHEEL.z, 0];
  },
  swing(t: number, k = 0) {
    const a = t * 1.05 + (k / SWING.n) * 2 * PI,
      r = 3.7 + Math.sin(0.72) * 5.4;
    return [FX + SWING.x + Math.cos(a) * r, GY + 9.3 - Math.cos(0.72) * 5.4, FZ + SWING.z + Math.sin(a) * r, -a];
  },
  ship(t: number) {
    const a = Math.sin(t * 1.25) * 0.95,
      r = SHIP.l - 0.35;
    return [FX + SHIP.x, GY + SHIP.h - Math.cos(a) * r, FZ + SHIP.z - Math.sin(a) * r - 1, 0, -a];
  },
  slide(t: number) {
    const [x, y, z, yaw] = slideAt(Math.min(1, Math.max(0, t)));
    return [FX + x, GY + y + 0.3, FZ + z, yaw, 0];
  },
  coaster(t: number, k = 0) {
    const u = carU(t, k);
    track.getPointAt(u, v1);
    track.getTangentAt(u, v2);
    return [FX + v1.x, GY + v1.y + 0.5, FZ + v1.z, Math.atan2(v2.x, v2.z), Math.asin(v2.y)];
  },
};
const rock = (t: number) => Math.sin(t * 1.25) * 0.95;
export type Seat = keyof typeof seats;
/** Крутить всё, что крутится. near: насколько герой близко, dark: ночь. */
export function fairAnim(t: number, dt: number, near: boolean, dark: number) {
  all.visible = near;
  fire.visible = near;
  if (!near) return;
  spin.rotation.y = -t * 0.55;
  horses.forEach((h, k) => {
    const a = (k / CAROUSEL.n) * 2 * PI;
    h.position.set(Math.cos(a) * CAROUSEL.r, 1.62 + Math.sin(t * 2.1 + k * 1.7) * 0.32, Math.sin(a) * CAROUSEL.r);
    h.rotation.y = -a;
  });
  wheel.rotation.z = t * 0.17;
  cabins.forEach((g, k) => {
    const [x, y, z] = seats.wheel(t, k);
    g.position.set(x, y + 1.75, z);
    g.rotation.z = Math.sin(t * 0.9 + k) * 0.04;
  });
  twirl.rotation.y = -t * 1.05;
  chairs.forEach((g, k) => {
    const a = (k / SWING.n) * 2 * PI;
    g.position.set(Math.cos(a) * 3.7, -0.2, Math.sin(a) * 3.7);
    g.rotation.set(0, -a, 0.72 + Math.sin(t * 1.3 + k) * 0.03, 'YXZ');
  });
  cars.forEach((g, k) => {
    const [x, y, z, yaw, up] = seats.coaster(t, k);
    g.position.set(x, y - 0.45, z);
    g.rotation.set(-up, yaw, 0, 'YXZ');
  });
  ship.rotation.z = rock(t);
  balloon.position.y = GY + 9 + Math.sin(t * 0.4) * 1.4;
  balloon.rotation.y = t * 0.06;
  bunch.rotation.z = Math.sin(t * 1.2) * 0.05;
  boomIn -= dt;
  if (boomIn < 0) {
    boomIn = lerp(7, 1.1, ss(0.2, 0.8, dark)) * (0.6 + Math.random() * 0.8);
    burst(dark);
  }
  for (let k = 0; k < N; k++) {
    const v = fv[k];
    if (v[3] <= 0) continue;
    v[3] -= dt;
    v[1] -= dt * 3.4;
    const drag = Math.exp(-dt * 1.3);
    for (let q = 0; q < 3; q++) {
      v[q] *= drag;
      fp[k * 3 + q] += v[q] * dt;
    }
    if (v[3] < 0.5) for (let q = 0; q < 3; q++) fc[k * 3 + q] *= 1 - dt * 4;
    if (v[3] <= 0) fp[k * 3 + 1] = -99;
  }
  fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
}
