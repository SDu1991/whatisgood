/** Пять дальних деревень. Дома собраны из шести образцов: копии делят одну геометрию, поэтому дёшевы. */
import * as T from 'three';
import { mul, PI, sg } from '../core/math';
import { C } from '../core/paint';
import { sc } from '../core/render';
import { matB, winM } from '../core/solid';
import { FINE, GB, KIND, V3 } from '../core/shapes';
import { house, type House } from './house';
import { B, FLW } from './kit';
import { circ, hAt, HAMLETS, obb } from './layout';
import { fence } from './villages';
import { haystack, stall, wayside, well, wicker, wood } from './yard';

/** Образцы: чуть разный номер меняет кладку, цветы у окон и раскладку балок. */
const KINDS: House[] = [
  { w: 7, d: 6, r: 0xb0b06e, s: 0x6f8f5a },
  { w: 6, d: 5.4, r: 0x8a6a52, s: 0x5f7f9a, c: 0xf0e6d2 },
  { w: 8, d: 6, r: 0xa85a44, s: 0x4f7a6a },
  { w: 6, d: 5, r: 0xb0b06e, s: 0x9a5a4a, c: 0xe8dcc4 },
  { w: 5.6, d: 5, h: 2.8, r: 0x7a6a5a, c: 0xcfb08a },
  { w: 7.4, d: 6, r: 0x96604a, s: 0x7a5a8a, c: 0xfaf1e2 },
];
const made: (T.Group | undefined)[] = [];
const sample = (k: number) =>
  (made[k] ??= (() => {
    const b = new GB(true);
    const w = new GB();
    const x = k * 0.34;
    const back = new T.Matrix4().makeTranslation(-x, -hAt(x, 0), 0);
    house(x, 0, 0, KINDS[k], b, w);
    const g = b.chunks(400, matB);
    g.add(w.mesh(false, winM));
    for (const m of g.children) (m as T.Mesh).geometry.applyMatrix4(back);
    return g;
  })());
/** Дома деревень: [x, z]. */
export const HAMLET_HOUSES: number[][] = [];
/** Деревня: колодец и дома от её середины, [dx, dz, образец]. */
const PLAN: Record<string, { well: number[]; homes: number[][] }> = {
  Ельники: {
    well: [3, 6],
    homes: [
      [-16, 15, 0],
      [2, 20, 3],
      [19, 12, 1],
      [-20, -13, 3],
      [-3, -17, 4],
      [15, -20, 0],
    ],
  },
  Каменка: {
    well: [9, -4],
    homes: [
      [6, -20, 4],
      [20, -11, 1],
      [23, 4, 4],
      [-20, -3, 2],
      [-11, 12, 4],
      [4, 20, 5],
    ],
  },
  Медовка: {
    well: [1, 7],
    homes: [
      [-19, 14, 5],
      [-1, 21, 0],
      [18, 15, 2],
      [-17, -15, 3],
      [2, -18, 5],
      [19, -13, 1],
    ],
  },
  Вербы: {
    well: [8, -4],
    homes: [
      [-21, -15, 1],
      [-23, 3, 5],
      [14, -20, 3],
      [21, -3, 0],
      [-21, 20, 2],
    ],
  },
  Холмовка: {
    well: [-3, 8],
    homes: [
      [-19, 11, 2],
      [-3, 21, 5],
      [-17, -19, 0],
      [0, -17, 1],
      [17, -14, 3],
    ],
  },
};
const local = (v: { x: number; z: number }, x: number, z: number, ry = 0) =>
  B.at(v.x + x, hAt(v.x + x, v.z + z), v.z + z, ry);
for (const v of HAMLETS) {
  const { well: q, homes } = PLAN[v.name];
  for (const [dx, dz, k] of homes) {
    const [x, z] = [v.x + dx, v.z + dz];
    const ry = Math.atan2(q[0] - dx, q[1] - dz);
    for (const o of sample(k).children as T.Mesh[]) {
      const m = new T.Mesh(o.geometry, o.material);
      m.castShadow = o.castShadow;
      m.receiveShadow = o.receiveShadow;
      m.position.set(x, hAt(x, z), z);
      m.rotation.y = ry;
      m.updateMatrixWorld();
      if (!o.castShadow && o.material === matB) FINE.push(m);
      sc.add(m);
    }
    const { w = 7, d = 6, h = 3.1 } = KINDS[k];
    obb(x, z, w + 0.4, d + 0.4, ry, h + 3);
    HAMLET_HOUSES.push([x, z]);
  }
  local(v, q[0], q[1]);
  well(B, 1.1, KINDS[homes[0][2]].r!, v.x);
  circ(v.x + q[0], v.z + q[1], 1.45);
}

/* ---------- у каждой деревни своё занятие ---------- */
const R = mul(77);
function cross(v: { x: number; z: number }, x: number, z: number, ry: number) {
  local(v, x, z, ry);
  wayside(B);
  for (let k = 0; k < 11; k++) B.flower(-0.5 + k * 0.1, 0.46 + (k % 2) * 0.05, 0.53 + (k % 3) * 0.06, FLW[k % 4], 1.5);
  circ(v.x + x, v.z + z, 0.7);
}
/** Поленница: торцы кругляка, сверху дранка. */
function logs(w: number, rows: number, len: number, r = 0.16) {
  const n = Math.floor(w / (r * 2));
  B.as(KIND.wood, () => {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n - (j % 2); i++) {
        const q = r * (0.84 + R() * 0.16);
        const [x, y] = [(i - (n - 1) / 2 + (j % 2) / 2) * r * 2, r + j * r * 1.74];
        B.cyl(q, q, len * (0.94 + R() * 0.1), x, y, 0, C([0x6e5840, 0x7d664b, 0x5f4c39][(i + j) % 3]), 11, PI / 2);
        for (const s of sg) B.cyl(q * 0.9, q * 0.9, 0.012, x, y, s * len * 0.515, 0xc9a67a, 11, PI / 2);
      }
  });
}
{
  // Ельники: дрова, колода с топором, козлы
  const v = HAMLETS[0];
  for (const [x, z, ry, w, n] of [
    [-6.5, 15.5, PI, 4, 7],
    [9.5, 14.5, 2.9, 3, 6],
    [-9.5, -14, 0.3, 4, 6],
  ]) {
    local(v, x, z, ry);
    logs(w, n, 1.1);
    obb(v.x + x, v.z + z, w, 1.3, ry, 2);
  }
  local(v, 9, 6.5, 0.4);
  B.as(KIND.wood, () => {
    B.cyl(0.42, 0.5, 0.62, 0, 0.3, 0, 0x6a5540, 20);
    B.cyl(0.4, 0.4, 0.02, 0, 0.62, 0, 0xc4a277, 20);
    B.cyl(0.028, 0.034, 0.8, 0.16, 0.93, 0.02, 0x8d6c49, 8, 0, 0, -0.75);
    for (let k = 0; k < 9; k++)
      B.cyl(0.11, 0.12, 0.44, 0.9 + R() * 0.9, 0.12, R() * 1.8 - 0.9, 0x8c6f50, 7, PI / 2, R() * 3);
  });
  B.as(KIND.iron, () => B.box(0.26, 0.15, 0.04, -0.04, 0.68, 0.02, 0x6a6c70, 0, 0, -0.6, 0, 0.01));
  circ(v.x + 9, v.z + 6.5, 0.6);
  local(v, -7, 8.5, 1);
  B.as(KIND.wood, () => {
    B.cyl(0.2, 0.24, 3.4, 0, 0.95, 0, 0x6e5840, 14, 0, 0, PI / 2);
    for (const s of sg) for (const q of sg) B.cyl(0.05, 0.06, 1.5, s, 0.62, q * 0.06, 0x8a6c4c, 9, q * 0.72);
  });
  obb(v.x - 7, v.z + 8.5, 3.2, 1, 1, 1);
  cross(v, -9, 0.5, 0.3);
}
{
  // Каменка: тёсаные глыбы, плиты под навесом, недоделанный крест
  const v = HAMLETS[1];
  for (const [x, z, a, n] of [
    [15, -3, 0.3, 4],
    [-11, 1.5, 0.9, 5],
    [12, -14, 1.2, 3],
  ]) {
    local(v, x, z, a);
    B.as(KIND.cut, () => {
      for (let k = 0; k < n; k++)
        B.box(
          0.9 + R() * 0.5,
          0.5,
          0.7,
          (k % 3) * 1.4 - 1.2 + (k > 2 ? 0.6 : 0),
          0.24 + (k > 2 ? 0.52 : 0),
          R() * 0.2,
          C(0xb9ae9c).multiplyScalar(0.85 + R() * 0.2),
          0,
          (R() - 0.5) * 0.3,
          0,
          0.04,
          0.03,
        );
    });
    obb(v.x + x, v.z + z, 3.8, 1, a, 1);
  }
  local(v, 3, -10.5, 0.5);
  for (const s of sg) for (const q of sg) wood(B, 0.16, 2.6, 0.16, s * 1.9, 1.3, q * 1.3, 0x6b5038);
  B.roof(4.6, 3.4, 0.9, 2.6, 0x8a6a52, { ts: 0.42, ov: 0.2 });
  B.as(KIND.cut, () => {
    B.cross(1.9, 0, 0.55, -0.2, 0xcfc5b4);
    B.box(0.9, 0.5, 0.7, 0, 0.3, -0.2, 0xb5aa98, 0, 0, 0, 0.03, 0.03);
    for (let k = 0; k < 9; k++)
      B.blob(0.07 + R() * 0.07, R() * 2 - 1, 0.05, 0.5 + R() * 0.7, 0xc8beac, { d: 1, a: 0.3, j: -1 });
  });
  for (const s of sg) for (const q of sg) circ(v.x + 3 + s * 1.7, v.z - 10.5 + q * 1.5, 0.25);
  circ(v.x + 3, v.z - 10.7, 0.8);
  cross(v, 3.6, -3.4, 0.8);
}
{
  // Медовка: пасека с соломенными ульями
  const v = HAMLETS[2];
  for (let k = 0; k < 9; k++) {
    const [x, z] = [7.5 + (k % 3) * 2.1, 5.6 + ((k / 3) | 0) * 2.2];
    local(v, x, z, PI + R() * 0.4);
    for (const s of sg) for (const q of sg) wood(B, 0.07, 0.5, 0.07, s * 0.3, 0.24, q * 0.3, 0x7a6048);
    wood(B, 0.84, 0.07, 0.84, 0, 0.5, 0, 0x8a6c4c);
    B.as(KIND.thatch, () => {
      const t = C(0xc9a35c).multiplyScalar(0.9 + R() * 0.2);
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const r = 0.34 * Math.sqrt(Math.max(0.03, 1 - u ** 2.6));
        B.torus(r, 0.05, 0, 0.58 + i * 0.075, 0, t.clone().multiplyScalar(i % 2 ? 0.9 : 1), PI / 2);
      }
      B.ball(0.3, 0, 0.86, 0, t, V3(1, 1.05, 1), 3);
    });
    B.ball(0.06, 0, 0.66, 0.35, 0x2a1d12, V3(1.2, 0.8, 0.5), 2);
    circ(v.x + x, v.z + z, 0.45);
  }
  local(v, -7, 6.5, 2.4);
  stall(B, 0xc99a3c, 'pots', 3.2, 9);
  obb(v.x - 7, v.z + 6.5, 3.4, 1.3, 2.4, 1);
  // клумбы для пчёл
  for (let k = 0; k < 90; k++) {
    const a = R() * 2 * PI;
    const r = 1.1 + R() * 2.2;
    const [x, z] = [15.5 + Math.cos(a) * r, 5 + Math.sin(a) * r * 0.7];
    local(v, x, z);
    B.flower(0, 0.2 + R() * 0.1, 0, [0xb79cf0, 0x9a7fe0, 0xfff4fb, 0xffd766][k % 4], 1.6);
  }
  cross(v, -12, -3.4, 0.2);
}
{
  // Вербы: корзины, связки прутьев, сушилка
  const v = HAMLETS[3];
  for (const [x, z, r, h] of [
    [12.5, 2.2, 0.42, 0.5],
    [13.4, 2.7, 0.3, 0.36],
    [12.9, 3.3, 0.36, 0.4],
    [-13.5, 5.5, 0.44, 0.52],
    [-13.1, 6.5, 0.32, 0.36],
  ]) {
    local(v, x, z);
    wicker(B, r, h);
  }
  for (const [x, z, a] of [
    [11, 4.6, 0.4],
    [-14, -9, 1.9],
  ]) {
    local(v, x, z, a);
    for (const s of sg) for (const q of sg) wood(B, 0.09, 1.9, 0.09, s * 1.5, 0.85, q * 0.36, 0x7a6048, q * 0.38);
    wood(B, 3.3, 0.09, 0.09, 0, 1.72, 0, 0x7a6048);
    B.as(KIND.wood, () => {
      for (let k = 0; k < 46; k++) {
        const X = -1.45 + k * 0.064;
        const s = k % 2 ? 1 : -1;
        B.tube(
          [
            [X, 0.04, s * (0.5 + R() * 0.12)],
            [X + 0.02, 1, s * 0.22],
            [X + (R() - 0.5) * 0.1, 2.1 + R() * 0.3, s * -0.08],
          ],
          0.015,
          0.008,
          [0x8f8a4a, 0xa3793f, 0x7c8446][k % 3],
          { n: 6, m: 4 },
        );
      }
    });
    obb(v.x + x, v.z + z, 3.2, 0.9, a, 1);
  }
  cross(v, 2.6, 6.2, -1.2);
}
{
  // Холмовка: загон, стога
  const v = HAMLETS[4];
  fence(
    [
      [-27, -6],
      [-14, -11],
      [-9, -8.5],
    ].map(([x, z]) => [v.x + x, v.z + z]),
  );
  for (const [x, z] of [
    [-11, 15.5],
    [7, 13],
    [-9.5, -14.5],
  ]) {
    local(v, x, z);
    haystack(B, x);
    circ(v.x + x, v.z + z, 1.6);
  }
  cross(v, 7, -2.6, 0.6);
}
{
  // цветы вдоль заборов и старые скамейки у колодцев
  for (const v of HAMLETS) {
    const { well: q } = PLAN[v.name];
    for (const s of sg) {
      const a = Math.atan2(-q[0], -q[1]) + s * 1.25;
      const [x, z] = [q[0] + Math.sin(a) * 3.1, q[1] + Math.cos(a) * 3.1];
      local(v, x, z, a + PI);
      wood(B, 1.7, 0.09, 0.42, 0, 0.47, 0, 0x8a6c4c);
      for (const e of sg) B.as(KIND.stone, () => B.box(0.3, 0.5, 0.4, e * 0.6, 0.2, 0, 0xa69c8b, 0, 0, 0, 0.05, 0.05));
      obb(v.x + x, v.z + z, 1.7, 0.45, a + PI, 0.6);
    }
  }
}
B.m = null;
