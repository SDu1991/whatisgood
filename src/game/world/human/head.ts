/** Голова: череп, лицо, глаза, уши, волосы, борода, платок. Ноль на уровне глаз в середине черепа. */
import * as T from 'three';
import { clamp, lerp, mul, PI, sg, ss } from '../../core/math';
import { BODY, curve, G2, HEAD, K, noise, ring, type Mesher, type P3, type Weight } from './sheet';

/** Глаза на такой высоте над землёй у взрослого. */
export const EYE = 1.628;
export interface Face {
  skin: T.Color;
  hair: T.Color;
  eye: T.Color;
  woman: boolean;
  child: boolean;
  /** 0 молодой, 1 старый. */
  age: number;
  /** Щетина, 0..1. */
  stubble: number;
  /** Зерно: форма носа, скул и подбородка. */
  seed: number;
}
/** Высота, полуширина, глубина вперёд, глубина назад. */
const SKULL = curve([
  [0.118, 0.004, 0.004, 0.012],
  [0.112, 0.03, 0.026, 0.045],
  [0.1, 0.05, 0.05, 0.066],
  [0.08, 0.064, 0.069, 0.084],
  [0.055, 0.0725, 0.08, 0.094],
  [0.03, 0.0755, 0.0845, 0.099],
  [0, 0.0745, 0.084, 0.097],
  [-0.022, 0.0715, 0.0835, 0.09],
  [-0.045, 0.0645, 0.0835, 0.076],
  [-0.066, 0.0555, 0.082, 0.06],
  [-0.084, 0.0445, 0.08, 0.044],
  [-0.1, 0.031, 0.074, 0.03],
  [-0.108, 0.022, 0.06, 0.02],
]);
/** Ряды: на лице гуще. */
const ROWS = (() => {
  const r = [-0.108, -0.105, -0.1];
  for (let y = -0.096; y < 0.03; y += 0.0026) r.push(y);
  for (let y = 0.033; y < 0.1; y += 0.0075) r.push(y);
  return [...r, 0.105, 0.111, 0.115, 0.118];
})();
const row = (v: number) => {
  const k = v * (ROWS.length - 1),
    i = Math.min(ROWS.length - 2, Math.floor(k));
  return lerp(ROWS[i], ROWS[i + 1], k - i);
};
const mixc = (a: T.Color, b: number | T.Color, k: number) => a.clone().lerp(new T.Color(b), clamp(k, 0, 1));
/** Голова поворачивается, низ шеи остаётся с телом. */
const W: Weight = [HEAD, 1];

export function makeHead(m: Mesher, o: Face, brow: T.Color) {
  const R = mul(Math.floor(o.seed * 9999) + 3),
    r = () => R() * 2 - 1;
  const nose = 1 + r() * 0.16 - (o.woman ? 0.14 : 0) - (o.child ? 0.35 : 0),
    wide = 1 + r() * 0.16,
    jaw = (o.woman ? 0.9 : 1.03) + r() * 0.05 - (o.child ? 0.03 : 0),
    cheek = 1 + r() * 0.5 + (o.child ? 0.9 : 0),
    chin = 1 + r() * 0.35 - (o.woman ? 0.25 : 0),
    lips = (o.woman ? 1.18 : 0.95) + r() * 0.16,
    ridge = (o.woman || o.child ? 0.25 : 1) + o.age * 0.4,
    old = o.age;
  const face = (x: number, y: number, z: number): number => {
    // насколько выступает лицо в этой точке
    const X = Math.abs(x);
    let d = 0;
    d -= 0.0125 * G2((X - 0.0315) / 0.0175, (y - 0.001) / 0.0125);
    d += 0.0042 * ridge * G2((X - 0.026) / 0.022, (y - 0.0205) / 0.0075);
    d -= 0.0035 * G2(x / 0.012, (y - 0.013) / 0.008);
    const along = ss(0.017, -0.033, y),
      end = ss(-0.0465, -0.0385, y);
    d += (0.004 + 0.0195 * along) * nose * end * G2(x / lerp(0.0062, 0.0098 * wide, along), 0) * ss(0.026, 0.012, y);
    d += 0.0065 * nose * G2((X - 0.0128 * wide) / 0.0052, (y + 0.037) / 0.0056);
    d -= 0.006 * G2((X - 0.0062) / 0.0032, (y + 0.0445) / 0.0028);
    d += 0.0036 * cheek * G2((X - 0.044) / 0.019, (y + 0.021) / 0.015);
    d -= (0.0012 + old * 0.0022) * G2((X - 0.027 - (-0.036 - y) * 0.35) / 0.0045, (y + 0.048) / 0.016);
    d -= old * 0.0035 * G2((X - 0.048) / 0.014, (y + 0.05) / 0.016);
    const mx = x / 0.022;
    d += 0.0035 * G2(x / 0.03, (y + 0.061) / 0.017);
    d += 0.0046 * lips * G2(mx * 1.05, (y + 0.0575 - 0.0012 * G2((X - 0.006) / 0.005, 0)) / 0.0042);
    d += 0.0058 * lips * G2(mx * 1.2, (y + 0.0685) / 0.0052);
    d -= 0.0044 * G2(mx * 0.86, (y + 0.0632 - 0.0011 * (X / 0.022) ** 2) / 0.0019);
    d -= 0.0016 * G2(x / 0.0035, (y + 0.05) / 0.006);
    d -= 0.0032 * G2(x / 0.02, (y + 0.0785) / 0.005);
    d -= 0.0016 * G2((X - 0.0235) / 0.003, (y + 0.0605) / 0.004);
    d += 0.0058 * chin * G2(x / 0.0165, (y + 0.092) / 0.0095);
    // морщины
    if (old > 0.3)
      for (let k = 0; k < 3; k++)
        d -= 0.0009 * old * G2((y - 0.043 - k * 0.0095 - Math.abs(x) * 0.05) / 0.0018, x / 0.045);
    d -= old * 0.0016 * G2((X - 0.03) / 0.014, (y + 0.0155) / 0.003);
    return d * ss(-0.02, 0.03, z);
  };
  const shape = (a: number, y: number): P3 => {
    const narrow = lerp(1, jaw, ss(-0.02, -0.07, y));
    const [x, z] = ring(a, SKULL(y, 1) * narrow, SKULL(y, 2), SKULL(y, 3), 2.3);
    const d = face(x, y, z);
    const L = Math.hypot(x, z) || 1;
    // черты растут вперёд, на скулах вбок
    const side = Math.abs(x) / 0.075;
    return [x + (x / L) * d * side * 0.8, y, z + d];
  };
  const red = new T.Color(0xb4493c),
    sh = new T.Color(0x7c4332);
  const around = (u: number) => {
    const t = u * 2 - 1;
    return PI * (0.42 * t + 0.58 * t * t * t);
  };
  const tint = (p: P3) => {
    const [x, y, z] = p,
      X = Math.abs(x),
      front = ss(0, 0.04, z);
    let c = o.skin.clone();
    c = mixc(
      c,
      red,
      front *
        (0.16 * G2((X - 0.045) / 0.019, (y + 0.026) / 0.016) * (o.woman || o.child ? 1.3 : 0.8) +
          0.16 * G2(x / 0.014, (y + 0.034) / 0.01)),
    );
    c = mixc(
      c,
      sh,
      front *
        (0.3 * G2((X - 0.0315) / 0.02, (y - 0.002) / 0.0125) +
          0.55 * G2((X - 0.0062) / 0.0036, (y + 0.0445) / 0.003) +
          0.16 * G2((X - 0.022) / 0.006, (y + 0.042) / 0.008)),
    );
    // губы и линия рта
    const lip =
      Math.max(G2(x / 0.0215, 0) * ss(-0.0533, -0.0562, y) * ss(-0.0755, -0.0715, y), 0) * ss(0.0245, 0.021, X);
    c = mixc(c, o.woman ? 0xa8483f : 0x9c5548, front * lip * (o.woman ? 0.72 : 0.5));
    c = mixc(c, 0x4a1f1a, front * 0.72 * G2(x / 0.0185, (y + 0.0636 - 0.0011 * (X / 0.022) ** 2) / 0.0015));
    // щетина
    const jawline = ss(-0.03, -0.055, y) * ss(-0.045, 0.02, z) * (1 - lip);
    const lipTop = G2(x / 0.026, (y + 0.049) / 0.0055) * front;
    c = mixc(
      c,
      mixc(o.hair, 0x40383a, 0.4),
      o.stubble * 0.42 * Math.max(jawline, lipTop) * (0.8 + 0.3 * noise(x * 900, y * 900)),
    );
    // брови
    const by = 0.0215 + 0.0052 * Math.sin(clamp((X - 0.012) / 0.036, 0, 1) * 2.4) - (o.woman ? -0.001 : 0);
    const b = ss(0.009, 0.014, X) * ss(0.05, 0.04, X) * G2((y - by) / (o.woman ? 0.0026 : 0.0036), 0);
    c = mixc(c, brow, front * b * 0.92);
    return c.multiplyScalar(0.97 + 0.05 * noise(x * 160, y * 160 + o.seed * 40));
  };
  m.sheet({
    n: 74,
    m: 62,
    kind: K.skin,
    wrap: true,
    weight: W,
    at: (u, v) => shape(around(u), row(v)),
    color: (_, __, p) => tint(p),
    uvAt: (u, _, p) => [u * 0.48, p[1]],
  });
  // под подбородком
  m.sheet({
    n: 30,
    m: 3,
    kind: K.skin,
    wrap: true,
    weight: W,
    flip: true,
    at: (u, v) => {
      const [x, y, z] = shape(around(u), -0.108);
      return [x * (1 - v), y + 0.004 * v, lerp(z, 0.012, v)];
    },
    color: mixc(o.skin, sh, 0.25),
  });
  for (const s of sg) {
    const cx = s * 0.0315,
      cy = 0.0012,
      cz = 0.063,
      er = 0.0134;
    m.ball(er, [cx, cy, cz], o.eye, W, K.eye, m.far ? 8 : 20);
    // зрачок рисует шейдер: расстояние от оси глаза
    const from =
      m.uv.length / 2 -
      (Math.max(3, Math.round((m.far ? 8 : 20) * m.q)) + 1) *
        (Math.max(1, Math.round(Math.ceil((m.far ? 8 : 20) * 0.7) * m.q)) + 1);
    for (let i = from; i < m.uv.length / 2; i++) {
      m.uv[i * 2] = m.p[i * 3 + 2] > cz ? (m.p[i * 3] - cx - s * 0.0006) / 0.0062 : 3;
      m.uv[i * 2 + 1] = m.p[i * 3 + 2] > cz ? (m.p[i * 3 + 1] - cy) / 0.0062 : 3;
    }
    const lid = (from: number, to: number, up: boolean) =>
      m.sheet({
        n: 16,
        m: 5,
        kind: K.skin,
        weight: W,
        flip: !up,
        uv: [0.02, 0.01],
        at: (u, v) => {
          const az = (u - 0.5) * 2.5,
            edge = from * Math.cos(az * 1.12) * (up ? 1 - s * az * 0.07 : 1),
            e = lerp(edge, to, v),
            q = er + 0.0009 + (v === 0 ? -0.0004 : 0.0005 * Math.sin(v * PI));
          return [cx + Math.sin(az) * Math.cos(e) * q, cy + Math.sin(e) * q, cz + Math.cos(az) * Math.cos(e) * q];
        },
        color: (_, v) =>
          mixc(
            mixc(o.skin, sh, up ? 0.3 : 0.22),
            0x2a1a16,
            up ? ss(0.3, 0, v) * (o.woman ? 1 : 0.85) : ss(0.15, 0, v) * 0.35,
          ),
      });
    lid(0.45 - o.age * 0.05, 1.5, true);
    lid(-0.3, -1.5, false);
    // ухо
    m.sheet({
      n: 18,
      m: 8,
      wrap: true,
      kind: K.skin,
      weight: W,
      uv: [0.1, 0.05],
      flip: s < 0,
      at: (u, v) => {
        const a = u * 2 * PI,
          q = Math.sin((v * PI) / 2),
          lobe = Math.sin(a) < 0 ? 0.82 : 1;
        // плоская раковина с загнутым краем
        const y0 = Math.sin(a) * 0.031 * q,
          z0 = Math.cos(a) * 0.0175 * q * lobe,
          rim =
            v > 0.99
              ? -0.004
              : 0.0075 * ss(0.35, 0.85, v) - 0.0015 + 0.004 * G2((v - 0.45) / 0.12, Math.sin(a * 0.5) * 1.4);
        return [s * (0.0755 + rim + Math.max(0, -z0) * 0.42), -0.006 + y0, -0.01 + z0 - y0 * 0.16];
      },
      color: (_, v) => mixc(o.skin, red, 0.14 + 0.2 * (1 - v)),
    });
  }
  return shape;
}

/* ---------- волосы ---------- */
const HR: P3 = [0.0835, 0.1085, 0.1045],
  HC: P3 = [0, 0.0145, -0.0075];
/** Точка на поверхности волос по направлению. lift: толщина. */
export const hp = (x: number, y: number, z: number, lift = 0): P3 => {
  const l = 1 / Math.hypot(x, y, z);
  return [HC[0] + x * l * (HR[0] + lift), HC[1] + y * l * (HR[1] + lift), HC[2] + z * l * (HR[2] + lift)];
};
/** Край волос: угол от направления лица для каждой стороны. */
export const line = (rows: number[][]) => {
  const f = curve(rows);
  return (a: number) => {
    // a: 0 вбок, π/2 вверх, −π/2 вниз
    const k = Math.abs(a) > PI / 2 ? PI - Math.abs(a) : Math.abs(a);
    return f(a < 0 ? -k : k, 1);
  };
};
const SHORT = line([
  [-PI / 2, 2.25],
  [-0.9, 2.12],
  [-0.35, 1.86],
  [-0.1, 1.5],
  [0.12, 1.34],
  [0.45, 1.16],
  [0.75, 0.93],
  [1.1, 0.72],
  [PI / 2, 0.66],
]);
const BALD = line([
  [-PI / 2, 2.25],
  [-0.9, 2.12],
  [-0.35, 1.86],
  [-0.1, 1.52],
  [0.2, 1.5],
  [0.5, 1.62],
  [PI / 2, 2.2],
]);
/** Шапка волос с гладким краем: кольца идут от лица к затылку. */
export function shell(
  m: Mesher,
  edge: (a: number) => number,
  lift: (x: number, y: number, z: number, v: number) => number,
  color: T.Color,
  kind: number,
  n = 72,
  rows = 18,
  end = PI,
) {
  m.sheet({
    n,
    m: rows,
    wrap: true,
    kind,
    weight: W,
    flip: true,
    at: (u, v) => {
      const a = (u * 2 - 1) * PI,
        b = lerp(edge(a), end, v);
      const x = Math.sin(b) * Math.cos(a),
        y = Math.sin(b) * Math.sin(a),
        z = Math.cos(b);
      return hp(x, y, z, lift(x, y, z, v));
    },
    color: (u, v) => color.clone().multiplyScalar(0.82 + 0.16 * noise(u * 90, v * 3) + 0.1 * noise(u * 23, v * 2)),
    uv: [0.6, 0.25],
  });
}
/** Прядь: лента, что сужается к концу и лежит по форме головы. */
export function lock(m: Mesher, pts: P3[], w: number, color: T.Color, weight: Weight | ((p: P3) => Weight) = W) {
  const n = pts.length - 1;
  const c = new T.Vector3(...HC);
  const t = new T.Vector3(),
    out = new T.Vector3(),
    side = new T.Vector3();
  m.sheet({
    n: m.far ? 3 : 4,
    m: m.far ? 4 : 7,
    kind: K.hair,
    weight,
    uv: [w * 2, 0.1],
    color: (u, v) => color.clone().multiplyScalar(lerp(0.72, 1.12, v) * (0.9 + 0.2 * Math.sin(u * PI))),
    at: (u, v) => {
      const k = v * n,
        i = Math.min(n - 1, Math.floor(k)),
        f = k - i;
      const p = [0, 1, 2].map((q) => lerp(pts[i][q], pts[i + 1][q], f));
      t.set(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]).normalize();
      out.set(p[0], p[1], p[2]).sub(c);
      if (p[1] < -0.07) out.y = 0;
      out.normalize();
      side.crossVectors(t, out).normalize();
      const q = w * (1 - Math.pow(v, 2.2) * 0.93) * ss(-0.15, 0.25, v) * (u * 2 - 1),
        h = Math.cos((u - 0.5) * PI) * w * 0.34 * (1 - v * 0.8);
      return [p[0] + side.x * q + out.x * h, p[1] + side.y * q + out.y * h, p[2] + side.z * q + out.z * h];
    },
  });
}
export type Style = 'short' | 'bald' | 'loose' | 'bun' | 'braid';
export function makeHair(m: Mesher, c: T.Color, style: Style, seed: number) {
  const R = mul(Math.floor(seed * 7919) + 11);
  const thick = style === 'bald' ? 0.002 : 0.004 + R() * 0.004;
  const low = style === 'bun' || style === 'braid' || style === 'loose' ? 0.86 : 1;
  const edge = (a: number) =>
    style === 'bald' ? BALD(a) : SHORT(a) * (a > 0 ? lerp(1, low, ss(0, 0.9, Math.abs(a) > PI / 2 ? PI - a : a)) : 1);
  const part = (R() - 0.5) * 0.9;
  const groove = (x: number, y: number, z: number) =>
    noise(Math.atan2(x - part * 0.04, y + 0.02) * 9 + seed * 50, z * 4) * 0.0022;
  shell(m, edge, (x, y, z, v) => (v < 0.02 ? -0.012 : thick * ss(0, 0.16, v) + groove(x, y, z)), c, K.hair);
  const count = m.far ? 34 : 130;
  const tied = style === 'bun' || style === 'braid';
  for (let i = 0; i < count; i++) {
    const a = (R() * 2 - 1) * PI,
      e = edge(a),
      b = lerp(e, PI, Math.pow(R(), 1.5) * 0.9) + 0.01;
    let d = new T.Vector3(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b));
    if (style === 'bald' && d.y > 0.45) continue;
    // пряди текут от пробора вниз, у собранных волос назад
    const flow = tied
      ? new T.Vector3(-d.x * 0.5, d.y > 0 ? 0.1 : 0.3, -1.1)
      : new T.Vector3(Math.sign(d.x - part * 0.3) * 0.75, -0.6 - Math.abs(d.x), d.z > 0.35 && d.y > 0.3 ? 0.55 : -0.35);
    const pts: P3[] = [];
    const len = style === 'bald' ? 0.04 : tied ? 0.1 : 0.055 + R() * 0.03;
    const steps = 4;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      pts.push(
        hp(
          d.x,
          d.y,
          d.z,
          thick + 0.001 + 0.0035 * Math.sin(t * PI) + (t === 1 && !tied ? 0.0025 : 0) - (k ? 0 : 0.003),
        ),
      );
      const f = flow.clone().addScaledVector(d, -flow.dot(d)).normalize();
      d = d
        .clone()
        .addScaledVector(f, (len / steps) * 10.5)
        .normalize();
    }
    lock(m, pts, 0.008 + R() * 0.006, c.clone().multiplyScalar(0.85 + R() * 0.35));
  }
  if (style === 'loose') {
    // волосы до лопаток
    const N = m.far ? 22 : 64;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N,
        a = lerp(-2.05, 2.05, u) + (R() - 0.5) * 0.1,
        layer = i % 2;
      const x = Math.sin(a + PI),
        z = Math.cos(a + PI),
        L = 0.2 + R() * 0.06 - Math.abs(u - 0.5) * 0.08,
        wave = R() * 6;
      const pts: P3[] = [];
      for (let k = 0; k <= 7; k++) {
        const t = k / 7,
          q = 0.006 + layer * 0.006 + Math.sin(t * 7 + wave) * 0.0025,
          y = 0.05 - t * (L + 0.05),
          tight = lerp(1, 0.9, ss(0.2, 0.6, t)) + ss(0.65, 1, t) * 0.24;
        const r = y > -0.03 ? Math.sqrt(Math.max(0, 1 - ((y - HC[1]) / HR[1]) ** 2)) : 0.95;
        pts.push([x * (HR[0] * r + q) * tight, y, HC[2] + z * (HR[2] * r * 0.94 + q) * tight]);
      }
      lock(m, pts, 0.013, c.clone().multiplyScalar(0.72 + R() * 0.4), (p) => {
        const k = ss(-0.08, -0.22, p[1]);
        return [HEAD, 1 - k * 0.75, BODY, k * 0.75];
      });
    }
  }
  if (tied) {
    const y = style === 'bun' ? 0.03 : -0.03;
    const back: P3 = [0, y, -0.112];
    if (style === 'bun')
      m.ball([0.036, 0.034, 0.03], [0, y, -0.118], c, W, K.hair, 18, ([a, b, d]) => {
        const g = 1 + 0.07 * Math.sin(Math.atan2(a, b) * 3 + Math.hypot(a, b) * 190);
        return [a * g, b * g, d * g];
      });
    else {
      // коса: три пряди, перевитые в одну
      for (let s = 0; s < 3; s++) {
        const pts: P3[] = [];
        for (let k = 0; k <= 26; k++) {
          const t = k / 26,
            w = 0.0105 * (1 - t * 0.45),
            q = t * 24 + (s * 2 * PI) / 3;
          pts.push([
            Math.sin(q) * w,
            back[1] - t * 0.3,
            back[2] - 0.004 - ss(0.1, 0.5, t) * 0.012 + Math.sin(q * 2) * w * 0.5,
          ]);
        }
        m.tube(
          pts,
          0.0115,
          0.005,
          c.clone().multiplyScalar(0.9 + s * 0.08),
          (p) => [HEAD, ss(-0.3, -0.08, p[1]) + 0.01, BODY, 1.01 - ss(-0.3, -0.08, p[1])],
          K.hair,
          7,
          m.far ? 20 : 60,
        );
      }
      m.ball([0.01, 0.007, 0.01], [0, back[1] - 0.285, back[2] - 0.016], new T.Color(0x8c2f2b), [BODY, 1], K.cloth, 8);
    }
  }
}
/** Борода и усы. long: насколько ниже подбородка. */
export function makeBeard(m: Mesher, shape: (a: number, y: number) => P3, c: T.Color, long: number, seed: number) {
  const R = mul(Math.floor(seed * 5501) + 5);
  m.sheet({
    n: 44,
    m: 16,
    kind: K.hair,
    weight: W,
    flip: true,
    uv: [0.25, 0.12],
    color: (u, v) => c.clone().multiplyScalar(0.7 + 0.25 * noise(u * 60, v * 3) + v * 0.2),
    at: (u, v) => {
      const a = (u * 2 - 1) * 1.62,
        A = Math.abs(a),
        // верхний край: от висков к губам
        top = lerp(-0.0745, -0.012, ss(0.28, 1.5, A)) + 0.012 * G2((A - 0.42) / 0.14, 0),
        y = lerp(top, -0.108, Math.min(1, v * 1.35)),
        [x, , z] = shape(a, Math.max(y, -0.105)),
        k = ss(0, 0.18, v),
        body = 0.0035 + 0.009 * G2(a / 0.9, 0) * ss(0.1, 0.7, v),
        L = Math.hypot(x, z) || 1,
        fall = long * ss(0.45, 1, v) * G2(a / 0.75, 0),
        under = ss(0.74, 1, v),
        g = 0.0016 * noise(a * 26 + seed * 9, v * 3);
      const d = k * body - (v === 0 ? 0.004 : 0) + g * k;
      return [
        x * (1 - under * (0.25 + long * 1.5)) + (x / L) * d,
        y - fall - under * 0.004,
        z * (1 - under * 0.12) + (z / L) * d + fall * 0.12,
      ];
    },
  });
  const n = m.far ? 16 : 60;
  for (let i = 0; i < n; i++) {
    const a = (R() * 2 - 1) * 1.2,
      A = Math.abs(a),
      y0 = lerp(-0.078, -0.03, ss(0.3, 1.3, A)) - R() * 0.022,
      pts: P3[] = [],
      L = (0.03 + long * 0.9 * G2(a / 0.7, 0)) * (0.7 + R() * 0.5);
    for (let k = 0; k <= 4; k++) {
      const t = k / 4,
        y = y0 - t * L,
        [x, , z] = shape(a * (1 - t * 0.12), Math.max(y, -0.1)),
        l = Math.hypot(x, z) || 1,
        q = 0.005 + 0.007 * Math.sin(t * PI) * G2(a / 0.9, 0);
      pts.push([x * (1 - t * 0.14) + (x / l) * q, y, z + (z / l) * q - t * 0.004]);
    }
    lock(m, pts, 0.0062, c.clone().multiplyScalar(0.8 + R() * 0.4));
  }
  for (const s of sg)
    for (let i = 0; i < (m.far ? 2 : 6); i++) {
      const pts: P3[] = [];
      for (let k = 0; k <= 4; k++) {
        const t = k / 4,
          x = s * (0.002 + t * (0.026 + i * 0.001)),
          y = -0.0505 - i * 0.0008 - t * t * (0.014 + i * 0.002) + 0.002 * Math.sin(t * PI);
        const a = Math.atan2(x, 0.085);
        const [X, , z] = shape(a, y);
        pts.push([X, y, z + 0.0035 + 0.002 * Math.sin(t * PI)]);
      }
      lock(m, pts, 0.0042, c.clone().multiplyScalar(0.85 + R() * 0.3));
    }
}
/** Платок: закрывает волосы, завязан под подбородком. */
export function makeScarf(m: Mesher, c: T.Color, seed: number) {
  const open = line([
    [-PI / 2, 1.16],
    [-0.9, 1.02],
    [-0.3, 0.98],
    [0.3, 0.97],
    [0.9, 0.76],
    [PI / 2, 0.62],
  ]);
  const fold = (x: number, y: number, z: number) =>
    0.0022 * noise(Math.atan2(y, x) * 7 + seed * 20, z * 9) + 0.0016 * Math.sin(z * 70 + x * 20);
  m.sheet({
    n: 64,
    m: 22,
    wrap: true,
    flip: true,
    kind: K.cloth,
    uv: [0.6, 0.3],
    weight: (p) => {
      const k = ss(-0.07, -0.15, p[1]);
      return [HEAD, 1 - k * 0.7 + 0.001, BODY, k * 0.7 + 0.001];
    },
    color: (u, v) => c.clone().multiplyScalar(0.86 + 0.14 * noise(u * 9, v * 5) + (v < 0.06 ? 0.12 : 0)),
    at: (u, v) => {
      const a = (u * 2 - 1) * PI,
        b = lerp(open(a), PI, v),
        x = Math.sin(b) * Math.cos(a),
        y = Math.sin(b) * Math.sin(a),
        z = Math.cos(b);
      const p = hp(x, y, z, 0.0085 + fold(x, y, z) + (v < 0.03 ? -0.005 : 0));
      // вниз ткань тянется к шее и ложится на плечи
      const down = ss(-0.2, -0.95, y);
      p[1] -= down * (0.028 + 0.055 * ss(0.4, -0.6, z));
      p[0] *= 1 + down * 0.12 * ss(0.3, -0.5, z);
      return p;
    },
  });
  for (const s of sg) {
    m.tube(
      [
        [s * 0.004, -0.128, 0.07],
        [s * 0.02, -0.15, 0.082],
        [s * 0.028, -0.19, 0.08],
      ],
      0.013,
      0.008,
      c,
      [BODY, 1],
      K.cloth,
      8,
      8,
      0.5,
    );
  }
  m.ball([0.014, 0.011, 0.011], [0, -0.126, 0.072], c, [HEAD, 1], K.cloth, 12);
}
export function makeHat(m: Mesher, c: T.Color, seed: number) {
  const brim = 0.168,
    dark = c.clone().multiplyScalar(0.45);
  const rows = curve([
    [0, 0.088, 0.03],
    [0.18, brim * 0.97, 0.016],
    [0.24, brim, 0.019],
    [0.3, brim * 0.97, 0.024],
    [0.5, 0.0965, 0.04],
    [0.56, 0.0915, 0.055],
    [0.72, 0.087, 0.105],
    [0.85, 0.077, 0.138],
    [0.94, 0.05, 0.145],
    [1, 0.002, 0.135],
  ]);
  m.sheet({
    n: 52,
    m: 30,
    wrap: true,
    kind: K.cloth,
    weight: W,
    uv: [0.6, 0.45],
    color: (u, v) =>
      v > 0.5 && v < 0.6
        ? dark
        : c.clone().multiplyScalar(0.84 + 0.12 * noise(u * 14, v * 9) + 0.06 * Math.sin(v * 150)),
    at: (u, v) => {
      const a = u * 2 * PI,
        r = rows(v, 1),
        b = ss(0.1, brim, r);
      // поля чуть гнутые
      return [
        Math.sin(a) * r,
        rows(v, 2) +
          0.016 +
          b * (0.012 * Math.cos(a * 2 + 0.4) + 0.004 * noise(a * 2, seed * 30)) -
          (v > 0.9 ? 0.012 * G2(Math.sin(a) * 2, 0) : 0),
        HC[2] + 0.004 + Math.cos(a) * r * 1.13,
      ];
    },
  });
}
export function makeCap(m: Mesher, c: T.Color) {
  m.sheet({
    n: 44,
    m: 14,
    wrap: true,
    kind: K.cloth,
    weight: W,
    uv: [0.6, 0.2],
    color: (u, v) => c.clone().multiplyScalar(0.84 + 0.14 * noise(u * 12, v * 6) - (v < 0.08 ? 0.18 : 0)),
    at: (u, v) => {
      const a = u * 2 * PI,
        r =
          v < 0.12
            ? lerp(0.086, 0.094, v / 0.12)
            : 0.094 + 0.018 * Math.sin(((v - 0.12) / 0.88) * PI * 0.62) - 0.112 * Math.pow((v - 0.12) / 0.88, 2.6),
        y = 0.05 + 0.088 * Math.sin((v * PI) / 2) - (v > 0.12 ? 0.012 * Math.cos(a) * v : 0);
      return [
        Math.sin(a) * Math.max(0.001, r),
        y + 0.0035 * noise(a * 3, v * 5),
        HC[2] + Math.cos(a) * Math.max(0.001, r) * 1.16,
      ];
    },
  });
  m.sheet({
    n: 18,
    m: 4,
    kind: K.cloth,
    weight: W,
    uv: [0.2, 0.05],
    color: c.clone().multiplyScalar(0.72),
    at: (u, v) => {
      const a = (u - 0.5) * 2.1;
      return [
        Math.sin(a) * (0.084 + v * 0.02),
        0.06 - v * 0.016 - Math.abs(a) * 0.004,
        HC[2] + Math.cos(a) * (0.095 + v * 0.058),
      ];
    },
    flip: true,
  });
}
