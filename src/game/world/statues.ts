/** Раскрашенные каменные фигуры: святые, Мария, распятие. */
import * as T from 'three';
import { PI, sg } from '../core/math';
import { mat } from '../core/paint';
import { sc } from '../core/render';
import { GB, V3 } from '../core/shapes';
import { dress, person, pray, raise, ride, walkAnim, type Gear, type Look, type Person } from './human';
import { bag, cloak, crown, crozier, helmet, mitre, spear, staff, sword, wings } from './human/gear';

type Pose = 'pray' | 'carry' | 'stand' | 'bless' | 'cross' | 'open';
interface Figure {
  look: Look;
  gear?: Gear;
  pose?: Pose;
  /** Младенец на руках или на плечах. */
  child?: 'arms' | 'back';
  /** Вещи в координатах фигуры, в метрах. */
  add?: (b: GB) => void;
}
const pose = (g: Person, p: Pose) => {
  const u = g.parts;
  walkAnim(g, 0, 0, p === 'carry');
  u.body.rotation.set(0, 0, 0.015);
  u.head.rotation.set(0.1, 0.06, 0);
  if (p === 'pray') pray(g);
  else if (p === 'bless') raise(g, 'L', -0.75, -1.45);
  else if (p === 'open')
    for (const e of sg) {
      (e < 0 ? u.aL : u.aR).rotation.set(-0.35, 0, e * 0.5);
      (e < 0 ? u.fL : u.fR).rotation.set(-0.95, 0, e * 0.2);
    }
  else if (p === 'cross') {
    for (const e of sg) {
      (e < 0 ? u.aL : u.aR).rotation.set(0, 0, e * 1.72);
      (e < 0 ? u.fL : u.fR).rotation.set(0, 0, e * 0.06);
      (e < 0 ? u.lL : u.lR).rotation.set(-0.22, 0, -e * 0.07);
      (e < 0 ? u.kL : u.kR).rotation.set(0.4, 0, 0);
    }
    u.head.rotation.set(0.42, 0.25, 0.14);
  }
  // складки рук не дышат: фигура каменная
  u.kL.rotation.x ||= 0.14;
};
/** Поставить фигуру: y под ногами. */
export function statue(x: number, y: number, z: number, ry: number, o: Figure, s = 1.06) {
  const g = person({ ...o.look, s }, true);
  if (o.gear) dress(g, o.gear);
  pose(g, o.pose ?? 'pray');
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (o.child) {
    const c = person(
      {
        c: 0xfff4e0,
        c2: 0xe8dcc4,
        robe: o.child === 'arms' ? 1 : 0,
        hair: 0xb98a5c,
        s: o.child === 'arms' ? 0.36 : 0.48,
      },
      true,
    );
    walkAnim(c, 0, 0);
    const h = new T.Group();
    h.add(c);
    if (o.child === 'arms') {
      c.rotation.x = -PI / 2;
      c.position.set(0, 0, 0.3);
      h.rotation.set(0.2, PI / 2, 0, 'YXZ');
      h.position.set(-0.05, 1.27, 0.37);
    } else {
      ride(c);
      h.position.set(0, 1.1, -0.07);
    }
    g.add(h);
  }
  if (o.add) {
    const b = new GB();
    o.add(b);
    g.add(b.mesh(true, mat));
  }
  sc.add(g);
  return g;
}
const GOLD = 0xd9a83c;
/** Сияние позади головы. */
const glory = (b: GB, y = 1.66) => void b.torus(0.2, 0.012, 0, y, -0.1, GOLD);
const lily = (b: GB, x: number, y: number, z: number) => {
  b.tube(
    [
      [x, y - 0.55, z],
      [x + 0.02, y, z],
    ],
    0.008,
    0.006,
    0x5f8a4a,
    { n: 6, m: 3 },
  );
  for (let k = 0; k < 3; k++) b.flower(x + (k - 1) * 0.05, y + (k % 2) * 0.06, z, 0xfffaf0, 1.1);
};
const wreath = (b: GB) => {
  for (let k = 0; k < 9; k++)
    b.flower(
      Math.cos(k * 2.4) * 0.035 * Math.sqrt(k),
      1.33 + (k % 3) * 0.02,
      0.4 + Math.sin(k * 2.4) * 0.03 * Math.sqrt(k),
      [0xc8506a, 0xe8a0b0, 0xfff0ea][k % 3],
      1,
    );
};
export const SAINT_FIGURES: Record<string, Figure> = {
  nik: {
    look: { c: 0xe0798a, c2: 0xe6c36a, robe: 1, beard: 0xf6f2ea, hair: 0xf6f2ea },
    gear: { head: mitre(), back: cloak(0xa83a48), hand: crozier },
    pose: 'bless',
    add: glory,
  },
  fra: {
    look: { c: 0x9a7450, c2: 0xd8c8a0, robe: 1, bald: 1, beard: 0x7a5236, hair: 0x7a5236 },
    pose: 'open',
    add: (b) => {
      glory(b);
      for (const s of sg) {
        b.ball(0.05, s * 0.45, 1.2, 0.4, 0xe8e0d0, V3(0.8, 0.8, 1.3), 3, 0);
        b.ball(0.032, s * 0.45, 1.25, 0.45, 0xe8e0d0, 1, 3, 0);
      }
    },
  },
  isi: {
    look: { c: 0x9cc07c, c2: 0x8a6a4a, hair: 0x8a6242, beard: 0x8a6242 },
    gear: { hand: staff },
    pose: 'bless',
    add: (b) => {
      glory(b);
      for (let k = 0; k < 14; k++)
        b.tube(
          [
            [0.34 + (k % 4) * 0.03, 0.02, 0.32 + Math.floor(k / 4) * 0.04],
            [0.34 + (k % 4) * 0.034, 0.5 + (k % 3) * 0.03, 0.3 + Math.floor(k / 4) * 0.045],
          ],
          0.008,
          0.016,
          0xd9b45c,
          { n: 5, m: 2 },
        );
    },
  },
  chr: {
    look: { c: 0x6fb3b3, c2: 0x8a5a3a, beard: 0x8a6242, hair: 0x8a6242, long: 1 },
    gear: { hand: staff, back: cloak(0xa8433c, 0.5) },
    pose: 'stand',
    child: 'back',
  },
  ant: {
    look: { c: 0xa98062, c2: 0xe6dcc0, robe: 1, bald: 1, hair: 0x6a4a36 },
    pose: 'carry',
    child: 'arms',
    add: (b) => (glory(b), lily(b, 0.27, 1.62, 0.3)),
  },
  jos: {
    look: { c: 0xa9794e, c2: 0x6f8f6a, robe: 1, beard: 0x8a8078, hair: 0x8a8078 },
    gear: { hand: staff, back: cloak(0x5f7f5a) },
    pose: 'bless',
    add: (b) => (glory(b), lily(b, 0.27, 1.8, 0.1)),
  },
  ter: {
    look: { c: 0x8f6a52, c2: 0xe6dcc0, robe: 1, scarf: 0x4a3c3a },
    gear: { back: cloak(0xf4ecd8) },
    pose: 'carry',
    add: (b) => (glory(b), wreath(b)),
  },
  mar: {
    look: { c: 0xc3b08a, c2: 0x7a5a40, hair: 0x9a6a42 },
    gear: { back: cloak(0xc0392f), hand: sword },
    pose: 'bless',
    add: glory,
  },
  mic: {
    look: { c: 0xf2f6ff, c2: 0xe0b04e, robe: 1, hair: 0xe0b060, long: 1, man: 1 },
    gear: { back: wings, hand: sword },
    pose: 'bless',
    add: glory,
  },
  sta: {
    look: { c: 0xfff8ee, c2: 0xe0b04e, robe: 1, beard: 0xd8d0c4, hair: 0xd8d0c4 },
    gear: { head: mitre(), back: cloak(0xc04a5c), hand: crozier },
    pose: 'bless',
  },
  lou: {
    look: { c: 0xf3e6c4, c2: 0xe0b04e, robe: 1, hair: 0xb5804a, long: 1, man: 1 },
    gear: { head: crown, back: cloak(0x3f5fb0) },
    pose: 'carry',
    add: (b) => {
      for (const s of sg) b.ball(0.09, s * 0.08, 1.25, 0.4, 0xc08a4a, V3(1.2, 0.7, 0.9), 3);
      b.ball(0.085, 0, 1.33, 0.4, 0xb98044, V3(1.2, 0.7, 0.9), 3);
    },
  },
  don: {
    look: { c: 0xe6d6b4, c2: 0x8a5c4a, hair: 0x7a5236 },
    gear: { head: helmet(), back: cloak(0xb03a34), hand: spear },
    pose: 'bless',
    add: (b) => {
      for (const s of sg)
        b.tube(
          [
            [s * 0.85, 1.95, -0.1],
            [s * 0.6, 1.55, -0.1],
            [s * 0.8, 1.45, -0.1],
            [s * 0.5, 0.85, -0.1],
          ],
          0.05,
          0.008,
          GOLD,
          { m: 24 },
        );
    },
  },
  geo: {
    look: { c: 0xcdd6e2, c2: 0x8a5c4a, hair: 0xb5804a },
    gear: { head: helmet(), back: cloak(0xb8332e), hand: spear },
    pose: 'stand',
    add: (b) => {
      b.ball(1, -0.42, 0.95, 0.14, 0xefe9da, V3(0.24, 0.34, 0.05), 4, 0);
      b.box(0.06, 0.56, 0.04, -0.42, 0.95, 0.185, 0xb8332e, 0, 0, 0, 0, 0.015);
      b.box(0.38, 0.07, 0.04, -0.42, 1, 0.185, 0xb8332e, 0, 0, 0, 0, 0.015);
    },
  },
  vin: {
    look: { c: 0x3c3844, c2: 0x2c2832, robe: 1, collar: 1, cap: 0x3c3844, beard: 0xe6e0d8, hair: 0xe6e0d8 },
    pose: 'carry',
    child: 'arms',
    add: glory,
  },
  roc: {
    look: { c: 0x8fa36c, c2: 0x6e5a48, beard: 0x7a5236, hair: 0x7a5236, hat: 0xa9825e },
    gear: { hand: staff, back: [cloak(0x8a6a4c, 0.55), bag()] },
    pose: 'bless',
    add: (b) => {
      b.ball(0.065, 0.27, 1.34, 0.08, 0xc98f45, 1, 3);
      b.ball(0.04, 0.27, 1.43, 0.08, 0xc98f45, 1, 3);
      b.ball(0.035, 0.1, 1.36, 0.17, 0xf4e8d4, V3(1, 0.9, 0.4), 3, 0);
    },
  },
};
export const MARY: Figure = {
  look: { c: 0xf4f1ea, c2: 0xa9c4e0, scarf: 0xe8eef6, robe: 1 },
  gear: { back: cloak(0x5f8fd0) },
  pose: 'pray',
  add: glory,
};
export const CHRIST: Figure = {
  look: { bare: 1, hair: 0x6a4630, beard: 0x6a4630, long: 1 },
  pose: 'cross',
  add: (b) => void b.torus(0.21, 0.012, 0.02, 1.66, -0.1, GOLD),
};
