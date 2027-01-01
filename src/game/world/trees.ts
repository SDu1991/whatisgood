/**
 * Модели деревьев. q=2 вблизи: корни, ветки, сучки. q=1 те же листья и ветви, но без мелочи,
 * которой уже не разглядеть. q=0 для дальнего леса в дымке.
 */
import * as T from 'three';
import { Plant, trunk } from '../core/foliage';
import { lerp, mul, PI } from '../core/math';
import { V3 } from '../core/shapes';
import { BARK, CELL } from '../core/textures';

type P3 = [number, number, number];
interface Broad {
  seed: number;
  h: number;
  r: number;
  bend: number;
  bark: number;
  cell: number;
  /** Где начинается крона, сколько веток, длина нижних. */
  from: number;
  arms: number;
  reach: number;
  /** Наклон веток вверх: внизу и наверху. */
  lift: [number, number];
  size: number;
  cards: number;
  droop?: number;
  tint?: number;
  roots?: number;
  snags?: number;
}
/** Лиственное дерево: ствол, ветви двух порядков, листва по концам. */
function broadleaf(o: Broad, q: number, extra?: (b: Plant, R: () => number, heart: number[]) => void) {
  const R = mul(o.seed),
    b = new Plant(),
    // мелочь издалека не рисуем, но случайные числа тратим те же, чтобы крона совпала лист в лист
    fine = q > 1 ? b : new Plant(),
    tr = trunk(o.h * 0.86, o.bend, o.r, o.r * 0.16, R, [4, 7, 11][q]),
    heart = [0, lerp(o.from, o.h, 0.5), 0, Math.max(o.reach, (o.h - o.from) * 0.5) * 1.05],
    leaf = new T.Color(),
    tip: [P3, T.Vector3, number][] = [];
  b.limb(tr.pts, tr.rad, {
    n: [5, 8, 14][q],
    bark: o.bark,
    flare: q ? [0.85, 5] : undefined,
    tint: o.tint ?? 1,
    ao: [1, 0.7],
  });
  fine.roots(o.r, o.roots ?? 6, R, o.bark, o.r * 2.4);
  for (let k = 0; k < o.arms; k++) {
    const t = (k + 0.35) / o.arms,
      y = lerp(o.from, o.h * 0.84, t),
      a = k * 2.4 + R() * 0.6,
      L = o.reach * lerp(1, 0.42, t * t) * (0.82 + R() * 0.34),
      up = lerp(o.lift[0], o.lift[1], t),
      s = tr.at(y),
      X = Math.cos(a),
      Z = Math.sin(a),
      sag = (o.droop ?? 0) * L,
      pt = (e: number, j = 0): P3 => [
        s[0] + X * L * e * Math.cos(up) + Z * j,
        s[1] + L * Math.sin(up) * (e - e * e * 0.22) + Math.sin(e * 5 + k) * 0.06 * L - sag * e * e,
        s[2] + Z * L * e * Math.cos(up) - X * j,
      ],
      j1 = (R() - 0.5) * 0.3 * L,
      w = o.r * lerp(0.42, 0.16, t);
    if (q)
      b.limb([pt(0), pt(0.3, j1 * 0.3), pt(0.65, j1), pt(1, j1 * 0.7)], [w, w * 0.72, w * 0.42, w * 0.12], {
        n: q > 1 ? 6 : 3,
        bark: o.bark,
        ao: [0.8, 0.6],
        tint: o.tint ?? 1,
      });
    else if (k % 2 === 0) b.limb([pt(0), pt(0.8, j1)], [w, w * 0.3], { n: 3, bark: o.bark, ao: [0.8, 0.6] });
    tip.push([pt(1, j1 * 0.7), V3(X * 0.8, 0.5, Z * 0.8), 1]);
    for (let m = 0; m < 4; m++) {
      const e = 0.36 + m * 0.17,
        side = m % 2 ? 1 : -1,
        c = pt(e, j1 * e),
        g = a + side * (0.7 + R() * 0.5),
        l = L * (0.5 - m * 0.06),
        v = up * 0.6 + 0.25 + R() * 0.3,
        end: P3 = [c[0] + Math.cos(g) * l, c[1] + Math.sin(v) * l - sag * 0.3, c[2] + Math.sin(g) * l];
      if (q > 1)
        b.limb(
          [c, [lerp(c[0], end[0], 0.5), lerp(c[1], end[1], 0.62), lerp(c[2], end[2], 0.5)], end],
          [w * 0.34, w * 0.2, w * 0.06],
          { n: 4, bark: o.bark, ao: [0.7, 0.55] },
        );
      tip.push([end, V3(Math.cos(g) * 0.8, 0.45, Math.sin(g) * 0.8), 0.9]);
      if (m < 2)
        tip.push([
          [lerp(c[0], end[0], 0.45), lerp(c[1], end[1], 0.5) + 0.1, lerp(c[2], end[2], 0.45)],
          V3(Math.cos(g) * 0.4, 0.8, Math.sin(g) * 0.4),
          0.8,
        ]);
    }
  }
  const top = tr.pts[tr.pts.length - 1];
  for (let k = 0; k < 4; k++)
    tip.push([
      [top[0] + Math.cos(k * 1.57) * 0.4, top[1] - 0.2, top[2] + Math.sin(k * 1.57) * 0.4],
      V3(Math.cos(k * 1.57) * 0.5, 1, Math.sin(k * 1.57) * 0.5),
      1,
    ]);
  const grow = q ? 1 : 1.38;
  for (let i = 0; i < o.cards; i++) {
    const [p, d, z] = tip[i % tip.length],
      s = o.size * z * (0.8 + R() * 0.45) * grow,
      e = 0.55,
      dir = V3(
        d.x + (R() - 0.5) * 1.5,
        d.y + (R() - 0.5) * 1.1 - (o.droop ?? 0) * 0.8,
        d.z + (R() - 0.5) * 1.5,
      ).normalize(),
      at = V3(p[0] + (R() - 0.5) * e, p[1] + (R() - 0.5) * e, p[2] + (R() - 0.5) * e).addScaledVector(dir, -s * 0.38),
      k = 0.86 + R() * 0.28;
    leaf.setRGB(k * (0.94 + R() * 0.14), k, k * (0.88 + R() * 0.14));
    const roll = R() * 6.3;
    if (q || i % 2 === 0)
      b.card(at, dir, s, s, o.cell, { roll, heart, tint: leaf, seg: q > 1 ? 2 : 1, droop: q ? 0.12 : 0 });
  }
  // сухие сучки под кроной
  for (let k = 0; k < (o.snags ?? 4); k++) {
    const y = lerp(1.5, o.from, R()),
      a = R() * 6.3,
      s = tr.at(y),
      l = 0.25 + R() * 0.7;
    fine.limb(
      [
        s,
        [s[0] + Math.cos(a) * l * 0.6, y + l * 0.16, s[2] + Math.sin(a) * l * 0.6],
        [s[0] + Math.cos(a + 0.3) * l, y + l * 0.1, s[2] + Math.sin(a + 0.3) * l],
      ],
      [0.05, 0.035, 0.012],
      { n: 4, bark: o.bark },
    );
  }
  extra?.(b, R, heart);
  return b.geo();
}
/** Хвойное: ярусы лап, прижатых к стволу наверху и опущенных внизу. */
function conifer(seed: number, h: number, r: number, from: number, width: number, tiers: number, q: number) {
  const R = mul(seed),
    b = new Plant(),
    fine = q > 1 ? b : new Plant(),
    tr = trunk(h * 0.97, 0.12, r, 0.03, R, [3, 5, 9][q]),
    col = new T.Color(),
    heart = [0, lerp(from, h, 0.3), 0, h * 0.5];
  b.limb(tr.pts, tr.rad, {
    n: [5, 7, 12][q],
    bark: BARK.pine,
    flare: q ? [0.7, 6] : undefined,
    ao: [0.95, 0.5],
  });
  fine.roots(r, 6, R, BARK.pine, r * 2.4);
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 0.2),
      y = lerp(from, h * 0.96, Math.pow(t, 0.92)),
      L = width * Math.pow(1 - t, 0.82) * (0.9 + R() * 0.2) + 0.28,
      n = Math.round(lerp(8, 5, t)),
      s = tr.at(y);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + k * 1.1 + R() * 0.35,
        l = L * (0.8 + R() * 0.36),
        up = lerp(-0.06, 0.75, t * t),
        k2 = 0.84 + R() * 0.32;
      col.setRGB(k2, k2 * 1.02, k2 * 0.96);
      const dir = V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
      // вдали лапы через одну, зато шире
      if (q || (i + k) % 2 === 0)
        b.card(V3(s[0], y, s[2]), dir, l * (q ? 0.92 : 1.5), l * 1.08, CELL.fir, {
          seg: [1, 2, 3][q],
          droop: lerp(0.3, 0.06, t),
          heart: [0, y - h * 0.16, 0, l * 1.12],
          tint: col,
          k: lerp(0.86, 1.1, t),
        });
      if (q && t < 0.85 && i % 2 === 0)
        // свисающие веточки под лапой
        b.card(V3(s[0] + dir.x * l * 0.2, y + 0.05, s[2] + dir.z * l * 0.2), dir, l * 0.5, l * 0.72, CELL.fir, {
          roll: PI / 2,
          droop: 0.4,
          seg: q,
          heart,
          tint: col,
          k: 0.72,
        });
    }
  }
  for (let k = 0; k < (q ? 3 : 2); k++)
    b.card(
      V3(tr.pts[tr.pts.length - 1][0], h * 0.86, tr.pts[tr.pts.length - 1][2]),
      V3(0, 1, 0),
      0.9,
      h * 0.17,
      CELL.fir,
      { roll: k * 1.05, heart },
    );
  if (q > 1)
    for (let k = 0; k < 9; k++) {
      const y = lerp(0.9, from, k / 9),
        a = k * 2.4,
        l = 0.4 + R() * 0.7,
        s = tr.at(y);
      b.limb([s, [s[0] + Math.cos(a) * l, y - 0.06 + R() * 0.1, s[2] + Math.sin(a) * l]], [0.035, 0.01], {
        n: 4,
        bark: BARK.dead,
      });
    }
  return b.geo();
}
export const TRG = {
  broad: (q: number) =>
    broadleaf(
      {
        seed: 5,
        h: 10.2,
        r: 0.46,
        bend: 0.5,
        bark: BARK.oak,
        cell: CELL.oak,
        from: 3.1,
        arms: 11,
        reach: 3.7,
        lift: [0.28, 1.05],
        size: 1.75,
        cards: 290,
      },
      q,
    ),
  /** Старый раскидистый дуб. */
  oak: (q: number) =>
    broadleaf(
      {
        seed: 21,
        h: 11.5,
        r: 0.78,
        bend: 0.8,
        bark: BARK.oak,
        cell: CELL.oak,
        from: 2.9,
        arms: 13,
        reach: 5.6,
        lift: [0.16, 0.95],
        size: 2,
        cards: 380,
        roots: 9,
        snags: 7,
      },
      q,
    ),
  lime: (q: number) =>
    broadleaf(
      {
        seed: 9,
        h: 9.4,
        r: 0.34,
        bend: 0.3,
        bark: BARK.oak,
        cell: CELL.birch,
        from: 2.6,
        arms: 11,
        reach: 2.7,
        lift: [0.42, 1.15],
        size: 1.5,
        cards: 270,
        tint: 1.15,
      },
      q,
    ),
  birch: (q: number) =>
    broadleaf(
      {
        seed: 13,
        h: 11.4,
        r: 0.24,
        bend: 0.42,
        bark: BARK.birch,
        cell: CELL.birch,
        from: 3.9,
        arms: 11,
        reach: 2.2,
        lift: [0.5, 1.1],
        size: 1.25,
        cards: 250,
        droop: 0.34,
        tint: 1.05,
        roots: 4,
        snags: 2,
      },
      q,
    ),
  /** Молодое деревце. */
  young: (q: number) =>
    broadleaf(
      {
        seed: 31,
        h: 4.2,
        r: 0.09,
        bend: 0.26,
        bark: BARK.birch,
        cell: CELL.birch,
        from: 1,
        arms: 7,
        reach: 1.05,
        lift: [0.5, 1.1],
        size: 0.85,
        cards: 90,
        roots: 2,
        snags: 0,
      },
      q,
    ),
  fir: (q: number) => conifer(7, 13.5, 0.36, 2.1, 3, 15, q),
  pine: (q: number) =>
    broadleaf(
      {
        seed: 17,
        h: 13.6,
        r: 0.34,
        bend: 0.5,
        bark: BARK.pine,
        cell: CELL.fir,
        from: 7.6,
        arms: 9,
        reach: 2.7,
        lift: [0.22, 0.9],
        size: 1.35,
        cards: 230,
        tint: 1.1,
        snags: 9,
      },
      q,
    ),
  apple: (q: number) =>
    broadleaf(
      {
        seed: 3,
        h: 4.7,
        r: 0.24,
        bend: 0.3,
        bark: BARK.oak,
        cell: CELL.bush,
        from: 1.5,
        arms: 8,
        reach: 1.9,
        lift: [0.3, 1],
        size: 1,
        cards: 170,
        roots: 4,
        snags: 1,
      },
      q,
      (b, R) => {
        for (let k = 0; k < 24; k++) {
          const a = k * 2.4,
            y = 2 + R() * 1.7,
            r = 1.95 - Math.abs(y - 2.8) * 0.5 + R() * 0.2;
          b.bead(Math.cos(a) * r, y, Math.sin(a) * r, 0.11, 0.1, k % 4 ? 0xc93a26 : 0xd98a35, [4, 6, 9][q]);
        }
      },
    ),
  /** Сухостой: серый ствол, обломанная вершина. */
  dry(q: number) {
    const R = mul(41),
      b = new Plant(),
      fine = q > 1 ? b : new Plant(),
      tr = trunk(6.2, 0.5, 0.34, 0.15, R, [3, 6, 9][q]);
    b.limb(tr.pts, tr.rad, { n: [5, 7, 12][q], bark: BARK.dead, flare: q ? [0.8, 5] : undefined, cut: !!q });
    fine.roots(0.34, 5, R, BARK.dead, 0.9);
    for (let k = 0; k < 9; k++) {
      const y = 2 + k * 0.45,
        a = k * 2.4 + R(),
        l = 1.7 - k * 0.1 + R() * 0.5,
        s = tr.at(y),
        p = (e: number, d = 0): P3 => [
          s[0] + Math.cos(a + d) * l * e,
          y + l * (0.5 * e + Math.sin(e * 4 + k) * 0.08),
          s[2] + Math.sin(a + d) * l * e,
        ];
      b.limb([p(0), p(0.5, 0.1), p(1, -0.1)], [0.09, 0.055, 0.015], { n: q > 1 ? 5 : 3, bark: BARK.dead });
      if (q)
        for (const d of [0.5, -0.45]) b.limb([p(0.55, 0.1), p(0.95, d)], [0.035, 0.008], { n: 3, bark: BARK.dead });
    }
    return b.geo();
  },
};
export type TreeKind = keyof typeof TRG;
