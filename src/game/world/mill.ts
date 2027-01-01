/** Мельница: высокая башня, крылья проходят над входом с запасом. */
import type * as T from 'three';
import { mul, PI, sg } from '../core/math';
import { C } from '../core/paint';
import { KIND, M4, V3 } from '../core/shapes';
import { casement, doorway } from './house';
import { B, W } from './kit';
import { circ, hAt, MILL } from './layout';
import { shingles, wood } from './yard';

const OAK = 0x5f4632;
export function mill() {
  const R = mul(62);
  const { hub } = MILL;
  B.at(MILL.x, hAt(MILL.x, MILL.z), MILL.z);
  // каменный низ
  B.as(KIND.stone, () =>
    B.lathe(
      [
        [3.7, -0.8],
        [3.6, 0.8],
        [3.42, 2.55],
        [3.2, 2.62],
      ],
      0,
      0,
      0,
      0xb9ae9c,
      { n: 48, k: 2, round: 3.4 },
    ),
  );
  B.as(KIND.cut, () => B.cyl(3.5, 3.5, 0.2, 0, 2.62, 0, 0xc4b9a6, 48, 0, 0, 0, -1, 0.06));
  B.as(KIND.plaster, () =>
    B.lathe(
      [
        [3.22, 2.6],
        [3.02, 4],
        [2.66, 6.6],
        [2.36, 9],
        [2.28, hub + 0.1],
      ],
      0,
      0,
      0,
      0xddd2bc,
      { n: 48, k: 3, round: 2.8 },
    ),
  );
  B.cyl(2.22, 2.22, 0.1, 0, hub + 0.06, 0, 0x2a211a, 30);
  B.as(KIND.wood, () => {
    for (const [r, h] of [
      [2.82, 5.5],
      [2.31, hub],
    ])
      B.torus(r - 0.02, 0.1, 0, h, 0, OAK, PI / 2);
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * 2 * PI;
      B.box(0.12, 0.14, 0.72, Math.sin(a) * 2.42, hub + 0.2, Math.cos(a) * 2.42, OAK, 0.1, a, 0, 0.1, 0.01);
    }
  });
  shingles(
    B,
    [
      [2.85, 0],
      [2.3, 0.75],
      [1.55, 1.75],
      [0.7, 2.75],
      [0.05, 3.3],
    ],
    hub + 0.24,
    0x8a5a4a,
    0.32,
  );
  // флюгер
  B.as(KIND.iron, () => {
    B.cyl(0.02, 0.035, 1.1, 0, hub + 3.9, 0, 0x3d3b3a, 8);
    B.ball(0.07, 0, hub + 3.6, 0, 0x3d3b3a, 1, 2, -1);
    B.box(0.62, 0.04, 0.02, 0, hub + 4.15, 0, 0x3d3b3a, 0, 0.5, 0, 0, 0.005);
    B.box(0.16, 0.16, 0.02, 0.22, hub + 4.2, -0.12, 0x3d3b3a, 0, 0.5, 0.8, 0, 0.005);
  });
  // ось крыльев в деревянном коробе
  B.as(KIND.wood, () => {
    B.cyl(0.2, 0.24, 1.9, 0, hub, MILL.out - 0.9, OAK, 16, PI / 2);
    B.box(1, 1, 1.5, 0, hub + 0.12, 2.0, 0x6b5038, 0, 0, 0, 0.1, 0.03);
    B.box(1.16, 0.09, 1.7, 0, hub + 0.66, 2.05, 0x584230, 0, 0, 0, 0.1, 0.02);
  });
  // хвост: им шапку поворачивают к ветру
  B.as(KIND.wood, () => {
    for (const s of sg)
      B.tube(
        [
          [s * 1.3, hub + 0.5, -2.1],
          [s * 0.5, 5.4, -4.6],
          [0, 1, -6.4],
        ],
        0.1,
        0.09,
        0x6b5038,
        { n: 9, m: 6 },
      );
    B.tube(
      [
        [0, hub + 0.6, -2.3],
        [0, 1, -6.4],
      ],
      0.13,
      0.1,
      0x6b5038,
      { n: 10, m: 4 },
    );
    wood(B, 1.5, 0.12, 0.12, 0, 4.6, -4.55, 0x6b5038);
    B.cyl(0.12, 0.14, 1.5, 0, 0.5, -6.5, 0x6b5038, 12);
    B.torus(0.55, 0.05, 0, 1.15, -6.62, 0x6b5038, 0);
    for (let k = 0; k < 3; k++) B.box(1.1, 0.06, 0.05, 0, 1.15, -6.62, 0x6b5038, 0, 0, (k * PI) / 3, 0.05, 0.01);
  });
  doorway(B, 1.15, 2.1, 3.56);
  // над дверью навес, до крыльев далеко
  B.as(KIND.wood, () => {
    for (let k = 0; k < 9; k++)
      wood(B, 0.2, 0.035, 1.1, -0.84 + k * 0.21, 2.92 + (k % 2) * 0.015, 3.72, 0x6d5842, 0.42);
    for (const s of sg) wood(B, 0.09, 0.09, 0.95, s * 0.82, 2.62, 3.62, OAK, 0.9);
  });
  for (const [a, y, r] of [
    [1.15, 4.3, 3],
    [-1.15, 4.3, 3],
    [PI, 4.3, 3],
    [1.9, 7.6, 2.54],
    [-1.9, 7.6, 2.54],
    [PI, 7.9, 2.52],
  ]) {
    const own: T.Matrix4 = B.m!;
    B.m = W.m = own.clone().multiply(M4(0, 0, 0, 0, a, 0));
    casement(B, W, 0, y, r, 0.66, 0.86);
    B.m = own;
  }
  // жернов у стены, мешки с мукой
  const own: T.Matrix4 = B.m!;
  B.m = own.clone().multiply(M4(-2.6, 0.62, 3.1, -0.2, -0.7, 0));
  B.as(KIND.cut, () => B.torus(0.42, 0.2, 0, 0, 0, 0xa89c88, 0, 0));
  B.m = own;
  B.as(KIND.cloth, () => {
    for (const [x, z, t] of [
      [2.3, 3.5, 0.2],
      [3, 3, 0.9],
      [2.75, 3.75, 1.7],
    ]) {
      B.blob(0.36, x, 0.36, z, C(0xcdbfa2).multiplyScalar(0.9 + R() * 0.2), {
        s: V3(0.9, 1.15, 0.8),
        a: 0.1,
        j: -1,
        sd: t * 9,
      });
      B.cyl(0.08, 0.13, 0.16, x, 0.82, z, 0xc2b394, 10, 0, t, 0.1, -1);
    }
  });
  B.m = W.m = null;
  circ(MILL.x, MILL.z, 3.6);
  circ(MILL.x, MILL.z - 6.4, 0.5);
}
