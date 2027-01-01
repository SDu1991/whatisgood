/** Статуи святых, грот, кладбище, узкие и широкие врата. */
import { PI, sg } from '../core/math';
import { SAINTS } from '../data';
import type * as T from 'three';
import { C } from '../core/paint';
import { KIND, V3 } from '../core/shapes';
import { B, FLW, GL, W } from './kit';
import { circ, FY, GROT, hAt, obb, roadD } from './layout';
import { r0 } from '../core/math';
import { MARY, SAINT_FIGURES, statue } from './statues';

/** Змей у ног святого Георгия. */
const dragon = () => {
  const G = 0x5f8a5c;
  B.tube(
    [
      [-1.15, 0.12, 0.5],
      [-0.75, 0.2, 1.15],
      [-0.1, 0.25, 1.1],
      [0.4, 0.28, 1.25],
      [0.62, 0.62, 1.2],
    ],
    0.07,
    0.2,
    G,
    { n: 16, m: 30 },
  );
  B.ball(0.25, 0.68, 0.78, 1.3, G, V3(0.9, 0.8, 1.15), 4, 0);
  B.ball(0.15, 0.7, 0.72, 1.54, 0x7aa070, V3(1, 0.7, 1), 3, 0);
  for (const s of sg) {
    B.ball(0.045, 0.68 + s * 0.13, 0.88, 1.47, 0x3a3340, 1, 2, 0);
    B.cyl(0.005, 0.04, 0.16, 0.68 + s * 0.11, 1.02, 1.2, 0xffe2a0);
    B.ball(1, 0.1 + s * 0.2, 0.55, 1.12, 0x86a878, V3(0.24, 0.17, 0.04), 3, 0, { rz: s * 0.6 });
  }
};
/* статуи святых, грот, кладбище */
function shrine(x: number, z: number, ry: number, id: string) {
  const inside = id === 'jos',
    y = inside ? FY : hAt(x, z);
  B.at(x, y, z, ry);
  B.box(1.35, 1, 1.35, 0, 0.5, 0, 0xcac1b4, 0, 0, 0, 0.02, 0.16);
  B.box(1.6, 0.2, 1.6, 0, 1.05, 0, 0xf0e2c8, 0, 0, 0, 0.02, 0.08);
  B.box(1.6, 0.2, 1.6, 0, 0.06, 0, 0xf0e2c8, 0, 0, 0, 0.02, 0.08);
  statue(x, y + 1.15, z, ry, SAINT_FIGURES[id]);
  if (id === 'geo') dragon();
  if (!inside) {
    for (const s of sg) for (const q of sg) B.cyl(0.08, 0.1, 3.5, s, 1.75, q, 0xa8784e);
    B.roof(2.9, 2.6, 1, 3.45, 0x7fa8c8, { ts: 0.42, ov: 0.25 });
    B.cross(0.7, 0, 4.5, 1.15, 0xffd25a);
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * PI) / 6;
    B.ball(0.14, Math.cos(a) * 1.02, 0.1, Math.sin(a) * 1.02, 0x8cc46a, V3(1, 0.7, 1), 2, 0.1);
    B.flower(Math.cos(a) * 1.05, 0.22, Math.sin(a) * 1.05, FLW[k % 4], 1.5);
  }
  B.m = null;
  circ(x, z, 0.9);
}
{
  const look = (x: number, z: number) => {
    let best = 0,
      m = 99;
    for (let k = 0; k < 48; k++)
      for (const r of [3, 6, 9]) {
        const a = (k * PI) / 24,
          d = Math.max(0, roadD(x + Math.sin(a) * r, z + Math.cos(a) * r)) + r * 0.3;
        if (d < m) {
          m = d;
          best = a;
        }
      }
    return best;
  };
  // образ смотрит на тропу, которая к нему ведёт
  for (const s of SAINTS) shrine(s.x, s.z, s.id === 'jos' ? -1 : look(s.x, s.z), s.id);
}
{
  const [x, z] = GROT,
    y = hAt(x, z);
  for (let k = 0; k < 13; k++) {
    const t = (k / 12) * PI;
    B.blob(1.15, x + Math.cos(t) * 2.9, y + Math.sin(t) * 3.5 + 0.75, z - 1.4 + (k % 2) * 0.3, 0xbdb5ac, { j: 0.05 });
  }
  for (let k = 0; k < 8; k++) B.blob(1.4, x - 3 + k * 0.86, y + 1.2 + (k % 3) * 0.8, z - 2.7, 0xaca49c, { j: 0.05 });
  for (let k = 0; k < 9; k++)
    B.blob(0.4, x + Math.cos(k * 0.4) * 3.2, y + Math.sin(k * 0.4) * 3.7 + 0.7, z - 1.1, 0x9ccc7a, {
      s: V3(1.2, 0.6, 1),
      d: 3,
    });
  B.blob(0.85, x, y + 0.35, z - 1.2, 0xcac1b4, { s: V3(1, 0.55, 1), a: 0.08 });
  statue(x, y + 0.74, z - 0.95, 0, MARY, 1);
  for (let k = 0; k < 20; k++) {
    const X = x - 2.2 + k * 0.23,
      Z = z + 0.3 + Math.sin(k) * 0.3;
    B.ball(0.15, X, y + 0.08, Z, 0x8cc46a, V3(1, 0.7, 1), 2, 0.1);
    B.flower(X, y + 0.24, Z, FLW[k % 4], 1.8);
  }
  obb(x, z - 1.8, 6.6, 2.4, 0, 3);
  for (const s of sg) {
    B.box(2, 0.14, 0.52, x + s * 2.4, y + 0.5, z + 2.6, 0xc99a6a, 0, 0, 0, 0.03, 0.06);
    for (const q of sg) B.box(0.2, 0.5, 0.42, x + s * 2.4 + q * 0.7, y + 0.25, z + 2.6, 0xa8784e, 0, 0, 0, 0.03, 0.07);
  }
  for (let k = 0; k < 8; k++) {
    const gx = 24 + (k % 4) * 3,
      gz = -82 - ((k / 4) | 0) * 4,
      g = hAt(gx, gz);
    B.blob(1, gx, g + 0.05, gz, 0x9ccc7a, { s: V3(0.62, 0.35, 1.1), a: 0.06 });
    B.cross(1.4, gx, g + 0.1, gz - 1, 0xc9c1b6);
    for (let q = 0; q < 3; q++) B.flower(gx - 0.2 + q * 0.2, g + 0.36, gz + 0.3 + (q % 2) * 0.2, FLW[(k + q) % 4], 1.5);
  }
}
/* узкие врата и широкие врата */
{
  const y = hAt(0, -198);
  for (const s of sg) {
    for (let k = 0; k < 9; k++)
      B.blob(
        r0(3, 4.8) * (k ? 1 : 0.62),
        s * (4.2 + k * 2.4),
        y + r0(0, 4) + (k < 2 ? 3 : 2),
        -199 + r0(-1, 1),
        0xbfb8b0,
        {
          d: 5,
          j: 0.04,
          f: 2.9,
        },
      );
    for (let k = 0; k < 7; k++)
      B.box(
        1.5 - k * 0.02,
        1.04,
        2.5,
        s * 1.55,
        y + 0.45 + k * 1,
        -198,
        0xccc5ba,
        0,
        ((k % 2) - 0.5) * 0.06,
        s * 0.02,
        0.05,
        0.22,
      );
    obb(s * 13.3, -198.6, 24.6, 3, 0, 9);
  }
  for (let k = 0; k < 5; k++)
    B.box(
      1.05,
      1.15,
      2.7,
      (k - 2) * 0.98,
      y + 7.3 + (k === 2 ? 0.12 : 0),
      -198,
      0xd8d1c5,
      0,
      0,
      -(k - 2) * 0.05,
      0.04,
      0.22,
    );
  B.cross(1.7, 0, y + 7.85, -198, 0xffd25a);
  for (let k = 0; k < 14; k++) {
    const s = (k % 2) * 2 - 1;
    B.blob(0.34, s * (1.9 + k * 0.12), y + 6.6 - k * 0.45, -196.7, 0x9ccc7a, { d: 3, s: V3(1, 1, 0.6) });
    if (k % 3 === 0) B.flower(s * (1.9 + k * 0.12), y + 6.8 - k * 0.45, -196.45, 0xfff4fb, 2.2);
  }
  GL.box(1.7, 6.6, 0.1, 0, y + 3.4, -199.4, 0xfff4cc, 0, 0, 0, 0.02, 0.02);
  const g = hAt(190, -146);
  // мрамор и позолота: богато, но это настоящие материалы
  B.rule = new Map<number, [number, T.Color]>([
    [0xf7cf74, [KIND.cut, C(0xd9c49a)]],
    [0xffe09a, [KIND.iron, C(0xd0a040)]],
    [0xf0bd62, [KIND.clean, C(0xc09050)]],
    [0xffdc8c, [KIND.cut, C(0xd0b888)]],
    [0xffe9b8, [KIND.iron, C(0xd0a040)]],
    [0xe87b9b, [KIND.cut, C(0xa0525c)]],
    [0xffe08a, [KIND.cut, C(0xe0cca0)]],
  ]);
  for (const s of sg) {
    const X = 190 + s * 8;
    B.lathe(
      [
        [0, 0],
        [2.2, 0],
        [2.2, 0.5],
        [1.75, 0.9],
        [1.6, 1.6],
        [1.6, 9.4],
        [1.55, 10],
        [2.05, 10.6],
        [2.25, 11.4],
        [2, 11.9],
        [0, 12],
      ],
      X,
      g,
      -146,
      0xf7cf74,
      { n: 32, k: 2 },
    );
    for (let k = 0; k < 12; k++)
      B.cyl(
        0.17,
        0.17,
        8.6,
        X + Math.cos((k * PI) / 6) * 1.56,
        g + 5.6,
        -146 + Math.sin((k * PI) / 6) * 1.56,
        0xffe09a,
      );
    W.ball(1.1, X, g + 12.9, -146, 0xffc6dc);
    obb(190 + s * 20, -146, 24, 2, 0, 6);
    B.box(22, 5, 1.4, 190 + s * 21, g + 2.5, -146, 0xf0bd62, 0, 0, 0, 0.02, 0.3);
    for (let k = 0; k < 9; k++) {
      B.cyl(0.4, 0.45, 5.4, 190 + s * (11.5 + k * 2.5), g + 2.7, -146, 0xffdc8c);
      B.ball(0.5, 190 + s * (11.5 + k * 2.5), g + 5.7, -146, 0xffe9b8);
    }
  }
  for (let k = 0; k < 25; k++) {
    const t = (k / 24) * PI;
    B.box(
      1.5,
      1.7,
      1.9,
      190 + Math.cos(t) * 8,
      g + 12.4 + Math.sin(t) * 6,
      -146,
      k % 2 ? 0xe87b9b : 0xffe08a,
      0,
      0,
      t,
      0.02,
      0.3,
    );
  }
  for (const s of sg) B.box(22.3, 0.35, 1.9, 190 + s * 21, g + 5.05, -146, 0xffdc8c, 0, 0, 0, 0.02, 0.08);
  B.cyl(0.3, 0.3, 13.6, 190, g + 11.6, -146, 0xffdc8c, 0, 0, 0, PI / 2);
  B.rule = undefined;
}
