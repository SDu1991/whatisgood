/** Двор героя: дом, грядки, забор, стол, печь, улей. Видно только то, что построено. */
import * as T from 'three';
import { PI, sg } from '../core/math';
import { matB } from '../core/solid';
import { mat } from '../core/paint';
import { sc } from '../core/render';
import { GB, V3 } from '../core/shapes';
import { S, type Crop } from '../state';
import { winM } from './buildings';
import { part } from './creatures';
import { FLW } from './kit';
import { circ, hAt, obb, YARD, type Collider } from './layout';
import { fence, house, Hs } from './villages';

export const BEDS: [number, number][] = [
  [-17, 35.4],
  [-14.6, 35.4],
  [-12.2, 35.4],
  [-17, 31.4],
  [-14.6, 31.4],
  [-12.2, 31.4],
];
export const TABLE = [-8.5, 32.2];
export const OVEN = [-7.6, 36.9];
export const HIVE = [-10, 37.3];
export const LAMP = [-10.9, 24.5];
export const BUNCH = [-16.2, 26];
export const ALTAR = [-7.6, 27.2];
export const SIGN = [-15, 23.2];
/** Где стоит гость, который пришёл сам. */
export const GATE = [-12.6, 22.6];

/* ---------- дом ---------- */
let home: T.Group | null = null;
let painted = '';
function buildHome() {
  const key = String(S.paint);
  if (home && painted === key) return;
  painted = key;
  if (home) {
    sc.remove(home);
    home.traverse((m) => m instanceof T.Mesh && m.geometry.dispose());
  }
  const [x, z, ry, o] = Hs[0];
  const b = new GB();
  const w = new GB();
  house(x, z, ry, S.paint ? { ...o, r: S.paint[0], s: S.paint[1] } : o, b, w);
  home = new T.Group();
  home.add(b.mesh(true, matB), w.mesh(false, winM));
  sc.add(home);
}

/* ---------- постройки ---------- */
const at = (b: GB, [x, z]: number[], ry = 0) => b.at(x, hAt(x, z), z, ry);
interface Item {
  mesh: T.Object3D;
  walls: Collider[];
}
const item = (f: (b: GB, lit: GB) => Collider[] | void): Item => {
  const b = new GB();
  const lit = new GB();
  const walls = f(b, lit) ?? [];
  const mesh = new T.Group();
  mesh.add(b.mesh(true, matB));
  if (lit.q.length) mesh.add(lit.mesh(false, winM));
  mesh.visible = false;
  sc.add(mesh);
  return { mesh, walls };
};
const WOOD = 0xb98a5c;
const ITEMS: Record<string, Item> = {
  fence: item((b) => {
    const [x0, z0, x1, z1] = YARD;
    const walls = fence(
      [
        [-13.7, z0],
        [x0, z0],
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [-11.5, z0],
      ],
      0xe2c49a,
      b,
    );
    for (const x of [-13.7, -11.5]) {
      at(b, [x, z0]);
      b.cyl(0.13, 0.15, 2, 0, 0.95, 0, WOOD);
      b.ball(0.19, 0, 2, 0, 0xffe2a0);
    }
    b.m = null;
    return walls;
  }),
  beds: item(() => {}),
  flowers: item((b) => {
    for (const [x, z, n] of [
      [-16.2, 26, 1],
      [-8.9, 26, 0],
    ]) {
      at(b, [x, z]);
      b.blob(1, 0, 0.02, 0, 0x9a7458, { s: V3(1.9, 0.16, 0.75), a: 0.05, d: 3 });
      for (let k = 0; k < 12; k++) {
        const a = k * 0.55;
        b.ball(0.2, Math.cos(a) * 1.75, 0.08, Math.sin(a) * 0.68, 0xcdc5b9, V3(1.1, 0.8, 1), 2);
      }
      for (let k = 0; k < 26; k++) {
        const u = -1.45 + ((k * 0.618) % 1) * 2.9;
        const v = -0.42 + ((k * 0.381) % 1) * 0.84;
        const h = 0.38 + (k % 4) * 0.09;
        b.tube(
          [
            [u, 0.05, v],
            [u + 0.02, h * 0.6, v],
            [u, h, v],
          ],
          0.016,
          0.012,
          0x8cc46a,
          { n: 5, m: 2 },
        );
        b.ball(0.09, u + 0.07, h * 0.45, v, 0x9bd078, V3(1.3, 0.5, 0.8), 1);
        b.flower(u, h, v, FLW[(k + n) % 4], 2.2);
      }
    }
    b.m = null;
  }),
  table: item((b) => {
    const [x, z] = TABLE;
    at(b, TABLE);
    b.box(1.5, 0.13, 4, 0, 1, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.06);
    for (let k = 0; k < 8; k++)
      for (const s of sg) b.cyl(0.25, 0.25, 0.05, s * 0.74, 0.95, -1.75 + k * 0.5, 0xffe3ea, 0, 0, 0, PI / 2);
    for (const s of sg) {
      b.box(1, 0.95, 0.2, 0, 0.48, s * 1.5, 0xa8784e, 0, 0, 0, 0.03, 0.08);
      b.box(0.5, 0.13, 3.8, s * 1.25, 0.5, 0, 0xc0905f, 0, 0, 0, 0.03, 0.06);
      for (const q of sg) b.cyl(0.07, 0.08, 0.46, s * 1.25, 0.24, q * 1.6, 0xa8784e);
      for (let k = 0; k < 3; k++) {
        b.cyl(0.21, 0.15, 0.05, s * 0.48, 1.09, -1.1 + k * 1.1, 0x9fc8e8, 20);
        b.cyl(0.07, 0.06, 0.15, s * 0.42, 1.14, -0.72 + k * 1.1, 0xe09a78);
      }
    }
    b.lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.19, 0.14],
        [0.1, 0.3],
        [0.13, 0.36],
      ],
      0,
      1.06,
      0.2,
      0x9fc8e8,
    );
    for (let k = 0; k < 7; k++)
      b.flower(Math.cos(k) * 0.12, 1.5 + (k % 3) * 0.06, 0.2 + Math.sin(k) * 0.12, FLW[k % 4], 2.2);
    b.m = null;
    return [obb(x, z, 1.5, 4, 0, 1)];
  }),
  oven: item((b, lit) => {
    at(b, OVEN, -PI * 0.75);
    b.box(2, 0.85, 1.8, 0, 0.42, 0, 0xcac1b4, 0, 0, 0, 0.03, 0.16);
    b.ball(0.98, 0, 0.85, 0, 0xf3e3c8, V3(1, 0.95, 0.9), 4);
    b.cyl(0.2, 0.24, 0.9, 0, 2, -0.3, 0xe8d3b6);
    b.torus(0.21, 0.06, 0, 2.44, -0.3, 0xd9a88c, PI / 2);
    b.torus(0.42, 0.11, 0, 1.06, 0.74, 0xd9a88c);
    b.ball(0.4, 0, 1.05, 0.66, 0x6a4a40, V3(1, 1, 0.4), 3);
    b.box(1.2, 0.1, 0.5, 0, 0.9, 1.05, 0xd8cfc2, 0, 0, 0, 0.02, 0.05);
    for (let k = 0; k < 3; k++) b.ball(0.17, -0.36 + k * 0.36, 1.03, 1.08, 0xf0bd72, V3(1.15, 0.72, 0.9), 3);
    lit.m = b.m;
    lit.ball(0.27, 0, 0.98, 0.76, 0xffa35e, V3(1, 0.8, 0.3), 3);
    for (let k = 0; k < 5; k++)
      b.cyl(
        0.1,
        0.1,
        0.8,
        1.35,
        0.1 + (k > 2 ? 0.18 : 0),
        -0.4 + (k % 3) * 0.22 + (k > 2 ? 0.1 : 0),
        WOOD,
        0,
        0,
        0,
        PI / 2,
      );
    b.m = lit.m = null;
    return [circ(OVEN[0], OVEN[1], 1.15)];
  }),
  lantern: item((b, lit) => {
    at(b, LAMP);
    b.cyl(0.08, 0.1, 2.9, 0, 1.4, 0, WOOD);
    b.tube(
      [
        [0, 2.75, 0],
        [0.3, 2.95, 0],
        [0.55, 2.8, 0],
      ],
      0.05,
      0.04,
      WOOD,
    );
    b.cyl(0.2, 0.12, 0.12, 0.55, 2.66, 0, 0xe0b34e);
    b.cyl(0.13, 0.17, 0.08, 0.55, 2.22, 0, 0xe0b34e);
    for (let k = 0; k < 4; k++)
      b.cyl(0.015, 0.015, 0.4, 0.55 + Math.cos(k * 1.57) * 0.15, 2.42, Math.sin(k * 1.57) * 0.15, 0xe0b34e);
    lit.m = b.m;
    lit.ball(0.15, 0.55, 2.42, 0, 0xffe2a0, V3(0.9, 1.1, 0.9), 3);
    b.m = lit.m = null;
  }),
  hive: item((b) => {
    at(b, HIVE, PI);
    b.box(0.95, 0.1, 0.95, 0, 0.5, 0, WOOD, 0, 0, 0, 0.02, 0.04);
    for (const s of sg) for (const q of sg) b.cyl(0.05, 0.06, 0.5, s * 0.36, 0.25, q * 0.36, WOOD);
    for (let k = 0; k < 6; k++)
      b.torus(0.37 - k * k * 0.0125, 0.1, 0, 0.64 + k * 0.145, 0, k % 2 ? 0xf5d888 : 0xf0cd72, PI / 2);
    b.ball(0.35, 0, 0.95, 0, 0xf0cd72, V3(1, 1.3, 1), 3);
    b.ball(0.08, 0, 0.72, 0.43, 0x7a5a44, V3(1.2, 1, 0.5), 2);
    for (let k = 0; k < 4; k++) {
      const x = Math.cos(k * 1.9) * 0.62;
      const z = Math.sin(k * 1.9) * 0.62;
      b.ball(0.045, x, 1 + k * 0.16, z, 0xffcf4a, V3(1, 0.9, 1.5), 2);
      for (const s of sg) b.ball(0.035, x + s * 0.045, 1.045 + k * 0.16, z, 0xffffff, V3(1.2, 0.4, 0.8), 1);
    }
    b.m = null;
    return [circ(HIVE[0], HIVE[1], 0.5)];
  }),
  altar: item((b) => {
    at(b, ALTAR, -PI * 0.75);
    b.blob(0.6, 0, 0.2, 0, 0xcac1b4, { s: V3(1.1, 0.6, 1), a: 0.08 });
    b.cyl(0.3, 0.36, 0.7, 0, 0.75, 0, 0xe3dacb);
    b.box(0.95, 0.1, 0.75, 0, 1.13, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.05);
    b.lathe(
      [
        [0, 0],
        [0.19, 0],
        [0.16, 0.25],
        [0.13, 0.48],
        [0, 0.56],
      ],
      0,
      1.18,
      0,
      0xffffff,
      { fold: [9, 0.06] },
    );
    b.ball(0.1, 0, 1.82, 0.02, 0xfbdcc2, 1, 3);
    b.ball(0.125, 0, 1.83, -0.03, 0xbcd8fb, V3(1, 1.05, 0.95), 3);
    b.lathe(
      [
        [0.17, 0],
        [0.15, 0.3],
        [0.1, 0.58],
      ],
      0,
      1.2,
      -0.03,
      0xbcd8fb,
      { phi: [0.9, 2 * PI - 0.9], n: 20 },
    );
    for (const s of sg) b.box(0.07, 1.1, 0.07, s * 0.42, 1.7, -0.2, WOOD);
    b.roof(1.2, 0.9, 0.42, 2.2, 0x7fa8c8, { ts: 0.3, ov: 0.1 });
    for (let k = 0; k < 9; k++) b.flower(-0.6 + k * 0.15, 0.55 + (k % 2) * 0.05, 0.42, FLW[k % 4], 1.9);
    b.m = null;
    return [circ(ALTAR[0], ALTAR[1], 0.6)];
  }),
};
// табличка у калитки стоит всегда
sc.add(
  part((b) => {
    at(b, SIGN, PI + 0.25);
    b.cyl(0.07, 0.09, 1.5, 0, 0.7, 0, WOOD);
    b.box(1.15, 0.62, 0.1, 0, 1.3, 0.06, 0xe2c49a, 0, 0, 0.03, 0.02, 0.05);
    b.prism(0.42, 0.2, 0.05, 0, 1.33, 0.13, 0x5fa3ab);
    b.box(0.3, 0.2, 0.05, 0, 1.23, 0.13, 0xfffaf0, 0, 0, 0, 0.02, 0.02);
    for (const s of sg) b.flower(s * 0.38, 1.24, 0.13, FLW[s > 0 ? 0 : 1], 2);
    b.m = null;
  }),
);

/* ---------- грядки ---------- */
const soil = (wet: boolean) => {
  const b = new GB();
  b.box(1.9, 0.26, 3.4, 0, 0.06, 0, WOOD, 0, 0, 0, 0.02, 0.1);
  for (let k = 0; k < 5; k++)
    b.blob(0.5, 0, 0.14, -1.28 + k * 0.64, wet ? 0x7a5644 : 0xa88468, {
      s: V3(1.66, 0.34, 0.62),
      a: 0.07,
      d: 3,
      sd: k,
    });
  return b.geo();
};
const SOIL = [soil(false), soil(true)];
/** Растение на грядке: 0 росток, 1 подросло, 2 созрело. */
const plant = (k: Crop, n: number) => {
  const b = new GB();
  const leaf = (x: number, y: number, z: number, r: number, c = 0x8cc46a) =>
    b.ball(r, x, y, z, c, V3(1.25, 0.55, 1), 2);
  const rows = k === 'pumpkin' ? 3 : 5;
  for (let i = 0; i < rows; i++)
    for (const s of sg) {
      const x = s * 0.42;
      const z = -1.28 + (i * 2.56) / (rows - 1);
      if (!n) {
        for (const q of sg) leaf(x + q * 0.07, 0.38, z, 0.075, 0xa6dc7e);
        continue;
      }
      const g = n === 1 ? 0.65 : 1;
      if (k === 'carrot') {
        for (let t = 0; t < 7; t++) {
          const a = t * 0.9;
          b.tube(
            [
              [x, 0.3, z],
              [x + Math.cos(a) * 0.1 * g, 0.3 + 0.28 * g, z + Math.sin(a) * 0.1 * g],
              [x + Math.cos(a) * 0.24 * g, 0.3 + 0.44 * g, z + Math.sin(a) * 0.24 * g],
            ],
            0.03,
            0.012,
            0x8fce6c,
            { n: 5, m: 3 },
          );
        }
        if (n > 1) b.ball(0.13, x, 0.33, z, 0xffa25c, V3(1, 0.9, 1), 3);
      } else if (k === 'pumpkin') {
        for (let t = 0; t < 5; t++)
          leaf(x + Math.cos(t * 1.26) * 0.32 * g, 0.34 + (t % 2) * 0.08, z + Math.sin(t * 1.26) * 0.32 * g, 0.2 * g);
        if (n > 1) {
          b.lathe(
            [
              [0, 0],
              [0.2, 0.01],
              [0.33, 0.13],
              [0.31, 0.29],
              [0.14, 0.38],
              [0, 0.35],
            ],
            x,
            0.3,
            z,
            0xffb060,
            { n: 32, fold: [8, 0.07], all: 1 },
          );
          b.tube(
            [
              [x, 0.64, z],
              [x + 0.03, 0.72, z],
              [x + 0.09, 0.77, z],
            ],
            0.035,
            0.025,
            0x8cb05c,
            { n: 6, m: 3 },
          );
        } else b.flower(x, 0.55, z, 0xffd766, 2.4);
      } else {
        for (let t = 0; t < 6; t++)
          leaf(x + Math.cos(t * 1.05) * 0.2 * g, 0.36 + (t % 3) * 0.06 * g, z + Math.sin(t * 1.05) * 0.2 * g, 0.13 * g);
        for (let t = 0; t < 4; t++) {
          const X = x + Math.cos(t * 1.6 + 0.4) * 0.25;
          const Z = z + Math.sin(t * 1.6 + 0.4) * 0.25;
          if (n > 1)
            b.lathe(
              [
                [0, 0],
                [0.05, 0.05],
                [0.075, 0.12],
                [0.05, 0.16],
                [0, 0.165],
              ],
              X,
              0.34,
              Z,
              0xff7285,
              { n: 12 },
            );
          else if (t % 2) b.flower(X, 0.48, Z, 0xfff4fb, 1.6);
        }
      }
    }
  return b.geo();
};
const CROPS: Crop[] = ['carrot', 'pumpkin', 'straw'];
const PLANTS = Object.fromEntries(CROPS.map((k) => [k, [0, 1, 2].map((n) => plant(k, n))])) as Record<
  Crop,
  T.BufferGeometry[]
>;
const beds = BEDS.map(([x, z]) => {
  const ground = new T.Mesh(SOIL[0], mat);
  const green = new T.Mesh(PLANTS.carrot[0], mat);
  for (const m of [ground, green]) {
    m.position.set(x, hAt(x, z), z);
    m.castShadow = m.receiveShadow = true;
    sc.add(m);
  }
  return { ground, green };
});

/** Сколько ночей нужно, чтобы созрело. */
export const NIGHTS: Record<Crop, number> = { carrot: 2, pumpkin: 3, straw: 2 };
export const bedOpen = (i: number) => i < 3 || !!S.house.beds;
/** Привести двор в соответствие с сохранением. */
export function syncHome() {
  buildHome();
  for (const [id, { mesh, walls }] of Object.entries(ITEMS)) {
    mesh.visible = !!S.house[id];
    for (const w of walls) w.off = !mesh.visible;
  }
  beds.forEach(({ ground, green }, i) => {
    const b = S.beds[i];
    ground.visible = bedOpen(i);
    ground.geometry = SOIL[b && b.wet > 0 ? 1 : 0];
    green.visible = !!b;
    if (b) green.geometry = PLANTS[b.k][b.n >= NIGHTS[b.k] ? 2 : b.n > 0 ? 1 : 0];
  });
}
