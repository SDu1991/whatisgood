/** Сетка человека: гладкие поверхности с весами костей, цветом и видом материала. */
import * as T from 'three';
import { clamp, lerp, PI, ss } from '../../core/math';

/** Кости по порядку. */
export const BONES = ['body', 'head', 'aL', 'aR', 'fL', 'fR', 'lL', 'lR', 'kL', 'kR'] as const;
export const [BODY, HEAD, AL, AR, FL, FR, LL, LR, KL, KR] = BONES.map((_, i) => i);
/** Вид материала: ткань, кожа человека, выделанная кожа, волосы, глаз, металл. */
export const K = {
  cloth: 0,
  skin: 1,
  leather: 2,
  hair: 3,
  eye: 4,
  metal: 5,
  gem: 6,
  flame: 7,
  fur: 8,
  wool: 9,
  scale: 10,
};
export type P3 = [number, number, number];
/** До двух пар «кость, вес». */
export type Weight = number[];
export interface SheetOptions {
  /** Столбцов и рядов. */
  n: number;
  m: number;
  /** Замкнуть по кругу. */
  wrap?: boolean;
  kind: number;
  /** Точка по долям 0..1 вдоль столбцов и рядов. */
  at: (u: number, v: number) => P3;
  color: T.Color | ((u: number, v: number, p: P3) => T.Color);
  weight: Weight | ((p: P3, v: number) => Weight);
  /** Размер в метрах для фактуры. */
  uv?: [number, number];
  uvAt?: (u: number, v: number, p: P3) => [number, number];
  /** Развернуть наружу. */
  flip?: boolean;
}
export const G2 = (x: number, y: number) => Math.exp(-(x * x + y * y));
const h2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Плавный шум −1..1. */
export const noise = (x: number, y: number) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    a = f * f * (3 - 2 * f),
    b = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b) * 2 - 1;
};
/** Гладкая кривая по строкам [t, a, b, …]: значения столбцов в точке t. */
export const curve = (rows: number[][]) => {
  const up = rows[0][0] < rows[rows.length - 1][0] ? rows : [...rows].reverse();
  return (t: number, k: number) => {
    let i = 0;
    while (i < up.length - 2 && t > up[i + 1][0]) i++;
    const [p0, p1, p2, p3] = [up[Math.max(0, i - 1)], up[i], up[i + 1], up[Math.min(up.length - 1, i + 2)]];
    const s = clamp((t - p1[0]) / (p2[0] - p1[0] || 1), 0, 1);
    const d = p2[0] - p1[0];
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1)) * d;
    const m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * d;
    const q = s * s,
      c = q * s;
    return (2 * c - 3 * q + 1) * p1[k] + (c - 2 * q + s) * m1 + (3 * q - 2 * c) * p2[k] + (c - q) * m2;
  };
};
/** Сечение: угол от переда, полуширина, глубина вперёд и назад, угловатость. */
export const ring = (a: number, w: number, f: number, b: number, e = 2.25): [number, number] => {
  const s = Math.sin(a),
    c = Math.cos(a),
    r = 1 / Math.pow(Math.pow(Math.abs(s), e) + Math.pow(Math.abs(c), e), 1 / e);
  return [s * r * w, c * r * (c > 0 ? f : b)];
};
export class Mesher {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  uv: number[] = [];
  kind: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  ix: number[] = [];
  /** q: подробность, 1 вблизи. */
  constructor(readonly q: number) {}
  get far() {
    return this.q < 0.7;
  }
  sheet(o: SheetOptions) {
    const n = Math.max(3, Math.round(o.n * this.q)),
      m = Math.max(1, Math.round(o.m * this.q)),
      base = this.p.length / 3,
      P: P3[] = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(o.at(i / n, j / m));
    const id = (i: number, j: number) => j * (n + 1) + i;
    const s = o.flip ? -1 : 1;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const q = P[id(i, j)];
        const l = o.wrap ? P[id((i + n - 1) % n, j)] : P[id(Math.max(0, i - 1), j)];
        const r = o.wrap ? P[id((i + 1) % n, j)] : P[id(Math.min(n, i + 1), j)];
        const d = P[id(i, Math.max(0, j - 1))];
        const t = P[id(i, Math.min(m, j + 1))];
        const a = [r[0] - l[0], r[1] - l[1], r[2] - l[2]];
        const b = [t[0] - d[0], t[1] - d[1], t[2] - d[2]];
        let x = a[1] * b[2] - a[2] * b[1],
          y = a[2] * b[0] - a[0] * b[2],
          z = a[0] * b[1] - a[1] * b[0];
        let L = Math.hypot(x, y, z);
        if (L < 1e-9) {
          // полюс: нормаль вдоль оси соседнего ряда
          const k = P[id(i, j ? j - 1 : 1)];
          x = (q[0] - k[0]) * s;
          y = (q[1] - k[1]) * s;
          z = (q[2] - k[2]) * s;
          L = Math.hypot(x, y, z) || 1;
        }
        this.p.push(...q);
        this.n.push((x / L) * s, (y / L) * s, (z / L) * s);
        const u = i / n,
          v = j / m;
        const c = o.color instanceof T.Color ? o.color : o.color(u, v, q);
        this.c.push(c.r, c.g, c.b);
        const e = o.uvAt ? o.uvAt(u, v, q) : [u * (o.uv?.[0] ?? 1), v * (o.uv?.[1] ?? 1)];
        this.uv.push(e[0], e[1]);
        this.kind.push(o.kind);
        const w = typeof o.weight === 'function' ? o.weight(q, v) : o.weight;
        const sum = w[1] + (w[3] ?? 0) + (w[5] ?? 0) + (w[7] ?? 0);
        for (let t = 0; t < 8; t += 2) {
          this.si.push(w[t] ?? 0);
          this.sw.push((w[t + 1] ?? 0) / sum);
        }
        if (i < n && j < m) {
          const k = base + id(i, j),
            e1 = k + 1,
            e2 = k + n + 1,
            e3 = e2 + 1;
          if (o.flip) this.ix.push(k, e2, e1, e1, e2, e3);
          else this.ix.push(k, e1, e2, e1, e3, e2);
        }
      }
  }
  /** Шарик или эллипсоид. */
  ball(r: number | P3, c: P3, color: T.Color, weight: Weight, kind: number, n = 12, f?: (p: P3) => P3) {
    const [x, y, z] = typeof r === 'number' ? [r, r, r] : r;
    this.sheet({
      n,
      m: Math.ceil(n * 0.7),
      wrap: true,
      kind,
      color,
      weight,
      uv: [x * 6, y * 3],
      at: (u, v) => {
        const a = u * 2 * PI,
          b = v * PI,
          q: P3 = [Math.sin(a) * Math.sin(b) * x, -Math.cos(b) * y, Math.cos(a) * Math.sin(b) * z];
        const e = f ? f(q) : q;
        return [c[0] + e[0], c[1] + e[1], c[2] + e[2]];
      },
    });
  }
  /** Трубка по точкам с меняющейся толщиной. */
  tube(
    pts: P3[],
    r0: number,
    r1: number,
    color: T.Color,
    weight: SheetOptions['weight'],
    kind: number,
    n = 8,
    m = 10,
    flat = 1,
  ) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const t = new T.Vector3(),
      o = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3(),
      up = new T.Vector3();
    this.sheet({
      n,
      m,
      wrap: true,
      kind,
      color,
      weight,
      uv: [r0 * 6, path.getLength()],
      at: (u, v) => {
        path.getPoint(v, o);
        path.getTangent(v, t);
        up.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0);
        a.crossVectors(up, t).normalize();
        b.crossVectors(t, a);
        const q = u * 2 * PI,
          r = lerp(r0, r1, v) * (v === 0 || v === 1 ? 0.35 : 1);
        return [
          o.x + (a.x * Math.cos(q) + b.x * Math.sin(q) * flat) * r,
          o.y + (a.y * Math.cos(q) + b.y * Math.sin(q) * flat) * r,
          o.z + (a.z * Math.cos(q) + b.z * Math.sin(q) * flat) * r,
        ];
      },
    });
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('kind', new T.Float32BufferAttribute(this.kind, 1));
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ix);
    return g;
  }
}
/** Смешать две кости по высоте: выше hi целиком верхняя, ниже lo целиком нижняя. */
export const blend = (y: number, lo: number, hi: number, upper: number, lower: number): Weight => {
  const k = ss(lo, hi, y);
  return [upper, k + 1e-4, lower, 1 - k + 1e-4];
};
