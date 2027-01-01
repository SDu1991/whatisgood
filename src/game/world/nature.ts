/** Деревья, кусты, камни, пшеница, трава. */
import * as T from 'three';
import { Lod, type LodOptions } from '../core/lod';
import { ns, R0, r0, rr, sg } from '../core/math';
import { mat, matW, paint, soft } from '../core/paint';
import { coarse, sc } from '../core/render';
import { GB, M4, V3 } from '../core/shapes';
import { SAINTS } from '../data';
import { RT } from '../state';
import { FLW } from './kit';
import { bare, circ, FLAT, GROT, hAt, inCh, roadD, STAGE_X, YARD } from './layout';

// q=1: подробная модель, q=0: та же форма издалека
const crown = (b: GB, L: number[][], q: number, cc: number[], y0: number, y1: number, s = V3(1, 1, 1), k = 0.32) =>
  L.forEach(([x, y, z, r, c], i) =>
    b.blob(r, x, y, z, c, {
      d: q ? 4 : r > 1.5 ? 2 : 1,
      a: 0.17,
      f: 3.3,
      sd: i * 7.3 + 1,
      s,
      j: 0.03,
      g: [y0, y1, 0.8, 1.1],
      cc: [...cc, k],
    }),
  );
const bark = (b: GB, q: number, p: number[][], a: number, c: number, col: number) =>
  b.tube(p, a, c, col, { n: q ? 14 : 5, m: q ? undefined : 2 });
export const TRG = {
  broad(q: number) {
    const b = new GB();
    bark(
      b,
      q,
      [
        [0, -0.2, 0],
        [0.06, 1, 0],
        [-0.05, 2.2, 0.05],
        [0.05, 3.6, 0],
      ],
      0.42,
      0.2,
      0xa98062,
    );
    if (q) {
      for (let k = 0; k < 5; k++)
        b.tube(
          [
            [Math.cos(k * 1.26) * 0.2, 0.35, Math.sin(k * 1.26) * 0.2],
            [Math.cos(k * 1.26) * 0.62, -0.08, Math.sin(k * 1.26) * 0.62],
          ],
          0.16,
          0.08,
          0xa98062,
        );
      bark(
        b,
        q,
        [
          [0, 2.3, 0],
          [0.5, 2.9, 0.2],
          [1, 3.5, 0.4],
        ],
        0.14,
        0.08,
        0xa98062,
      );
      bark(
        b,
        q,
        [
          [0, 2.5, 0],
          [-0.5, 3, -0.2],
          [-1, 3.6, -0.4],
        ],
        0.14,
        0.08,
        0xa98062,
      );
    }
    crown(
      b,
      [
        [0, 4.8, 0, 1.75, 0x92cc70],
        [1.35, 4.1, 0.4, 1.25, 0xa3d67e],
        [-1.3, 4.2, -0.4, 1.3, 0x86c268],
        [0.3, 4, -1.35, 1.2, 0x86c268],
        [-0.35, 4, 1.35, 1.22, 0xa3d67e],
        [0.45, 5.95, 0.25, 1.2, 0xb6e08c],
        [-0.65, 5.7, -0.35, 1.1, 0xa3d67e],
        [1.05, 5.1, -0.8, 1, 0x9bd078],
        [-1.05, 5.05, 0.85, 1.05, 0xacdb84],
      ],
      q,
      [0, 4.5, 0],
      3,
      6.6,
    );
    return b.geo();
  },
  lime(q: number) {
    const b = new GB();
    bark(
      b,
      q,
      [
        [0, -0.2, 0],
        [0.08, 1.4, 0],
        [-0.04, 2.8, 0],
        [0.03, 4.6, 0],
      ],
      0.28,
      0.13,
      0xfbf8f0,
    );
    if (q)
      for (let k = 0; k < 8; k++)
        b.ball(
          0.1,
          Math.sin(k * 2.1) * 0.17,
          0.5 + k * 0.36,
          Math.cos(k * 2.1) * 0.17,
          0x8d8682,
          V3(1.3, 0.42, 0.7),
          2,
          0.05,
          { ry: k * 2.1 },
        );
    crown(
      b,
      [
        [0, 5, 0, 1.35, 0xb4dd86],
        [0.8, 4.2, 0.35, 1, 0xc2e694],
        [-0.8, 4.35, -0.3, 1.05, 0xa8d57a],
        [0.1, 4.1, -0.85, 0.95, 0xa8d57a],
        [-0.15, 4.2, 0.9, 0.95, 0xc2e694],
        [0.15, 6.15, 0.1, 1, 0xcdeca0],
        [-0.4, 5.6, 0.5, 0.8, 0xbfe490],
        [0.55, 5.5, -0.45, 0.8, 0xb4dd86],
      ],
      q,
      [0, 4.9, 0],
      3.2,
      7,
      V3(1, 1.16, 1),
    );
    return b.geo();
  },
  fir(q: number) {
    const b = new GB();
    bark(
      b,
      q,
      [
        [0, -0.2, 0],
        [0, 2.6, 0],
      ],
      0.34,
      0.22,
      0x9a7458,
    );
    for (let k = 0; k < 6; k++) {
      const R = 2.15 - k * 0.32,
        y = 1.35 + k * 1.02;
      b.lathe(
        [
          [R * 0.12, 0.42],
          [R * 0.62, 0.12],
          [R * 0.96, -0.06],
          [R * 1.02, 0.1],
          [R * 0.72, 0.52],
          [R * 0.36, 1.15],
          [R * 0.1, 1.75],
          [0, 1.8],
        ],
        0,
        y,
        0,
        [0x6fb08a, 0x7cbb94][k % 2],
        {
          n: q ? 30 : 9,
          k: q ? 2 : 1,
          fold: q ? [7 + (k % 2), 0.09] : undefined,
          all: false,
          ry: k * 0.7,
          j: 0.02,
          g: [-0.1, 1.3, 0.84, 1.12],
          cc: [0, 3.4, 0, 0.18],
        },
      );
    }
    return b.geo();
  },
  apple(q: number) {
    const b = new GB();
    bark(
      b,
      q,
      [
        [0, -0.2, 0],
        [0.06, 0.9, 0],
        [-0.03, 2.2, 0],
      ],
      0.32,
      0.18,
      0xa98062,
    );
    const L = [
      [0, 3.05, 0, 1.35, 0x92cc70],
      [1, 2.65, 0.35, 1, 0xa3d67e],
      [-0.95, 2.75, -0.35, 1.02, 0x86c268],
      [0.15, 2.65, -1, 0.95, 0x86c268],
      [-0.2, 2.7, 1, 0.95, 0xa3d67e],
      [0.2, 3.9, 0.1, 0.9, 0xb6e08c],
    ];
    crown(b, L, q, [0, 2.9, 0], 1.7, 4.6);
    for (let k = 0; k < 18; k++) {
      const t = k * 2.4,
        u = 2.25 + (k % 5) * 0.42,
        r = 1.75 - Math.abs(u - 2.8) * 0.55;
      b.ball(0.15, Math.cos(t) * r, u, Math.sin(t) * r, 0xf27563, V3(1, 0.93, 1), q ? 3 : 1, 0.05);
    }
    return b.geo();
  },
  dry(q: number) {
    const b = new GB();
    bark(
      b,
      q,
      [
        [0, -0.2, 0],
        [0.1, 1.2, 0.05],
        [-0.08, 2.6, 0],
        [0.12, 4.2, 0.05],
      ],
      0.34,
      0.09,
      0xbfae9c,
    );
    for (let k = 0; k < 7; k++) {
      const a = k * 2.2,
        X = Math.cos(a),
        Z = Math.sin(a),
        y = 1.7 + k * 0.34;
      bark(
        b,
        q,
        [
          [0, y, 0],
          [X * 0.6, y + 0.35, Z * 0.6],
          [X * 1.05, y + 0.95, Z * 1.05],
        ],
        0.11,
        0.035,
        0xbfae9c,
      );
      if (q)
        bark(
          b,
          q,
          [
            [X * 0.6, y + 0.35, Z * 0.6],
            [X * 1 + Z * 0.2, y + 0.45, Z * 1 - X * 0.2],
          ],
          0.055,
          0.025,
          0xbfae9c,
        );
    }
    return b.geo();
  },
};
const treeP: Record<'broad' | 'lime' | 'fir', number[][]> = { broad: [], lime: [], fir: [] };
const okT = (x: number, z: number) => {
  const h = hAt(x, z);
  if (h < 0.15 || roadD(x, z) < 2.4) return false;
  for (const f of FLAT) if (Math.hypot(x - f[0], z - f[1]) < f[2] - 3) return false;
  if (
    Math.hypot(x, z + 72) < 37 ||
    Math.hypot(x - GROT[0], z - GROT[1]) < 8 ||
    (z < -168 && Math.abs(x) < 16) ||
    (z < -190 && Math.abs(x) < 30)
  )
    return false;
  if (x > YARD[0] - 3 && x < YARD[2] + 3 && z > YARD[1] - 2 && z < YARD[3] + 3) return false;
  for (const s of SAINTS) if (Math.hypot(x - s.x, z - s.z) < 7.5) return false;
  for (const d of DRY) if (Math.hypot(x - d[0], z - d[1]) < 4) return false;
  return Math.hypot(x + 118, z - 62) > 10 && Math.hypot(x + 44, z - 30) > 16 && Math.hypot(x + 100, z + 58) > 7;
};
export const DRY: number[][] = [];
while (DRY.length < 16) {
  const x = r0(-170, -60),
    z = r0(-85, 95);
  if (
    roadD(x, z) > 3 &&
    roadD(x, z) < 18 &&
    hAt(x, z) > 0.2 &&
    DRY.every((d) => Math.hypot(d[0] - x, d[1] - z) > 9) &&
    Math.hypot(x + 118, z - 62) > 12 &&
    Math.hypot(x + 88, z + 34) > 6 &&
    Math.hypot(x + 168, z + 34) > 14
  )
    DRY.push([x, z]);
}
for (let k = 0; k < 5200; k++) {
  const x = r0(-228, 228),
    z = r0(-190, 228),
    f = x < -60 && z > -150,
    p = f ? 0.36 : 0.052 + (ns(x * 0.03 + 50, z * 0.03) > 0.66 ? 0.16 : 0);
  if (R0() < p && okT(x, z)) {
    const t = z < -100 ? 'fir' : f ? (R0() < 0.62 ? 'fir' : 'broad') : R0() < 0.5 ? 'broad' : 'lime',
      L = treeP[t];
    if (L.every((q) => Math.hypot(q[0] - x, q[1] - z) > 3)) L.push([x, z]);
  }
}
for (const [x, z] of [
  [-9, -9],
  [10, -10],
  [-10, 9],
  [140, -2],
  [158, 8],
  [-16, -46],
  [16, -42],
  [-14, -52],
  [-34, 10],
  [34, -8],
  [-34, -20],
  [14, 36],
  [-24, 39],
])
  treeP.lime.push([x, z]);
const iM = (
  f: (q: number) => T.BufferGeometry,
  L: number[][],
  m: T.Material = matW,
  sc0 = [0.8, 1.3],
  col = 0.35,
  o?: LodOptions,
) => {
  const q = new Lod(f(1), f(0), L.length, m, o);
  L.forEach(([x, z], i) => {
    const s = r0(sc0[0], sc0[1]);
    q.setMatrixAt(i, M4(x, hAt(x, z) - 0.05, z, 0, r0(0, 6.3), 0, s));
    if (col) circ(x, z, col * s);
  });
  return q;
};
for (const t of ['broad', 'lime', 'fir'] as const) iM(TRG[t], treeP[t]);
export const APPL = [
  [-42, 26],
  [-37, 31],
  [-44, 33],
  [-39, 37],
];
iM(TRG.apple, APPL, matW, [0.9, 1.05]);
export const dryM = iM(TRG.dry, DRY, mat, [1, 1.01]);
{
  const f = (q: number) => {
      const b = new GB();
      b.blob(1, 0, 0.4, 0, 0xbfb8b0, { s: V3(1.2, 0.82, 1), d: q ? 5 : 2, sd: 3, a: 0.2, g: [-0.4, 1.2, 0.86, 1.06] });
      if (q) b.blob(0.45, 0.75, 0.1, 0.55, 0xccc5bc, { s: V3(1.1, 0.8, 1), sd: 9 });
      b.blob(0.55, -0.2, 0.92, -0.1, 0xa9d488, { s: V3(1.3, 0.4, 1.1), d: q ? 4 : 1, sd: 5 });
      return b.geo();
    },
    L: number[][] = [];
  while (L.length < 150) {
    const x = r0(-220, 220),
      z = r0(-195, 220);
    if (okT(x, z) && (z < -100 || R0() < 0.35)) L.push([x, z]);
  }
  iM(f, L, mat, [0.4, 1.5], 0.95);
}
// кусты по опушкам
{
  const f = (q: number) => {
      const b = new GB();
      crown(
        b,
        [
          [0, 0.55, 0, 0.75, 0x9bd078],
          [0.6, 0.42, 0.2, 0.55, 0xacdb84],
          [-0.55, 0.45, -0.15, 0.58, 0x8cc870],
          [0.05, 0.42, 0.6, 0.5, 0xb6e08c],
          [-0.1, 0.45, -0.55, 0.52, 0x92cc70],
        ],
        q,
        [0, 0.3, 0],
        0,
        1.3,
      );
      if (q)
        for (let k = 0; k < 9; k++)
          b.flower(
            Math.cos(k * 2.4) * 0.75,
            0.75 + (k % 3) * 0.2,
            Math.sin(k * 2.4) * 0.7,
            k % 2 ? 0xfff4fb : 0xffb3c6,
            1.5,
          );
      return b.geo();
    },
    L: number[][] = [];
  for (let k = 0; k < 900 && L.length < 170; k++) {
    const x = r0(-215, 215),
      z = r0(-100, 215);
    if (okT(x, z) && roadD(x, z) < 13) L.push([x, z]);
  }
  iM(f, L, matW, [0.7, 1.25], 0, { max: 170 });
}
// пшеница: 80 участков
const WHEAT: number[][] = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) WHEAT.push([47.5 + i * 4.6, 17 + j * 4.7]);
export const WSET = WHEAT.filter((p) => Math.hypot(p[0] - 80, p[1] - 40) > 4);
export const wheatM = (() => {
  const L: number[][] = [];
  for (let k = 0; k < 44; k++) L.push([r0(-2, 2), r0(-2.05, 2.05), r0(0.9, 1.25), r0(0, 6.3)]);
  return iM(
    (q) => {
      const b = new GB();
      for (const [x, z, h, a] of L) {
        const u = Math.cos(a) * 0.16,
          v = Math.sin(a) * 0.16;
        b.tube(
          [
            [x, 0, z],
            [x + u * 0.25, h * 0.6, z + v * 0.25],
            [x + u, h, z + v],
          ],
          0.022,
          0.016,
          0xeed07e,
          { n: 3, m: q ? 2 : 1, j: 0.04 },
        );
        b.ball(1, x + u * 1.25, h + 0.14, z + v * 1.25, 0xffdc82, V3(0.07, 0.2, 0.07), q ? 1 : 0, 0.05, {
          rx: 0.3 * Math.sin(a),
          rz: -0.3 * Math.cos(a),
        });
      }
      return b.geo();
    },
    WSET,
    matW,
    [1, 1.02],
    0,
    { R: coarse ? 20 : 32 },
  );
})();
// трава и цветы переезжают вместе с героем
const TILE = 56,
  tuft = (n: number, geo: T.BufferGeometry, m: T.Material) => {
    const q = new T.InstancedMesh(geo, m, n);
    q.frustumCulled = false;
    q.receiveShadow = true;
    const d: number[][] = [];
    for (let i = 0; i < n; i++)
      d.push([Math.random() * TILE, Math.random() * TILE, rr(0.45, 0.95), rr(0, 6), 1e9, 1e9]);
    sc.add(q);
    return { q, d };
  };
const gG = (() => {
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    ix: number[] = [],
    A = soft(0xa2cd78),
    Z = soft(0xc9ec98);
  for (let k = 0; k < 9; k++) {
    const a = k * 0.72,
      r = 0.05 + (k % 3) * 0.07,
      h = 0.3 + (k % 4) * 0.07,
      X = Math.cos(a),
      Y = Math.sin(a),
      v = p.length / 3;
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        w = 0.038 * (1 - t * t * 0.96),
        o = r + t * t * 0.17;
      for (const s of sg) {
        p.push(X * o - Y * w * s, h * t, Y * o + X * w * s);
        n.push(X * 0.18, 0.97, Y * 0.18);
        const q = A.clone().lerp(Z, t);
        c.push(q.r, q.g, q.b);
      }
      if (i < 4) ix.push(v + i * 2, v + i * 2 + 1, v + i * 2 + 2, v + i * 2 + 1, v + i * 2 + 3, v + i * 2 + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
})();
export const gF = (() => {
  const b = new GB();
  for (let k = 0; k < 3; k++) {
    const x = k * 0.22 - 0.2,
      z = (k % 2) * 0.2;
    b.tube(
      [
        [x, 0, z],
        [x + 0.02, 0.16, z],
        [x, 0.32, z],
      ],
      0.012,
      0.01,
      0x9ccc7a,
      { n: 4, m: 2 },
    );
    b.flower(x, 0.32, z, FLW[(k + 1) % 4], 1.15);
  }
  return b.geo();
})();
const matG = paint({ wind: true, roughness: 0.8, rim: 0, side: T.DoubleSide });
export const GR = [tuft(coarse ? 1500 : 3000, gG, matG), tuft(coarse ? 130 : 260, gF, matG)],
  NONE = new T.Matrix4().makeScale(0, 0, 0);
export function grassAt(px: number, pz: number) {
  const stage = px > 1000;
  for (const { q, d } of GR) {
    let ch = 0;
    d.forEach((g, i) => {
      const x = g[0] + Math.round((px - g[0]) / TILE) * TILE,
        z = g[1] + Math.round((pz - g[1]) / TILE) * TILE;
      if (x === g[4] && z === g[5]) return;
      g[4] = x;
      g[5] = z;
      ch = 1;
      const h = hAt(x, z),
        bad = stage
          ? !RT.stage?.grass?.(x - STAGE_X, z)
          : h < -0.1 ||
            roadD(x, z) < 0.6 ||
            inCh(x, z) ||
            bare(x, z) ||
            Math.hypot(x, z) < 13 ||
            Math.hypot(x - 150, z + 5) < 12 ||
            (x > 44 && x < 84 && z > 14 && z < 62) ||
            (h > 18 && z < -90 && z > -199);
      q.setMatrixAt(i, bad ? NONE : M4(x, h - 0.03, z, 0, g[3], 0, g[2]));
    });
    if (ch) q.instanceMatrix.needsUpdate = true;
  }
}
