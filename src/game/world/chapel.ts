/** Часовня на лугу: от развалин до освящения. */
import * as T from 'three';
import { PI, sg } from '../core/math';
import { sc } from '../core/render';
import { matB, winM } from '../core/solid';
import { GB, KIND, V3 } from '../core/shapes';
import { S } from '../state';
import { FLW } from './kit';
import { wood } from './yard';
import { CHAPEL, hAt, obb } from './layout';

const [X, Z] = CHAPEL;
const Y = hAt(X, Z);
/** Ширина, длина и высота стен. Дверь смотрит на запад, к дороге. */
const W = 5;
const L = 6.6;
const H = 3.4;
const STONE = [0xd8cfc0, 0xcdc3b4, 0xe2d9ca];
const wall = obb(X, Z, L + 0.4, W + 0.4, 0, 1.4);

const layer = (f: (b: GB, lit: GB) => void) => {
  const b = new GB(true).at(X, Y, Z, -PI / 2);
  const lit = new GB().at(X, Y, Z, -PI / 2);
  f(b, lit);
  const g = new T.Group();
  g.add(b.mesh(true, matB));
  if (lit.q.length) g.add(lit.mesh(false, winM));
  sc.add(g);
  return g;
};
/** Кладка вдоль стены: top возвращает высоту в точке. */
const bricks = (b: GB, top: (x: number, z: number) => number) => {
  const row = (x0: number, z0: number, x1: number, z1: number, side: boolean) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.72);
    for (let r = 0; r * 0.42 < H; r++)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5 + (r % 2 ? 0.22 : -0.22)) / n;
        const x = x0 + (x1 - x0) * t;
        const z = z0 + (z1 - z0) * t;
        const y = r * 0.42 + 0.3;
        // проём двери
        if (z > L / 2 - 0.1 && Math.abs(x) < 0.85 && y < 2.3) continue;
        if (y > top(x, z)) continue;
        b.box(side ? 0.5 : 0.76, 0.4, side ? 0.76 : 0.5, x, y, z, STONE[(r * 3 + k) % 3], 0, 0, 0, 0.05, 0.05);
      }
  };
  row(-W / 2, L / 2, W / 2, L / 2, false);
  row(-W / 2, -L / 2, W / 2, -L / 2, false);
  row(-W / 2, -L / 2, -W / 2, L / 2, true);
  row(W / 2, -L / 2, W / 2, L / 2, true);
};

const LAYERS: [T.Object3D, (s: number) => boolean][] = [
  [
    layer((b) => {
      b.box(W + 0.9, 0.3, L + 0.9, 0, 0.05, 0, 0xc6bdb0, 0, 0, 0, 0.03, 0.14);
      b.box(1.9, 0.24, 1, 0, 0.1, L / 2 + 0.85, 0xd6cec2, 0, 0, 0, 0.03, 0.1);
    }),
    () => true,
  ],
  [
    layer((b) => {
      bricks(b, (x, z) => 0.95 + 1.1 * Math.abs(Math.sin(x * 1.3 + z * 0.9)) + (x < 0 && z < 0 ? 0.9 : 0));
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4;
        const r = 3.9 + (k % 4) * 0.5;
        b.blob(0.3 + (k % 3) * 0.1, Math.cos(a) * r, 0.1, Math.sin(a) * r * 1.1, STONE[k % 3], {
          d: 3,
          s: V3(1.2, 0.8, 1),
        });
      }
      for (let k = 0; k < 11; k++) {
        const a = k * 1.7;
        b.blob(0.34, Math.cos(a) * 2.6, 0.35 + (k % 3) * 0.3, Math.sin(a) * 3.4, 0x9ccc7a, {
          d: 3,
          s: V3(1.2, 0.6, 1.1),
        });
      }
      b.tube(
        [
          [-1.6, 0.3, -1],
          [0, 0.9, 0.4],
          [1.8, 1.9, 1.4],
        ],
        0.14,
        0.12,
        0x9a7a60,
      );
      b.tube(
        [
          [1.4, 0.3, -2],
          [0.4, 0.6, -0.6],
          [-1.2, 1.3, 1],
        ],
        0.13,
        0.12,
        0xa98668,
      );
      b.box(0.16, 1.3, 0.16, 0, 1, -2.2, 0x9a7a60, 0, 0, 0.25);
      b.box(0.8, 0.16, 0.16, -0.06, 1.3, -2.2, 0x9a7a60, 0, 0, 0.25);
    }),
    (s) => s === 0,
  ],
  [
    layer((b) => {
      bricks(b, () => 9);
      b.torus(0.92, 0.17, 0, 2.1, L / 2 + 0.05, 0xefe6d6, 0, 0, 0, 0.02, PI);
      for (const s of sg) {
        b.box(0.34, 2, 0.5, s * 0.92, 1.1, L / 2 + 0.05, 0xefe6d6, 0, 0, 0, 0.02, 0.1);
        for (const q of sg) b.cyl(0.3, 0.36, H + 0.3, (s * W) / 2, H / 2 + 0.15, (q * L) / 2, 0xe6dccb);
      }
    }),
    (s) => s > 0,
  ],
  [
    // леса, пока идёт стройка
    layer((b) => {
      for (const q of [-2.6, 0, 2.6])
        for (const x of [W / 2 + 0.55, W / 2 + 1.5]) b.cyl(0.06, 0.07, 3.6, x, 1.7, q, 0xc79f72);
      for (const y of [1.5, 3]) b.box(1.15, 0.09, 5.9, W / 2 + 1.02, y, 0, 0xd8ae7c, 0, 0, 0, 0.03, 0.03);
      b.tube(
        [
          [W / 2 + 1.5, 0.1, -2.6],
          [W / 2 + 1.5, 3, 0],
        ],
        0.05,
        0.05,
        0xc79f72,
        { m: 1 },
      );
      for (let k = 0; k < 7; k++)
        b.cyl(
          0.13,
          0.13,
          2.6,
          -W / 2 - 1.5 + (k % 4) * 0.28 - (k > 3 ? -0.14 : 0),
          0.15 + (k > 3 ? 0.24 : 0),
          -0.6,
          0xb98a5c,
          0,
          PI / 2,
        );
    }),
    (s) => s > 0 && s < 4,
  ],
  [
    layer((b) => {
      b.prism(W + 0.1, 1.9, L + 0.3, 0, H + 0.1, 0, 0xf3ead9, 0, 0.02);
      // конёк крыши идёт вдоль часовни
      const own = b.m!;
      b.m = own.clone().multiply(new T.Matrix4().makeRotationY(PI / 2));
      b.roof(L + 1, W, 1.95, H + 0.12, 0x8fb7d6);
      b.m = own;
    }),
    (s) => s > 1,
  ],
  [
    layer((b, lit) => {
      for (let k = 0; k < 8; k++) {
        const x = -0.66 + k * 0.188;
        const h = 1.95 + Math.sqrt(0.5625 - x * x);
        wood(b, 0.18, h, 0.08, x, 0.15 + h / 2, L / 2 + 0.08, 0x6b4e36);
      }
      b.as(KIND.iron, () => {
        for (const y of [0.7, 1.9]) for (const s of sg) b.box(0.6, 0.06, 0.02, s * 0.4, y, L / 2 + 0.13, 0x3d3b3a);
      });
      for (const s of sg) b.ball(0.06, s * 0.12, 1.25, L / 2 + 0.2, 0xffd25a);
      b.cross(0.62, 0, 1.5, L / 2 + 0.17, 0xffd25a);
      b.torus(0.56, 0.1, 0, H + 0.85, L / 2 + 0.16, 0xfffaf0);
      const petals = [0xff8f9c, 0xffd766, 0x8fc4f0, 0xb79cf0, 0xa6dc8e, 0xffb27a];
      petals.forEach((c, k) =>
        lit.ball(
          0.19,
          Math.cos(k * 1.047) * 0.29,
          H + 0.85 + Math.sin(k * 1.047) * 0.29,
          L / 2 + 0.17,
          c,
          V3(1, 1, 0.3),
          3,
          0.01,
        ),
      );
      lit.ball(0.14, 0, H + 0.85, L / 2 + 0.2, 0xfff3c8, V3(1, 1, 0.4), 3);
      for (const s of sg)
        for (const q of [-1.7, 1.2]) {
          const x = s * (W / 2 + 0.27);
          lit.box(0.08, 1.3, 0.62, x, 1.75, q, q < 0 ? 0x9fd0f4 : 0xffdf96, 0, 0, 0, 0.02, 0.03);
          lit.cyl(0.31, 0.31, 0.08, x, 2.4, q, 0xffb7c2, 0, 0, 0, PI / 2, 0.01);
          for (const t of sg) b.box(0.14, 1.4, 0.1, x, 1.75, q + t * 0.37, 0xfffaf0, 0, 0, 0, 0.02, 0.04);
          b.torus(0.37, 0.06, x, 2.42, q, 0xfffaf0, 0, PI / 2, 0, 0.02, PI);
          b.box(0.2, 0.12, 0.95, x, 1.05, q, 0xfffaf0, 0, 0, 0, 0.02, 0.04);
        }
    }),
    (s) => s > 2,
  ],
  [
    layer((b, lit) => {
      const y = H + 2;
      for (const s of sg) for (const q of sg) b.box(0.18, 1.5, 0.18, s * 0.5, y + 0.65, 1.9 + q * 0.5, 0xfffaf0);
      b.box(1.4, 0.16, 1.4, 0, y + 0.02, 1.9, 0xfffaf0, 0, 0, 0, 0.02, 0.06);
      b.lathe(
        [
          [0, 0],
          [0.95, 0],
          [0.6, 0.5],
          [0.2, 1.1],
          [0, 1.25],
        ],
        0,
        y + 1.4,
        1.9,
        0x8fb7d6,
        { n: 28, k: 2 },
      );
      b.cross(0.8, 0, y + 2.55, 1.9, 0xffd25a);
      b.lathe(
        [
          [0, 0],
          [0.34, 0],
          [0.3, 0.14],
          [0.2, 0.42],
          [0, 0.52],
        ],
        0,
        y + 0.55,
        1.9,
        0xf0b95a,
      );
      for (const s of sg) {
        for (let k = 0; k < 9; k++) {
          const a = k * 0.7;
          b.ball(
            0.24,
            s * 1.9 + Math.cos(a) * 0.5,
            0.2 + (k % 3) * 0.12,
            L / 2 + 0.75 + Math.sin(a) * 0.3,
            0x8cc46a,
            V3(1.1, 0.8, 1),
            2,
          );
          b.flower(s * 1.9 + Math.cos(a) * 0.55, 0.5 + (k % 3) * 0.1, L / 2 + 0.9 + Math.sin(a) * 0.3, FLW[k % 4], 2.3);
        }
        b.cyl(0.07, 0.09, 1.7, s * 1.25, 0.95, L / 2 + 1, 0xe0b34e);
        lit.ball(0.15, s * 1.25, 1.95, L / 2 + 1, 0xffe2a0, V3(1, 1.2, 1), 3);
      }
    }),
    (s) => s > 3,
  ],
];

export function syncChapel() {
  for (const [mesh, when] of LAYERS) mesh.visible = when(S.ch.s);
  wall.h = S.ch.s > 1 ? H + 2 : S.ch.s ? H : 1.4;
}
