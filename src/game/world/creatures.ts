/** Люди и звери. */
import * as T from 'three';
import { lerp, PI, RJ, sg } from '../core/math';
import { C, type Col } from '../core/paint';
import { GB, V3 } from '../core/shapes';
import { beard, face, hair } from './faces';

export interface Look {
  c?: number;
  c2?: number;
  skin?: number;
  hair?: number | null;
  beard?: number;
  robe?: number;
  apron?: number;
  collar?: number;
  cross?: number;
  scarf?: number;
  hat?: number;
  cap?: number;
  long?: number;
  bald?: number;
  s?: number;
}
export interface Rig {
  body: T.Mesh;
  head: T.Mesh;
  aL: T.Mesh;
  aR: T.Mesh;
  lL: T.Mesh;
  lR: T.Mesh;
}
export interface Paws {
  legs: T.Mesh[];
  head: T.Mesh;
}
export interface Wings {
  wings: T.Mesh[];
}
/** Модель и её подвижные части. */
export type Model<P> = T.Group & { parts: P };
export const part = (f: (b: GB) => unknown, x = 0, y = 0, z = 0) => {
  const b = new GB();
  f(b);
  const m = b.mesh();
  m.position.set(x, y, z);
  return m;
};
export function person(o: Look): Model<Rig> {
  const g = new T.Group(),
    sk = o.skin || 0xfbdcc2,
    cl = o.c || 0x7fb0d0,
    c2 = o.c2 || 0x9a7a60,
    hr = o.hair ?? 0x9a6e4a,
    robe = o.robe,
    SZ = 0.84;
  const body = part((b) => {
    if (robe)
      b.lathe(
        [
          [0, 0.07],
          [0.33, 0.07],
          [0.375, 0.11],
          [0.35, 0.28],
          [0.29, 0.65],
          [0.262, 0.78],
          [0.25, 0.92],
          [0.22, 1.03],
          [0.185, 1.1],
          [0.11, 1.17],
          [0, 1.19],
        ],
        0,
        0,
        0,
        cl,
        { n: 30, fold: [9, 0.06], sz: SZ },
      );
    else
      b.lathe(
        [
          [0, 0.5],
          [0.28, 0.49],
          [0.325, 0.52],
          [0.31, 0.62],
          [0.262, 0.76],
          [0.25, 0.9],
          [0.225, 1.02],
          [0.19, 1.1],
          [0.11, 1.17],
          [0, 1.19],
        ],
        0,
        0,
        0,
        cl,
        { n: 30, fold: [9, 0.045], sz: SZ },
      );
    b.lathe(
      [
        [0.245, 0.725],
        [0.282, 0.74],
        [0.285, 0.77],
        [0.282, 0.8],
        [0.245, 0.815],
      ],
      0,
      0,
      0,
      c2,
      { n: 28, sz: SZ + 0.02, k: 2 },
    );
    if (!robe) b.box(0.1, 0.085, 0.03, 0, 0.77, 0.245, 0xffd25a, 0, 0, 0, 0.02, 0.02);
    b.tube(
      [
        [0, 1.1, 0],
        [0, 1.27, 0],
      ],
      0.095,
      0.095,
      sk,
      { n: 14, m: 1 },
    );
    for (const s of sg) b.ball(0.108, s * 0.2, 1.08, 0, cl, V3(1, 0.95, 0.9), 3, 0);
    if (o.apron) {
      b.lathe(
        [
          [0.345, 0.52],
          [0.32, 0.64],
          [0.285, 0.75],
          [0.272, 0.88],
          [0.245, 1],
        ],
        0,
        0,
        0,
        0xfffaf0,
        { phi: [-0.62, 0.62], n: 12, sz: SZ + 0.02, j: 0 },
      );
      b.box(0.2, 0.12, 0.03, 0, 0.62, 0.29, 0xf2e6d4, -0.12, 0, 0, 0.02, 0.03);
    }
    if (o.collar)
      b.lathe(
        [
          [0.115, 1.13],
          [0.125, 1.16],
          [0.112, 1.21],
        ],
        0,
        0,
        0,
        0xffffff,
        { n: 20, j: 0 },
      );
    else b.torus(0.125, 0.028, 0, 1.145, 0, C(cl).offsetHSL(0, -0.05, 0.1), PI / 2);
    if (o.cross) {
      for (const s of sg)
        b.tube(
          [
            [s * 0.1, 1.13, 0.1],
            [s * 0.09, 1.02, 0.2],
            [0, 0.93, 0.235],
          ],
          0.008,
          0.008,
          0xffd25a,
          { n: 5, m: 6 },
        );
      b.cross(0.17, 0, 0.78, 0.25, 0xffd25a);
    }
  });
  const head = part(
    (b) => {
      const y = 0.27;
      face(b, sk, y, { brow: hr === null ? o.beard || 0x9a6e4a : hr });
      if (hr !== null && !o.scarf) hair(b, hr, y, { long: o.long, bald: o.bald });
      if (o.beard) beard(b, o.beard, y);
      if (o.scarf) {
        b.ball(0.33, 0, y + 0.03, -0.075, o.scarf, V3(1, 1.03, 0.98), 5, 0.01);
        b.torus(0.246, 0.03, 0, y + 0.01, 0.152, C(o.scarf).offsetHSL(0, 0, 0.07));
        for (const s of sg)
          b.ball(0.07, s * 0.06, y - 0.31, 0.17, o.scarf, V3(1.2, 0.7, 0.6), 3, 0.02, { rz: s * 0.5 });
        b.lathe(
          [
            [0.3, 0],
            [0.27, 0.14],
            [0.2, 0.25],
            [0.12, 0.3],
          ],
          0,
          -0.16,
          -0.03,
          o.scarf,
          { n: 24, fold: [7, 0.05], sz: 0.95 },
        );
      }
      if (o.hat) {
        b.lathe(
          [
            [0, 0],
            [0.3, 0],
            [0.44, -0.02],
            [0.5, 0.03],
            [0.44, 0.045],
            [0.3, 0.05],
            [0.275, 0.12],
            [0.25, 0.24],
            [0.17, 0.31],
            [0, 0.32],
          ],
          0,
          y + 0.16,
          0,
          o.hat,
          { n: 32, k: 2 },
        );
        b.lathe(
          [
            [0.27, 0],
            [0.298, 0.02],
            [0.29, 0.08],
            [0.26, 0.1],
          ],
          0,
          y + 0.215,
          0,
          C(o.hat).multiplyScalar(0.72),
          { n: 28, k: 1 },
        );
      }
      if (o.cap) {
        b.lathe(
          [
            [0, -0.01],
            [0.315, -0.02],
            [0.33, 0.03],
            [0.31, 0.13],
            [0.2, 0.21],
            [0, 0.23],
          ],
          0,
          y + 0.13,
          -0.02,
          o.cap,
          { n: 28 },
        );
        b.ball(1, 0, y + 0.14, 0.29, C(o.cap).multiplyScalar(0.9), V3(0.19, 0.025, 0.13), 4, 0);
        b.ball(0.035, 0, y + 0.36, -0.02, o.cap);
      }
    },
    0,
    1.18,
    0,
  );
  const arm = (s: number) =>
      part(
        (b) => {
          b.tube(
            [
              [0, -0.02, 0],
              [s * 0.02, -0.2, -0.01],
              [0, -0.39, 0.03],
            ],
            0.088,
            0.072,
            cl,
            { n: 14 },
          );
          b.torus(0.07, 0.022, 0, -0.385, 0.03, C(cl).offsetHSL(0, -0.05, 0.1), PI / 2 - 0.1);
          b.ball(0.075, 0, -0.475, 0.04, sk, V3(0.85, 1.1, 0.9), 4, 0);
          b.ball(0.03, -s * 0.045, -0.455, 0.085, sk, V3(0.8, 1.3, 0.8), 3, 0);
        },
        s * 0.29,
        1.13,
        0,
      ),
    leg = (s: number) =>
      part(
        (b) => {
          b.tube(
            [
              [0, 0, 0],
              [0, -0.25, 0.01],
              [0, -0.44, 0],
            ],
            0.105,
            0.085,
            c2,
            { n: 14 },
          );
          b.tube(
            [
              [0, -0.4, 0],
              [0, -0.52, 0],
            ],
            0.1,
            0.09,
            0x8a6448,
            { n: 14, m: 1 },
          );
          b.torus(0.1, 0.022, 0, -0.37, 0, 0xa98062, PI / 2);
          b.ball(1, 0, -0.54, 0.06, 0x8a6448, V3(0.098, 0.075, 0.175), 4, 0.02);
          b.ball(1, 0, -0.595, 0.06, 0x6e4e3a, V3(0.1, 0.022, 0.178), 3, 0);
        },
        s * 0.13,
        0.62,
        0,
      );
  const aL = arm(-1),
    aR = arm(1),
    lL = leg(-1),
    lR = leg(1);
  aL.rotation.z = -0.12;
  aR.rotation.z = 0.12;
  if (robe) {
    lL.scale.y = lR.scale.y = 0.6;
    lL.position.y = lR.position.y = 0.36;
  }
  g.add(body, head, aL, aR, lL, lR);
  g.scale.setScalar(o.s || 1);
  return Object.assign(g, { parts: { body, head, aL, aR, lL, lR } });
}
/** Вещи поверх одежды: на голове, за спиной, в правой руке. */
export interface Gear {
  /** Центр головы на высоте 0.27. */
  head?: (b: GB) => void;
  back?: (b: GB) => void;
  hand?: (b: GB) => void;
}
export function dress(m: Model<Rig>, o: Gear) {
  if (o.head) m.parts.head.add(part(o.head));
  if (o.back) m.parts.body.add(part(o.back));
  if (o.hand) m.parts.aR.add(part(o.hand));
}
export function walkAnim(g: Model<Rig>, ph: number, k: number, carry = false) {
  const u = g.parts,
    s = Math.sin(ph) * k;
  u.lL.rotation.x = s * 0.75;
  u.lR.rotation.x = -s * 0.75;
  u.aL.rotation.x = carry ? -1.3 : -s * 0.65;
  u.aR.rotation.x = carry ? -1.3 : s * 0.65;
  u.body.position.y = Math.abs(Math.cos(ph)) * 0.04 * k;
  u.head.position.y = 1.18 + u.body.position.y;
}
export function trotAnim(g: Model<Paws>, ph: number, k: number) {
  const s = Math.sin(ph) * k;
  g.parts.legs.forEach((l, i) => (l.rotation.x = (i % 3 ? 1 : -1) * s * 0.6));
}
const eye = (b: GB, x: number, y: number, z: number, r: number) => {
  b.ball(r, x, y, z, 0x2b2430, V3(0.8, 1.1, 0.8), 3, -1);
  b.ball(r * 0.34, x + Math.sign(x) * r * 0.35, y + r * 0.45, z + r * 0.55, 0xffffff, 1, 2, -1);
};
interface Beast {
  c: number;
  l?: number;
  h?: number;
  f?: number;
  hc?: number;
  lc?: number;
  mz?: number;
  nose?: number;
  hoof?: number;
  mane?: number;
  ear?: number;
  tail?: number;
  wool?: number;
  horn?: number;
  neck?: number;
  bush?: number;
}
function beast(o: Beast): Model<Paws> {
  const g = new T.Group(),
    l = o.l || 1,
    h = o.h || 0.6,
    c = o.c,
    f = o.f || 0.32,
    L = f * l,
    hy = h + f * 1.5,
    hz = L * 1.65,
    lite = C(c).offsetHSL(0, 0, 0.06);
  g.add(
    part((b) => {
      b.ball(f, 0, h + f * 0.6, 0, c, V3(0.95, 0.93, l * 1.5), 5, 0.01);
      b.ball(f * 0.84, 0, h + f * 0.7, L * 0.72, c, V3(1, 1, 1), 4, 0.01);
      b.ball(f * 0.86, 0, h + f * 0.66, -L * 0.72, c, V3(1, 1, 1), 4, 0.01);
      b.ball(f * 0.7, 0, h + f * 0.32, 0, lite, V3(0.95, 0.7, l * 1.6), 4, 0.01);
      if (o.wool)
        for (let k = 0; k < 46; k++) {
          const u = 1 - (2 * (k + 0.5)) / 46,
            r = Math.sqrt(1 - u * u),
            a = k * 2.4;
          b.blob(f * 0.38, Math.cos(a) * r * f * 0.92, h + f * 0.62 + Math.sin(a) * r * f * 0.86, u * L * 1.5, c, {
            d: 3,
            a: 0.1,
            j: 0.015,
          });
        }
      if (o.tail)
        b.tube(
          [
            [0, h + f * 0.8, -L * 1.35],
            [0, h + f * 0.7, -L * 1.4 - o.tail * 0.45],
            [0, h + f * 0.2 - o.tail * 0.2, -L * 1.4 - o.tail * 0.8],
          ],
          o.bush ? 0.05 : 0.045,
          o.bush ? 0.12 : 0.03,
          c,
        );
      else b.ball(f * 0.28, 0, h + f * 0.8, -L * 1.55, lite, V3(0.8, 1.1, 1));
      if (o.neck && o.tail)
        b.ball(0.09, 0, h + f * 0.15 - o.tail * 0.2, -L * 1.4 - o.tail * 0.8, o.mane || c, V3(0.8, 1.5, 0.8));
      b.tube(
        [
          [0, h + f * 0.75, L * 0.85],
          [0, h + f * 1.15, L * 1.3],
          [0, hy - f * 0.05, hz],
        ],
        f * (o.neck ? 0.52 : 0.5),
        f * 0.4,
        c,
        { n: 16, j: 0.01 },
      );
      if (o.mane)
        for (let k = 0; k < 9; k++) {
          const t = k / 8;
          b.ball(
            f * 0.2,
            0,
            lerp(h + f * 1.35, hy + f * 0.62, t),
            lerp(L * 0.75, hz - f * 0.2, t),
            o.mane,
            V3(0.6, 1.2, 1),
            3,
            0.05,
          );
        }
    }),
  );
  const hd = part(
    (b) => {
      const q = f * 0.62,
        e = o.hc || c,
        E = o.ear || 0.8,
        mz = o.mz || C(e).offsetHSL(0, 0, 0.08);
      b.ball(q, 0, 0, 0, e, V3(0.85, 0.92, 1.08), 5, 0);
      b.ball(q * 0.62, 0, -q * 0.22, q * 0.98, mz, V3(0.95, 0.85, 1.25), 4, 0);
      b.ball(q * 0.2, 0, -q * 0.08, q * 1.72, o.nose || 0x6e5a58, V3(1.25, 0.8, 0.7), 3, 0);
      for (const s of sg) {
        eye(b, s * q * 0.6, q * 0.24, q * 0.66, 0.028 + q * 0.07);
        const y = q * 0.75 + E * q * 0.38;
        b.ball(
          1,
          s * q * (o.wool ? 1.05 : 0.55),
          o.wool ? q * 0.3 : y,
          -q * 0.15,
          e,
          V3(q * 0.24, E * q * 0.55, q * 0.13),
          4,
          0,
          { rz: -s * (o.wool ? 1.35 : 0.22) },
        );
        b.ball(
          1,
          s * q * (o.wool ? 1.07 : 0.55),
          o.wool ? q * 0.28 : y,
          -q * 0.05,
          0xf7bdb4,
          V3(q * 0.13, E * q * 0.4, q * 0.07),
          3,
          0,
          { rz: -s * (o.wool ? 1.35 : 0.22) },
        );
        if (o.horn)
          b.tube(
            [
              [s * 0.07, q * 0.7, -0.02],
              [s * 0.1, q * 1.5, -0.1],
              [s * 0.15, q * 1.75, -0.26],
            ],
            0.035,
            0.012,
            0xe8dcc4,
          );
      }
      if (o.wool)
        for (let k = 0; k < 7; k++)
          b.ball(q * 0.42, Math.cos(k * 0.9) * q * 0.4, q * 0.75, Math.sin(k * 0.9) * q * 0.4 - q * 0.1, c, 1, 3, 0.02);
      if (o.horn)
        b.tube(
          [
            [0, -q * 0.6, q * 0.8],
            [0, -q * 1.3, q * 0.85],
          ],
          0.05,
          0.015,
          lite,
        );
    },
    0,
    hy,
    hz,
  );
  g.add(hd);
  const legs: T.Mesh[] = [],
    R = Math.max(0.035, f * 0.2);
  for (let i = 0; i < 4; i++) {
    const m = part(
      (b) => {
        b.tube(
          [
            [0, 0, 0],
            [0, -h * 0.5, 0.015],
            [0, -h + R * 0.9, 0],
          ],
          R * 1.35,
          R * 0.8,
          o.lc || c,
          { n: 12 },
        );
        b.ball(1, 0, -h + R * 0.55, R * 0.25, o.hoof || 0x7a6458, V3(R * 1.05, R * 0.62, R * 1.25), 3, 0);
      },
      (i % 2 ? 1 : -1) * f * 0.52,
      h + 0.05,
      (i < 2 ? 1 : -1) * L * 0.95,
    );
    g.add(m);
    legs.push(m);
  }
  return Object.assign(g, { parts: { legs, head: hd } });
}
export const BEAST = {
  sheep: () => beast({ c: 0xfffaf2, wool: 1, hc: 0x8a7a72, lc: 0x8a7a72, f: 0.36, h: 0.42 }),
  goat: () => beast({ c: 0xefe4d2, horn: 1, h: 0.6, f: 0.29, l: 1.15 }),
  dog: () => {
    const g = beast({
      c: 0xe8b47a,
      mz: 0xfff4e4,
      lc: 0xfff4e4,
      hoof: 0xfff4e4,
      h: 0.33,
      f: 0.24,
      l: 0.95,
      tail: 0.42,
      bush: 1,
      ear: 0.05,
    });
    const { head } = g.parts;
    head.scale.setScalar(1.55);
    head.position.y += 0.1;
    head.add(
      part((b) => {
        // висячие уши, светлая полоска на лбу и ошейник
        for (const s of sg)
          b.ball(1, s * 0.135, -0.005, -0.03, 0xa9744c, V3(0.035, 0.105, 0.065), 4, 0, { rz: s * 0.28 });
        b.ball(1, 0, 0.09, 0.085, 0xfff4e4, V3(0.03, 0.06, 0.05), 3, 0);
        b.torus(0.1, 0.022, 0, -0.1, -0.075, 0xe0605e, PI / 2.6);
        b.ball(0.026, 0, -0.155, 0.02, 0xffd25a, 1, 2, 0);
      }),
    );
    return g;
  },
  wolf: () => beast({ c: 0xa3a8b4, mz: 0xdadde4, h: 0.62, f: 0.32, l: 1.35, tail: 0.7, bush: 1, ear: 1.1 }),
  pig: () => beast({ c: 0xf6bdb6, mz: 0xffd3cc, nose: 0xe89a94, h: 0.34, f: 0.34, l: 1.05, ear: 0.55, hoof: 0xb98078 }),
  ox: (c = 0xd9a878) => beast({ c, mz: 0xfff0dc, horn: 1, h: 0.85, f: 0.48, l: 1.2, ear: 0.7, tail: 0.6, neck: 1 }),
  donkey: () => {
    const g = beast({
      c: 0xb9b1ae,
      mz: 0xf4ede4,
      mane: 0x8a7f80,
      h: 0.85,
      f: 0.42,
      l: 1.2,
      ear: 1.9,
      neck: 1,
      tail: 0.6,
    });
    g.add(
      part((b) => {
        b.lathe(
          [
            [0.5, -0.42],
            [0.475, -0.4],
            [0.47, 0],
            [0.475, 0.4],
            [0.5, 0.42],
          ],
          0,
          1.12,
          0,
          0x7f9ad8,
          { phi: [-PI / 2 - 0.25, PI / 2 + 0.25], n: 24, rx: -PI / 2, k: 1, j: 0 },
        );
        b.ball(0.42, 0, 1.5, 0, 0xe87b8b, V3(0.85, 0.28, 0.9), 4, 0);
        b.ball(0.14, 0, 1.6, 0.3, 0xe87b8b, V3(1.6, 0.8, 0.6), 3, 0);
      }),
    );
    g.scale.setScalar(0.95);
    return g;
  },
  hare: () => beast({ c: 0xcbb394, h: 0.16, f: 0.2, ear: 2.4 }),
  hen: () => {
    const g = new T.Group(),
      c = RJ() < 0.35 ? 0xe3a070 : 0xfffaf2,
      d = C(c).offsetHSL(0, 0, -0.05);
    g.add(
      part((b) => {
        b.ball(0.2, 0, 0.31, 0, c, V3(0.92, 0.92, 1.15), 4, 0);
        b.tube(
          [
            [0, 0.36, 0.08],
            [0, 0.5, 0.16],
            [0, 0.58, 0.18],
          ],
          0.13,
          0.1,
          c,
          { n: 14 },
        );
        b.ball(0.105, 0, 0.59, 0.18, c, 1, 4, 0);
        for (let k = 0; k < 3; k++)
          b.ball(0.036, 0, 0.7 - Math.abs(k - 1) * 0.012, 0.23 - k * 0.045, 0xf27563, V3(0.7, 1.2, 1), 3, 0);
        b.ball(0.026, 0, 0.51, 0.28, 0xf27563, V3(0.8, 1.5, 0.7), 3, 0);
        b.cyl(0, 0.036, 0.11, 0, 0.58, 0.32, 0xffb45e, 14, PI / 2);
        for (const s of sg) {
          eye(b, s * 0.07, 0.62, 0.24, 0.017);
          b.ball(0.13, s * 0.165, 0.33, -0.02, d, V3(0.35, 0.75, 1.15), 3, 0, { rx: 0.2 });
          b.tube(
            [
              [s * 0.07, 0.18, 0],
              [s * 0.07, 0.02, 0.01],
            ],
            0.017,
            0.014,
            0xffb45e,
            { n: 6 },
          );
          for (let k = -1; k < 2; k++)
            b.tube(
              [
                [s * 0.07, 0.015, 0.01],
                [s * 0.07 + k * 0.035, 0.012, 0.075],
              ],
              0.012,
              0.009,
              0xffb45e,
              { n: 5, m: 1 },
            );
        }
        for (let k = 0; k < 5; k++)
          b.ball(0.1, (k - 2) * 0.045, 0.46 + (2 - Math.abs(k - 2)) * 0.03, -0.24, d, V3(0.35, 1.15, 0.5), 3, 0.03, {
            rx: -0.5,
            rz: -(k - 2) * 0.22,
          });
      }),
    );
    return g;
  },
  raven: (c: Col = 0x5c5668, c2: Col = 0x6d667c): Model<Wings> => {
    const g = new T.Group();
    g.add(
      part((b) => {
        b.ball(0.17, 0, 0.3, 0, c, V3(0.82, 0.82, 1.45), 4, 0);
        b.tube(
          [
            [0, 0.34, 0.1],
            [0, 0.46, 0.19],
          ],
          0.12,
          0.105,
          c,
          { n: 14 },
        );
        b.ball(0.115, 0, 0.48, 0.2, c, 1, 4, 0);
        b.cyl(0.004, 0.045, 0.18, 0, 0.465, 0.36, 0xffc070, 14, PI / 2);
        for (const s of sg) {
          eye(b, s * 0.075, 0.51, 0.27, 0.021);
          b.tube(
            [
              [s * 0.05, 0.2, 0],
              [s * 0.05, 0.03, 0.01],
            ],
            0.012,
            0.01,
            0xe0a070,
            { n: 6 },
          );
          b.ball(0.03, s * 0.05, 0.02, 0.03, 0xe0a070, V3(1, 0.4, 1.6), 2, 0);
        }
        for (let k = -1; k < 2; k++)
          b.ball(0.15, k * 0.055, 0.29, -0.3, c2, V3(0.35, 0.14, 1.1), 3, 0, { ry: k * 0.22 });
      }),
    );
    const w = sg.map((s) => {
      const m = part(
        (b) => {
          b.ball(0.2, s * 0.2, 0, 0, c2, V3(1.15, 0.12, 0.62), 4, 0);
          for (let k = 0; k < 4; k++)
            b.ball(0.13, s * (0.3 + k * 0.07), -0.004, -0.04 - k * 0.025 + 0.05, c2, V3(1.1, 0.12, 0.32), 3, 0.04, {
              ry: s * (0.2 + k * 0.22),
            });
        },
        s * 0.08,
        0.36,
        0,
      );
      g.add(m);
      return m;
    });
    return Object.assign(g, { parts: { wings: w } });
  },
};
