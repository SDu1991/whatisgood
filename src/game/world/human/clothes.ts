/** Тело и одежда: рубаха, жилет, платье, ряса, штаны, сапоги, руки. Метры, взрослый 1,76. */
import * as T from 'three';
import { clamp, lerp, PI, sg, ss } from '../../core/math';
import {
  AL,
  blend,
  BODY,
  curve,
  FL,
  G2,
  HEAD,
  K,
  KL,
  LL,
  noise,
  ring,
  type Mesher,
  type P3,
  type Weight,
} from './sheet';

export const HIP = 0.93,
  KNEE = 0.49,
  SHOULDER: P3 = [0.18, 1.42, -0.005],
  ELBOW: P3 = [0.224, 1.14, -0.018],
  WRIST: P3 = [0.24, 0.895, 0.016],
  NECK = 1.505;
export interface Wear {
  top: T.Color;
  /** Рукава: своя ткань, если поверх надет жилет. */
  sleeve: T.Color;
  low: T.Color;
  boot: T.Color;
  belt: T.Color;
  skin: T.Color;
  trim: T.Color;
  woman: boolean;
  child: boolean;
  /** 0 рубаха и штаны, 1 длинная ряса, 2 платье. */
  cut: 0 | 1 | 2;
  /** Где кончается подол. */
  hem: number;
  vest: boolean;
  rolled: boolean;
  apron?: T.Color;
  collar: boolean;
  /** Только повязка на бёдрах: распятие. */
  bare?: boolean;
  /** Полнота, −1..1. */
  build: number;
  seed: number;
}
const MAN = curve([
  [0.93, 0.176, 0.128, 0.122],
  [1.02, 0.164, 0.118, 0.106],
  [1.1, 0.168, 0.12, 0.108],
  [1.2, 0.182, 0.13, 0.118],
  [1.3, 0.196, 0.136, 0.122],
  [1.38, 0.2, 0.126, 0.118],
  [1.43, 0.188, 0.104, 0.104],
  [1.468, 0.136, 0.08, 0.086],
  [1.495, 0.078, 0.064, 0.07],
  [1.512, 0.062, 0.058, 0.06],
]);
const WOMAN = curve([
  [0.93, 0.178, 0.122, 0.13],
  [1.03, 0.136, 0.1, 0.096],
  [1.1, 0.138, 0.102, 0.094],
  [1.2, 0.158, 0.126, 0.102],
  [1.28, 0.17, 0.136, 0.106],
  [1.36, 0.176, 0.114, 0.104],
  [1.42, 0.168, 0.092, 0.092],
  [1.462, 0.122, 0.072, 0.078],
  [1.49, 0.07, 0.058, 0.064],
  [1.508, 0.056, 0.052, 0.055],
]);
/** Ткань чуть гуляет по тону, у подола пыльная. */
const cloth =
  (c: T.Color, seed: number, dust = 0) =>
  (u: number, v: number, p: P3) => {
    const q = c.clone().multiplyScalar(0.9 + 0.12 * noise(p[0] * 9 + seed * 31, p[1] * 9 + p[2] * 7));
    return dust ? q.lerp(new T.Color(0x6a5842), dust * ss(0.32, 0.06, p[1]) * 0.5) : q;
  };
const arm = (s: number, n: number) => (s < 0 ? n : n + 1);
/** Подол идёт за ногами: чем ниже, тем больше. */
const skirt = (p: P3): Weight => {
  const k = ss(0.95, 0.66, p[1]),
    r = ss(-0.1, 0.1, p[0]),
    q = ss(KNEE + 0.09, KNEE - 0.09, p[1]) * 0.9;
  if (k < 1) return [BODY, 1 - k, LL, k * (1 - r) + 1e-4, LL + 1, k * r + 1e-4];
  return [LL, (1 - r) * (1 - q), LL + 1, r * (1 - q), KL, (1 - r) * q, KL + 1, r * q];
};

export function makeTorso(m: Mesher, o: Wear) {
  const P = o.woman ? WOMAN : MAN,
    fat = o.build > 0 ? o.build : o.build * 0.35,
    waist = o.woman ? 1.035 : 1.02;
  const body = (a: number, y: number, off = 0): P3 => {
    const belly = 0.045 * fat * G2((y - 1.1) / 0.13, 0),
      w = P(y, 1) * (1 + fat * 0.07) + off + belly * 0.7,
      f = P(y, 2) * (1 + fat * 0.05) + off + belly,
      b = P(y, 3) + off;
    let [x, z] = ring(a, w, f, b, 2.35);
    if (o.woman && !o.child) z += 0.03 * G2((Math.abs(x) - 0.072) / 0.045, (y - 1.245) / 0.05) * ss(0, 0.05, z);
    else if (!o.child) z += 0.006 * G2((Math.abs(x) - 0.085) / 0.06, (y - 1.3) / 0.05) * ss(0, 0.05, z);
    // лопатки и ложбина спины
    if (z < 0) z += 0.01 * G2(x / 0.03, 0) * ss(1, 1.15, y);
    return [x, y, z - 0.006];
  };
  const crease = (a: number, y: number) => {
    const near = G2((y - waist - 0.06) / 0.07, 0);
    return (
      near * 0.0055 * noise(a * 3.4 + o.seed * 40, y * 26) +
      0.0035 * noise(a * 2 + y * 7, y * 9 + o.seed * 70) +
      0.005 * near * Math.sin(a * 9 + y * 24 + o.seed * 9) * 0.6 +
      // складки от плеч к груди
      0.003 * Math.sin((Math.abs(Math.sin(a)) * 0.2 + y) * 60) * G2((y - 1.37) / 0.05, 0)
    );
  };
  const torsoW = (p: P3): Weight => {
    const k = ss(0.145, 0.205, Math.abs(p[0])) * ss(1.27, 1.4, p[1]) * 0.6;
    if (k > 0.01) return [BODY, 1 - k, arm(p[0], AL), k];
    const h = ss(1.485, 1.53, p[1]) * 0.6;
    return [BODY, 1 - h, HEAD, h + 1e-4];
  };
  const blouse = o.woman ? 0.004 : 0.013;
  // верх рубахи: напуск над поясом, складки
  m.sheet({
    n: 54,
    m: 30,
    wrap: true,
    kind: o.bare ? K.skin : K.cloth,
    uv: [1.1, 0.55],
    weight: torsoW,
    color: cloth(o.vest ? o.sleeve : o.top, o.seed),
    at: (u, v) => {
      const a = u * 2 * PI,
        y = lerp(waist, 1.507 - 0.012 * (1 + Math.cos(a)) * 0.9, v),
        puff = (o.bare ? 0 : blouse) * ss(0, 0.1, v) * ss(0.55, 0.12, v);
      if (v === 1) {
        // ткань подвёрнута к шее
        const [x, z] = ring(a, 0.058, 0.055, 0.06, 2);
        return [x, y + 0.002, z - 0.006];
      }
      return body(a, y, 0.006 + puff + crease(a, y) * ss(0, 0.08, v) * (o.bare ? 0 : o.woman ? 0.6 : 1));
    },
  });
  if (o.vest) {
    const open = 0.2;
    m.sheet({
      n: 48,
      m: 24,
      kind: K.cloth,
      uv: [1, 0.5],
      weight: torsoW,
      color: (u, v, p) => cloth(o.top, o.seed + 3)(u, v, p).multiplyScalar(u < 0.02 || u > 0.98 || v < 0.03 ? 0.75 : 1),
      at: (u, v) => {
        const neck = ss(0.55, 1, v),
          a0 = open * (1 - neck) * 0.5 + neck * 0.72 + 0.05,
          a = lerp(a0, 2 * PI - a0, u),
          y = lerp(waist - 0.13, 1.475, v),
          side = Math.pow(Math.abs(Math.sin(a)), 6) * ss(1.3, 1.4, y);
        const q = body(
          a,
          Math.max(y, 0.93),
          0.021 - side * 0.006 + crease(a, y) * 0.5 + (y < 0.98 ? 0.012 * ss(0.98, 0.9, y) : 0),
        );
        return [q[0], y, q[2]];
      },
    });
    for (let k = 0; k < 4; k++)
      m.ball(
        [0.009, 0.009, 0.005],
        [0.022, 1.06 + k * 0.07, body(0, 1.06 + k * 0.07, 0.024)[2]],
        new T.Color(0x8a6a3c),
        [BODY, 1],
        K.metal,
        8,
      );
  }
  // низ: подол рубахи, юбка или ряса
  const long = o.cut > 0,
    H = o.hem,
    flare = long ? (o.woman ? 0.15 : 0.085) * ((waist - H) / 0.9) : 0.045;
  const pleats = long ? (o.woman ? 17 : 13) : 9;
  const top0 = P(waist, 1) * (1 + fat * 0.07) + 0.007 + 0.045 * fat * 0.7 * 0.68,
    top1 = P(waist, 2) * (1 + fat * 0.05) + 0.007 + 0.045 * fat * 0.68,
    top2 = P(waist, 3) + 0.007;
  const low = (a: number, v: number, off = 0, flat = 0): P3 => {
    const y = lerp(waist, H, v),
      hip = curveHip(y, o.woman, fat),
      g = ss(0.04, 1, v),
      hang = ss(0, 0.2, v),
      wavy = Math.sin(a * pleats + 2.2 * noise(a * 1.3 + o.seed * 9, v * 1.4)),
      fold =
        lerp(wavy, 0.75 + wavy * 0.25, flat) * (0.0035 + g * (long ? 0.018 : 0.011)) +
        0.01 * g * noise(a * 2.5 + o.seed * 5, v * 3),
      w = lerp(top0, hip[0], hang) + flare * g + fold + off,
      f = lerp(top1, hip[1], hang) + flare * g * 0.92 + fold + off,
      b = lerp(top2, hip[2], hang) + flare * g * 1.02 + fold + off;
    const [x, z] = ring(a, w, f, b, 2.1);
    return [x, y + (long ? 0.006 * Math.sin(a * 3 + o.seed * 20) * g : 0.012 * Math.cos(a * 2) * g), z - 0.006];
  };
  m.sheet({
    n: long ? 84 : 60,
    m: long ? 20 : 12,
    wrap: true,
    flip: true,
    kind: K.cloth,
    uv: [1.5, waist - H],
    weight: skirt,
    color: (u, v, p) => {
      const c = cloth(o.bare ? o.trim : o.woman && !o.child && o.cut === 2 ? o.low : o.top, o.seed + 1, 1)(u, v, p);
      return v > 0.965 || (o.cut === 1 && v > 0.9 && v < 0.93) ? c.lerp(o.trim, 0.55) : c;
    },
    at: (u, v) => low(u * 2 * PI, v),
  });
  if (o.apron) {
    const A = o.apron;
    m.sheet({
      n: 26,
      m: 14,
      kind: K.cloth,
      flip: true,
      uv: [0.5, 0.6],
      weight: skirt,
      color: cloth(A, o.seed + 7, 0.8),
      at: (u, v) =>
        low((u - 0.5) * lerp(1.5, 1.75, v), v * (long ? 0.8 : 1.15), 0.01 + 0.003 * Math.sin(u * 20 + v * 5), 1),
    });
    if (!o.woman)
      m.sheet({
        n: 20,
        m: 12,
        kind: K.cloth,
        uv: [0.3, 0.32],
        weight: torsoW,
        color: cloth(A, o.seed + 7),
        at: (u, v) => body((u - 0.5) * lerp(1.5, 0.95, v), lerp(waist, 1.36, v), 0.026),
      });
  }
  if (o.bare) {
    neckOf(m, o);
    return;
  }
  // пояс
  const rope = o.cut === 1;
  m.sheet({
    n: 48,
    m: rope ? 6 : 7,
    wrap: true,
    kind: rope ? K.cloth : K.leather,
    uv: [1, 0.05],
    weight: [BODY, 1],
    color: (u) => o.belt.clone().multiplyScalar(rope ? 0.8 + 0.3 * Math.abs(Math.sin(u * 190)) : 0.95),
    at: (u, v) => {
      const h = rope ? 0.011 : o.woman ? 0.016 : 0.021,
        t = (v - 0.5) * PI,
        q = body(u * 2 * PI, waist, 0.013 + Math.cos(t) * (rope ? 0.009 : 0.0045));
      return [q[0], waist + Math.sin(t) * h + 0.006 * Math.cos(u * 2 * PI), q[2]];
    },
  });
  const zf = body(0, waist, 0.02)[2];
  if (rope)
    for (const s of sg)
      m.tube(
        [
          [s * 0.01 + 0.03, waist, zf],
          [0.034 + s * 0.012, waist - 0.16, zf + 0.022],
          [0.036 + s * 0.02, waist - 0.34 - s * 0.03, zf + 0.032],
        ],
        0.007,
        0.0085,
        o.belt,
        skirt,
        K.cloth,
        6,
        10,
      );
  else if (!o.woman) {
    // пряжка, кошель и хвост ремня
    const g = new T.Color(0x9a7a42);
    m.tube(
      [
        [-0.02, waist - 0.02, zf + 0.004],
        [-0.02, waist + 0.026, zf + 0.004],
        [0.022, waist + 0.026, zf + 0.004],
        [0.022, waist - 0.02, zf + 0.004],
        [-0.02, waist - 0.02, zf + 0.004],
      ],
      0.0036,
      0.0036,
      g,
      [BODY, 1],
      K.metal,
      6,
      24,
    );
    m.ball(
      [0.034, 0.042, 0.022],
      [0.118, waist - 0.05, body(1, waist, 0.02)[2] + 0.014],
      o.belt.clone().multiplyScalar(1.25),
      [BODY, 1],
      K.leather,
      14,
      ([x, y, z]) => [x * (1 - y * 5), y, z],
    );
  }
  neckOf(m, o);
  // ворот
  if (o.collar) {
    m.sheet({
      n: 36,
      m: 5,
      wrap: true,
      kind: K.cloth,
      uv: [0.4, 0.05],
      weight: [BODY, 1],
      color: new T.Color(0xeae6dc),
      at: (u, v) => {
        const a = u * 2 * PI,
          [x, z] = ring(a, 0.064 - v * 0.004, 0.062 - v * 0.003, 0.064, 2);
        return [x, 1.482 + v * 0.042 - 0.008 * Math.cos(a), z - 0.005];
      },
    });
  } else
    m.sheet({
      n: 40,
      m: 6,
      kind: K.cloth,
      wrap: true,
      uv: [0.5, 0.04],
      weight: [BODY, 1],
      color: cloth(o.vest ? o.sleeve : o.trim, o.seed + 5),
      at: (u, v) => {
        const a = u * 2 * PI,
          t = (v - 0.5) * PI,
          dip = ss(0.35, 0, Math.min(u, 1 - u) * 2) * 0.03;
        const [x, z] = ring(
          a,
          0.068 + Math.cos(t) * 0.007,
          0.066 + Math.cos(t) * 0.007,
          0.068 + Math.cos(t) * 0.007,
          2,
        );
        return [x, 1.497 + Math.sin(t) * 0.011 - dip, z - 0.005 + dip * 0.35];
      },
    });
  if (!o.woman && !o.collar && o.cut === 0)
    for (let k = 0; k < 3; k++)
      for (const s of sg) {
        const y = 1.45 - k * 0.022,
          z = body(0, y, 0.016)[2];
        m.tube(
          [
            [-s * 0.011, y, z],
            [s * 0.011, y - 0.018, z + 0.001],
          ],
          0.0022,
          0.0022,
          new T.Color(0x6a5238),
          [BODY, 1],
          K.leather,
          5,
          3,
        );
      }
  if (o.woman && !o.collar)
    for (let k = 0; k < 5; k++)
      for (const s of sg) {
        const y = 1.33 - k * 0.05,
          z = Math.max(body(0.1, y, 0.012)[2], body(0, y, 0.012)[2]);
        m.tube(
          [
            [-s * 0.022, y, z],
            [s * 0.022, y - 0.036, z - 0.001],
          ],
          0.0026,
          0.0026,
          o.trim,
          [BODY, 1],
          K.cloth,
          5,
          3,
        );
      }
}
function neckOf(m: Mesher, o: Wear) {
  // шея
  const thick = o.woman || o.child ? 0.86 : 1;
  m.sheet({
    n: 26,
    m: 9,
    wrap: true,
    kind: K.skin,
    uv: [0.35, 0.12],
    weight: (p) => blend(p[1], 1.47, 1.56, HEAD, BODY),
    color: (u, v) => o.skin.clone().multiplyScalar(lerp(0.96, 0.8, v)),
    at: (u, v) => {
      const a = u * 2 * PI,
        y = lerp(1.455, 1.575, v),
        w = lerp(0.066, 0.053, ss(0, 0.5, v)) * thick;
      const [x, z] = ring(a, w, w * 0.98, w * 1.06, 2);
      return [
        x,
        y,
        z -
          0.008 +
          v * 0.006 +
          (o.woman || o.child ? 0 : 0.006 * G2(x / 0.011, (y - 1.535) / 0.012) * ss(0, 0.02, z)) +
          0.004 * G2((Math.abs(x) - lerp(0.014, 0.05, v)) / 0.01, 0) * ss(0, 0.02, z),
      ];
    },
  });
}
function curveHip(y: number, woman: boolean, fat: number): P3 {
  const k = ss(1.03, 0.9, y);
  const w = woman ? lerp(0.146, 0.196, k) : lerp(0.172, 0.192, k);
  return [
    w + fat * 0.02,
    (woman ? lerp(0.108, 0.136, k) : lerp(0.126, 0.142, k)) + fat * 0.03,
    woman ? lerp(0.104, 0.146, k) : lerp(0.114, 0.14, k),
  ];
}

const along = (s: number, y: number): P3 => {
  // ось руки: плечо, локоть, запястье
  const [S, E, Wr] = [SHOULDER, ELBOW, WRIST];
  if (y > E[1]) {
    const k = (S[1] - y) / (S[1] - E[1]);
    return [s * lerp(S[0], E[0], k), y, lerp(S[2], E[2], k)];
  }
  const k = (E[1] - y) / (E[1] - Wr[1]);
  return [s * lerp(E[0], Wr[0], k), y, lerp(E[2], Wr[2], k)];
};
export function makeArm(m: Mesher, s: number, o: Wear) {
  const A = arm(s, AL),
    F = arm(s, FL),
    size = (o.woman || o.child ? 0.84 : 1) * (1 + o.build * 0.06),
    robe = o.cut === 1,
    end = o.rolled ? 1.085 : WRIST[1] + 0.006;
  const wgt = (p: P3): Weight => {
    if (p[1] > 1.3) {
      const k = ss(1.49, 1.36, p[1] + (0.2 - Math.abs(p[0])) * 0.9);
      return [A, k + 1e-4, BODY, 1 - k + 1e-4];
    }
    return blend(p[1], ELBOW[1] - 0.045, ELBOW[1] + 0.045, A, F);
  };
  const rad = curve([
    [1.472, 0.004],
    [1.462, 0.03],
    [1.445, 0.046],
    [1.4, 0.0615],
    [1.33, 0.0595],
    [1.22, 0.054],
    [1.14, 0.05],
    [1.06, robe ? 0.062 : 0.0505],
    [0.95, robe ? 0.08 : 0.044],
    [0.88, robe ? 0.09 : 0.042],
  ]);
  m.sheet({
    n: 24,
    m: 30,
    wrap: true,
    flip: true,
    kind: o.bare ? K.skin : K.cloth,
    uv: [0.36, 0.55],
    weight: wgt,
    color: (u, v, p) => {
      const c = cloth(o.sleeve, o.seed + 9 + s)(u, v, p);
      return robe && v > 0.93 ? c.lerp(o.trim, 0.6) : c;
    },
    at: (u, v) => {
      const a = u * 2 * PI,
        y = lerp(1.472, end, v);
      const c = along(s, Math.min(y, 1.425));
      const top = ss(1.425, 1.472, y);
      const near = G2((y - ELBOW[1]) / 0.06, 0);
      const calm = ss(1.472, 1.43, y);
      const wr =
        0.004 * near * Math.sin(y * 190 + Math.cos(a) * 2.2) +
        0.0045 * ss(1.02, 0.91, y) * Math.sin(y * 260 + a) * (robe ? 0 : 1) +
        0.0035 * noise(a * 1.4 + o.seed * 30 + s, y * 24) +
        (robe ? 0.007 * ss(1.1, 0.9, y) * Math.sin(a * 5) : 0);
      const r = rad(y, 1) * size + (o.bare ? 0 : 0.004 + wr) * calm;
      return [
        c[0] - s * top * 0.055 + Math.sin(a) * r,
        y - (robe ? 0.03 * ss(1.1, 0.9, y) * (0.5 - 0.5 * Math.cos(a)) : 0),
        c[2] + Math.cos(a) * r * 1.04 - 0.002,
      ];
    },
  });
  // манжета
  const cy = end + (o.rolled ? 0.004 : 0.008),
    cc = along(s, cy),
    cr = rad(cy, 1) * size + (o.rolled ? 0.011 : 0.006);
  if (!robe && !o.bare)
    m.sheet({
      n: 22,
      m: 6,
      wrap: true,
      kind: K.cloth,
      uv: [0.3, 0.04],
      weight: [F, 1],
      color: o.sleeve.clone().lerp(o.trim, o.rolled ? 0.1 : 0.5),
      at: (u, v) => {
        const a = u * 2 * PI,
          t = (v - 0.5) * PI,
          r = cr + Math.cos(t) * 0.005 - 0.004;
        return [cc[0] + Math.sin(a) * r, cy + Math.sin(t) * (o.rolled ? 0.022 : 0.015), cc[2] + Math.cos(a) * r * 1.04];
      },
    });
  // предплечье
  const skin = (u: number, v: number, p: P3) =>
    o.skin.clone().multiplyScalar(0.95 + 0.06 * noise(p[1] * 60, p[2] * 60));
  m.sheet({
    n: 18,
    m: 10,
    wrap: true,
    flip: true,
    kind: K.skin,
    uv: [0.2, 0.25],
    weight: wgt,
    color: skin,
    at: (u, v) => {
      const a = u * 2 * PI,
        y = lerp(1.15, 0.878, v),
        c = along(s, y),
        r = lerp(0.045, 0.027, ss(0.25, 1, v)) * size;
      return [c[0] + Math.sin(a) * r * 0.92, y, c[2] + Math.cos(a) * r * 1.1];
    },
  });
  makeHand(m, s, size, skin, F);
}
function makeHand(m: Mesher, s: number, size: number, skin: (u: number, v: number, p: P3) => T.Color, F: number) {
  const [X, Y, Z] = [s * WRIST[0], WRIST[1] - 0.012, WRIST[2]];
  const q = lerp(size, 1, 0.35);
  // ладонь смотрит к бедру: толщина по x, ширина по z
  m.sheet({
    n: 18,
    m: 9,
    wrap: true,
    flip: true,
    kind: K.skin,
    uv: [0.18, 0.1],
    weight: [F, 1],
    color: skin,
    at: (u, v) => {
      const a = u * 2 * PI,
        w = lerp(0.026, 0.0415, ss(0, 0.55, v)) * (v > 0.9 ? 0.96 : 1),
        t = lerp(0.021, 0.0135, v);
      const [x, z] = ring(a, t, w, w, 2.5);
      return [X + x * q - s * v * 0.004, Y - v * 0.092 * q, Z + (z + 0.002) * q];
    },
  });
  const nail = (p: P3) => p;
  for (let k = 0; k < 4; k++) {
    const z = Z + (0.0285 - k * 0.0192) * q,
      L = [0.07, 0.078, 0.073, 0.056][k] * q,
      r = [0.0092, 0.0095, 0.009, 0.0078][k] * q;
    const y0 = Y - 0.084 * q,
      curl = 0.2 + k * 0.07;
    const pts: P3[] = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4,
        b = curl * t * 1.9;
      pts.push(
        nail([
          X - s * (0.004 + Math.sin(b) * L * t * 0.62),
          y0 - Math.cos(b * 0.6) * L * t,
          z + (1.5 - k) * 0.0012 * t,
        ]),
      );
    }
    const path = (v: number, i: number) => {
      const e = v * 4,
        j = Math.min(3, Math.floor(e));
      return lerp(pts[j][i], pts[j + 1][i], e - j);
    };
    m.sheet({
      n: m.far ? 5 : 8,
      m: m.far ? 3 : 9,
      wrap: true,
      flip: true,
      kind: K.skin,
      uv: [0.05, 0.07],
      weight: [F, 1],
      color: (u, v, p) =>
        skin(u, v, p).lerp(new T.Color(0xc98a7a), v > 0.85 && Math.sin(u * 2 * PI) * s > 0.6 ? 0.45 : 0.08),
      at: (u, v) => {
        const a = u * 2 * PI,
          knuckle = 1 + 0.1 * G2((v - 0.45) / 0.08, 0) + 0.07 * G2((v - 0.74) / 0.07, 0),
          R = r * knuckle * (1 - 0.18 * v) * (v > 0.86 ? Math.sqrt(Math.max(0.02, 1 - ((v - 0.86) / 0.14) ** 2)) : 1);
        return [path(v, 0) + Math.sin(a) * R, path(v, 1), path(v, 2) + Math.cos(a) * R];
      },
    });
  }
  m.tube(
    [
      [X - s * 0.006, Y - 0.018 * q, Z + 0.022 * q],
      [X - s * 0.014, Y - 0.05 * q, Z + 0.046 * q],
      [X - s * 0.018, Y - 0.082 * q, Z + 0.051 * q],
      [X - s * 0.02, Y - 0.1 * q, Z + 0.049 * q],
    ],
    0.0135 * q,
    0.0085 * q,
    o2(skin),
    [F, 1],
    K.skin,
    m.far ? 5 : 9,
    9,
  );
}
const o2 = (f: (u: number, v: number, p: P3) => T.Color) => f(0.5, 0.5, [0, 0.9, 0]);

export function makeLeg(m: Mesher, s: number, o: Wear) {
  const L = arm(s, LL),
    Kn = arm(s, KL),
    X = s * 0.094,
    size = (o.woman || o.child ? 0.9 : 1) * (1 + o.build * 0.07);
  const wgt = (p: P3): Weight =>
    p[1] > 0.78 ? blend(p[1], 0.84, 0.97, BODY, L) : blend(p[1], KNEE - 0.055, KNEE + 0.055, L, Kn);
  const rad = curve([
    [0.97, 0.105],
    [0.88, 0.1],
    [0.74, 0.088],
    [0.6, 0.072],
    [0.49, 0.061],
    [0.4, 0.062],
    [0.32, 0.0605],
    [0.2, 0.05],
  ]);
  const zc = curve([
    [0.97, -0.004],
    [0.74, 0.004],
    [0.49, 0.004],
    [0.34, -0.014],
    [0.1, -0.012],
  ]);
  const hidden = o.hem < 0.3;
  if (!hidden)
    m.sheet({
      n: 24,
      m: 28,
      wrap: true,
      flip: true,
      kind: o.bare ? K.skin : K.cloth,
      uv: [0.45, 0.7],
      weight: wgt,
      color: cloth(o.low, o.seed + 15 + s, o.bare ? 0 : 0.6),
      at: (u, v) => {
        const a = u * 2 * PI,
          y = lerp(0.97, 0.24, v),
          near = G2((y - KNEE) / 0.07, 0);
        const r =
          rad(y, 1) * size +
          0.006 +
          0.005 * near * Math.sin(y * 150 + Math.cos(a) * 2) +
          0.0045 * noise(a * 1.5 + s * 4 + o.seed * 12, y * 20) +
          0.012 * G2((y - 0.37) / 0.03, 0);
        return [X + s * (0.97 - y) * 0.012 + Math.sin(a) * r * 0.96, y, zc(y, 1) + Math.cos(a) * r * 1.05];
      },
    });
  const top = o.woman ? 0.2 : 0.34,
    lx = X + s * 0.009;
  const hide = o.bare ? K.skin : K.leather;
  const boot = (u: number, v: number, p: P3) =>
    o.boot
      .clone()
      .multiplyScalar(0.85 + 0.2 * noise(p[0] * 40 + s, p[1] * 30 + p[2] * 20))
      .lerp(new T.Color(0x6a5842), o.bare ? 0 : ss(0.14, 0.02, p[1]) * 0.35);
  // голенище
  m.sheet({
    n: 24,
    m: 14,
    wrap: true,
    flip: true,
    kind: hide,
    uv: [0.4, 0.3],
    weight: [Kn, 1],
    color: boot,
    at: (u, v) => {
      const a = u * 2 * PI,
        y = lerp(top, 0.075, v),
        r =
          lerp(Math.min(rad(y, 1), 0.066) * size + 0.011, 0.045, ss(0.45, 1, v)) +
          0.0042 * G2((y - 0.14) / 0.045, 0) * Math.sin(y * 230 + Math.cos(a) * 1.5) +
          (v < 0.06 ? 0.005 : 0);
      return [lx + Math.sin(a) * r * 0.95, y, zc(y, 1) + Math.cos(a) * r * 1.08 + (1 - ss(0.07, 0.15, y)) * 0.004];
    },
  });
  if (!o.woman && !o.bare)
    m.tube(
      Array.from(
        { length: 13 },
        (_, i) =>
          [
            lx + Math.sin((i / 12) * 2 * PI) * 0.072 * size,
            top - 0.035 + 0.004 * Math.cos(i),
            zc(top, 1) + Math.cos((i / 12) * 2 * PI) * 0.08 * size,
          ] as P3,
      ),
      0.006,
      0.006,
      o.belt,
      [Kn, 1],
      hide,
      5,
      24,
    );
  // ступня и подошва
  const toe = curve([
    [-0.078, 0.02, 0.055],
    [-0.066, 0.034, 0.085],
    [-0.03, 0.037, 0.098],
    [0.02, 0.037, 0.096],
    [0.07, 0.043, 0.074],
    [0.12, 0.049, 0.056],
    [0.165, 0.043, 0.046],
    [0.19, 0.027, 0.037],
    [0.2, 0.006, 0.024],
  ]);
  const size2 = o.woman || o.child ? 0.9 : 1,
    fx = (z: number) => lx + s * ss(0, 0.2, z) * 0.016;
  m.sheet({
    n: 20,
    m: 20,
    wrap: false,
    kind: hide,
    uv: [0.25, 0.3],
    weight: [Kn, 1],
    color: boot,
    at: (u, v) => {
      // поперёк стопы полукругом, вдоль от пятки к носку
      const z = lerp(-0.078, 0.2, v),
        a = (u - 0.5) * PI * 1.1,
        w = toe(z, 1),
        h = toe(z, 2);
      const c = Math.cos(a),
        sn = Math.sin(a);
      return [
        fx(z) - Math.sign(sn) * Math.pow(Math.abs(sn), 0.75) * w * -1 * size2,
        0.014 + Math.max(-0.004, Math.sign(c) * Math.pow(Math.abs(c), 0.8) * (h - 0.014)),
        (z - 0.012) * size2,
      ];
    },
    flip: true,
  });
  m.sheet({
    n: 30,
    m: 4,
    wrap: true,
    kind: hide,
    uv: [0.5, 0.03],
    weight: [Kn, 1],
    color: o.bare ? o.skin : new T.Color(0x2c211b),
    at: (u, v) => {
      const a = u * 2 * PI,
        z = 0.061 - Math.cos(a) * 0.144,
        w = (toe(clamp(z, -0.077, 0.199), 1) + 0.005) * Math.pow(Math.abs(Math.sin(a)), 0.28),
        e = v < 0.1 || v > 0.9 ? 0.55 : 1;
      return [
        fx(z) - Math.sign(Math.sin(a)) * w * size2 * (v === 0 || v === 1 ? 0.05 : e * 0.45 + 0.55),
        lerp(0, 0.02, v),
        (z - 0.012) * size2,
      ];
    },
  });
}
