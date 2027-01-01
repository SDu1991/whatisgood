/** Декорации сцен. Координаты местные: ноль в середине сцены. */
import * as T from 'three';
import { lerp, mul, PI, sg, ss } from '../core/math';
import { matB } from '../core/solid';
import { C, mat, paint } from '../core/paint';
import { leafM } from '../core/foliage';
import { GB, M4, V3 } from '../core/shapes';
import { circ, hAt, obb, STAGE_X as SX } from '../world/layout';
import { earth } from '../world/ground';
import { winM } from '../world/buildings';
import { TRG, uSown } from '../world/nature';
import { fence, house } from '../world/villages';
import { FLW } from '../world/kit';

export interface Ground {
  c: number;
  /** Вторая краска для мягких пятен. */
  c2?: number;
  /** Дороги: [ширина, точки]. */
  roads?: [number, number[][]][];
  rc?: number;
  /** Высота рельефа внутри сцены. */
  h?: (x: number, z: number) => number;
  /** Своя краска в точке или ничего. */
  tint?: (x: number, z: number) => number | null;
  /** Уровень воды. */
  water?: number;
  /** Какие деревья стоят вокруг. */
  far?: Tree[];
  /** Холмы за краем: высота. */
  hills?: number;
  grass?: boolean;
}
export type Tree = 'broad' | 'lime' | 'fir' | 'apple' | 'dry' | 'palm' | 'cypress' | 'olive';

const segD = (x: number, z: number, p: number[][]) => {
  let m = 1e9;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
};
/** Расстояние до края дороги, внутри дороги меньше нуля. */
export const roadDist = (g: Ground, x: number, z: number) =>
  Math.min(99, ...(g.roads ?? []).map(([w, p]) => segD(x, z, p) - w));
/** Земля сцены: внутри по рисунку, за краем поднимаются мягкие холмы. */
export function floorOf(g: Ground, [x0, z0, x1, z1]: number[]) {
  const up = g.hills ?? 9;
  return (x: number, z: number) => {
    const out = Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));
    const wave = 0.65 + 0.35 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06);
    return (g.h?.(x, z) ?? 0) + ss(3, 46, out) * up * wave;
  };
}
const sown = earth('w.x=vSoil.x;', {}, 'varying vec2 vSoil;', 'vSoil.y');
const groundM = paint({
  roughness: 0.95,
  rim: 0,
  em: 0.25,
  key: 'sown',
  ...sown,
  patch: (s) => {
    sown.patch(s);
    s.vertexShader =
      'attribute vec2 soil;varying vec2 vSoil;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil=soil;');
  },
});
const hsl = { h: 0, s: 0, l: 0 };
/** Цвет сцены в тонах настоящей земли: трава темнее, песок глуше, снег почти белый. */
const natural = (c: T.Color) => {
  c.getHSL(hsl, T.SRGBColorSpace);
  const snow = hsl.l > 0.84 && c.b > c.r * 0.96;
  const green = !snow && hsl.h > 0.17 && hsl.h < 0.45;
  if (green) c.setHSL(Math.max(0.215, hsl.h), Math.min(0.38, hsl.s), hsl.l * 0.5, T.SRGBColorSpace);
  else if (!snow) c.setHSL(hsl.h, hsl.s * 0.6, hsl.l * 0.74, T.SRGBColorSpace);
  else c.multiplyScalar(0.86);
  return [green ? 0 : 1, snow ? 0.2 : 1];
};
export function groundMesh(g: Ground, area: number[], f: (x: number, z: number) => number) {
  const N = 190;
  const cx = (area[0] + area[2]) / 2;
  const cz = (area[1] + area[3]) / 2;
  const hx = (area[2] - area[0]) / 2 + 125;
  const hz = (area[3] - area[1]) / 2 + 125;
  const pos = new Float32Array((N + 1) ** 2 * 3);
  const col = new Float32Array((N + 1) ** 2 * 3);
  const soil = new Float32Array((N + 1) ** 2 * 2);
  const ix: number[] = [];
  // клетки мельче в середине, крупнее у горизонта
  const warp = (u: number) => u * (0.42 + 0.58 * u * u);
  const A = C(g.c);
  const A2 = C(g.c2 ?? g.c);
  const road = C(g.rc ?? 0xe8d2aa);
  const way = natural(road);
  // трава светлее на траве и суше на песке
  uSown.value.copy(A);
  if (natural(uSown.value)[0]) uSown.value.lerp(C(0x7c8a4c), A.b > A.r ? 0 : 0.5);
  const c = C(0);
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i;
      const x = cx + warp((i / N) * 2 - 1) * hx;
      const z = cz + warp((j / N) * 2 - 1) * hz;
      pos.set([x + SX, f(x, z), z], k * 3);
      c.copy(A).lerp(A2, 0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.13) * 2));
      const t = g.tint?.(x, z);
      if (t !== null && t !== undefined) c.set(t);
      const kind = natural(c);
      if (g.roads) {
        const w = 1 - ss(-0.5, 0.7, roadDist(g, x, z) + Math.sin(x * 1.3 + z) * 0.2);
        c.lerp(road, w);
        for (const q of [0, 1]) kind[q] += (way[q] - kind[q]) * w;
      }
      col.set([c.r, c.g, c.b], k * 3);
      soil.set(kind, k * 2);
      if (i < N && j < N) ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setAttribute('soil', new T.BufferAttribute(soil, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, groundM);
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

/* ---------- деревья ---------- */
const OWN: Record<'palm' | 'cypress' | 'olive', () => T.BufferGeometry> = {
  palm() {
    const b = new GB();
    b.tube(
      [
        [0, -0.2, 0],
        [0.25, 1.6, 0],
        [0.2, 3.4, 0.1],
        [0.5, 4.9, 0.1],
      ],
      0.27,
      0.16,
      0xc79a68,
    );
    for (let k = 0; k < 9; k++)
      b.torus(0.235 - k * 0.011, 0.035, 0.1 + Math.sin(k * 0.36) * 0.16, 0.35 + k * 0.5, 0.03, 0xb0845a, PI / 2);
    for (let k = 0; k < 11; k++) {
      const a = k * 0.571;
      const X = Math.cos(a);
      const Z = Math.sin(a);
      const up = k % 2 ? 0.75 : 0.25;
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.6) / 6;
        b.ball(
          1,
          0.5 + X * t * 2.3,
          5 + up * Math.sin(t * 2.6) - t * t * 1.5,
          0.1 + Z * t * 2.3,
          i % 2 ? 0x8fcb74 : 0x7fbf6a,
          V3(0.34, 0.07, 0.3 * (1.15 - t * 0.75)),
          2,
          0.03,
          { ry: -a },
        );
      }
    }
    for (let k = 0; k < 5; k++)
      b.ball(0.15, 0.5 + Math.cos(k * 1.26) * 0.24, 4.72, 0.1 + Math.sin(k * 1.26) * 0.24, 0xc98a4c, 1, 3);
    return b.geo();
  },
  cypress() {
    const b = new GB();
    b.cyl(0.14, 0.2, 1, 0, 0.3, 0, 0xa98062);
    b.lathe(
      [
        [0.1, 0.5],
        [0.62, 1],
        [0.78, 2],
        [0.66, 3.6],
        [0.36, 5.2],
        [0, 6.4],
      ],
      0,
      0,
      0,
      0x7fb488,
      { n: 28, k: 3, fold: [9, 0.09], all: 1, g: [0.5, 6, 0.85, 1.12] },
    );
    return b.geo();
  },
  olive() {
    const b = new GB();
    b.tube(
      [
        [0, -0.2, 0],
        [0.2, 0.7, 0],
        [-0.1, 1.5, 0.1],
      ],
      0.3,
      0.18,
      0xb09a80,
    );
    b.tube(
      [
        [0.05, 0.9, 0],
        [0.5, 1.5, 0.1],
        [0.8, 2.1, 0],
      ],
      0.15,
      0.09,
      0xb09a80,
    );
    for (const [x, y, z, r, c] of [
      [0, 2.5, 0, 1.05, 0xa9c79a],
      [0.95, 2.3, 0.2, 0.8, 0xb7d2a6],
      [-0.85, 2.25, -0.2, 0.8, 0x9dbd90],
      [0.1, 2.2, 0.85, 0.75, 0xb7d2a6],
      [0.1, 2.3, -0.85, 0.75, 0x9dbd90],
      [0.2, 3.1, 0.1, 0.7, 0xc2dab2],
    ])
      b.blob(r, x, y, z, c, { d: 4, a: 0.16, f: 3.2, cc: [0, 2.4, 0, 0.3], g: [1.5, 3.5, 0.84, 1.1] });
    return b.geo();
  },
};
const cache = new Map<string, T.BufferGeometry>();
const treeGeo = (k: Tree, q: number) => {
  const key = k + q;
  let g = cache.get(key);
  if (!g) {
    g = k in OWN ? OWN[k as 'palm']() : TRG[k as 'broad'](q);
    cache.set(key, g);
  }
  return g;
};

export interface Crown {
  m: T.InstancedMesh;
  i: number;
  x: number;
  z: number;
  s: number;
  ry: number;
  k: number;
}
/** Не дать деревьям заслонить героя: a камера, b герой. */
export function openView(list: Crown[], a: { x: number; z: number }, b: { x: number; z: number }, dt: number) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const c of list) {
    const t = Math.max(0, Math.min(0.9, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const want = Math.hypot(c.x - a.x - dx * t, c.z - a.z - dz * t) < 1.7 * c.s ? 0.02 : 1;
    if (Math.abs(c.k - want) < 0.005) continue;
    c.k = lerp(c.k, want, Math.min(1, dt * 9));
    c.m.setMatrixAt(c.i, M4(c.x, hAt(c.x, c.z) - 0.05, c.z, 0, c.ry, 0, c.s * c.k));
    c.m.instanceMatrix.needsUpdate = true;
  }
}

/** Набор, которым собирают одну сцену. */
export class Kit {
  b = new GB();
  /** Светящееся: окна, огонь. */
  lit = new GB();
  trees: [Tree, number, number, number, number][] = [];
  rnd = mul(7);
  at(x: number, z: number, ry = 0) {
    this.b.at(SX + x, hAt(SX + x, z), z, ry);
    this.lit.m = this.b.m;
    return this.b;
  }
  done() {
    this.b.m = this.lit.m = null;
  }
  wall(x: number, z: number, w: number, d: number, ry = 0, h = 5) {
    return obb(SX + x, z, w, d, ry, h);
  }
  round(x: number, z: number, r: number) {
    return circ(SX + x, z, r);
  }
  tree(k: Tree, x: number, z: number, s = 1) {
    this.trees.push([k, x, z, s, 1]);
    this.round(x, z, 0.45 * s);
  }
  bush(x: number, z: number, c = 0x9ccc7a, s = 1) {
    this.at(x, z);
    for (let k = 0; k < 4; k++)
      this.b.blob(0.6 * s, Math.cos(k * 1.6) * 0.45 * s, 0.35 * s, Math.sin(k * 1.6) * 0.45 * s, c, {
        d: 4,
        cc: [0, 0.3, 0, 0.3],
      });
    this.done();
    this.round(x, z, 0.8 * s);
  }
  flowers(x: number, z: number, n = 9, r = 1.1) {
    for (let k = 0; k < n; k++) {
      const a = k * 2.4;
      const q = r * Math.sqrt((k + 0.5) / n);
      this.at(x + Math.cos(a) * q, z + Math.sin(a) * q);
      this.b.tube(
        [
          [0, 0, 0],
          [0.02, 0.28, 0],
        ],
        0.014,
        0.01,
        0x8cc46a,
        { n: 5, m: 1 },
      );
      this.b.flower(0, 0.28, 0, FLW[k % 4], 1.9);
    }
    this.done();
  }
  rock(x: number, z: number, s = 1, c = 0xc9bfb2) {
    this.at(x, z, x + z);
    this.b.blob(0.9 * s, 0, 0.3 * s, 0, c, { s: V3(1.2, 0.8, 1), a: 0.15 });
    this.b.blob(0.5 * s, 0.9 * s, 0.15 * s, 0.3 * s, c, { s: V3(1.1, 0.8, 1), a: 0.15 });
    this.done();
    this.round(x, z, 0.95 * s);
  }
  house(x: number, z: number, ry: number, o: Parameters<typeof house>[3] = {}) {
    house(SX + x, z, ry, o, this.b, this.lit);
    const { w = 7, d = 6, h = 3.1 } = o;
    this.wall(x, z, w + 0.4, d + 0.4, ry, h + 3);
  }
  fence(pts: number[][], c?: number) {
    fence(
      pts.map(([x, z]) => [x + SX, z]),
      c,
      this.b,
    );
  }
  /** Южный дом с плоской крышей. */
  hut(x: number, z: number, ry: number, { w = 5.5, d = 5, h = 3.2, c = 0xfbeed6, door = 0xa8734c, dome = 0 } = {}) {
    const b = this.at(x, z, ry);
    b.box(w, h, d, 0, h / 2, 0, c, 0, 0, 0, 0.02, 0.28);
    b.box(w + 0.35, 0.34, d + 0.35, 0, h, 0, C(c).multiplyScalar(0.94), 0, 0, 0, 0.02, 0.15);
    b.box(w * 0.8, 0.08, d * 0.8, 0, h + 0.15, 0, 0xf3dfbe);
    for (let k = 0; k < 5; k++)
      b.cyl(0.08, 0.08, 0.5, -w / 2 + ((k + 0.5) * w) / 5, h - 0.45, d / 2 + 0.1, 0xb98a5c, 0, PI / 2);
    if (dome) b.ball(dome, -w * 0.12, h + 0.1, 0, c, V3(1, 0.85, 1), 5, 0);
    b.box(1.45, 1.75, 0.18, 0, 0.85, d / 2 + 0.02, 0xfffaf0, 0, 0, 0, 0.02, 0.07);
    b.cyl(0.725, 0.725, 0.18, 0, 1.72, d / 2 + 0.02, 0xfffaf0, 0, PI / 2);
    b.box(1.1, 1.65, 0.22, 0, 0.8, d / 2 + 0.05, door, 0, 0, 0, 0.03, 0.06);
    b.cyl(0.55, 0.55, 0.22, 0, 1.63, d / 2 + 0.05, door, 0, PI / 2);
    b.ball(0.06, 0.36, 0.95, d / 2 + 0.19, 0xffd25a);
    for (const s of sg) {
      b.box(0.95, 1, 0.16, s * w * 0.33, 1.75, d / 2 + 0.01, 0xfffaf0, 0, 0, 0, 0.02, 0.07);
      this.lit.box(0.66, 0.72, 0.16, s * w * 0.33, 1.75, d / 2 + 0.04, 0xffe2a0, 0, 0, 0, 0.02, 0.05);
      b.box(0.06, 0.72, 0.18, s * w * 0.33, 1.75, d / 2 + 0.05, 0xfffaf0);
    }
    this.done();
    this.wall(x, z, w + 0.2, d + 0.2, ry, h);
  }
  /** Городская стена с зубцами. */
  rampart(x0: number, z0: number, x1: number, z1: number, h = 4.6, c = 0xe3d3b8) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const a = Math.atan2(x1 - x0, z1 - z0);
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    const b = this.at(x, z, a);
    b.box(1.5, h + 1, l, 0, h / 2 - 0.5, 0, c, 0, 0, 0, 0.02, 0.18);
    const rows = Math.round(h / 0.62);
    const n = Math.round(l / 1.1);
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < n; k++) {
        if ((k * 7 + r * 3) % 5 > 2) continue;
        const q = -l / 2 + ((k + (r % 2 ? 0.5 : 0.3)) * l) / n;
        for (const s of sg)
          b.box(
            0.12,
            0.42,
            0.85,
            s * 0.74,
            0.35 + r * 0.62,
            q,
            C(c).offsetHSL(0, 0, ((k + r) % 3) * 0.02 - 0.03),
            0,
            0,
            0,
            0.03,
            0.06,
          );
      }
    const m = Math.round(l / 1.5);
    for (let k = 0; k < m; k += 1)
      b.box(1.5, 0.75, l / m / 1.7, 0, h + 0.25, -l / 2 + ((k + 0.5) * l) / m, c, 0, 0, 0, 0.03, 0.12);
    this.done();
    this.wall(x, z, 1.6, l, a, h);
  }
  tower(x: number, z: number, h = 6.5, c = 0xe3d3b8, roof = 0xd9775c) {
    const b = this.at(x, z);
    b.cyl(1.7, 1.9, h + 1, 0, h / 2 - 0.5, 0, c, 34);
    b.torus(1.75, 0.16, 0, h - 0.4, 0, C(c).offsetHSL(0, 0, 0.04), PI / 2);
    b.lathe(
      [
        [0, 0],
        [2.1, 0],
        [1.15, 1.3],
        [0.2, 2.6],
        [0, 2.7],
      ],
      0,
      h,
      0,
      roof,
      { n: 34, k: 2 },
    );
    b.ball(0.16, 0, h + 2.75, 0, 0xffd25a);
    for (let k = 0; k < 4; k++)
      this.lit.box(
        0.4,
        0.75,
        0.2,
        Math.sin(k * 1.57) * 1.72,
        h * 0.62,
        Math.cos(k * 1.57) * 1.72,
        0xffe2a0,
        0,
        k * 1.57,
        0,
        0.02,
        0.08,
      );
    this.done();
    this.round(x, z, 1.9);
  }
  /** Арка ворот: проход вдоль оси z. */
  gate(x: number, z: number, c = 0xe3d3b8) {
    const b = this.at(x, z);
    for (const s of sg) b.box(1.2, 4.4, 1.9, s * 2.3, 2.2, 0, c, 0, 0, 0, 0.02, 0.2);
    b.box(6, 1.5, 1.9, 0, 5, 0, c, 0, 0, 0, 0.02, 0.2);
    for (let k = 0; k < 9; k++) {
      const a = (k / 8) * PI;
      b.box(
        0.62,
        0.72,
        2,
        Math.cos(a) * 1.85,
        3.35 + Math.sin(a) * 1.05,
        0,
        C(c).offsetHSL(0, 0, k % 2 ? 0.04 : -0.02),
        0,
        0,
        a,
        0.02,
        0.1,
      );
    }
    for (let k = 0; k < 5; k++) b.box(0.7, 0.65, 1.9, -2.4 + k * 1.2, 6, 0, c, 0, 0, 0, 0.03, 0.12);
    this.done();
    for (const s of sg) this.wall(x + s * 2.3, z, 1.2, 1.9);
  }
  table(x: number, z: number, ry = 0, l = 4, cloth = 0xfffaf0) {
    const b = this.at(x, z, ry);
    b.box(1.5, 0.13, l, 0, 1, 0, cloth, 0, 0, 0, 0.01, 0.06);
    for (const s of sg) {
      b.box(1, 0.95, 0.2, 0, 0.48, s * l * 0.38, 0xa8784e, 0, 0, 0, 0.03, 0.08);
      b.box(0.5, 0.13, l - 0.2, s * 1.25, 0.5, 0, 0xc0905f, 0, 0, 0, 0.03, 0.06);
      for (const q of sg) b.cyl(0.07, 0.08, 0.46, s * 1.25, 0.24, q * l * 0.4, 0xa8784e);
      for (let k = 0; k < Math.round(l / 1.1); k++) {
        const q = -l / 2 + 0.65 + k * 1.1;
        b.cyl(0.21, 0.15, 0.05, s * 0.48, 1.09, q, 0x9fc8e8, 20);
        b.cyl(0.07, 0.06, 0.15, s * 0.42, 1.14, q + 0.36, 0xe09a78);
      }
    }
    for (let k = 0; k < 3; k++) b.ball(0.16, 0, 1.13, -l * 0.28 + k * l * 0.28, 0xf0bd72, V3(1, 0.7, 1.35), 3);
    this.done();
    this.wall(x, z, 1.5, l, ry, 1);
  }
  /** Прилавок с навесом, открыт в сторону +z. */
  stall(x: number, z: number, ry: number, c = 0xe8697e, goods: 'cloth' | 'wool' | 'pots' | 'fruit' | 'wine' = 'fruit') {
    const b = this.at(x, z, ry);
    b.box(3, 0.95, 1.1, 0, 0.48, 0, 0xc0905f, 0, 0, 0, 0.03, 0.1);
    b.box(3.2, 0.12, 1.3, 0, 1, 0, 0xe2c49a, 0, 0, 0, 0.03, 0.05);
    for (const s of sg) b.cyl(0.06, 0.07, 2.7, s * 1.5, 1.35, -0.5, 0xa8784e);
    for (let k = 0; k < 7; k++)
      b.box(0.48, 0.09, 2, -1.44 + k * 0.48, 2.65, 0.15, k % 2 ? 0xfffaf0 : c, 0.28, 0, 0, 0.01, 0.04);
    for (let k = 0; k < 6; k++) {
      const X = -1.1 + (k % 3) * 1.1;
      const Z = k < 3 ? -0.25 : 0.25;
      if (goods === 'cloth')
        b.cyl(
          0.15,
          0.15,
          0.95,
          X,
          1.2,
          Z,
          [0xe8697e, 0x6f9fd8, 0xffcf5c, 0x8fbf72, 0xa983b0, 0xfffaf0][k],
          20,
          0,
          0,
          PI / 2,
        );
      else if (goods === 'wool') b.blob(0.27, X, 1.25, Z, 0xfffaf2, { d: 4, a: 0.14 });
      else if (goods === 'pots')
        b.lathe(
          [
            [0, 0],
            [0.13, 0],
            [0.22, 0.18],
            [0.14, 0.36],
            [0.17, 0.42],
            [0, 0.34],
          ],
          X,
          1.06,
          Z,
          [0xe09a78, 0xd98a70, 0xeab58c][k % 3],
          { n: 20 },
        );
      else if (goods === 'wine')
        b.lathe(
          [
            [0, 0],
            [0.12, 0],
            [0.16, 0.24],
            [0.06, 0.4],
            [0.07, 0.5],
            [0, 0.5],
          ],
          X,
          1.06,
          Z,
          [0x9a6a8a, 0xb07f9c][k % 2],
          { n: 18 },
        );
      else
        for (let i = 0; i < 4; i++)
          b.ball(
            0.13,
            X + (i % 2) * 0.22 - 0.1,
            1.17 + (i === 3 ? 0.14 : 0),
            Z + (i > 1 ? 0.14 : -0.05),
            [0xf27563, 0xffb45e, 0xb6d96e][k % 3],
            1,
            3,
          );
    }
    this.done();
    this.wall(x, z, 3.2, 1.3, ry, 2.8);
  }
  well(x: number, z: number) {
    const b = this.at(x, z);
    b.cyl(1, 1.08, 0.95, 0, 0.45, 0, 0xcac1b4, 30);
    b.torus(0.98, 0.13, 0, 0.95, 0, 0xe3dacb, PI / 2);
    b.cyl(0.84, 0.84, 0.06, 0, 0.9, 0, 0x8fd4dc, 28);
    for (const s of sg) b.cyl(0.08, 0.09, 2.2, s * 0.95, 1.4, 0, 0xa8784e);
    b.cyl(0.1, 0.1, 2, 0, 2.3, 0, 0xb98a5c, 0, 0, 0, PI / 2);
    b.cyl(0.19, 0.15, 0.3, 0.1, 1.6, 0, 0xb98a5c);
    b.cyl(0.02, 0.02, 0.6, 0.1, 2, 0, 0xfff0dc);
    this.done();
    this.round(x, z, 1.1);
  }
  fire(x: number, z: number) {
    const b = this.at(x, z);
    for (let k = 0; k < 8; k++)
      b.blob(0.2, Math.cos(k * 0.785) * 0.62, 0.08, Math.sin(k * 0.785) * 0.62, 0xbdb5aa, { d: 3 });
    for (let k = 0; k < 4; k++) b.cyl(0.07, 0.08, 0.95, 0, 0.17, 0, 0xa8784e, 0, PI / 2 - 0.25, k * 0.8);
    for (const [r, y, c] of [
      [0.3, 0.32, 0xff9a5e],
      [0.22, 0.55, 0xffb45e],
      [0.13, 0.82, 0xffe08a],
    ])
      this.lit.ball(r, 0, y, 0, c, V3(1, 1.5, 1), 4, 0);
    this.done();
    this.round(x, z, 0.75);
  }
  lamp(x: number, z: number, h = 2.6) {
    this.at(x, z).cyl(0.06, 0.08, h, 0, h / 2, 0, 0x8a7a72);
    this.b.cyl(0.2, 0.1, 0.1, 0, h + 0.48, 0, 0x8a7a72);
    this.lit.ball(0.19, 0, h + 0.2, 0, 0xffe2a0, V3(1, 1.2, 1), 4, 0);
    this.done();
    this.round(x, z, 0.15);
  }
  tent(x: number, z: number, ry: number, c = 0xe8697e) {
    const b = this.at(x, z, ry);
    b.prism(4, 2.5, 4.2, 0, 0, 0, c, 0, 0.01);
    b.prism(1.5, 1.9, 0.1, 0, 0, 2.1, 0x8a5c4a);
    for (const s of sg) b.cyl(0.05, 0.06, 2.8, 0, 1.35, s * 2.15, 0xa8784e);
    b.ball(0.1, 0, 2.8, 2.15, 0xffd25a);
    this.done();
    this.wall(x, z, 3.2, 4, ry, 2);
  }
  altar(x: number, z: number, ry = 0) {
    const b = this.at(x, z, ry);
    b.box(3.6, 0.25, 2.4, 0, 0.12, 0, 0xe3dacb, 0, 0, 0, 0.02, 0.1);
    b.box(2.2, 1, 0.95, 0, 0.75, 0, 0xcac1b4, 0, 0, 0, 0.02, 0.1);
    b.box(2.4, 0.1, 1.15, 0, 1.28, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.05);
    b.cross(0.9, 0, 1.32, -0.2, 0xffd25a);
    for (const s of sg) {
      b.cyl(0.07, 0.08, 0.4, s * 0.8, 1.52, 0, 0xfffaf0);
      this.lit.ball(0.07, s * 0.8, 1.82, 0, 0xffd98a, V3(0.8, 1.6, 0.8), 3, 0);
    }
    this.done();
    this.wall(x, z, 2.6, 1.3, ry, 1);
  }
  bed(x: number, z: number, ry = 0, c = 0x9fc8e8) {
    const b = this.at(x, z, ry);
    b.box(1.2, 0.35, 2.2, 0, 0.3, 0, 0xb98a5c, 0, 0, 0, 0.03, 0.1);
    b.box(1.1, 0.16, 2.05, 0, 0.53, 0, 0xfffaf0, 0, 0, 0, 0.01, 0.07);
    b.box(1.16, 0.12, 1.45, 0, 0.6, 0.32, c, 0, 0, 0, 0.01, 0.06);
    b.box(0.8, 0.18, 0.42, 0, 0.66, -0.8, 0xffffff, 0, 0, 0, 0.01, 0.08);
    b.box(1.2, 0.9, 0.12, 0, 0.5, -1.1, 0xa8784e, 0, 0, 0, 0.03, 0.06);
    this.done();
    this.wall(x, z, 1.1, 2.1, ry, 0.6);
  }
  barrel(x: number, z: number, s = 1) {
    this.at(x, z).lathe(
      [
        [0, 0],
        [0.36, 0],
        [0.46, 0.45],
        [0.36, 0.95],
        [0, 0.95],
      ],
      0,
      0,
      0,
      0xc0905f,
      { n: 24, s },
    );
    for (const y of [0.22, 0.72]) this.b.torus(0.425 * s, 0.025 * s, 0, y * s, 0, 0x9aa2b0, PI / 2);
    this.done();
    this.round(x, z, 0.45 * s);
  }
  column(x: number, z: number, h = 4, c = 0xf3e9da) {
    const b = this.at(x, z);
    b.box(1.1, 0.3, 1.1, 0, 0.15, 0, c, 0, 0, 0, 0.02, 0.08);
    b.lathe(
      [
        [0.42, 0],
        [0.38, h * 0.4],
        [0.33, h],
      ],
      0,
      0.3,
      0,
      c,
      { n: 24, fold: [12, 0.03], all: 1 },
    );
    b.box(1, 0.3, 1, 0, h + 0.4, 0, c, 0, 0, 0, 0.02, 0.1);
    this.done();
    this.round(x, z, 0.5);
  }
  throne(x: number, z: number, ry: number) {
    const b = this.at(x, z, ry);
    b.box(4.4, 0.3, 3.4, 0, 0.15, 0, 0xd9667a, 0, 0, 0, 0.02, 0.1);
    b.box(1.5, 0.6, 1.2, 0, 0.6, -0.3, 0xb98a5c, 0, 0, 0, 0.02, 0.1);
    b.box(1.5, 2.2, 0.25, 0, 1.6, -0.95, 0xb98a5c, 0, 0, 0, 0.02, 0.12);
    b.box(1.15, 1.7, 0.1, 0, 1.6, -0.8, 0xe8697e, 0, 0, 0, 0.02, 0.05);
    for (const s of sg) {
      b.box(0.22, 0.5, 1.1, s * 0.75, 1.1, -0.3, 0xd6a040, 0, 0, 0, 0.02, 0.08);
      b.ball(0.17, s * 0.7, 2.8, -0.95, 0xffd25a);
    }
    this.done();
    this.wall(x, z, 1.5, 1.4, ry, 1);
  }
  /** Небольшая церковь с крестом, дверь в сторону +z. */
  church(x: number, z: number, ry = 0, c = 0xfff6e6, roof = 0xd9775c) {
    this.house(x, z, ry, { w: 7.5, d: 9, h: 4.4, c, r: roof });
    const b = this.at(x, z, ry);
    b.box(3, 8.6, 3, 0, 4.3, 3.4, c, 0, 0, 0, 0.02, 0.2);
    b.cyl(0.02, 2.3, 3, 0, 10, 3.4, roof, 4);
    b.cross(1.1, 0, 11.3, 3.4, 0xffd25a);
    b.box(1.5, 2.3, 0.2, 0, 1.15, 4.92, 0xa8734c, 0, 0, 0, 0.03, 0.08);
    b.cyl(0.75, 0.75, 0.2, 0, 2.3, 4.92, 0xa8734c, 0, Math.PI / 2);
    this.lit.cyl(0.55, 0.55, 0.16, 0, 5.6, 4.92, 0xffe2a0, 0, Math.PI / 2);
    this.done();
    this.wall(x, z, 7.9, 10.4, ry, 8);
  }
  /** Крест у дороги. */
  cross(x: number, z: number, h = 2.4, ry = 0) {
    const b = this.at(x, z, ry);
    b.cyl(0.5, 0.65, 0.5, 0, 0.2, 0, 0xcac1b4);
    b.cross(h, 0, 0.4, 0, 0xb98a5c);
    this.done();
    this.round(x, z, 0.6);
  }
  /** Вода: фонтан, купель, озерцо. */
  pool(x: number, z: number, r: number) {
    const b = this.at(x, z);
    b.torus(r, 0.25, 0, 0.1, 0, 0xcac1b4, PI / 2);
    b.cyl(r, r, 0.1, 0, 0.12, 0, 0x8fd4dc, 40);
    this.done();
    this.round(x, z, r);
  }
  /** Далёкий лес вокруг сцены. */
  forest(kinds: Tree[], [x0, z0, x1, z1]: number[]) {
    const w = x1 - x0;
    const d = z1 - z0;
    for (let i = 0; i < 64; i++) {
      const u = this.rnd() * 2 * (w + d + 50);
      const out = 5 + this.rnd() * 32;
      const a = w + 24;
      const c = d + 24;
      const q = u % (2 * (a + c));
      const [x, z] =
        q < a
          ? [x0 - 12 + q, z0 - out]
          : q < a + c
            ? [x1 + out, z0 - 12 + q - a]
            : q < 2 * a + c
              ? [x1 + 12 - (q - a - c), z1 + out]
              : [x0 - out, z1 + 12 - (q - 2 * a - c)];
      if (hAt(SX + x, z) > -0.3) this.trees.push([kinds[i % kinds.length], x, z, lerp(0.8, 1.35, this.rnd()), 0]);
    }
  }
  /** Кроны рядом с героем: если закрывают вид, на время сжимаются. */
  crowns: Crown[] = [];
  /** Собрать всё в одну группу. */
  group() {
    const g = new T.Group();
    if (this.b.q.length) g.add(this.b.mesh(true, matB));
    if (this.lit.q.length) g.add(this.lit.mesh(false, winM));
    const sets = new Map<string, typeof this.trees>();
    for (const t of this.trees) sets.set(t[0] + t[4], [...(sets.get(t[0] + t[4]) ?? []), t]);
    for (const list of sets.values()) {
      const [k, , , , q] = list[0];
      const m = new T.InstancedMesh(treeGeo(k, q), k in OWN ? mat : leafM, list.length);
      list.forEach(([, x, z, s], i) => m.setMatrixAt(i, M4(SX + x, hAt(SX + x, z) - 0.05, z, 0, x * 3 + z, 0, s)));
      if (q) list.forEach(([, x, z, s], i) => this.crowns.push({ m, i, x: SX + x, z, s, ry: x * 3 + z, k: 1 }));
      m.castShadow = !!q;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.userData.shared = true;
      g.add(m);
    }
    return g;
  }
}
