/** Каменный мост через реку: три арки, быки с водорезами, парапет, брусчатка и фонари. */
import { mul, PI, sg } from '../core/math';
import { C } from '../core/paint';
import { KIND, M4, normals, type Raw } from '../core/shapes';
import { B, W } from './kit';
import { BRIDGE, bridgeY, circ, hAt, obb } from './layout';

const { x: X0, half: L, w: D } = BRIDGE;
const STONE = 0xb7ab97;
const LIGHT = 0xc8bda9;
/** Внешняя грань стены. */
const Z = D + 0.42;
const SPRING = -0.75;
/** Арки: середина, половина пролёта, подъём. */
const ARCHES = [
  [X0 - 10.4, 3.7, 1.35],
  [X0, 4.7, 2.05],
  [X0 + 10.4, 3.7, 1.35],
];
const R = mul(314);
/** Низ моста в этом месте: свод или опора до дна. */
const under = (x: number) => {
  for (const [c, r, h] of ARCHES) {
    const u = (x - c) / r;
    if (Math.abs(u) < 1) return SPRING + h * Math.sqrt(1 - u * u);
  }
  return -4.2;
};
/** Поверхность по сетке точек. */
function skin(rows: number[][][]): Raw {
  const p: number[] = [];
  const ix: number[] = [];
  const w = rows[0].length;
  rows.forEach((r, j) =>
    r.forEach((q, i) => {
      p.push(...q);
      if (j && i) {
        const a = (j - 1) * w + i - 1;
        ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    }),
  );
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
}
export function bridge() {
  // места по длине: чаще у арок, на краях пролётов две точки рядом, чтобы угол был острым
  const xs: number[] = [X0 - L - 0.6];
  for (const [c, r] of ARCHES) {
    xs.push(c - r - 0.001);
    for (let k = 0; k <= 20; k++) xs.push(c - Math.cos((k / 20) * PI) * (r - 0.001));
    xs.push(c + r + 0.001);
  }
  xs.push(X0 + L + 0.6);
  const top = (x: number) => bridgeY(x) + 0.02;
  B.as(KIND.stone, () => {
    for (const s of sg) {
      const face = xs.map((x) => {
        const [a, b] = [under(x), top(x)];
        return [0, 1, 2, 3].map((k) => [x, a + ((b - a) * k) / 3, s * Z]);
      });
      B.put(skin(s > 0 ? face : face.map((r) => [...r].reverse())), null, C(STONE), -1);
    }
    for (const [c, r, h] of ARCHES) {
      // свод изнутри
      const rows = Array.from({ length: 21 }, (_, k) => {
        const a = (k / 20) * PI;
        return [-Z, -Z / 3, Z / 3, Z].map((z) => [c - Math.cos(a) * r, SPRING + Math.sin(a) * h, z]);
      });
      B.put(skin(rows), null, C(STONE).multiplyScalar(0.8), -1);
      // щёки опор под водой
      for (const s of sg)
        B.box(0.06, 3.6, Z * 2, c + s * (r + 0.02), SPRING - 1.78, 0, C(STONE).multiplyScalar(0.7), 0, 0, 0, 0, 0);
    }
  });
  // клинчатые камни по краю арок, замковый крупнее
  B.as(KIND.cut, () => {
    for (const [c, r, h] of ARCHES) {
      const n = Math.round(r * 4.2) | 1;
      for (const s of sg)
        for (let k = 0; k < n; k++) {
          const a = ((k + 0.5) / n) * PI;
          const key = k === (n - 1) / 2;
          const [x, y] = [c - Math.cos(a) * r, SPRING + Math.sin(a) * h];
          // наружу от свода
          const nx = -Math.cos(a) / r;
          const ny = Math.sin(a) / h;
          const len = key ? 0.66 : 0.46 + R() * 0.05;
          const l = Math.hypot(nx, ny);
          const wide = ((Math.hypot(Math.sin(a) * r, Math.cos(a) * h) * PI) / n) * 0.96;
          B.box(
            wide,
            len,
            0.2,
            x + (nx / l) * len * 0.5,
            y + (ny / l) * len * 0.5,
            s * (Z + (key ? 0.05 : 0.01)),
            C(LIGHT).multiplyScalar(0.86 + R() * 0.24),
            0,
            0,
            -Math.atan2(nx, ny),
            0.02,
            0.03,
          );
        }
    }
  });
  // быки: полукруглые водорезы со ступенчатой крышкой
  for (const q of sg)
    for (const s of sg) {
      const x = X0 + q * 5.72;
      B.as(KIND.stone, () => {
        B.cyl(1.02, 1.12, 4.1, x, -2.1, s * Z, C(STONE).multiplyScalar(0.95), 22, 0, 0, 0, -1, 0.02);
        B.cyl(1.16, 1.2, 0.5, x, -3.1, s * Z, C(STONE).multiplyScalar(0.8), 22, 0, 0, 0, -1, 0.04);
      });
      B.as(KIND.cut, () => {
        B.cyl(1.1, 1.14, 0.16, x, 0, s * Z, LIGHT, 24, 0, 0, 0, -1, 0.04);
        B.lathe(
          [
            [1.05, 0.07],
            [0.72, 0.42],
            [0.3, 0.72],
            [0, 0.8],
          ],
          x,
          0,
          s * Z,
          LIGHT,
          { n: 24, k: 2, j: -1 },
        );
      });
    }
  // парапет: кладка на полотне, сверху плиты
  const n = 30;
  for (const s of sg) {
    const z = s * (D + 0.2);
    B.as(KIND.stone, () => {
      const rows = (dz: number, flip: boolean) => {
        const f = Array.from({ length: n + 1 }, (_, k) => {
          const x = X0 - L - 0.3 + ((L * 2 + 0.6) * k) / n;
          return [0, 1].map((u) => [x, top(x) - 0.1 + u * 0.92, z + dz]);
        });
        return skin(flip ? f.map((r) => [...r].reverse()) : f);
      };
      B.put(rows(0.19, false), null, C(STONE), -1);
      B.put(rows(-0.19, true), null, C(STONE), -1);
    });
    B.as(KIND.cut, () => {
      const m = 27;
      for (let k = 0; k < m; k++) {
        const x = X0 - L - 0.3 + ((L * 2 + 0.6) * (k + 0.5)) / m;
        const e = 0.3;
        const a = Math.atan2(top(x + e) - top(x - e), e * 2);
        B.box(
          (L * 2 + 0.6) / m - 0.015,
          0.15,
          0.56,
          x,
          top(x) + 0.87 + R() * 0.015,
          z,
          C(LIGHT).multiplyScalar(0.84 + R() * 0.26),
          0,
          (R() - 0.5) * 0.012,
          a,
          0.02,
          0.035,
        );
      }
      // поясок по линии полотна
      for (let k = 0; k < m; k++) {
        const x = X0 - L - 0.3 + ((L * 2 + 0.6) * (k + 0.5)) / m;
        B.box(
          (L * 2 + 0.6) / m,
          0.13,
          0.14,
          x,
          top(x) - 0.14,
          s * (Z + 0.05),
          C(LIGHT).multiplyScalar(0.9),
          0,
          0,
          Math.atan2(top(x + 0.3) - top(x - 0.3), 0.6),
          0.02,
          0.03,
        );
      }
    });
    obb(X0, z, L * 2 + 0.6, 0.42, 0, 1).thin = 1;
  }
  // полотно: основа и отдельные камни
  B.as(KIND.stone, () => {
    const rows = Array.from({ length: 41 }, (_, k) => {
      const x = X0 - L - 0.8 + ((L * 2 + 1.6) * k) / 40;
      return [-Z + 0.1, 0, Z - 0.1].map((z) => [x, bridgeY(x) - 0.045, z]);
    });
    B.put(skin(rows.map((r) => [...r].reverse())), null, C(0x8a8071), -1);
  });
  B.as(KIND.cut, () => {
    const nx = Math.round((L * 2 + 1) / 0.47);
    for (let k = 0; k < nx; k++) {
      const x = X0 - L - 0.5 + ((L * 2 + 1) * (k + 0.5)) / nx;
      const a = Math.atan2(bridgeY(x + 0.3) - bridgeY(x - 0.3), 0.6);
      const m = 9;
      for (let i = 0; i < m; i++) {
        const z = (((i + (k % 2 ? 0.75 : 0.25)) / m) * 2 - 1) * (D + 0.02);
        const t = 0.62 + R() * 0.42;
        B.put(
          COBBLE,
          M4(x + (R() - 0.5) * 0.03, bridgeY(x) - 0.02 + R() * 0.018, z, 0, (R() - 0.5) * 0.12, a),
          C(k % 3 ? 0xa79c8a : 0x978d7e).multiplyScalar(t),
          -1,
          { fine: true },
        );
      }
    }
  });
  // фонари на концах: днём стекло, ночью свет
  for (const q of sg)
    for (const s of sg) {
      const x = X0 + q * (L + 0.05);
      const z = s * (D + 0.24);
      const y = top(x) - 0.25;
      B.as(KIND.cut, () => {
        B.box(0.78, 1.5, 0.78, x, y + 0.7, z, LIGHT, 0, 0, 0, 0.02, 0.04);
        B.box(0.94, 0.16, 0.94, x, y + 1.5, z, LIGHT, 0, 0, 0, 0.02, 0.05);
      });
      B.as(KIND.iron, () => {
        B.cyl(0.035, 0.05, 1.1, x, y + 2.1, z, 0x34322f, 9);
        for (const e of [0, 0.44]) B.box(0.34, 0.035, 0.34, x, y + 2.62 + e, z, 0x34322f, 0, 0, 0, 0, 0.01);
        B.lathe(
          [
            [0.25, 3.08],
            [0.12, 3.24],
            [0, 3.34],
          ],
          x,
          y,
          z,
          0x34322f,
          { n: 4, k: 1, ry: PI / 4 },
        );
        for (const a of sg)
          for (const b of sg) B.cyl(0.014, 0.014, 0.44, x + a * 0.14, y + 2.84, z + b * 0.14, 0x34322f, 6);
      });
      W.box(0.24, 0.38, 0.24, x, y + 2.84, z, 0xffe2a0, 0, 0, 0, 0, 0.01);
      circ(x, z, 0.5);
      // берег у опор
      for (let k = 0; k < 5; k++) {
        const X = x + q * (k * 0.9 - 1.5) + R();
        const H = hAt(X, z + s * (0.9 + R() * 0.8));
        B.as(KIND.stone, () =>
          B.blob(0.28 + R() * 0.3, X, H + 0.05, z + s * (0.9 + R() * 0.9), C(0x9a9284), { d: 2, a: 0.25, j: -1 }),
        );
      }
    }
}
/** Один камень мостовой: низкая подушка. */
const COBBLE: Raw = (() => {
  const p: number[] = [];
  const ix: number[] = [];
  const U = 4;
  for (let j = 0; j <= U; j++)
    for (let i = 0; i <= U; i++) {
      const [u, v] = [(i / U) * 2 - 1, (j / U) * 2 - 1];
      const e = Math.max(Math.abs(u), Math.abs(v));
      const k = 1 - 0.06 * u * u * v * v;
      p.push(u * 0.222 * k, e > 0.99 ? -0.05 : 0.035 - 0.022 * e * e * e, v * 0.285 * k);
      if (i < U && j < U) {
        const a = j * (U + 1) + i;
        ix.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2);
      }
    }
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
})();
