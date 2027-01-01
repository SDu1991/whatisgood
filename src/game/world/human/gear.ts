/** Вещи, сшитые вместе с человеком: плащи, митра, корона, шлем, крылья, посохи. */
import * as T from 'three';
import { lerp, mul, PI, sg, ss } from '../../core/math';
import { C } from '../../core/paint';
import { hp, line, lock, shell } from './head';
import { BODY, curve, HEAD, K, noise, ring, type Mesher, type P3, type Weight } from './sheet';

/** head: от глаз. body: метры от земли. hand: от кулака, всегда отвесно. */
export interface Worn {
  at: 'head' | 'body' | 'hand';
  make: (m: Mesher) => void;
}
const worn =
  (at: Worn['at']) =>
  (make: Worn['make']): Worn => ({ at, make });
const onHead = worn('head'),
  onBody = worn('body'),
  inHand = worn('hand');
const H: Weight = [HEAD, 1],
  B: Weight = [BODY, 1];
const GOLD = C(0xb98a34),
  STEEL = C(0x9aa0a6),
  WOOD = C(0x6b4a30);
const tone = (c: number, k = 0.72) => {
  const q = C(c),
    h = { h: 0, s: 0, l: 0 };
  q.getHSL(h, T.SRGBColorSpace);
  return q.setHSL(h.h, h.s * (h.l > 0.85 ? 0.25 : 0.72), h.l * k, T.SRGBColorSpace);
};
const shade = (c: T.Color, u: number, v: number, k = 6) =>
  c.clone().multiplyScalar(0.88 + 0.13 * noise(u * k * 2, v * k));

/** Плащ с плеч: спереди застёжка, дальше уходит за руки. hem: высота подола. */
export const cloak = (c: number, hem = 0.13) =>
  onBody((m) => {
    const col = tone(c, 0.68),
      prof = curve([
        [0, 1.515, 0.07, 0.062, 0.07],
        [0.07, 1.5, 0.105, 0.085, 0.1],
        [0.14, 1.468, 0.185, 0.105, 0.135],
        [0.22, 1.4, 0.262, 0.125, 0.16],
        [0.34, 1.26, 0.298, 0.135, 0.18],
        [0.62, lerp(1.26, hem, 0.42), 0.325, 0.15, 0.225],
        [1, hem, 0.37, 0.17, 0.29],
      ]);
    m.sheet({
      n: 76,
      m: 30,
      kind: K.cloth,
      flip: true,
      uv: [1.6, 1.5],
      weight: B,
      color: (u, v) => {
        const q = shade(col, u, v);
        return v > 0.97 || u < 0.012 || u > 0.988 ? q.lerp(GOLD, 0.45) : q;
      },
      at: (u, v) => {
        const open = lerp(0.34, 1.72, ss(0.1, 0.42, v)) + 0.06 * Math.sin(v * 9),
          a = lerp(open, 2 * PI - open, u),
          g = ss(0.12, 0.9, v),
          f =
            (0.002 + 0.021 * g) * Math.sin(a * 11 + 1.9 * noise(a * 1.4, v * 1.5)) +
            0.012 * g * noise(a * 2.4, v * 3 + 8);
        const [x, z] = ring(a, prof(v, 2) + f, prof(v, 3) + f, prof(v, 4) + f * 1.3, 2.2);
        return [x, prof(v, 1) + 0.012 * g * Math.sin(a * 4), z - 0.008];
      },
    });
    for (const s of sg) m.ball([0.017, 0.017, 0.008], [s * 0.052, 1.482, 0.088], GOLD, B, K.metal, 14);
    m.tube(
      [
        [-0.052, 1.48, 0.094],
        [0, 1.464, 0.112],
        [0.052, 1.48, 0.094],
      ],
      0.0045,
      0.0045,
      GOLD,
      B,
      K.metal,
      6,
      12,
    );
  });
/** Платок пустыни: шапка, шнур и полотно до плеч. */
export const headcloth = (c: number, band = 0xa8734c) =>
  onHead((m) => {
    const col = tone(c, 0.8),
      cord = tone(band, 0.6);
    const R = 0.101,
      D = 0.121,
      z0 = -0.008;
    m.sheet({
      n: 48,
      m: 12,
      wrap: true,
      kind: K.cloth,
      weight: H,
      uv: [0.6, 0.2],
      color: (u, v) => shade(col, u, v),
      at: (u, v) => {
        const a = u * 2 * PI,
          t = v * PI * 0.5,
          f = 0.003 * noise(a * 2.5, v * 5) * (1 - v * 0.6);
        return [
          Math.sin(a) * (R * Math.cos(t) ** 0.8 + f),
          0.046 + 0.006 * Math.cos(a) + Math.sin(t) * 0.094 + f,
          z0 + Math.cos(a) * (D * Math.cos(t) ** 0.8 + f),
        ];
      },
    });
    m.sheet({
      n: 56,
      m: 22,
      kind: K.cloth,
      flip: true,
      uv: [0.8, 0.45],
      weight: (p) => {
        const k = ss(-0.06, -0.17, p[1]) * 0.85;
        return [HEAD, 1 - k, BODY, k];
      },
      color: (u, v) => {
        const q = shade(col, u, v);
        return v > 0.9 && v < 0.95 ? q.lerp(cord, 0.5) : q;
      },
      at: (u, v) => {
        const open = lerp(0.72, 0.98, ss(0, 0.25, v)) - 0.34 * ss(0.45, 0.8, v),
          a = lerp(open, 2 * PI - open, u),
          y = 0.062 - v * 0.4,
          back = ss(0.6, -0.8, Math.cos(a)),
          wide = ss(-0.1, -0.19, y),
          f = (0.002 + 0.011 * ss(0.1, 0.9, v)) * Math.sin(a * 13 + 2 * noise(a * 2, v * 2)),
          w = R + 0.003 + 0.006 * ss(0, 0.4, v) + wide * 0.082 + f,
          d = D + 0.002 - 0.014 * ss(0.1, 0.45, v) * (1 - back) + wide * 0.035 * back + f;
        return [Math.sin(a) * w, y + wide * 0.03 * (1 - back), z0 - 0.004 * v + Math.cos(a) * d];
      },
    });
    for (const k of [0, 1]) {
      const pts: P3[] = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * 2 * PI;
        pts.push([Math.sin(a) * (R + 0.005), 0.05 + k * 0.0135 + 0.006 * Math.cos(a), z0 + Math.cos(a) * (D + 0.005)]);
      }
      m.tube(pts, 0.0075, 0.0075, cord, H, K.cloth, 8, 48);
    }
  });
/** Митра: два полотнища с золотом и ленты сзади. */
export const mitre = (c = 0xf4efe2) =>
  onHead((m) => {
    const col = tone(c, 0.86);
    m.sheet({
      n: 64,
      m: 18,
      wrap: true,
      kind: K.cloth,
      weight: H,
      uv: [0.6, 0.3],
      color: (u, v, p) => {
        const q = shade(col, u, v, 4);
        return v > 0.95 || Math.abs(p[0]) < 0.011 ? q.lerp(GOLD, 0.8) : q;
      },
      at: (u, v) => {
        const a = u * 2 * PI,
          s = Math.sin(a),
          c0 = Math.cos(a),
          peak = 1 - Math.pow(Math.abs(s), 1.15);
        const w = 0.094 * (1 + 0.13 * Math.sin(v * PI * 0.8)),
          d = 0.113 * (1 - 0.8 * Math.pow(v, 1.5));
        return [s * w, 0.05 + 0.008 * c0 + v * (0.085 + 0.155 * peak), -0.008 + c0 * d];
      },
    });
    m.sheet({
      n: 48,
      m: 4,
      wrap: true,
      kind: K.metal,
      weight: H,
      color: (u) => GOLD.clone().multiplyScalar(0.85 + 0.25 * Math.sin(u * 150)),
      at: (u, v) => {
        const a = u * 2 * PI,
          q = 0.0025 + 0.002 * Math.sin(v * PI);
        return [
          Math.sin(a) * (0.0945 + q),
          0.046 + 0.008 * Math.cos(a) + v * 0.024,
          -0.008 + Math.cos(a) * (0.113 + q),
        ];
      },
    });
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4;
      m.ball(
        0.0055,
        [Math.sin(a) * 0.098, 0.058 + 0.008 * Math.cos(a), -0.008 + Math.cos(a) * 0.1165],
        C(k % 2 ? 0x8a2030 : 0x2a4a8a),
        H,
        K.gem,
        8,
      );
    }
    for (const s of sg)
      m.sheet({
        n: 4,
        m: 10,
        kind: K.cloth,
        flip: true,
        uv: [0.06, 0.3],
        weight: [HEAD, 0.6, BODY, 0.4],
        color: (_, v) => (v > 0.88 ? GOLD.clone() : col.clone()),
        at: (u, v) => [
          s * 0.035 + (u - 0.5) * 0.036,
          0.05 - v * 0.3,
          -0.124 - 0.03 * Math.sin(v * PI * 0.5) - 0.01 * v,
        ],
      });
  });
/** Корона: обруч с лилиями и камнями. */
export const crown = onHead((m) => {
  m.sheet({
    n: 96,
    m: 8,
    wrap: true,
    kind: K.metal,
    weight: H,
    color: (u, v) => GOLD.clone().multiplyScalar(v > 0.08 && v < 0.2 ? 0.7 : 1),
    at: (u, v) => {
      const a = u * 2 * PI,
        t = Math.pow(Math.max(0, Math.cos(a * 8)), 0.7),
        top = 0.032 + 0.034 * t,
        flare = 1 + v * 0.07;
      return [Math.sin(a) * 0.0955 * flare, 0.052 + v * top, -0.008 + Math.cos(a) * 0.1145 * flare];
    },
  });
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4;
    m.ball(
      [0.0075, 0.0075, 0.0075],
      [Math.sin(a) * 0.099, 0.07, -0.008 + Math.cos(a) * 0.118],
      C(k % 2 ? 0x8a1f2c : 0x24488c),
      H,
      K.gem,
      10,
    );
    m.ball(0.0062, [Math.sin(a) * 0.1025, 0.122, -0.008 + Math.cos(a) * 0.1225], GOLD, H, K.metal, 8);
  }
});
const GALEA = line([
  [-PI / 2, 2.35],
  [-0.9, 2.1],
  [-0.35, 1.72],
  [0.12, 1.42],
  [0.45, 1.2],
  [0.9, 1.0],
  [PI / 2, 0.92],
]);
/** Шлем легионера: купол, козырёк, нащёчники и щётка. */
export const helmet = (crest = 0xa83236) =>
  onHead((m) => {
    shell(m, GALEA, (_, __, ___, v) => (v < 0.02 ? 0.006 : 0.0165), STEEL, K.metal, 60, 16);
    const R = mul(77),
      red = tone(crest, 0.62);
    for (const s of sg) {
      // нащёчник
      m.sheet({
        n: 8,
        m: 10,
        kind: K.metal,
        flip: s > 0,
        weight: H,
        color: STEEL.clone().multiplyScalar(0.9),
        at: (u, v) => {
          const a = 1.52 - u * 0.56 * (1 - v * 0.45) - v * 0.1,
            y = 0.004 - v * 0.092;
          return [s * Math.sin(a) * (0.088 - v * 0.02), y, 0.004 + Math.cos(a) * 0.104];
        },
      });
      m.ball([0.006, 0.006, 0.006], [s * 0.093, 0.018, -0.002], GOLD, H, K.metal, 8);
    }
    const rim: P3[] = [],
      gate: P3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * 2 * PI - PI,
        b = GALEA(a);
      rim.push(hp(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b), 0.0165));
    }
    m.tube(rim, 0.0042, 0.0042, GOLD, H, K.metal, 6, 60);
    for (let i = 0; i <= 14; i++) {
      const a = lerp(0.55, 2.75, i / 14);
      gate.push(hp(0, Math.sin(a), Math.cos(a), 0.022));
    }
    m.tube(gate, 0.0075, 0.0075, GOLD, H, K.metal, 6, 24);
    for (let i = 0; i < (m.far ? 26 : 90); i++) {
      const a = lerp(0.6, 2.65, (i + 0.5) / (m.far ? 26 : 90)),
        x = (R() - 0.5) * 0.06,
        L = 0.05 + 0.022 * Math.sin(((a - 0.6) / 2.05) * PI) + R() * 0.006;
      const q = hp(x * 0.5, Math.sin(a), Math.cos(a), 0.024),
        e = hp(x * 2.2, Math.sin(a), Math.cos(a), 0.024 + L);
      lock(
        m,
        [q, [(q[0] + e[0]) / 2, (q[1] + e[1]) / 2, (q[2] + e[2]) / 2], e],
        0.0085,
        red.clone().multiplyScalar(0.8 + R() * 0.5),
        H,
      );
    }
  });
/** Крылья: кроющие перья в три ряда и длинные маховые. */
export const wings = onBody((m) => {
  const R = mul(31),
    white = C(0xe9e4d8);
  for (const s of sg) {
    // плечо крыла: вверх от лопатки и наружу
    const arm = curve([
      [0, 0.055, 1.3, -0.14],
      [0.25, 0.17, 1.52, -0.24],
      [0.5, 0.33, 1.7, -0.29],
      [0.72, 0.52, 1.72, -0.3],
      [0.88, 0.68, 1.62, -0.29],
      [1, 0.78, 1.46, -0.27],
    ]);
    const at = (t: number): P3 => [s * arm(t, 1), arm(t, 2), arm(t, 3)];
    const pts: P3[] = [];
    for (let i = 0; i <= 10; i++) pts.push(at(i / 10));
    m.tube(pts, 0.034, 0.016, white, B, K.cloth, 10, 24);
    const feather = (t: number, L: number, w: number, lay: number, spread: number) => {
      const [x, y, z] = at(t),
        dir = lerp(0.12, 1.05, Math.pow(t, 1.4)) * spread + (R() - 0.5) * 0.05,
        dx = s * Math.sin(dir),
        dy = -Math.cos(dir),
        tint = white.clone().multiplyScalar(0.86 + R() * 0.16);
      m.sheet({
        n: m.far ? 3 : 6,
        m: m.far ? 4 : 9,
        kind: K.cloth,
        flip: s < 0,
        uv: [w, L],
        weight: B,
        color: (u, v) => tint.clone().multiplyScalar((Math.abs(u - 0.5) < 0.09 ? 0.84 : 1) * lerp(0.82, 1.04, v)),
        at: (u, v) => {
          const e = u * 2 - 1,
            q = w * 0.5 * Math.pow(Math.sin(PI * Math.min(0.98, 0.1 + v * 0.9)), 0.42) * (v > 0.96 ? 0.35 : 1),
            l = v * L * (1 - 0.06 * e * e);
          return [
            x + dx * l - dy * e * q,
            y + dy * l + dx * e * q,
            z - lay * 0.012 + 0.03 * Math.sin(v * PI * 0.5) - 0.012 * e * e - v * 0.05 + e * s * 0.006,
          ];
        },
      });
    };
    const N = m.far ? 0.55 : 1;
    const row = (n: number, L0: number, L1: number, w: number, lay: number) => {
      const c = Math.round(n * N);
      for (let i = 0; i < c; i++) {
        const t = lerp(0.1, 1, i / (c - 1));
        feather(t, lerp(L0, L1, ss(0.1, 0.9, t)) * (0.95 + R() * 0.1), w / (m.far ? 0.6 : 1), lay, 1);
      }
    };
    row(17, 0.62, 1.02, 0.1, 2);
    row(18, 0.4, 0.58, 0.085, 1);
    row(20, 0.22, 0.3, 0.07, 0);
    row(22, 0.11, 0.14, 0.055, -1);
  }
});
/** Сума через плечо. */
export const bag = (c = 0x9a7048) =>
  onBody((m) => {
    const col = tone(c, 0.62);
    m.ball([0.135, 0.115, 0.055], [-0.1, 0.99, -0.2], col, B, K.leather, 22, ([x, y, z]) => {
      const e = 1 / Math.pow(Math.pow(Math.abs(x / 0.135), 4) + Math.pow(Math.abs(y / 0.115), 4) + 1e-6, 0.25);
      const k = Math.min(1.25, e * Math.hypot(x / 0.135, y / 0.115));
      return [x * k, y * k - 0.012 * (x / 0.135) ** 2, z];
    });
    m.sheet({
      n: 14,
      m: 7,
      kind: K.leather,
      flip: true,
      uv: [0.28, 0.16],
      weight: B,
      color: (u, v) => col.clone().multiplyScalar(v > 0.9 || u < 0.05 || u > 0.95 ? 0.7 : 1.15),
      at: (u, v) => [
        -0.1 + (0.5 - u) * 0.27,
        1.095 - v * 0.14,
        -0.215 - 0.05 * Math.sin(u * PI) - 0.008 - 0.012 * Math.sin(v * PI),
      ],
    });
    const strap: P3[] = [
      [-0.2, 1.05, -0.19],
      [-0.2, 1.14, 0.03],
      [-0.08, 1.24, 0.155],
      [0.06, 1.38, 0.135],
      [0.13, 1.475, 0.04],
      [0.1, 1.45, -0.1],
      [-0.0, 1.25, -0.16],
      [-0.06, 1.08, -0.19],
    ];
    m.tube(strap, 0.02, 0.02, col.clone().multiplyScalar(0.85), B, K.leather, 8, 44, 0.22);
  });
const pole = (m: Mesher, top: number, col: T.Color, r = 0.0145) => {
  const pts: P3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push([0.006 * noise(t * 5, 3), lerp(-0.79, top, t), 0.006 * noise(t * 5, 9)]);
  }
  m.tube(pts, r, r * 0.88, col, B, K.leather, 9, 40);
};
export const staff = inHand((m) => {
  pole(m, 0.72, WOOD, 0.0165);
  m.ball([0.024, 0.03, 0.024], [0, 0.73, 0], WOOD, B, K.leather, 12, ([x, y, z]) => [
    x * (1 + 0.15 * noise(y * 90, 1)),
    y,
    z,
  ]);
  for (const y of [-0.5, 0.15, 0.45]) m.ball([0.02, 0.014, 0.02], [0.003, y, 0], WOOD, B, K.leather, 9);
});
export const crozier = inHand((m) => {
  pole(m, 0.72, C(0x8a6a3a));
  const pts: P3[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = PI - t * PI * 2.35,
      r = 0.105 * (1 - t * 0.62);
    pts.push([0.105 - 0.03 * t + Math.cos(a) * r, 0.92 + Math.sin(a) * r, 0]);
  }
  m.tube([[0, 0.7, 0], [0, 0.82, 0], ...pts], 0.013, 0.0065, GOLD, B, K.metal, 9, 70);
  for (const y of [0.7, 0.76]) m.ball([0.024, 0.016, 0.024], [0, y, 0], GOLD, B, K.metal, 14);
  m.ball([0.016, 0.016, 0.016], [0.08, 0.915, 0], C(0x8a1f2c), B, K.gem, 10);
});
export const spear = inHand((m) => {
  pole(m, 1.1, WOOD);
  m.ball([0.027, 0.13, 0.007], [0, 1.24, 0], STEEL, B, K.metal, 16, ([x, y, z]) => [
    x * (y > 0 ? 1 - y * 2.2 : 1),
    y,
    z * (1 - Math.abs(y) * 3),
  ]);
  m.tube(
    [
      [0, 1.07, 0],
      [0, 1.15, 0],
    ],
    0.019,
    0.012,
    STEEL,
    B,
    K.metal,
    10,
    3,
  );
});
export const sword = inHand((m) => {
  // клинок вниз и вперёд
  const dir = new T.Vector3(0, -0.5, 0.866),
    nrm = new T.Vector3(0, 0.866, 0.5);
  const P = (l: number, x: number, h: number): P3 => [x, dir.y * l + nrm.y * h, dir.z * l + nrm.z * h];
  m.sheet({
    n: 12,
    m: 12,
    wrap: true,
    kind: K.metal,
    weight: B,
    color: (u) => STEEL.clone().multiplyScalar(u % 0.5 < 0.04 || u % 0.5 > 0.46 ? 1.25 : 0.95),
    at: (u, v) => {
      const a = u * 2 * PI,
        w = 0.021 * (1 - 0.3 * v) * (v > 0.86 ? Math.max(0.02, (1 - v) / 0.14) : 1);
      return P(0.055 + v * 0.8, Math.cos(a) * w, Math.sin(a) * 0.0036);
    },
  });
  m.tube([P(0.05, -0.095, 0), P(0.056, 0, 0), P(0.05, 0.095, 0)], 0.0105, 0.0105, GOLD, B, K.metal, 9, 10);
  m.tube([P(-0.08, 0, 0), P(0.05, 0, 0)], 0.0135, 0.0125, C(0x4a2e20), B, K.leather, 9, 6);
  m.ball(0.021, P(-0.095, 0, 0), GOLD, B, K.metal, 14);
});
export const lantern = inHand((m) => {
  const iron = C(0x3c3a3a);
  const r: P3[] = [];
  for (let i = 0; i <= 12; i++)
    r.push([0, -0.05 + Math.sin((i / 12) * 2 * PI) * 0.05, Math.cos((i / 12) * 2 * PI) * 0.045]);
  m.tube(r, 0.0035, 0.0035, iron, B, K.metal, 6, 24);
  for (const [y, w, h] of [
    [-0.125, 0.058, 0.03],
    [-0.305, 0.066, 0.012],
  ])
    m.sheet({
      n: 18,
      m: 3,
      wrap: true,
      kind: K.metal,
      weight: B,
      color: iron,
      at: (u, v) => [
        Math.sin(u * 2 * PI) * w * (1 - v * (h > 0.02 ? 0.8 : 0.02)),
        y + v * h,
        Math.cos(u * 2 * PI) * w * (1 - v * (h > 0.02 ? 0.8 : 0.02)),
      ],
    });
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2 + 0.78;
    m.tube(
      [
        [Math.sin(a) * 0.052, -0.3, Math.cos(a) * 0.052],
        [Math.sin(a) * 0.05, -0.12, Math.cos(a) * 0.05],
      ],
      0.0042,
      0.0042,
      iron,
      B,
      K.metal,
      5,
      2,
    );
  }
  m.ball([0.016, 0.036, 0.016], [0, -0.225, 0], C(0xffd07a), B, K.flame, 10, ([x, y, z]) => [
    x * (y > 0 ? 1 - y * 14 : 1),
    y,
    z * (y > 0 ? 1 - y * 14 : 1),
  ]);
  m.tube(
    [
      [0, -0.3, 0],
      [0, -0.255, 0],
    ],
    0.016,
    0.015,
    C(0xe8dcc0),
    B,
    K.cloth,
    8,
    2,
  );
});
