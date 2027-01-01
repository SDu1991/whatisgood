/** Колодец, прилавок, мельница, стога: всё, что стоит на улице и повторяется в деревнях и историях. */
import { SRGBColorSpace } from 'three';
import { lerp, mul, PI, sg } from '../core/math';
import { C, earthy, type Col } from '../core/paint';
import { clay, KIND, LEAF, M4, normals, TILE, V3, type GB, type Raw } from '../core/shapes';

/** Полотно по формуле: u поперёк, v вниз. */
export const sheet = (f: (u: number, v: number) => number[], U = 8, V = 8): Raw => {
  const p: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= V; j++)
    for (let i = 0; i <= U; i++) {
      p.push(...f(i / U, j / V));
      if (i < U && j < V) {
        const k = j * (U + 1) + i;
        ix.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2);
      }
    }
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
};
/** Скатерть: лежит на столе w на l, края свисают складками. */
export function tablecloth(b: GB, w: number, l: number, y: number, c: Col, drop = 0.3) {
  const col = C(c);
  b.as(KIND.cloth, () => {
    b.box(w + 0.02, 0.02, l + 0.02, 0, y, 0, col, 0, 0, 0, 0, 0.004);
    for (const s of sg) {
      const hem = (len: number, off: number, side: boolean) =>
        b.put(
          sheet(
            (u, v) => {
              const a = (u - 0.5) * (len + 0.03),
                o = s * (off + 0.012 + v * 0.05 * (0.6 + 0.4 * Math.sin(a * 11 + s) * Math.sin(a * 4.3))),
                Y = y + 0.008 - v * (drop + 0.03 * Math.sin(a * 5));
              return side ? [o, Y, a] : [a, Y, o];
            },
            Math.round(len * 14),
            5,
          ),
          null,
          col,
          -1,
        );
      hem(l, w / 2, true);
      hem(w, l / 2, false);
    }
  });
}
export const wood = (
  b: GB,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  c: Col,
  rx = 0,
  ry = 0,
  rz = 0,
) => b.as(KIND.wood, () => b.box(w, h, d, x, y, z, c, rx, ry, rz, 0.1, Math.min(w, h, d) * 0.12));
const OAK = [0x6b5038, 0x775a40, 0x5e4632];
/** Круглая кладка с настоящими камнями по верху. */
export function roundWall(b: GB, r0: number, r1: number, h: number, c: Col, y = 0, n = 32) {
  b.as(KIND.stone, () =>
    b.lathe(
      [
        [r0, y],
        [lerp(r0, r1, 0.5), y + h / 2],
        [r1, y + h],
      ],
      0,
      0,
      0,
      c,
      { n, k: 2, round: (r0 + r1) / 2 },
    ),
  );
}
export function well(b: GB, r = 1.1, roof: Col | null = 0x5fa3ab, sd = 1) {
  const R = mul(sd + 11);
  roundWall(b, r + 0.1, r, 1.25, 0xb9ae9c, -0.25);
  b.as(KIND.stone, () =>
    b.lathe(
      [
        [r - 0.26, 0.2],
        [r - 0.26, 0.95],
      ],
      0,
      0,
      0,
      0x8d8475,
      { n: 28, k: 1, round: r - 0.26 },
    ),
  );
  // венец из тёсаных камней
  const n = 11;
  b.as(KIND.cut, () => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * PI;
      b.box(
        ((2 * PI * r) / n) * 0.985,
        0.17,
        0.46,
        Math.sin(a) * (r - 0.1),
        1.05 + R() * 0.015,
        Math.cos(a) * (r - 0.1),
        C(0xb5a994).multiplyScalar(0.85 + R() * 0.3),
        0,
        a + (R() - 0.5) * 0.03,
        0,
        0.05,
        0.035,
      );
    }
  });
  b.cyl(r - 0.25, r - 0.25, 0.03, 0, 0.5, 0, 0x1d3a42, 28, 0, 0, 0, -1);
  for (const s of sg) {
    wood(b, 0.17, 2.3, 0.17, s * (r + 0.02), 1.95, 0, OAK[0]);
    for (const q of sg) wood(b, 0.09, 0.75, 0.09, s * (r + 0.02), 2.75, q * 0.25, OAK[1], q * 0.75);
  }
  b.as(KIND.wood, () => b.cyl(0.1, 0.1, r * 2 + 0.5, 0, 2.2, 0, 0x7d6045, 14, 0, 0, PI / 2));
  // канат, ворот, ведро
  for (let k = 0; k < 9; k++) b.torus(0.112, 0.016, -0.14 + k * 0.032, 2.2, 0, 0xa88e62, 0.02, PI / 2);
  b.cyl(0.013, 0.013, 0.72, 0.13, 1.84, 0.11, 0xa88e62, 6);
  b.as(KIND.iron, () => {
    b.tube(
      [
        [r + 0.25, 2.2, 0],
        [r + 0.34, 2.2, 0],
        [r + 0.34, 1.85, 0.12],
        [r + 0.55, 1.85, 0.12],
      ],
      0.018,
      0.018,
      0x3d3b3a,
      { n: 6, m: 10 },
    );
    b.torus(0.13, 0.008, 0.13, 1.42, 0.11, 0x3d3b3a, 0, 0, 0, 0, PI);
    for (const y of [1.2, 1.36]) b.cyl(0.147, 0.147, 0.022, 0.13, y, 0.11, 0x3d3b3a, 18);
  });
  b.as(KIND.wood, () =>
    b.lathe(
      [
        [0, 1.12],
        [0.12, 1.12],
        [0.145, 1.42],
        [0.125, 1.42],
        [0.11, 1.2],
        [0, 1.2],
      ],
      0.13,
      0,
      0.11,
      0x7a5c40,
      { n: 18, k: 1, round: 0.14 },
    ),
  );
  if (roof !== null) {
    b.tiles(r * 2 + 0.9, 2, 0.8, 2.9, roof, { ts: 0.24, ov: 0.25 });
    for (const s of sg) for (const q of sg) wood(b, 0.08, 0.09, 1.35, s * (r + 0.02), 3.25, q * 0.52, OAK[2], q * 0.67);
  }
}
export type Goods = 'cloth' | 'wool' | 'pots' | 'fruit' | 'wine';
const POT: [number, number][] = [
  [0, 0],
  [0.09, 0],
  [0.15, 0.1],
  [0.16, 0.2],
  [0.1, 0.31],
  [0.085, 0.35],
  [0.11, 0.39],
  [0.095, 0.39],
  [0.07, 0.34],
  [0, 0.28],
];
export function pot(b: GB, x: number, y: number, z: number, s: number, c: Col) {
  const q = earthy(c, 0.72, 0.68);
  b.as(KIND.tile, () => b.lathe(POT, x, y, z, q, { n: 22, k: 2, s }));
  b.as(KIND.tile, () => b.torus(0.157 * s, 0.006 * s, x, y + 0.16 * s, z, q.clone().multiplyScalar(0.6), PI / 2));
}
/** Ящик с плодами. */
function crate(b: GB, R: () => number, x: number, y: number, z: number, c: Col, stalk: boolean) {
  const w = 0.68,
    d = 0.52,
    col = earthy(c, 0.95, 0.72);
  for (const s of sg)
    for (let k = 0; k < 2; k++) {
      wood(b, w, 0.085, 0.018, x, y + 0.06 + k * 0.1, z + (s * d) / 2, 0xa48460);
      wood(b, 0.018, 0.085, d, x + (s * w) / 2, y + 0.06 + k * 0.1, z, 0x987a58);
    }
  b.box(w, 0.1, d, x, y + 0.1, z, col.clone().multiplyScalar(0.35), 0, 0, 0, 0, 0);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 6 - r; i++)
      for (let j = 0; j < 4 - r; j++) {
        const q = 0.052 + R() * 0.008,
          X = x - w / 2 + 0.07 + (i + r * 0.5) * 0.108 + (R() - 0.5) * 0.02,
          Z = z - d / 2 + 0.085 + (j + r * 0.5) * 0.117 + (R() - 0.5) * 0.02,
          Y = y + 0.19 + r * 0.075 + R() * 0.01;
        b.ball(q, X, Y, Z, col.clone().multiplyScalar(0.72 + R() * 0.5), V3(1, 0.92, 1), 2, -1, {
          fine: true,
          rx: R(),
          rz: R(),
        });
        if (stalk) b.cyl(0.003, 0.004, 0.035, X, Y + q, Z, 0x4a3524, 4, R() - 0.5, 0, R() - 0.5, -1);
      }
}
/** Прилавок под полосатым навесом, покупатель стоит со стороны +z. */
export function stall(b: GB, c: Col, goods: Goods = 'fruit', w = 3.6, sd = 1) {
  const R = mul(sd + 31),
    d = 1.15,
    n = Math.round(w / 0.19);
  // доски прилавка
  for (let k = 0; k < n; k++)
    wood(
      b,
      w / n - 0.01,
      0.92,
      0.03,
      -w / 2 + ((k + 0.5) * w) / n,
      0.5,
      d / 2 - 0.04 + R() * 0.008,
      C(0x8a6c4c).multiplyScalar(0.75 + R() * 0.45),
    );
  for (const s of sg)
    for (let k = 0; k < 5; k++) wood(b, 0.03, 0.17, d - 0.1, s * (w / 2 - 0.03), 0.14 + k * 0.185, 0, 0x7a5e42);
  for (let k = 0; k < 5; k++)
    wood(b, w + 0.16, 0.05, 0.26, 0, 1, -0.52 + k * 0.262, C(0x9a7a56).multiplyScalar(0.8 + R() * 0.35));
  for (const s of sg) {
    wood(b, 0.1, 2.85, 0.1, s * (w / 2 + 0.02), 1.42, -0.72, OAK[1]);
    wood(b, 0.1, 2.45, 0.1, s * (w / 2 + 0.02), 1.22, 0.72, OAK[1]);
    wood(b, 0.07, 0.07, 1.6, s * (w / 2 + 0.02), 2.62, 0, OAK[2], 0.27);
  }
  for (const [y, z] of [
    [2.8, -0.72],
    [2.42, 0.72],
  ])
    wood(b, w + 0.4, 0.08, 0.08, 0, y, z, OAK[2]);
  // навес: парусина провисает между жердями, спереди свисает волан
  const N = Math.round(w / 0.3),
    W = w + 0.5,
    base = earthy(c, 0.62, 0.68);
  b.as(KIND.cloth, () => {
    for (let k = 0; k < N; k++) {
      const col = k % 2 ? C(0xe4dac4) : base;
      b.put(
        sheet(
          (u, v) => {
            const X = -W / 2 + ((k + u) * W) / N,
              e = X / W + 0.5,
              z = -0.9 + v * 1.95;
            return [
              X,
              2.98 - v * 0.52 - Math.sin(v * PI) * 0.06 - Math.sin(e * PI) * 0.05 + Math.sin(X * 9 + v * 4) * 0.006,
              z,
            ];
          },
          4,
          10,
        ),
        null,
        col,
        -1,
      );
      b.put(
        sheet(
          (u, v) => {
            const X = -W / 2 + ((k + u) * W) / N,
              e = X / W + 0.5,
              len = 0.16 + 0.09 * Math.sin(u * PI);
            return [X, 2.46 - Math.sin(e * PI) * 0.05 - v * len, 1.05 + Math.sin(X * 8) * 0.02 * v + v * 0.015];
          },
          8,
          3,
        ),
        null,
        col,
        -1,
      );
    }
  });
  const y = 1.03;
  if (goods === 'fruit')
    for (let k = 0; k < 4; k++)
      crate(b, R, -w / 2 + 0.47 + (k * (w - 0.94)) / 3, y, 0.05, [0xe0503c, 0xf09a3c, 0x9cba4c, 0xe6c860][k], k !== 3);
  else if (goods === 'cloth') {
    for (let k = 0; k < 9; k++) {
      const q = earthy([0xa83a48, 0x3f6a9a, 0xc99a3c, 0x5f7f48, 0x77558a, 0xe8dfca, 0x8a5a3c][k % 7], 0.9, 0.9),
        X = -w / 2 + 0.35 + ((k % 5) * (w - 0.7)) / 4;
      b.as(KIND.cloth, () =>
        b.cyl(0.085, 0.085, 0.72, X + (k > 4 ? 0.3 : 0), y + 0.085 + (k > 4 ? 0.14 : 0), 0, q, 18, PI / 2, 0, 0.1),
      );
    }
    b.as(KIND.cloth, () =>
      b.put(
        sheet(
          (u, v) => [
            w * 0.28 + u * 0.55,
            1.05 - Math.max(0, v - 0.3) * 0.9,
            0.3 + Math.min(v, 0.3) * 1.05 + Math.sin(u * 20) * 0.02 * v,
          ],
          16,
          10,
        ),
        null,
        earthy(c, 0.9, 0.9),
        -1,
      ),
    );
  } else if (goods === 'wool')
    for (let k = 0; k < 6; k++) {
      const X = -w / 2 + 0.5 + ((k % 3) * (w - 1)) / 2;
      b.as(KIND.cloth, () =>
        b.blob(0.22, X + (k > 2 ? 0.3 : 0), y + 0.14, k > 2 ? -0.28 : 0.2, [0xe6dcc8, 0xd6c8ae, 0x8a7560][k % 3], {
          s: V3(1.2, 0.75, 1),
          a: 0.12,
          d: 4,
          j: -1,
        }),
      );
    }
  else if (goods === 'pots')
    for (let k = 0; k < 9; k++)
      pot(
        b,
        -w / 2 + 0.35 + ((k % 5) * (w - 0.7)) / 4 + (k > 4 ? 0.3 : 0),
        y,
        k > 4 ? -0.3 : 0.2,
        0.75 + R() * 0.45,
        [0xd98a60, 0xc97a55, 0xe0a070][k % 3],
      );
  else
    for (let k = 0; k < 8; k++) {
      const X = -w / 2 + 0.4 + ((k % 4) * (w - 0.8)) / 3 + (k > 3 ? 0.25 : 0);
      b.as(KIND.tile, () =>
        b.lathe(
          [
            [0, 0],
            [0.07, 0],
            [0.12, 0.16],
            [0.11, 0.3],
            [0.04, 0.4],
            [0.036, 0.5],
            [0.05, 0.52],
            [0, 0.52],
          ],
          X,
          y,
          k > 3 ? -0.3 : 0.15,
          [0x7a4a3a, 0x5d3a3e, 0x8a5c40][k % 3],
          { n: 18, k: 2 },
        ),
      );
    }
}
/** Стог сена: копна с торчащими стеблями. */
export function haystack(b: GB, sd: number, k3 = [1, 1, 1]) {
  const R = mul(sd + 3),
    own = b.m!,
    k = (k3[0] + k3[2]) / 2;
  b.m = own.clone().multiply(M4(0, 0, 0, 0, 0, 0, V3(k3[0], k3[1], k3[2])));
  b.as(KIND.thatch, () =>
    b.lathe(
      [
        [1.7, -0.1],
        [1.92, 0.5],
        [1.78, 1.2],
        [1.25, 2.05],
        [0.5, 2.7],
        [0, 2.85],
      ],
      0,
      0,
      0,
      0x8a7648,
      { n: 36, k: 3, fold: [9, 0.05], all: 1, round: 1.7 },
    ),
  );
  b.as(KIND.leaf, () => {
    for (let i = 0; i < 1500; i++) {
      const a = R() * 7,
        h = R() * 2.75,
        r =
          h < 0.5
            ? 1.74 + h * 0.36
            : h < 1.2
              ? 1.92 - (h - 0.5) * 0.2
              : h < 2.05
                ? lerp(1.78, 1.25, (h - 1.2) / 0.85)
                : lerp(1.25, 0.4, (h - 2.05) / 0.7),
        len = (0.3 + R() * 0.4) / k;
      b.put(
        LEAF,
        M4(
          Math.sin(a) * (r - 0.02),
          h + 0.1,
          Math.cos(a) * (r - 0.02),
          0.35 + R() * 1.1,
          a + (R() - 0.5) * 1.6,
          0,
          V3(0.022 / k, 0.03, len),
        ),
        C(0xab9358).multiplyScalar(0.5 + R() * 0.8),
        -1,
        { fine: true },
      );
    }
  });
  b.m = own;
}
/** Круглая крыша из дранки: пояса от края к верху. prof: радиус и высота. */
export function shingles(b: GB, prof: [number, number][], y: number, col: Col, size = 0.3) {
  const c = clay(col),
    R = mul(9);
  if (C(col).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace).l > 0.94) {
    // под снегом дранки не видно
    b.as(KIND.clean, () =>
      b.lathe(
        [
          [prof[0][0] - 0.05, -0.12],
          [prof[0][0] + 0.06, -0.02],
          ...prof.map(([r, h]): [number, number] => [r + 0.05, h + 0.14]),
        ],
        0,
        y,
        0,
        0xdfe6ee,
        { n: 40, k: 3 },
      ),
    );
    return;
  }
  b.as(KIND.tile, () => {
    b.lathe(prof, 0, y - 0.03, 0, c.clone().multiplyScalar(0.7), { n: 32, k: 2 });
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, h0] = prof[i],
        [r1, h1] = prof[i + 1],
        len = Math.hypot(r1 - r0, h1 - h0),
        a = Math.atan2(h1 - h0, r0 - r1),
        rows = Math.max(1, Math.round(len / (size * 0.72)));
      for (let r = 0; r < rows; r++) {
        const t = r / rows,
          q = lerp(r0, r1, t),
          n = Math.max(6, Math.round((2 * PI * q) / size)),
          st = len / rows,
          // верх дранки лежит выше по скату
          up = 1.5 * st;
        for (let k = 0; k < n; k++) {
          const t2 = ((k + (r % 2) * 0.5) / n) * 2 * PI,
            R2 = q - up * Math.cos(a) + 0.03;
          b.put(
            TILE,
            M4(
              Math.sin(t2) * R2,
              y + lerp(h0, h1, t) + up * Math.sin(a) + 0.02,
              Math.cos(t2) * R2,
              a - 0.05,
              t2,
              0,
              V3(((2 * PI * q) / n) * 1.0, 0.7, up * 1.06),
            ),
            c.clone().multiplyScalar(0.72 + R() * 0.5),
            -1,
            { fine: true },
          );
        }
      }
    }
  });
}
/** Плетёная корзина овалом: прутья, стойки и жгут по краю. */
export function wicker(b: GB, r: number, h: number, sz = 1) {
  const own = b.m!;
  b.m = (own ?? M4(0, 0, 0)).clone().multiply(M4(0, 0, 0, 0, 0, 0, V3(1, 1, sz)));
  b.as(KIND.wood, () => {
    b.cyl(r * 0.8, r * 0.8, 0.02, 0, 0.015, 0, 0x6e5233, 24);
    const rows = Math.round(h / 0.026);
    for (let k = 0; k < rows; k++) {
      const q = r * (0.8 + (0.2 * k) / rows);
      b.tube(
        Array.from({ length: 29 }, (_, i) => {
          const a = (i / 28) * 2 * PI,
            w = q + (i % 2 === k % 2 ? 0.009 : -0.009);
          return [Math.sin(a) * w, 0.02 + k * 0.026, Math.cos(a) * w];
        }),
        0.014,
        0.014,
        k % 3 ? 0x9a7444 : 0x84613a,
        { n: 5, m: 56 },
      );
    }
    b.torus(r * 1.01, 0.022, 0, h + 0.01, 0, 0x84613a, PI / 2);
  });
  b.m = own;
}

/** Крест у дороги: дубовый, с двускатным навесом, на каменных ступенях. h: высота столба. */
export function wayside(b: GB, h = 2.9) {
  b.as(KIND.stone, () => {
    b.box(1.3, 0.5, 1.3, 0, 0.15, 0, 0xa69c8b, 0, 0, 0, 0.05, 0.05);
    b.box(0.85, 0.5, 0.85, 0, 0.6, 0, 0xb1a796, 0, 0, 0, 0.05, 0.05);
  });
  wood(b, 0.2, h, 0.2, 0, 0.75 + h / 2, 0, 0x6b5038);
  wood(b, h * 0.48, 0.18, 0.18, 0, 0.75 + h * 0.72, 0.01, 0x6b5038);
  for (const s of sg) wood(b, 0.95, 0.05, 0.3, s * 0.36, 0.94 + h, 0, 0x5c4630, 0, 0, -s * 0.62);
}

/** Корпус лодки: гнутая скорлупа. */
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
          (-Math.cos(a) * 0.5 * (1 - 0.3 * t * t) + 0.34 + 0.24 * t * t) * (q === 1 ? 1 : 0.96) + (q === 1 ? 0 : 0.05),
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
/** Лодка с вёслами, нос вперёд по +z. */
export function boat(b: GB, c: Col) {
  b.as(KIND.wood, () => b.put(hull, null, earthy(c, 0.6, 0.72), -1));
  for (const s of sg)
    b.tube(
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
  for (const q of [-0.7, 0.5]) b.box(1.2, 0.09, 0.36, 0, 0.32, q, 0xd8ae7c, 0, 0, 0, 0.03, 0.04);
  b.tube(
    [
      [0.2, 0.42, -1.2],
      [0.5, 0.5, 1.1],
    ],
    0.03,
    0.03,
    0xd8ae7c,
  );
  b.ball(0.12, 0.53, 0.51, 1.3, 0xd8ae7c, V3(0.9, 0.3, 2));
}
