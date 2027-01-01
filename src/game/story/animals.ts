/** Звери, птицы и пироги на столе. */
import * as T from 'three';
import { PI } from '../core/math';
import { sc } from '../core/render';
import { V3 } from '../core/shapes';
import { cap, filled, P, q, RT, S, soul } from '../state';
import { gain, good } from '../soul';
import { BEAST, part, trotAnim, type Model, type Paws } from '../world/creatures';
import { gy, HAMLETS, hAt, inNave } from '../world/layout';
import { followers, following } from './followers';

const put = (m: T.Object3D, x: number, z: number, ry = 0) => {
  m.position.set(x, hAt(x, z), z);
  m.rotation.y = ry;
  sc.add(m);
};
export const donkey = BEAST.donkey();
/** Повозка на двух колёсах. Начало координат на оси, на земле. */
export const cart = new T.Group();
const wheels = [-1, 1].map((s) => {
  const w = part(
    (b) => {
      b.torus(0.55, 0.06, 0, 0, 0, 0x8a5c3a, 0, PI / 2);
      b.torus(0.6, 0.025, 0, 0, 0, 0x7c8290, 0, PI / 2);
      b.cyl(0.11, 0.11, 0.26, 0, 0, 0, 0xb98a5c, 16, 0, 0, PI / 2);
      for (let k = 0; k < 8; k++)
        b.tube(
          [
            [0, 0, 0],
            [0, Math.cos(k * 0.785) * 0.54, Math.sin(k * 0.785) * 0.54],
          ],
          0.04,
          0.03,
          0xb98a5c,
          { n: 6, m: 1 },
        );
    },
    s * 0.82,
    0.62,
    0,
  );
  cart.add(w);
  return w;
});
cart.add(
  part((b) => {
    b.cyl(0.05, 0.05, 1.6, 0, 0.62, 0, 0x7c8290, 10, 0, 0, PI / 2);
    for (let k = 0; k < 5; k++)
      b.box(0.27, 0.07, 2, -0.56 + k * 0.28, 0.76, -0.1, k % 2 ? 0xb98a5c : 0xa97c50, 0, 0, 0, 0.03, 0.02);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) b.box(0.06, 0.18, 2, s * 0.71, 0.93 + k * 0.23, -0.1, 0xb07f50, 0, 0, 0, 0.03, 0.03);
      for (const z of [-1, -0.1, 0.8]) b.box(0.08, 0.55, 0.09, s * 0.75, 0.98, z, 0x8a5c3a, 0, 0, 0, 0.02, 0.03);
      // оглобли до ошейника ослика
      b.tube(
        [
          [s * 0.5, 0.72, 0.8],
          [s * 0.46, 0.8, 1.6],
          [s * 0.36, 0.86, 2.75],
        ],
        0.045,
        0.035,
        0x8a5c3a,
        { n: 8 },
      );
    }
    b.box(1.42, 0.5, 0.06, 0, 1.02, -1.1, 0xb07f50, 0, 0, 0, 0.03, 0.03);
    b.box(1.5, 0.08, 0.42, 0, 1.06, 0.62, 0xc99a66, 0, 0, 0, 0.03, 0.03);
  }),
);
/** Поклажа: чем полнее корзина, тем выше гора. */
const load = Array.from({ length: 5 }, (_, i) => {
  const m = part(
    (b) =>
      i === 2
        ? b.box(0.5, 0.42, 0.5, 0, 0.2, 0, 0xb98a5c, 0, 0.2, 0, 0.03, 0.05)
        : b.blob(0.3, 0, 0.22, 0, [0xe2c896, 0xd9b57e, 0, 0xefdcb4, 0xd2ab74][i], {
            s: V3(1, 0.95, 0.85),
            a: 0.06,
            sd: i,
          }),
    [-0.35, 0.33, -0.3, 0.3, 0][i],
    [0.8, 0.8, 0.8, 0.8, 1.2][i],
    [-0.75, -0.75, -0.15, -0.1, -0.5][i],
  );
  cart.add(m);
  return m;
});
cart.visible = false;
sc.add(cart);
const hitch = { x: 0, z: 0 };
/** Повозка тянется за осликом, как прицеп. */
export function cartTick() {
  cart.visible = !!S.up.cart;
  if (!cart.visible) return;
  const d = donkey.position;
  const yaw = donkey.rotation.y;
  hitch.x = d.x + Math.sin(yaw) * 0.35;
  hitch.z = d.z + Math.cos(yaw) * 0.35;
  let dx = hitch.x - cart.position.x;
  let dz = hitch.z - cart.position.z;
  const l = Math.hypot(dx, dz);
  // далеко или впереди ослика: поставить ровно позади
  if (l > 7 || l < 0.1 || (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / l < -0.2) {
    dx = Math.sin(yaw);
    dz = Math.cos(yaw);
  } else {
    dx /= l;
    dz /= l;
  }
  const x = hitch.x - dx * 2.9;
  const z = hitch.z - dz * 2.9;
  const moved = (x - cart.position.x) * dx + (z - cart.position.z) * dz;
  const y = gy(x, z);
  cart.position.set(x, y, z);
  cart.rotation.set(Math.atan2(y - d.y, 2.9) * 0.9, Math.atan2(dx, dz), 0, 'YXZ');
  for (const w of wheels) w.rotation.x += Math.max(-1, Math.min(1, moved)) / 0.6;
  const n = Math.ceil((filled() / cap()) * load.length);
  load.forEach((m, i) => (m.visible = i < n));
}
export const goat = BEAST.goat();
const wolf = BEAST.wolf();
const hare = BEAST.hare();
export const GOAT = [36, -36];
put(donkey, -27, 16, 0.6);
put(wolf, -100, -58);
put(goat, GOAT[0], GOAT[1]);
put(hare, -70, -22);
export const hareOff = () => {
  hare.visible = false;
};
// горшок Прохора на рогах
goat.parts.head.add(
  part(
    (b) =>
      b.lathe(
        [
          [0, 0],
          [0.11, 0],
          [0.2, 0.14],
          [0.17, 0.28],
          [0.12, 0.33],
          [0.15, 0.38],
          [0.11, 0.37],
          [0, 0.3],
        ],
        0,
        0,
        0,
        0xe09a78,
      ),
    0,
    0.37,
    0.1,
  ),
);

const flock: Model<Paws>[] = [];
for (let i = 0; i < 5; i++) {
  const a = BEAST.sheep();
  put(a, 68 + i * 2, 6 + (i % 3) * 2.4, i * 1.3);
  flock.push(a);
}
const hens: T.Group[] = [];
for (let i = 0; i < 6; i++) {
  const h = BEAST.hen();
  put(h, -11 + Math.cos(i) * 3, 18.5 + Math.sin(i * 2) * 2.4, i * 2);
  hens.push(h);
}

/** Птица и скот дальних деревень. */
const yard: { m: Model<Paws> | T.Group; hen: boolean; ph: number }[] = [];
HAMLETS.forEach((v, k) => {
  const hen = (x: number, z: number, i: number) => {
    const m = BEAST.hen();
    put(m, v.x + x, v.z + z, i * 2.1);
    yard.push({ m, hen: true, ph: i + k });
  };
  if (v.name === 'Холмовка')
    for (let i = 0; i < 4; i++) {
      const m = BEAST.sheep();
      put(m, v.x - 21 + i * 3.1, v.z - 11.5 - (i % 2) * 2, i * 1.7);
      yard.push({ m, hen: false, ph: i });
    }
  else
    for (let i = 0; i < 3; i++) hen([-5, 13, -4.5, -14, 0][k] + i * 0.9, [18, -9.5, 13, 11, 0][k] + (i % 2) * 1.1, i);
});

/** Восемь пирогов на столе купца. */
const pies = Array.from({ length: 8 }, (_, i) => {
  const m = part(
    (b) => {
      b.lathe(
        [
          [0, 0],
          [0.22, 0],
          [0.29, 0.1],
          [0.32, 0.13],
          [0.27, 0.16],
          [0, 0.17],
        ],
        0,
        0,
        0,
        0xe2aa6a,
        { fold: [14, 0.03], all: 1, n: 42 },
      );
      b.ball(0.25, 0, 0.13, 0, [0xf4c884, 0xf08a96, 0xf0cf72][i % 3], V3(1, 0.45, 1), 3);
      for (let k = -1; k < 2; k++)
        b.tube(
          [
            [k * 0.1, 0.2, -0.19],
            [k * 0.1, 0.255, 0],
            [k * 0.1, 0.2, 0.19],
          ],
          0.022,
          0.022,
          0xf6d59a,
          { n: 6 },
        );
    },
    154 + (i % 4) * 1.3,
    hAt(156, -14) + 1.09,
    -14.4 + Math.floor(i / 4) * 0.8,
  );
  sc.add(m);
  return m;
});

const birds = Array.from({ length: 9 }, (_, i) => {
  const b = i % 2 ? BEAST.raven(0xfbf7ff, 0xe8e2f2) : BEAST.raven(0xd9ae84, 0xc99a70);
  b.scale.setScalar(0.45);
  b.visible = false;
  sc.add(b);
  return b;
});
export const birdsUp = () => {
  RT.birds = 9;
};
const crows = [0, 1, 2].map(() => {
  const r = BEAST.raven();
  r.visible = false;
  sc.add(r);
  return r;
});

export const lost = [BEAST.sheep(), BEAST.sheep()];
lost.forEach((m) => {
  m.visible = false;
  sc.add(m);
});
/** Где может заблудиться овца. */
export const SPOTS = [
  [38, 62],
  [86, 72],
  [126, 46],
  [28, -40],
  [70, -60],
  [116, -40],
  [-34, 66],
  [40, 92],
  [120, 60],
  [-50, -62],
];

export function refreshAnimals() {
  hare.visible = !S.d.hare;
  lost.forEach((m, i) => {
    const l = S.lost?.[i];
    m.visible = !!l && !l.g;
    if (l) m.position.set(l.x, hAt(l.x, l.z), l.z);
  });
}

const near = (m: T.Object3D, r = 80) => Math.hypot(m.position.x - P.x, m.position.z - P.z) < r;

/** Идти за героем. */
function follow(m: Model<Paws>, gap: number, dt: number) {
  const dx = P.x - m.position.x;
  const dz = P.z - m.position.z;
  const d = Math.hypot(dx, dz);
  const go = d > 2 + gap;
  if (go) {
    const s = Math.min(d - 1.5, (d > 8 ? 11 : 6) * dt);
    m.position.x += (dx / d) * s;
    m.position.z += (dz / d) * s;
    m.rotation.y = Math.atan2(dx, dz);
  }
  m.position.y = gy(m.position.x, m.position.z);
  trotAnim(m, RT.time * 9, go ? 1 : 0);
}

export function animalsTick(dt: number) {
  const time = RT.time;
  followers.forEach((f, i) => follow(f.model, i * 1.3, dt));
  S.lost?.forEach((l, i) => {
    const m = lost[i];
    if (l.g) return;
    const k = followers.findIndex((f) => f.model === m);
    if (k < 0) m.rotation.y += Math.sin(time * 0.5) * dt * 0.3;
    else if (Math.hypot(m.position.x - 69, m.position.z - 8) < 6.5) {
      l.g = 1;
      followers.splice(k, 1);
      m.position.set(71, hAt(71, 7), 7 + i);
      gain(4);
      good('sheep', 'Потерянная овца дома', 5);
    }
  });
  const pieCount = q('pie') ? (S.pies ?? 0) : 8;
  pies.forEach((m, i) => (m.visible = i < pieCount));

  goat.visible = !!q('pot') && S.r.pot === undefined;
  if (goat.visible && !following('goat')) {
    if (q('pot') === 2) followers.push({ kind: 'goat', model: goat });
    else goat.position.set(GOAT[0], hAt(GOAT[0], GOAT[1]), GOAT[1]);
  }
  goat.parts.head.rotation.x = Math.sin(time * 2) * 0.2;
  flock.forEach((a, i) => {
    a.visible = near(a);
    a.parts.head.rotation.x = 0.5 + Math.sin(time * 1.5 + i) * 0.25;
  });
  hens.forEach((a, i) => {
    a.visible = near(a, 60);
    a.rotation.x = Math.max(0, Math.sin(time * 2.4 + i * 2)) * 0.3;
  });
  for (const { m, hen, ph } of yard) {
    m.visible = near(m, 60);
    if (hen) m.rotation.x = Math.max(0, Math.sin(time * 2.4 + ph * 2)) * 0.3;
    else (m as Model<Paws>).parts.head.rotation.x = 0.5 + Math.sin(time * 1.5 + ph) * 0.25;
  }
  wolf.visible = near(wolf);
  wolf.rotation.y = Math.atan2(P.x + 100, P.z + 58);
  wolf.parts.head.rotation.x = S.wolf > 1 ? -0.2 : 0.15;

  const flap = (m: (typeof birds)[number], a: number) =>
    m.parts.wings.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * a));
  if (RT.birds > 0) RT.birds -= dt;
  birds.forEach((b, i) => {
    b.visible = RT.birds > 0;
    if (!b.visible) return;
    const t = 9 - RT.birds;
    const a = i * 0.7 + t * 1.6;
    const r = 1 + Math.max(0, t - 5) * 2.2;
    const up = t < 5 ? Math.abs(Math.sin(t * 5 + i)) * 0.3 : (t - 5) * 3.2;
    b.position.set(-7 + Math.cos(a) * r, hAt(-7, 13) + up, 13 + Math.sin(a) * r);
    b.rotation.y = -a;
    flap(b, Math.sin(time * 22 + i) * 0.8);
  });
  const dark = RT.playing && soul() < -25 && !inNave(P.x, P.z);
  crows.forEach((r, i) => {
    r.visible = dark;
    if (!dark) return;
    const a = time * 0.8 + i * 2.1;
    r.position.set(P.x + Math.cos(a) * 6, P.y + 6.5 + i * 0.6 + Math.sin(time + i), P.z + Math.sin(a) * 6);
    r.rotation.y = -a;
    flap(r, Math.sin(time * 9 + i) * 0.7);
  });
}
