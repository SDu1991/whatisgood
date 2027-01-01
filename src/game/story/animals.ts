/** Звери, птицы и пироги на столе. */
import * as T from 'three';
import { sc } from '../core/render';
import { V3 } from '../core/shapes';
import { P, q, RT, S, soul } from '../state';
import { gain, good } from '../soul';
import { BEAST, part, trotAnim, type Model, type Paws } from '../world/creatures';
import { gy, hAt, inNave } from '../world/layout';
import { followers, following } from './followers';

const put = (m: T.Object3D, x: number, z: number, ry = 0) => {
  m.position.set(x, hAt(x, z), z);
  m.rotation.y = ry;
  sc.add(m);
};
export const donkey = BEAST.donkey();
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
    0.16,
    -0.05,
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
