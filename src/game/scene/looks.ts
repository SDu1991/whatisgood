/** Одежда и вещи, общие для нескольких сцен. */
import { V3, type GB } from '../core/shapes';
import type { Look } from '../world/creatures';

/** Длинная одежда библейских времён. */
export const tunic = (c: number, c2: number, hair: number, o: Look = {}): Look => ({
  c,
  c2,
  hair,
  robe: 1,
  skin: 0xf2cba4,
  ...o,
});
/** Платок, подвязанный шнуром. */
export const headcloth =
  (c: number, band = 0xa8734c) =>
  (b: GB) => {
    b.ball(0.335, 0, 0.3, -0.07, c, V3(1, 1, 0.98), 5, 0.01);
    b.torus(0.305, 0.03, 0, 0.42, -0.03, band, Math.PI / 2 - 0.16);
    b.lathe(
      [
        [0.31, 0],
        [0.28, 0.14],
        [0.22, 0.26],
        [0.14, 0.32],
      ],
      0,
      -0.16,
      -0.06,
      c,
      { n: 24, fold: [7, 0.06], sz: 0.85 },
    );
  };
/** Светлый круг над головой святого. */
export const halo = (b: GB) => void b.torus(0.3, 0.022, 0, 0.72, -0.04, 0xffdf7a, Math.PI / 2 - 0.15);
export const mitre =
  (c = 0xfffaf0) =>
  (b: GB) => {
    b.lathe(
      [
        [0.29, 0],
        [0.33, 0.12],
        [0.3, 0.32],
        [0.16, 0.5],
        [0, 0.58],
      ],
      0,
      0.42,
      -0.02,
      c,
      { n: 28, sz: 0.7 },
    );
    b.torus(0.3, 0.035, 0, 0.45, -0.02, 0xffd25a, Math.PI / 2);
    b.cross(0.2, 0, 0.58, 0.215, 0xffd25a);
  };
export const crown = (b: GB) => {
  b.cyl(0.3, 0.29, 0.13, 0, 0.5, -0.02, 0xffd25a, 28);
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785;
    b.cyl(0.01, 0.055, 0.16, Math.sin(a) * 0.27, 0.62, Math.cos(a) * 0.27 - 0.02, 0xffd25a);
    b.ball(0.035, Math.sin(a) * 0.27, 0.71, Math.cos(a) * 0.27 - 0.02, k % 2 ? 0xe8697e : 0x6f9fd8);
  }
};
export const helmet =
  (crest = 0xe8697e) =>
  (b: GB) => {
    b.ball(0.335, 0, 0.35, -0.05, 0xc3cdda, V3(1, 0.95, 1), 5, 0);
    b.torus(0.318, 0.03, 0, 0.4, -0.03, 0xffd25a, Math.PI / 2 - 0.1);
    for (let k = 0; k < 9; k++)
      b.ball(0.085, 0, 0.66 + Math.sin(k * 0.39) * 0.14 - 0.02, 0.2 - k * 0.07, crest, V3(0.5, 1.3, 1), 3);
  };
export const cloak =
  (c: number, l = 1.02) =>
  (b: GB) => {
    b.lathe(
      [
        [0.4, 1.13 - l],
        [0.38, 0.45],
        [0.31, 0.85],
        [0.23, 1.1],
        [0.13, 1.16],
      ],
      0,
      0,
      -0.03,
      c,
      { n: 26, phi: [Math.PI - 1.75, Math.PI + 1.75], fold: [11, 0.07], sz: 0.95 },
    );
    b.ball(0.045, 0, 1.1, 0.19, 0xffd25a);
  };
export const wings = (b: GB) => {
  for (const s of [-1, 1])
    for (let k = 0; k < 7; k++)
      b.ball(
        1,
        s * (0.22 + k * 0.105),
        1.02 + Math.sin(k * 0.5) * 0.28 - k * 0.05,
        -0.2 - k * 0.012,
        k % 2 ? 0xffffff : 0xfff3d6,
        V3(0.1, 0.44 - k * 0.025, 0.05),
        3,
        0,
        { rz: s * (0.25 + k * 0.1) },
      );
};
const rod = (b: GB, l: number, c: number, y = -0.45) => b.cyl(0.026, 0.032, l, 0, y + l * 0.12, 0.08, c);
export const staff = (b: GB) => void rod(b, 1.5, 0xa8784e);
export const crozier = (b: GB) => {
  rod(b, 1.7, 0xe0b04e);
  b.tube(
    [
      [0, 0.55, 0.08],
      [0, 0.8, 0.08],
      [0.16, 0.95, 0.08],
      [0.3, 0.8, 0.08],
      [0.2, 0.66, 0.08],
    ],
    0.035,
    0.025,
    0xffd25a,
  );
};
export const spear = (b: GB) => {
  rod(b, 1.9, 0xa8784e);
  b.cyl(0.005, 0.07, 0.28, 0, 0.86, 0.08, 0xd5dbe6);
};
export const sword = (b: GB) => {
  b.box(0.06, 0.03, 0.95, 0, -0.47, 0.6, 0xe6ebf4, 0, 0, 0, 0, 0.012);
  b.box(0.24, 0.05, 0.05, 0, -0.47, 0.13, 0xffd25a);
};
export const lantern = (b: GB) => {
  b.cyl(0.02, 0.02, 0.2, 0, -0.58, 0.05, 0x8a7a72);
  b.cyl(0.1, 0.1, 0.22, 0, -0.78, 0.05, 0xffdf8a);
  b.cyl(0.05, 0.12, 0.07, 0, -0.65, 0.05, 0x8a7a72);
};
export const bag =
  (c = 0xe8c48a) =>
  (b: GB) => {
    b.blob(0.3, 0.1, 0.72, -0.33, c, { d: 3, s: V3(0.9, 1.1, 0.75), a: 0.06 });
    b.tube(
      [
        [-0.2, 1.1, 0.1],
        [0.05, 0.95, 0.24],
        [0.26, 0.72, 0.1],
      ],
      0.025,
      0.025,
      0xa8734c,
      { n: 6 },
    );
  };
/** Мешочек с монетами. */
export const purse = (b: GB) => {
  b.lathe(
    [
      [0, 0],
      [0.16, 0.02],
      [0.2, 0.14],
      [0.08, 0.28],
      [0.13, 0.36],
      [0, 0.34],
    ],
    0,
    0,
    0,
    0xe0a860,
    { n: 20, fold: [8, 0.06] },
  );
  b.torus(0.085, 0.02, 0, 0.28, 0, 0xffd25a, Math.PI / 2);
};
export const loaf = (b: GB) => {
  b.ball(0.24, 0, 0.16, 0, 0xe8ae62, V3(1.3, 0.72, 0.9), 4, 0);
  for (const x of [-0.13, 0, 0.13]) b.ball(0.05, x, 0.32, 0, 0xf8d79c, V3(0.5, 0.3, 2), 3, 0);
};
