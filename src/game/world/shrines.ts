/** Статуи святых, грот, кладбище, узкие и широкие врата. */
import { lerp, PI, sg } from '../core/math';
import { SAINTS } from '../data';
import { C } from '../core/paint';
import { V3 } from '../core/shapes';
import { B, FLW, GL, W } from './kit';
import { circ, FY, GROT, hAt, obb } from './layout';
import { r0 } from '../core/math';
import { beard, face, hair, ROBE } from './faces';

/* статуи святых, грот, кладбище */
interface Saint {
  b?: number;
  h?: number;
  t?: number;
  l?: number;
  v?: number;
  w?: number;
  in?: boolean;
  y?: number;
}
function statue(x: number, z: number, ry: number, robe: number, o: Saint = {}) {
  const y = o.y ?? hAt(x, z),
    sk = 0xfbdcc2;
  B.at(x, y, z, ry);
  B.box(1.35, 1, 1.35, 0, 0.5, 0, 0xcac1b4, 0, 0, 0, 0.02, 0.16);
  B.box(1.6, 0.2, 1.6, 0, 1.05, 0, 0xf0e2c8, 0, 0, 0, 0.02, 0.08);
  B.box(1.6, 0.2, 1.6, 0, 0.06, 0, 0xf0e2c8, 0, 0, 0, 0.02, 0.08);
  B.lathe(ROBE, 0, 1.15, 0, robe, { fold: [9, 0.06], sz: 0.86, s: 1.22 });
  B.torus(0.31, 0.03, 0, 2, 0, 0xffe6b0, PI / 2);
  face(B, sk, 2.78, { shut: 1, brow: o.h ?? 0xa9825e });
  if (!o.v) hair(B, o.h ?? 0x9a6e4a, 2.78, { long: o.l, bald: o.t });
  if (o.b) beard(B, o.b, 2.78);
  B.torus(0.42, 0.035, 0, 2.86, -0.2, 0xffd25a);
  for (const s of sg) {
    B.tube(
      [
        [s * 0.23, 2.38, 0.02],
        [s * 0.34, 2.1, 0.12],
        [s * 0.05, 2.16, 0.34],
      ],
      0.1,
      0.075,
      C(robe).offsetHSL(0, 0, 0.02),
    );
    B.ball(0.07, s * 0.035, 2.22, 0.38, sk, V3(0.7, 1.35, 0.7));
    if (o.w)
      for (let k = 0; k < 6; k++)
        B.ball(
          0.2,
          s * (0.36 + k * 0.13),
          2.5 - k * 0.17 + (k < 2 ? 0.05 : 0),
          -0.2 - k * 0.02,
          0xffffff,
          V3(0.62, 1.75 - k * 0.1, 0.3),
          3,
          0.02,
          { rz: s * (0.35 + k * 0.1) },
        );
  }
  if (o.v) {
    B.ball(0.325, 0, 2.81, -0.075, o.v, V3(1, 1.03, 0.98), 5, 0.01);
    B.torus(0.245, 0.028, 0, 2.79, 0.155, C(o.v).offsetHSL(0, 0, 0.06));
    B.lathe(
      [
        [0.4, 0],
        [0.38, 0.3],
        [0.3, 0.75],
        [0.2, 1],
        [0.1, 1.08],
      ],
      0,
      1.78,
      -0.08,
      o.v,
      { phi: [0.9, 2 * PI - 0.9], n: 24, fold: [9, 0.05] },
    );
  }
  if (!o.in) {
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
  const st: Record<string, [number, Saint]> = {
      nik: [0xe0798a, { b: 0xf6f2ea, h: 0xf6f2ea }],
      fra: [0xb08c68, { t: 1, b: 0x9a6e4a }],
      isi: [0x9cc07c, { b: 0xa9825e }],
      chr: [0x6fb3b3, { b: 0x8a6242, l: 1 }],
      ant: [0xa98062, { t: 1 }],
      jos: [0xc99a6a, { b: 0xb0aaa0, h: 0xb0aaa0 }],
      ter: [0xa07f6c, { v: 0x6e5a58 }],
      mar: [0xd9667a, { h: 0xb98a5c }],
      mic: [0xf2f6ff, { w: 1, l: 1, h: 0xf0c878 }],
    },
    ry: Record<string, number> = {
      nik: -1.2,
      fra: 0.2,
      isi: -1.6,
      chr: 0.2,
      ant: -0.8,
      jos: -1,
      ter: -0.6,
      mar: PI,
      mic: 0.6,
    };
  for (const s of SAINTS)
    statue(s.x, s.z, ry[s.id], st[s.id][0], { ...st[s.id][1], in: s.id === 'jos', y: s.id === 'jos' ? FY : undefined });
}
{
  const [x, z] = GROT,
    y = hAt(x, z);
  for (let k = 0; k < 13; k++) {
    const t = (k / 12) * PI;
    B.blob(1.15, x + Math.cos(t) * 2.9, y + Math.sin(t) * 3.3 + 0.3, z - 1.4 + (k % 2) * 0.3, 0xbdb5ac, { j: 0.05 });
  }
  for (let k = 0; k < 8; k++) B.blob(1.4, x - 3 + k * 0.86, y + 1.2 + (k % 3) * 0.8, z - 2.7, 0xaca49c, { j: 0.05 });
  for (let k = 0; k < 9; k++)
    B.blob(0.4, x + Math.cos(k * 0.4) * 3.2, y + Math.sin(k * 0.4) * 3.7 + 0.7, z - 1.1, 0x9ccc7a, {
      s: V3(1.2, 0.6, 1),
      d: 3,
    });
  B.blob(0.85, x, y + 0.35, z - 1.2, 0xcac1b4, { s: V3(1, 0.55, 1), a: 0.08 });
  B.at(x, y, z - 1.2);
  B.lathe(ROBE, 0, 0.72, 0, 0xffffff, { fold: [9, 0.06], sz: 0.86, s: 1.2 });
  face(B, 0xfbdcc2, 2.32, { shut: 1, brow: 0xa9825e });
  B.ball(0.325, 0, 2.35, -0.075, 0xd8ebff, V3(1, 1.03, 0.98), 5, 0.01);
  B.torus(0.245, 0.028, 0, 2.33, 0.155, 0xffffff);
  B.lathe(
    [
      [0.44, 0],
      [0.42, 0.5],
      [0.33, 1.1],
      [0.22, 1.45],
      [0.1, 1.55],
    ],
    0,
    0.85,
    -0.06,
    0xa9cdf5,
    { phi: [0.7, 2 * PI - 0.7], n: 28, fold: [9, 0.05] },
  );
  B.lathe(
    [
      [0.315, 0],
      [0.325, 0.05],
      [0.315, 0.1],
    ],
    0,
    1.57,
    0,
    0x8fbdf0,
    { sz: 0.88 },
  );
  for (const s of sg) {
    B.tube(
      [
        [s * 0.22, 1.93, 0.02],
        [s * 0.33, 1.68, 0.12],
        [s * 0.05, 1.76, 0.34],
      ],
      0.1,
      0.075,
      0xffffff,
    );
    B.ball(0.07, s * 0.035, 1.83, 0.38, 0xfbdcc2, V3(0.7, 1.35, 0.7));
  }
  B.torus(0.43, 0.035, 0, 2.4, -0.2, 0xffd25a);
  B.m = null;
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
  GL.box(14, 13, 0.1, 190, g + 6.5, -150, 0xffc2de, 0, 0, 0, 0.02, 0.02);
  for (let k = 0; k < 12; k++)
    for (const s of sg) {
      const t = k / 12,
        x = lerp(152, 190, Math.min(1, t * 1.1)) + s * 8,
        z = lerp(-20, -140, t);
      if (k > 1) {
        const q = hAt(x, z);
        B.lathe(
          [
            [0, 0],
            [0.24, 0],
            [0.2, 0.18],
            [0.08, 0.35],
            [0.07, 2.7],
            [0.16, 2.86],
            [0, 2.88],
          ],
          x,
          q,
          z,
          0xb0607a,
          { n: 16, k: 1 },
        );
        W.ball(0.36, x, q + 3.2, z, [0xffe2a0, 0xffc2de][k % 2]);
        B.cyl(0.03, 0.22, 0.2, x, q + 3.6, z, 0xb0607a);
      }
    }
}
