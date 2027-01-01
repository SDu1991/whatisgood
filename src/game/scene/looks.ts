/** Одежда и вещи, общие для нескольких сцен. */
import { KIND, V3, type GB } from '../core/shapes';
import type { Look } from '../world/creatures';

export {
  bag,
  cloak,
  crown,
  crozier,
  headcloth,
  helmet,
  lantern,
  mitre,
  spear,
  staff,
  sword,
  wings,
} from '../world/human/gear';

/** Длинная одежда библейских времён. */
export const tunic = (c: number, c2: number, hair: number, o: Look = {}): Look => ({
  c,
  c2,
  hair,
  robe: 1,
  skin: 0xf2cba4,
  ...o,
});
/** Светлый круг над головой святого. */
export const halo = (b: GB) => void b.torus(0.34, 0.016, 0, 0.78, -0.1, 0xffdf7a, Math.PI / 2 - 0.15);
/** Мешочек с монетами. */
export const purse = (b: GB) => {
  const c = 0x7a5638;
  b.as(KIND.cloth, () =>
    b.lathe(
      [
        [0, 0],
        [0.13, 0.01],
        [0.18, 0.1],
        [0.16, 0.2],
        [0.06, 0.28],
        [0.1, 0.36],
        [0.085, 0.36],
        [0.05, 0.3],
      ],
      0,
      0,
      0,
      c,
      { n: 28, k: 2, fold: [9, 0.08], j: -1 },
    ),
  );
  for (const y of [0.275, 0.29]) b.torus(0.066, 0.007, 0, y, 0, 0xb89a68, Math.PI / 2);
  b.tube(
    [
      [0.06, 0.28, 0.02],
      [0.1, 0.2, 0.08],
      [0.09, 0.12, 0.13],
    ],
    0.006,
    0.005,
    0xb89a68,
    { n: 5, m: 5 },
  );
};
/** Круглый деревенский хлеб: тёмная корка, надрезы в муке. */
export const loaf = (b: GB) => {
  b.as(KIND.cloth, () => {
    b.blob(0.24, 0, 0.14, 0, 0x9a6230, { s: V3(1.25, 0.62, 0.95), a: 0.05, j: -1 });
    for (const x of [-0.14, 0, 0.14])
      b.ball(0.05, x, 0.265 - Math.abs(x) * 0.18, 0, 0xd8b98a, V3(0.35, 0.28, 2.2), 2, -1);
  });
};
