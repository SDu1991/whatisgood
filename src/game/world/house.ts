/** Дом: каменный цоколь, фахверк или кладка, глубокие окна, дощатая дверь, черепица или солома. */
import * as T from 'three';
import { clamp, lerp, mul, PI, sg, ss } from '../core/math';
import { C, earthy, type Col } from '../core/paint';
import { clay, KIND, LEAF, M4, TILE, V3, type GB } from '../core/shapes';
import { B as B0, W as W0 } from './kit';
import { hAt } from './layout';
import { pot, sheet } from './yard';

export interface House {
  w?: number;
  d?: number;
  h?: number;
  c?: number;
  r?: number;
  s?: number;
}
const hsl = { h: 0, s: 0, l: 0 };
const roofCol = (c: Col, thatch: boolean) => (thatch ? C(0x94835e).lerp(C(c), 0.12).multiplyScalar(0.85) : clay(c));
const OAK = [0x5b4331, 0x664b36, 0x4f3a2b, 0x6e533c];
const IRON = 0x3d3b3a;

/** Мелкие цветы: пять лепестков из листьев. */
export function blossoms(b: GB, R: () => number, x: number, y: number, z: number, w: number, n: number, c: Col) {
  b.as(KIND.leaf, () => {
    for (let i = 0; i < n; i++) {
      const X = x + (R() - 0.5) * w,
        Y = y + R() * 0.08,
        Z = z + (R() - 0.5) * 0.18,
        a0 = R() * 7,
        col = C(c).multiplyScalar(0.8 + R() * 0.35);
      for (let k = 0; k < 5; k++)
        b.put(LEAF, M4(X, Y, Z, 0.5, a0 + k * 1.256, 0, V3(0.04, 0.03, 0.045)), col, -1, { fine: true });
      b.ball(0.008, X, Y + 0.008, Z, 0xd9b040, 1, 1, -1, { fine: true });
    }
  });
}
/** Стена с проёмами: прямоугольные куски вокруг дыр. Идёт вдоль x, середина толщины в z. */
function wall(b: GB, w: number, y0: number, y1: number, z: number, t: number, holes: number[][], c: Col) {
  const xs = [-w / 2, w / 2],
    ys = [y0, y1];
  holes = holes.map(([a, l, e, h]) => [a, Math.max(l, y0), e, Math.min(h, y1)]);
  for (const [a, l, e, h] of holes) {
    xs.push(a, e);
    ys.push(l, h);
  }
  const X = [...new Set(xs)].sort((a, q) => a - q),
    Y = [...new Set(ys)].sort((a, q) => a - q);
  for (let j = 0; j < Y.length - 1; j++) {
    // соседние куски в ряду сливаются
    let from = -1;
    for (let i = 0; i < X.length; i++) {
      const open =
        i === X.length - 1 ||
        holes.some(
          ([a, l, e, h]) => X[i] >= a - 1e-4 && X[i + 1] <= e + 1e-4 && Y[j] >= l - 1e-4 && Y[j + 1] <= h + 1e-4,
        );
      if (!open && from < 0) from = i;
      if (open && from >= 0) {
        const x0 = X[from],
          x1 = X[i];
        b.box(x1 - x0, Y[j + 1] - Y[j], t, (x0 + x1) / 2, (Y[j] + Y[j + 1]) / 2, z, c, 0, 0, 0, 0, 0);
        from = -1;
      }
    }
  }
}
type Turn = (f: (b: GB, l: GB) => void, ry: number, x?: number, z?: number) => void;
const beam = (
  b: GB,
  R: () => number,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rz = 0,
  rx = 0,
  c?: Col,
) => b.as(KIND.wood, () => b.box(w, h, d, x, y, z, c ?? OAK[(R() * 4) | 0], rx, 0, rz, 0.08, Math.min(w, h, d) * 0.12));

/** Окно в проёме: рама, стекло в глубине, подоконник, ставни. Лицом к +z, z: плоскость стены. */
function pane(
  b: GB,
  l: GB,
  R: () => number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  o: { shut?: Col; stone?: boolean; box?: boolean; cols?: number; rows?: number } = {},
) {
  const frame = C(0xcfc4ae),
    D = z - 0.17;
  l.as(KIND.glass, () => l.box(w - 0.04, h - 0.04, 0.02, x, y, D - 0.012, 0xffcf86, 0, 0, 0, 0, 0));
  b.as(KIND.wood, () => {
    for (const s of sg) {
      b.box(0.07, h, 0.08, x + s * (w / 2 - 0.035), y, D + 0.02, frame, 0, 0, 0, 0.05, 0.01);
      b.box(w, 0.07, 0.08, x, y + s * (h / 2 - 0.035), D + 0.02, frame, 0, 0, 0, 0.05, 0.01);
    }
    b.box(0.06, h, 0.07, x, y, D + 0.025, frame, 0, 0, 0, 0.05, 0.01);
    const cols = o.cols ?? 2,
      rows = o.rows ?? 3;
    for (let k = 1; k < rows; k++)
      b.box(w - 0.08, 0.026, 0.035, x, y - h / 2 + (k * h) / rows, D + 0.012, frame, 0, 0, 0, 0.05, 0.005);
    if (cols > 2)
      for (const s of sg) b.box(0.026, h - 0.08, 0.035, x + (s * w) / 4, y, D + 0.012, frame, 0, 0, 0, 0.05, 0.005);
  });
  // перемычка и подоконник
  if (o.stone)
    b.as(KIND.stone, () => b.box(w + 0.34, 0.2, 0.2, x, y + h / 2 + 0.1, z - 0.06, 0xb5aa98, 0, 0, 0, 0.05, 0.02));
  else beam(b, R, w + 0.34, 0.17, 0.2, x, y + h / 2 + 0.085, z - 0.06);
  b.as(KIND.stone, () => b.box(w + 0.22, 0.09, 0.32, x, y - h / 2 - 0.045, z - 0.03, 0xbdb3a2, 0.06, 0, 0, 0.05, 0.02));
  if (o.shut !== undefined) {
    const sh = earthy(o.shut, 0.62, 0.66);
    for (const s of sg) {
      // ставня приоткрыта, у каждой свой угол
      const a = s * (0.1 + R() * 0.16),
        W2 = w / 2,
        hx = x + s * (w / 2 + 0.02),
        own = b.m!;
      b.m = own.clone().multiply(M4(hx, y, z + 0.045, 0, -a, 0));
      b.as(KIND.wood, () => {
        for (let k = 0; k < 4; k++)
          b.box(
            W2 / 4 - 0.006,
            h + 0.02 - R() * 0.015,
            0.03,
            (s * ((k + 0.5) * W2)) / 4,
            0,
            0,
            sh,
            0,
            0,
            0,
            0.1,
            0.004,
          );
        for (const q of sg) b.box(W2 - 0.04, 0.09, 0.025, (s * W2) / 2, q * h * 0.33, 0.026, sh, 0, 0, 0, 0.08, 0.006);
        b.box(0.08, h * 0.72, 0.022, (s * W2) / 2, 0, 0.026, sh, 0, 0, s * Math.atan2(W2 * 0.8, h * 0.64), 0.08, 0.006);
      });
      b.as(KIND.iron, () => {
        for (const q of sg) b.box(W2 * 0.55, 0.03, 0.012, s * W2 * 0.27, q * h * 0.33, 0.045, IRON, 0, 0, 0, 0, 0.003);
      });
      b.m = own;
    }
  }
  if (o.box) {
    const Y = y - h / 2 - 0.2;
    b.as(KIND.wood, () => {
      b.box(w + 0.2, 0.2, 0.025, x, Y, z + 0.3, 0x6e5238, 0, 0, 0, 0.1, 0.005);
      for (const s of sg) b.box(0.025, 0.2, 0.25, x + s * (w / 2 + 0.09), Y, z + 0.18, 0x664a32, 0, 0, 0, 0.1, 0.005);
      b.box(w + 0.18, 0.025, 0.25, x, Y - 0.08, z + 0.18, 0x5a4230, 0, 0, 0, 0.1, 0.005);
      for (const s of sg) b.box(0.05, 0.2, 0.05, x + s * w * 0.35, Y - 0.17, z + 0.1, 0x4f3a2b, 0.7, 0, 0, 0.1, 0.005);
    });
    b.box(w + 0.15, 0.03, 0.23, x, Y + 0.07, z + 0.18, 0x3a2c20, 0, 0, 0, 0.05, 0);
    for (let k = 0; k < 5; k++)
      b.leaves(R, x - w / 2 + (k + 0.5) * (w / 5), Y + 0.14, z + 0.2, 0.13, 20, 0.085, 0x4f6f2e);
    blossoms(b, R, x, Y + 0.22, z + 0.22, w * 1.05, 14, [0xc2383a, 0xe6d9d2, 0xb8507e, 0xd98a3a][(R() * 4) | 0]);
  }
}
/** Дощатая дверь в проёме: косяк, железные петли, кольцо. */
function door(b: GB, R: () => number, x: number, y: number, z: number, w: number, h: number, c: Col = 0x6b4b32) {
  const D = z - 0.16;
  b.as(KIND.wood, () => {
    const n = 5;
    for (let k = 0; k < n; k++)
      b.box(
        w / n - 0.008,
        h - 0.02,
        0.05,
        x - w / 2 + ((k + 0.5) * w) / n,
        y + h / 2,
        D + (R() - 0.5) * 0.008,
        c,
        0,
        0,
        0,
        0.14,
        0.006,
      );
  });
  b.as(KIND.iron, () => {
    for (const q of [0.24, 0.78]) {
      b.box(w * 0.82, 0.055, 0.014, x - w * 0.07, y + h * q, D + 0.034, IRON, 0, 0, 0, 0, 0.004);
      for (let k = 0; k < 4; k++) b.ball(0.014, x - w * 0.4 + k * w * 0.2, y + h * q, D + 0.044, IRON, 1, 1, 0);
    }
    b.box(0.07, 0.16, 0.012, x + w * 0.36, y + h * 0.5, D + 0.032, IRON, 0, 0, 0, 0, 0.004);
    b.torus(0.05, 0.009, x + w * 0.36, y + h * 0.47, D + 0.052, IRON, 0.15);
  });
  for (const s of sg) beam(b, R, 0.15, h + 0.06, 0.24, x + s * (w / 2 + 0.06), y + h / 2, z - 0.05);
  beam(b, R, w + 0.55, 0.2, 0.28, x, y + h + 0.1, z - 0.03);
  b.as(KIND.stone, () => b.box(w + 0.1, 0.12, 0.42, x, y - 0.04, z - 0.04, 0xa79c8b, 0, 0, 0, 0.05, 0.03));
}
const tint = { h: 0, s: 0, l: 0 };
/** Почти белая крыша в описании дома: зима, на скатах лежит снег. */
export const snowy = (c: Col) => C(c).getHSL(tint, T.SRGBColorSpace).l > 0.94;
export const SNOW = C(0xdfe6ee);
/** Скаты под толстым слоем снега, с карнизами и сосульками. */
function snowRoof(b: GB, R: () => number, L: number, D: number, H: number, y: number, ov: number) {
  const a = Math.atan2(H, D / 2),
    S = Math.hypot(H, D / 2) + ov,
    seed = R() * 50;
  for (const s of sg) {
    const at = (x: number, u: number, up: number) => [
      x,
      y + H - u * Math.sin(a) + up * Math.cos(a),
      s * (u * Math.cos(a) + up * Math.sin(a)),
    ];
    b.as(KIND.wood, () => {
      const [, Y, Z] = at(0, S / 2, 0);
      b.box(L - 0.06, 0.07, S, 0, Y, Z, 0x4a382a, s * a, 0, 0, 0.05, 0);
      const n = Math.round(L / 0.62);
      for (let k = 0; k <= n; k++) {
        const [x, y2, z2] = at(-L / 2 + 0.12 + (k * (L - 0.24)) / n, S - 0.36, -0.1);
        b.box(0.1, 0.15, 0.72, x, y2, z2, OAK[k % 4], s * a, 0, 0, 0.08, 0.01);
      }
      for (const q of sg) {
        const [x, y2, z2] = at(q * (L / 2 + 0.01), S / 2, 0.02);
        b.box(0.05, 0.24, S + 0.04, x, y2, z2, OAK[1], s * a, 0, 0, 0.08, 0.01);
      }
    });
    // край черепицы виден из-под снега
    b.as(KIND.tile, () => {
      const [, Y, Z] = at(0, S - 0.1, 0.07);
      b.box(L, 0.05, 0.4, 0, Y, Z, 0x5a4034, s * a, 0, 0, 0.02, 0);
    });
    const deep = (x: number, u: number) =>
      0.17 +
      0.06 * Math.sin(x * 1.3 + seed) * Math.sin(u * 1.1 + seed * 2) +
      0.035 * Math.sin(x * 3.7 + u * 2.3 + seed * 3);
    b.as(KIND.clean, () =>
      b.put(
        sheet(
          (p, q) => {
            const v = s > 0 ? p : 1 - p,
              x = (v - 0.5) * (L + 0.1),
              // у торцов и на карнизе слой скругляется вниз
              e = Math.min(1, Math.min(v, 1 - v) * L * 4) ** 0.5,
              lip = S + 0.07 + 0.06 * Math.sin(x * 2.1 + seed),
              t = Math.min(1, q * 1.12),
              u = t * lip,
              k = q > 0.893 ? 1 - (q - 0.893) / 0.107 : Math.min(1, ((lip - u) / 0.22) ** 0.5 * 0.5 + 0.5);
            return at(x, u - (q > 0.893 ? (1 - k) * 0.12 : 0), 0.04 + deep(x, u) * e * k + (t < 0.03 ? 0.02 : 0));
          },
          34,
          22,
        ),
        null,
        SNOW,
        -1,
      ),
    );
    b.as(KIND.glass, () => {
      for (let k = 0; k < L * 3; k++) {
        const [x, Y, Z] = at(-L / 2 + R() * L, S + 0.03, 0.05),
          l = 0.08 + R() ** 3 * 0.42;
        b.cyl(0.022, 0.002, l, x, Y - l / 2, Z, 0xc6d8e4, 7, 0, 0, 0, 0);
      }
    });
  }
}
/** Скаты: доски, черепица или солома, конёк, ветровые доски. Конёк вдоль x. */
function roofing(b: GB, R: () => number, L: number, D: number, H: number, y: number, col: Col, thatch: boolean) {
  const a = Math.atan2(H, D / 2),
    ov = 0.45,
    S = Math.hypot(H, D / 2) + ov,
    c = roofCol(col, thatch);
  if (snowy(col)) return snowRoof(b, R, L, D, H, y, ov);
  for (const s of sg) {
    const m = S / 2,
      at = (u: number, up: number): [number, number] => [
        y + H - u * Math.sin(a) + up * Math.cos(a),
        s * (u * Math.cos(a) + up * Math.sin(a)),
      ];
    // настил и стропила
    b.as(KIND.wood, () => {
      const [Y, Z] = at(m, 0);
      b.box(L - 0.06, 0.05, S, 0, Y, Z, 0x5a4230, s * a, 0, 0, 0.05, 0);
      const n = Math.round(L / 0.62);
      for (let k = 0; k <= n; k++) {
        const [y2, z2] = at(S - 0.36, -0.1);
        b.box(0.1, 0.15, 0.72, -L / 2 + 0.12 + (k * (L - 0.24)) / n, y2, z2, OAK[k % 4], s * a, 0, 0, 0.08, 0.01);
      }
      for (const q of sg) {
        const [y2, z2] = at(m, thatch ? 0.05 : 0.03);
        b.box(0.05, thatch ? 0.34 : 0.24, S + 0.04, q * (L / 2 + 0.01), y2, z2, OAK[1], s * a, 0, 0, 0.08, 0.01);
      }
    });
    if (thatch) {
      // толстая солома в три уступа
      b.as(KIND.thatch, () => {
        for (let k = 0; k < 3; k++) {
          const u1 = S * (1 - k * 0.3) + 0.1,
            [Y, Z] = at(u1 / 2, 0.14 + k * 0.05);
          b.box(L + 0.12 - k * 0.03, 0.22, u1, 0, Y, Z, c, s * a, 0, 0, 0.05, 0.09);
        }
      });
      b.as(KIND.leaf, () => {
        // растрёпанный край
        for (let k = 0; k < 90; k++) {
          const [Y, Z] = at(S + 0.06 + R() * 0.04, 0.05 + R() * 0.16);
          b.put(
            LEAF,
            M4(-L / 2 + R() * L, Y, Z, s * (a + 0.2 * (R() - 0.5)), s > 0 ? 0 : PI, 0, V3(0.03, 0.03, 0.14)),
            c.clone().multiplyScalar(0.9 + R() * 0.7),
            -1,
            { fine: true },
          );
        }
      });
      continue;
    }
    const st = 0.25,
      n = Math.round(S / st),
      w = Math.round(L / 0.29),
      sx = L / w;
    // под черепицей тёмный слой: издали крыша не просвечивает
    b.as(KIND.tile, () => {
      const [Y, Z] = at(m, 0.05);
      b.box(L, 0.05, S + 0.02, 0, Y, Z, c.clone().multiplyScalar(0.8), s * a, 0, 0, 0.02, 0);
      for (let r = 0; r < n; r++)
        for (let k = 0; k < w + (r % 2); k++) {
          const u = (r * S) / n - 0.03,
            X = clamp(-L / 2 + (k + (r % 2 ? 0 : 0.5)) * sx, -L / 2 + sx * 0.28, L / 2 - sx * 0.28),
            [Y2, Z2] = at(u, 0.09 + R() * 0.012),
            t = R();
          const q = c.clone().multiplyScalar(0.78 + t * 0.42);
          if (t > 0.93) q.lerp(C(0x4a4038), 0.45);
          b.put(
            TILE,
            M4(
              X + (R() - 0.5) * 0.012,
              Y2,
              Z2,
              a - 0.07 + (R() - 0.5) * 0.03,
              s > 0 ? 0 : PI,
              (R() - 0.5) * 0.04,
              V3(sx * (k === 0 || k === w - 1 + (r % 2) ? 0.96 : 0.97), 0.7, (S / n) * 1.55),
            ),
            q,
            -1,
            { fine: true },
          );
        }
    });
  }
  if (thatch)
    b.as(KIND.thatch, () =>
      b.cyl(0.24, 0.24, L + 0.1, 0, y + H + 0.17, 0, c.clone().multiplyScalar(0.85), 16, 0, 0, PI / 2, 0.04),
    );
  else
    b.as(KIND.tile, () => {
      const k = Math.round(L / 0.42);
      for (let i = 0; i < k; i++)
        b.cyl(
          0.13,
          0.15,
          L / k + 0.06,
          -L / 2 + ((i + 0.5) * L) / k,
          y + H + 0.07,
          0,
          c.clone().multiplyScalar(0.85 + R() * 0.3),
          12,
          0,
          (R() - 0.5) * 0.02,
          PI / 2,
          0.02,
        );
    });
  // мох
  for (let k = 0; k < (thatch ? 7 : 5); k++) {
    const u = S * (0.25 + R() * 0.7),
      X = (R() - 0.5) * L * 0.9;
    b.leaves(R, X, y + H - u * Math.sin(a) + 0.14, -u * Math.cos(a), 0.16, 22, 0.05, 0x66762f, [0, 1, 0]);
  }
}
/** Труба из кирпича. */
function chimney(b: GB, x: number, z: number, y0: number, y1: number) {
  b.as(KIND.brick, () => {
    b.box(0.72, y1 - y0, 0.72, x, (y0 + y1) / 2, z, 0xe8d6c6, 0, 0, 0, 0.02, 0);
    b.box(0.84, 0.16, 0.84, x, y1 - 0.22, z, 0xe0cdbd, 0, 0, 0, 0.02, 0);
  });
  b.as(KIND.stone, () => b.box(0.92, 0.1, 0.92, x, y1 + 0.03, z, 0x9f9585, 0, 0, 0, 0.03, 0.02));
  b.as(KIND.tile, () => {
    for (const s of sg)
      b.lathe(
        [
          [0.11, 0],
          [0.1, 0.24],
          [0.12, 0.28],
          [0.08, 0.28],
          [0.07, 0.1],
        ],
        x + s * 0.18,
        y1 + 0.07,
        z,
        0x9a5a3e,
        { n: 12, k: 1 },
      );
  });
}
/** Поленница под стеной, бочка, лавка. Лицом к +z от стены. */
function clutter(b: GB, R: () => number, kind: number, x: number, z: number) {
  if (kind === 0) {
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 8 - (r % 2); k++) {
        const q = 0.075 + R() * 0.02,
          X = x - 0.62 + (k + (r % 2) * 0.5) * 0.17,
          Y = 0.1 + r * 0.145;
        b.as(KIND.wood, () => b.cyl(q, q, 0.36 + R() * 0.05, X, Y, z + 0.22, OAK[(k + r) % 4], 7, PI / 2, 0, 0, 0.12));
        b.cyl(q * 0.86, q * 0.86, 0.43, X, Y, z + 0.22, 0xb08a5c, 7, PI / 2, 0, 0, 0.1);
      }
    for (const s of sg) beam(b, R, 0.07, 1, 0.07, x + s * 0.74, 0.45, z + 0.22);
  } else if (kind === 1) {
    const own = b.m!;
    b.m = own.clone().multiply(M4(x, 0, z + 0.34));
    barrel(b);
    b.m = own;
  } else {
    beam(b, R, 1.5, 0.06, 0.34, x, 0.46, z + 0.24, 0, 0, 0x7a5c40);
    for (const s of sg) beam(b, R, 0.08, 0.44, 0.28, x + s * 0.6, 0.22, z + 0.24);
  }
}
export function house(x: number, z: number, ry: number, o: House = {}, B = B0, W = W0) {
  const w = o.w || 7,
    d = o.d || 6,
    h = o.h || 3.1,
    y = hAt(x, z),
    R = mul(Math.abs(Math.round(x * 31 + z * 17 + w * 7)) + 5),
    paint = earthy(o.c || 0xfdf1dc, 0.5, 0.86),
    roof = o.r || 0xd9775c,
    shut = o.s || 0x5fa8a8,
    H = Math.min(3.1, d * 0.46),
    dw = 1.02,
    dh = 1.98,
    top = h + 0.42,
    D = d / 2;
  C(roof).getHSL(hsl, T.SRGBColorSpace);
  // соломенные крыши там, где цвет соломы
  const thatch = hsl.h > 0.12 && hsl.h < 0.24,
    // 0 фахверк, 1 каменный низ и штукатурка, 2 камень целиком
    type = o.c === 0xcfb08a ? 2 : (Math.round(Math.abs(x * 3 + z * 5)) + (thatch ? 1 : 0)) % 3 === 1 ? 1 : 0;
  const own = M4(x, y, z, 0, ry, 0);
  const turn: Turn = (f, a, X = 0, Z = 0) => {
    const was = B.m;
    B.m = W.m = own.clone().multiply(M4(X, 0, Z, 0, a, 0));
    f(B, W);
    B.m = W.m = was;
  };
  B.m = W.m = own;
  // цоколь
  const base = type === 2 ? 0.5 : 0.55;
  B.as(KIND.stone, () => {
    B.box(w + 0.26, base + 0.9, d + 0.26, 0, base / 2 - 0.45, 0, 0xc4b9a6, 0, 0, 0, 0.02, 0.05);
    // ступени
    B.box(1.7, 0.5, 0.95, 0, 0.17, D + 0.5, 0xb7ac9a, 0, 0, 0, 0.03, 0.05);
    B.box(2.2, 0.4, 0.6, 0, 0.0, D + 1.1, 0xaba08f, 0, 0, 0, 0.03, 0.05);
  });
  // каменный низ с проёмом под дверь
  const low = type === 1 ? 1.15 : base;
  if (type === 1)
    for (const [a, len, off] of [
      [0, w, D],
      [PI, w, D],
      [PI / 2, d, w / 2],
      [-PI / 2, d, w / 2],
    ])
      turn(
        (b) =>
          b.as(KIND.stone, () =>
            wall(b, len + 0.1, base - 0.05, low, -0.1, 0.3, a ? [] : [[-dw / 2, 0, dw / 2, 9]], C(0xc4b9a6)),
          ),
        a,
        Math.sin(a) * off,
        Math.cos(a) * off,
      );
  // тёмное нутро за стёклами
  B.box(w - 0.7, h - 0.2, d - 0.7, 0, h / 2 + 0.4, 0, 0x14100d, 0, 0, 0, 0, 0);
  const T1 = 0.3,
    kind = type === 2 ? KIND.stone : KIND.plaster,
    body = type === 2 ? C(0xc2b49c) : paint,
    X = w * 0.32,
    wy = 1.98,
    win = [0.94, 1.08];
  const hole = (cx: number, cy: number, a: number, e: number) => [cx - a / 2, cy - e / 2, cx + a / 2, cy + e / 2];
  turn(
    (b, l) => {
      b.as(kind, () =>
        wall(
          b,
          w,
          base - 0.05,
          top,
          -T1 / 2,
          T1,
          [[-dw / 2, base - 0.05, dw / 2, 0.45 + dh], hole(-X, wy, win[0], win[1]), hole(X, wy, win[0], win[1])],
          body,
        ),
      );
      door(b, R, 0, 0.45, 0, dw, dh, earthy([0x8a5c3a, 0x5a6a4a, 0x7a3a30, 0x6b4b32][(R() * 4) | 0], 0.7, 0.85));
      for (const s of sg) pane(b, l, R, s * X, wy, 0, win[0], win[1], { shut, box: true, stone: type === 2 });
    },
    0,
    0,
    D,
  );
  turn(
    (b, l) => {
      const many = w > 6.5;
      b.as(kind, () =>
        wall(
          b,
          w,
          base - 0.05,
          top,
          -T1 / 2,
          T1,
          many ? [hole(-X * 0.7, wy, 0.8, 0.95), hole(X * 0.7, wy, 0.8, 0.95)] : [hole(0, wy, 0.8, 0.95)],
          body,
        ),
      );
      for (const s of many ? [-X * 0.7, X * 0.7] : [0]) pane(b, l, R, s, wy, 0, 0.8, 0.95, { shut, stone: type === 2 });
    },
    PI,
    0,
    -D,
  );
  for (const s of sg)
    turn(
      (b, l) => {
        b.as(kind, () => wall(b, d, base - 0.05, top, -T1 / 2, T1, [hole(0, wy, 0.9, 1.05)], body));
        pane(b, l, R, 0, wy, 0, 0.9, 1.05, { shut, stone: type === 2 });
        // фронтон с чердачным окном
        b.as(kind, () => b.prism(d, H - 0.06, 0.24, 0, top - 0.02, -0.14, body, 0, 0));
        beam(b, R, 0.66, 0.07, 0.1, 0, top + H * 0.5, 0.0);
        beam(b, R, 0.66, 0.07, 0.1, 0, top + H * 0.5 - 0.62, 0.0);
        for (const q of sg) beam(b, R, 0.07, 0.6, 0.1, q * 0.3, top + H * 0.5 - 0.31, 0.0);
        b.as(KIND.wood, () => {
          for (let k = 0; k < 4; k++)
            b.box(0.125, 0.54, 0.04, -0.2 + k * 0.133, top + H * 0.5 - 0.31, 0, shutCol(shut), 0, 0, 0, 0.1, 0.004);
        });
        // балки фронтона
        beam(b, R, d + 0.1, 0.2, 0.16, 0, top, 0.0);
        for (const q of sg) {
          const a = Math.atan2(H, d / 2),
            S = Math.hypot(H, d / 2);
          beam(b, R, S, 0.17, 0.12, (q * d) / 4, top + H / 2 - 0.1, 0.0, -q * a);
          if (type !== 2) beam(b, R, 0.14, H * 0.47, 0.1, (q * d) / 4.2, top + H * 0.23, 0.0);
        }
        if (type !== 2) beam(b, R, 0.15, H * 0.48, 0.1, 0, top + H * 0.74, 0.0);
      },
      (s * PI) / 2,
      (s * w) / 2,
      0,
    );
  // фахверк: стойки, раскосы, пояса
  if (type < 2) {
    const fr = (len: number, holes: number[][], sides: number) => (b: GB) => {
      const y0 = low,
        t = 0.03;
      if (type === 1 && holes.length === 3) {
        const q = (len - dw) / 2 - 0.1;
        for (const s of sg) beam(b, R, q, 0.17, 0.16, s * (len / 2 - q / 2), y0 + 0.07, t - 0.05);
      } else beam(b, R, len + 0.04, 0.19, 0.16, 0, y0 + 0.07, t - 0.05);
      beam(b, R, len + 0.04, 0.17, 0.16, 0, top - 0.1, t - 0.05);
      if (type === 1) return;
      for (const s of sg) beam(b, R, 0.21, top - y0, 0.17, s * (len / 2 - 0.085), (top + y0) / 2, t - 0.05);
      const xs = holes.flatMap(([a, , e]) => [a - 0.08, e + 0.08]).filter((v) => Math.abs(v) < len / 2 - 0.3);
      for (const v of xs) beam(b, R, 0.15, top - y0 - 0.2, 0.15, v, (top + y0) / 2, t - 0.06);
      const edge = Math.min(...xs.map((v) => v), 0) + len / 2;
      if (edge > 0.75)
        for (const s of sg) {
          const W2 = edge - 0.24,
            H2 = top - y0 - 0.36;
          beam(
            b,
            R,
            0.13,
            Math.hypot(W2, H2) - 0.04,
            0.12,
            s * (len / 2 - 0.17 - W2 / 2),
            (top + y0) / 2,
            t - 0.065,
            -s * sides * Math.atan2(W2, H2),
          );
        }
    };
    const f = [hole(-X, wy, win[0], win[1]), [-dw / 2 - 0.06, 0, dw / 2 + 0.06, 0], hole(X, wy, win[0], win[1])];
    turn(fr(w, f, 1), 0, 0, D);
    turn(
      fr(w, w > 6.5 ? [hole(-X * 0.7, wy, 0.8, 1), hole(X * 0.7, wy, 0.8, 1)] : [hole(0, wy, 0.8, 1)], -1),
      PI,
      0,
      -D,
    );
    for (const s of sg) turn(fr(d, [hole(0, wy, 0.9, 1)], 1), (s * PI) / 2, (s * w) / 2, 0);
  }
  if (type > 0)
    // камни по углам
    B.as(KIND.stone, () => {
      for (const s of sg)
        for (const q of sg)
          for (let k = 0; k * 0.34 < top - 0.3; k++)
            B.box(
              k % 2 ? 0.34 : 0.52,
              0.31,
              k % 2 ? 0.52 : 0.34,
              s * (w / 2 - (k % 2 ? 0.14 : 0.23)),
              0.2 + k * 0.34,
              q * (D - (k % 2 ? 0.23 : 0.14)),
              [0xb9ae9b, 0xa99e8c, 0xc6bba8][(R() * 3) | 0],
              0,
              0,
              0,
              0.05,
              0.035,
            );
    });
  roofing(B, R, w + 0.9, d, H, top, roof, thatch);
  // навес над дверью
  {
    const a = 0.5,
      c = roofCol(roof, thatch);
    for (const s of sg) {
      beam(B, R, 0.1, 0.1, 0.95, s * 0.85, 2.93, D + 0.42, 0, a);
      beam(B, R, 0.09, 0.95, 0.09, s * 0.85, 2.6, D + 0.33, 0, 0.85);
    }
    B.as(KIND.wood, () => B.box(1.95, 0.04, 1.05, 0, 2.99, D + 0.44, 0x5a4230, a, 0, 0, 0.05, 0));
    if (snowy(roof)) B.as(KIND.clean, () => B.box(2.08, 0.17, 1.14, 0, 3.09, D + 0.45, SNOW, a, 0, 0, 0.02, 0.08));
    else if (thatch) B.as(KIND.thatch, () => B.box(2.05, 0.16, 1.12, 0, 3.08, D + 0.45, c, a, 0, 0, 0.05, 0.06));
    else
      B.as(KIND.tile, () => {
        for (let r = 0; r < 4; r++)
          for (let k = 0; k < 7; k++)
            B.put(
              TILE,
              M4(
                -0.86 + (k + (r % 2) * 0.3) * 0.28,
                3.27 - r * 0.125,
                D + 0.02 + r * 0.23,
                a - 0.06,
                0,
                0,
                V3(0.275, 0.7, 0.36),
              ),
              c.clone().multiplyScalar(0.8 + R() * 0.4),
              -1,
              { fine: true },
            );
      });
  }
  chimney(B, w * 0.28, -d * 0.12, top + H * 0.4, top + H + 0.75);
  // фонарь у двери
  B.as(KIND.iron, () => {
    B.tube(
      [
        [0.86, 2.38, D],
        [0.86, 2.42, D + 0.2],
        [0.86, 2.34, D + 0.24],
      ],
      0.012,
      0.012,
      IRON,
      { n: 6 },
    );
    B.cyl(0.015, 0.085, 0.07, 0.86, 2.3, D + 0.24, IRON, 8);
    B.cyl(0.07, 0.06, 0.02, 0.86, 2.06, D + 0.24, IRON, 8);
    for (let k = 0; k < 4; k++)
      B.cyl(
        0.006,
        0.006,
        0.22,
        0.86 + Math.sin(k * 1.57 + 0.78) * 0.062,
        2.17,
        D + 0.24 + Math.cos(k * 1.57 + 0.78) * 0.062,
        IRON,
        5,
      );
  });
  W.as(KIND.glass, () => W.cyl(0.05, 0.05, 0.19, 0.86, 2.17, D + 0.24, 0xffcf86, 10));
  // у стен
  const side = R() < 0.5 ? -1 : 1;
  turn((b) => clutter(b, R, 0, side * d * 0.3 * (R() < 0.5 ? 1 : -1), 0.12), (side * PI) / 2, (side * w) / 2, 0);
  turn((b) => clutter(b, R, 1, -w / 2 + 0.5, 0.1), 0, 0, D);
  if (w > 6.4) turn((b) => clutter(b, R, 2, X, 0.1), 0, 0, D);
  if (R() < 0.7) {
    // плющ ползёт по углу
    const s = -side;
    for (let k = 0; k < 16; k++) {
      const t = k / 15,
        Y = 0.3 + t * (top - 0.2) * (0.7 + 0.3 * R()),
        Q = (R() - 0.5) * lerp(1.5, 0.6, t);
      B.leaves(
        R,
        s * (w / 2 + 0.06),
        Y,
        -D * 0.62 + Q,
        0.34 * ss(1.15, 0.4, t) + 0.1,
        30,
        0.12,
        R() < 0.3 ? 0x5f7a34 : 0x3f5c26,
        [s, 0, 0],
      );
    }
  }
  B.m = W.m = null;
}
const shutCol = (c: Col) => earthy(c, 0.62, 0.66);
const loose = mul(19);
/** Окно само по себе: проём тёмный, рама, подоконник. */
export function casement(
  b: GB,
  l: GB,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  o: { shut?: Col; box?: boolean; stone?: boolean } = {},
) {
  b.as(KIND.stone, () => {
    for (const s of sg) b.box(0.16, h + 0.1, 0.3, x + s * (w / 2 + 0.08), y, z - 0.05, 0xb5aa98, 0, 0, 0, 0.05, 0.02);
  });
  pane(b, l, loose, x, y, z + 0.06, w, h, { stone: true, ...o });
}
/** Дощатая дверь с косяком и ступенью, лицом к +z. */
export function doorway(b: GB, w: number, h: number, z: number, c: Col = 0x6b4b32, y = 0.25) {
  b.as(KIND.stone, () => {
    b.box(w + 0.8, h + 0.55, 0.5, 0, y + h / 2 + 0.05, z - 0.14, 0xb9ae9c, 0, 0, 0, 0.03, 0.04);
    b.box(w + 0.5, 0.25, 0.8, 0, y - 0.13, z + 0.45, 0xaea38f, 0, 0, 0, 0.03, 0.04);
  });
  door(b, loose, 0, y, z + 0.29, w, h, earthy(c, 0.8, 0.95));
}
/** Бочка из клёпок с обручами, высота 0.82. */
export function barrel(b: GB, s = 1) {
  const pr: [number, number][] = [
    [0.24, 0],
    [0.285, 0.18],
    [0.31, 0.4],
    [0.285, 0.62],
    [0.24, 0.82],
    [0.21, 0.82],
    [0.21, 0.7],
  ];
  b.as(KIND.wood, () => {
    b.lathe(pr, 0, 0, 0, 0x7a5a3c, { n: 24, k: 2, round: 0.31, s });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * 2 * PI;
      b.tube(
        pr.slice(0, 5).map(([q, y]) => [Math.sin(a) * q * s, y * s, Math.cos(a) * q * s]),
        0.012 * s,
        0.012 * s,
        0x2e2118,
        { n: 4, m: 6 },
      );
    }
  });
  b.cyl(0.22 * s, 0.22 * s, 0.04 * s, 0, 0.74 * s, 0, 0x3c5560, 16);
  b.as(KIND.iron, () => {
    for (const [y, r] of [
      [0.14, 0.287],
      [0.3, 0.312],
      [0.52, 0.312],
      [0.68, 0.283],
    ])
      b.cyl(r * s, r * s, 0.04 * s, 0, y * s, 0, IRON, 24);
  });
}
/** Кровать изголовьем к -z: рама, тюфяк, одеяло складками. Верх одеяла на высоте 0.66. */
export function bed(b: GB, c: Col) {
  const col = earthy(c, 0.7, 0.7);
  for (const s of sg) {
    beam(b, loose, 0.06, 0.2, 2.1, s * 0.57, 0.34, 0);
    for (const q of sg) beam(b, loose, 0.09, q < 0 ? 1 : 0.62, 0.09, s * 0.57, q < 0 ? 0.5 : 0.31, q * 1.05);
  }
  for (let k = 0; k < 3; k++) beam(b, loose, 1.1, 0.17, 0.035, 0, 0.5 + k * 0.18, -1.06);
  beam(b, loose, 1.1, 0.24, 0.035, 0, 0.42, 1.06);
  b.as(KIND.cloth, () => {
    b.box(1.08, 0.2, 2.02, 0, 0.49, 0, 0xd9cfbb, 0, 0, 0, 0.02, 0.08);
    b.box(0.78, 0.17, 0.42, 0, 0.66, -0.78, 0xe9e3d6, 0.12, 0, 0, 0.01, 0.08);
    const top = (x: number, z: number) => 0.625 + Math.sin(x * 7 + z * 3) * 0.008 + Math.sin(z * 9 - x * 4) * 0.008;
    b.put(
      sheet(
        (u, v) => {
          const t = (u - 0.5) * 1.62,
            x = clamp(t, -0.56, 0.56),
            over = Math.abs(t) - Math.abs(x),
            z = -0.42 + v * 1.46;
          return [
            x + Math.sign(t) * (over * 0.12 + Math.sin(z * 14) * 0.016 * (over > 0 ? 1 : 0)),
            top(x, z) - over * 0.95,
            z,
          ];
        },
        24,
        18,
      ),
      null,
      col,
      -1,
    );
    b.box(1.14, 0.035, 0.26, 0, 0.645, -0.36, 0xe4dccb, 0, 0, 0, 0.01, 0.015);
  });
}
/** Южный дом из камня и глины: плоская крыша с парапетом, сводчатая дверь, маленькие окна. */
export function hut(b: GB, l: GB, w: number, d: number, h: number, c: Col, dc: Col, dome: number, sd: number) {
  const R = mul(Math.abs(Math.round(sd * 7)) + 3),
    own = b.m!,
    body = earthy(c, 0.55, 0.84),
    trim = body.clone().multiplyScalar(0.9),
    wy = 1.85,
    top = h + 0.45;
  const face = (a: number, len: number, off: number, holes: number[][], f?: () => void) => {
    b.m = l.m = own.clone().multiply(M4(Math.sin(a) * off, 0, Math.cos(a) * off, 0, a, 0));
    b.as(KIND.plaster, () => wall(b, len, -0.3, top, -0.16, 0.32, holes, body));
    b.as(KIND.stone, () => wall(b, len + 0.1, -0.4, 0.5, -0.13, 0.34, holes, C(0xc4b59a)));
    f?.();
    b.m = l.m = own;
  };
  const hole = (x: number, ww: number, hh: number) => [x - ww / 2, wy - hh / 2, x + ww / 2, wy + hh / 2];
  b.box(w - 0.7, h - 0.2, d - 0.7, 0, h / 2, 0, 0x14100d, 0, 0, 0, 0, 0);
  const X = w * 0.34;
  face(0, w, d / 2, [[-0.5, -0.4, 0.5, 2.05], hole(-X, 0.62, 0.8), hole(X, 0.62, 0.8)], () => {
    door(b, loose, 0, 0.1, 0, 1, 1.95, earthy(dc, 0.8, 0.8));
    for (const s of sg) pane(b, l, loose, s * X, wy, 0, 0.62, 0.8, { stone: true, shut: dc });
    // концы потолочных балок торчат из стены
    for (let k = 0; k < 7; k++)
      b.as(KIND.wood, () =>
        b.cyl(0.075, 0.085, 0.5, -w / 2 + ((k + 0.5) * w) / 7, h - 0.12, 0.1, OAK[k % 4], 9, PI / 2),
      );
    b.as(KIND.stone, () => b.box(1.6, 0.22, 0.7, 0, -0.02, 0.35, 0xbdb09a, 0, 0, 0, 0.03, 0.04));
  });
  face(PI, w, d / 2, [hole(0, 0.6, 0.7)], () => pane(b, l, loose, 0, wy, 0, 0.6, 0.7, { stone: true }));
  for (const s of sg)
    face((s * PI) / 2, d, w / 2, [hole(0, 0.6, 0.7)], () => pane(b, l, loose, 0, wy, 0, 0.6, 0.7, { stone: true }));
  // крыша и парапет
  b.as(KIND.plaster, () => {
    b.box(w - 0.3, 0.2, d - 0.3, 0, h + 0.05, 0, trim, 0, 0, 0, 0.02, 0);
    if (dome) b.ball(dome, -w * 0.12, h + 0.1, 0, body, V3(1, 0.85, 1), 5, -1);
  });
  b.as(KIND.cut, () => {
    for (const s of sg) {
      b.box(w + 0.14, 0.1, 0.44, 0, top + 0.03, s * (d / 2 - 0.16), 0xb8a88c, 0, 0, 0, 0.03, 0.03);
      b.box(0.44, 0.1, d + 0.14, s * (w / 2 - 0.16), top + 0.03, 0, 0xb8a88c, 0, 0, 0, 0.03, 0.03);
    }
  });
  // навес из жердей и полотна, кувшины, лестница
  const s = R() < 0.5 ? 1 : -1;
  for (const q of sg) beam(b, R, 0.08, 2.35, 0.08, q * 1.05, 1.15, d / 2 + 0.95);
  for (const q of sg) beam(b, R, 0.07, 0.07, 1.15, q * 1.05, 2.45, d / 2 + 0.5, 0, 0.14);
  b.as(KIND.cloth, () =>
    b.put(
      sheet(
        (u, v) => [
          (u - 0.5) * 2.3,
          2.6 - v * 0.2 - Math.sin(u * PI) * 0.1 * Math.sin(v * PI) - (v > 0.9 ? (v - 0.9) * 1.5 : 0),
          d / 2 + 0.02 + v * 1.1 + Math.sin(u * 14) * 0.012,
        ],
        16,
        12,
      ),
      null,
      earthy([0xb5533c, 0xc99a5a, 0x5a7a9a, 0x9a7a4a][(R() * 4) | 0], 0.7, 0.9),
      -1,
    ),
  );
  for (let k = 0; k < 3; k++)
    pot(b, s * (w / 2 - 0.35 - k * 0.38), 0, d / 2 + 0.28, 1 + R() * 0.7, [0xd98a60, 0xc97a55, 0xe0a070][k]);
  for (const q of sg) beam(b, R, 0.06, h + 1.1, 0.06, s * (w / 2 + 0.3), h / 2 + 0.35, -d * 0.28 + q * 0.22, s * 0.13);
  for (let k = 0; k < 8; k++) beam(b, R, 0.045, 0.045, 0.5, s * (w / 2 + 0.53 - k * 0.055), 0.3 + k * 0.42, -d * 0.28);
}
/** Колокольня сельской церкви над входом. */
export function steeple(b: GB, l: GB, c: Col, roof: Col) {
  const body = earthy(c, 0.5, 0.86),
    own = b.m!,
    Z = 3.4;
  b.as(KIND.plaster, () => b.box(3, 8.6, 3, 0, 4.3, Z, body, 0, 0, 0, 0.02, 0.03));
  b.as(KIND.stone, () => b.box(3.3, 1.6, 3.3, 0, 0, Z, 0xb9ae9c, 0, 0, 0, 0.02, 0.05));
  b.as(KIND.cut, () => {
    for (const s of sg)
      for (const q of sg)
        for (let k = 0; k < 18; k++)
          b.box(
            k % 2 ? 0.36 : 0.56,
            0.42,
            k % 2 ? 0.56 : 0.36,
            s * (1.55 - (k % 2 ? 0.18 : 0.28)),
            1 + k * 0.43,
            Z + q * (1.55 - (k % 2 ? 0.28 : 0.18)),
            C(0xb5a994).multiplyScalar(0.88 + (k % 3) * 0.08),
            0,
            0,
            0,
            0.04,
            0.03,
          );
    b.box(3.4, 0.18, 3.4, 0, 5.1, Z, 0xb5a994, 0, 0, 0, 0.03, 0.03);
    b.box(3.5, 0.2, 3.5, 0, 8.6, Z, 0xb5a994, 0, 0, 0, 0.03, 0.03);
  });
  for (const a of [0, PI / 2, -PI / 2, PI]) {
    b.m = l.m = own.clone().multiply(M4(Math.sin(a) * 1.5, 0, Z + Math.cos(a) * 1.5, 0, a, 0));
    // проём звонницы с жалюзи
    b.as(KIND.cut, () => {
      b.torus(0.55, 0.1, 0, 7.4, 0.02, 0xb5a994, 0, 0, 0, 0.02, PI);
      for (const s of sg) b.box(0.2, 1.3, 0.22, s * 0.55, 6.75, 0.02, 0xb5a994, 0, 0, 0, 0.03, 0.02);
      b.box(1.5, 0.14, 0.34, 0, 6.05, 0.05, 0xb5a994, 0, 0, 0, 0.03, 0.02);
    });
    b.box(0.95, 1.3, 0.03, 0, 6.75, 0.01, 0x17120e, 0, 0, 0, 0, 0);
    b.cyl(0.48, 0.48, 0.03, 0, 7.4, 0.01, 0x17120e, 22, PI / 2);
    for (let k = 0; k < 8; k++) beam(b, loose, k > 5 ? 0.75 : 0.92, 0.035, 0.16, 0, 6.2 + k * 0.2, 0.06, 0, 0.6);
    if (!a) {
      doorway(b, 1.35, 2.3, 0.02, 0x6b4b32, 0.2);
      casement(b, l, 0, 4.1, 0.02, 0.8, 1.1);
    }
  }
  b.m = l.m = own.clone().multiply(M4(0, 0, Z));
  // четырёхгранный шатёр из черепицы
  for (let k = 0; k < 4; k++) {
    const q: T.Matrix4 = b.m!;
    b.m = q.clone().multiply(M4(0, 8.7, 0, 0, (k * PI) / 2, 0));
    const col = snowy(roof) ? SNOW.clone().multiplyScalar(1.1) : clay(roof),
      a = Math.atan2(3.1, 1.85),
      len = Math.hypot(3.1, 1.85);
    b.as(snowy(roof) ? KIND.clean : KIND.tile, () => {
      b.put(
        {
          p: new Float32Array([-1.85, 0, 1.85, 1.85, 0, 1.85, 0, 3.1, 0]),
          n: new Float32Array([0, 0.5, 0.86, 0, 0.5, 0.86, 0, 0.5, 0.86]),
          i: [0, 1, 2],
        },
        null,
        col.clone().multiplyScalar(0.7),
        -1,
      );
      for (let r = 0; r < 15; r++) {
        const t = r / 15,
          half = 1.85 * (1 - t),
          n = Math.max(1, Math.round((half * 2) / 0.28)),
          up = (len / 15) * 1.5;
        for (let i = 0; i < n; i++)
          b.put(
            TILE,
            M4(
              -half + ((i + 0.5) * 2 * half) / n,
              3.1 * t + up * Math.sin(a) + 0.03,
              1.85 * (1 - t) - up * Math.cos(a) + 0.04,
              a - 0.06,
              0,
              0,
              V3((2 * half) / n, 0.7, up * 1.05),
            ),
            col.clone().multiplyScalar(0.75 + loose() * 0.45),
            -1,
            { fine: true },
          );
      }
    });
    b.m = q;
  }
  b.as(KIND.iron, () => b.cross(1.1, 0, 11.7, 0, 0xd0a040));
  b.m = l.m = own;
}
