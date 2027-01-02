/** Скруглённые формы с сглаженными нормалями. Из них собрано всё: дома, люди, деревья, звери. */
import * as T from 'three';
import { clamp, lerp, mul, PI, RJ, sg, ss } from './math';
import { C, earthy, mat, soft, type Col } from './paint';

/** Сетка без цвета: вершины, нормали, индексы. */
export interface Raw {
  p: Float32Array;
  n: Float32Array;
  i: number[];
}
interface Part extends Raw {
  /** Мелочь: без тени и не видна издалека. */
  fine: boolean;
  c: Float32Array;
  /** Развёртка в метрах и вид материала. */
  k?: Float32Array;
}
/** g: затенение по высоте [низ, верх, тень, свет]; cc: общий центр объёма [x, y, z, сила]. */
interface Tint {
  fine?: boolean;
  g?: number[];
  cc?: number[];
  /** Круглая башня: развёртка по углу с таким радиусом. */
  round?: number;
}
interface Lathe extends Tint {
  n?: number;
  k?: number;
  fold?: number[];
  all?: boolean | number;
  sz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  j?: number;
  phi?: number[];
  s?: number;
}

/* ---------- скруглённые формы ---------- */
export const V3 = (x: number, y: number, z: number) => new T.Vector3(x, y, z),
  _o = V3(1, 1, 1);
export const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s?: number | T.Vector3) =>
  new T.Matrix4().compose(
    V3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
    s === undefined ? _o : typeof s === 'number' ? V3(s, s, s) : s,
  );
export const normals = (P: Float32Array, I: number[]) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g.attributes.normal.array as Float32Array;
};
const ICO: Raw[] = [];
function ico(d: number): Raw {
  if (ICO[d]) return ICO[d];
  const a = new T.IcosahedronGeometry(1, d).attributes.position.array,
    k = new Map<string, number>(),
    p: number[] = [],
    ix: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    const s = a[i].toFixed(4) + ',' + a[i + 1].toFixed(4) + ',' + a[i + 2].toFixed(4);
    let v = k.get(s);
    if (v === undefined) {
      k.set(s, (v = p.length / 3));
      p.push(a[i], a[i + 1], a[i + 2]);
    }
    ix.push(v);
  }
  const q = new Float32Array(p);
  return (ICO[d] = { p: q, n: q, i: ix });
}
const BX = new Map<string, Raw>();
function boxG(hx: number, hy: number, hz: number, r: number): Raw {
  const key = [hx, hy, hz, r].map((v) => v.toFixed(3)).join();
  const old = BX.get(key);
  if (old) return old;
  const h = [hx, hy, hz],
    p: number[] = [],
    n: number[] = [],
    ix: number[] = [],
    full = r > 0.095,
    V = (q: number[], e: number[]) => {
      p.push(...q);
      n.push(...e);
      return p.length / 3 - 1;
    },
    tri = (a: number, b: number, c: number) => {
      const g = (i: number, k: number) => p[i * 3 + k],
        u = [0, 1, 2].map((k) => g(b, k) - g(a, k)),
        v = [0, 1, 2].map((k) => g(c, k) - g(a, k)),
        w = [0, 1, 2].map((k) => g(a, k) + g(b, k) + g(c, k)),
        x =
          (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2];
      x > 0 ? ix.push(a, b, c) : ix.push(a, c, b);
    };
  if (full) {
    for (let a = 0; a < 3; a++)
      for (const s of sg) {
        const b = (a + 1) % 3,
          c = (a + 2) % 3,
          L = (k: number) => [-h[k], -h[k] + r, h[k] - r, h[k]],
          id: number[] = [];
        for (const u of L(b))
          for (const v of L(c)) {
            const q = [0, 0, 0];
            q[a] = s * h[a];
            q[b] = u;
            q[c] = v;
            const inn = q.map((z, k) => clamp(z, -h[k] + r, h[k] - r)),
              e = q.map((z, k) => z - inn[k]),
              l = Math.hypot(...e);
            id.push(
              V(
                inn.map((z, k) => z + (e[k] / l) * r),
                e.map((z) => z / l),
              ),
            );
          }
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const k = i * 4 + j;
            tri(id[k], id[k + 1], id[k + 4]);
            tri(id[k + 1], id[k + 5], id[k + 4]);
          }
      }
  } else {
    const id: Record<string, number> = {},
      K = (x: number, y: number, z: number, a: number) => id[[x, y, z, a].join()];
    for (const x of sg)
      for (const y of sg)
        for (const z of sg)
          for (let a = 0; a < 3; a++) {
            const q = [x, y, z].map((s, k) => s * (h[k] - (k === a ? 0 : r))),
              e = [0, 0, 0];
            e[a] = [x, y, z][a];
            id[[x, y, z, a].join()] = V(q, e);
          }
    for (let a = 0; a < 3; a++) {
      const f = (s: number, u: number, v: number, ax: number) => {
        const q: [number, number, number] = [0, 0, 0];
        q[a] = s;
        q[(a + 1) % 3] = u;
        q[(a + 2) % 3] = v;
        return K(...q, ax);
      };
      for (const s of sg) {
        tri(f(s, -1, -1, a), f(s, 1, -1, a), f(s, 1, 1, a));
        tri(f(s, -1, -1, a), f(s, 1, 1, a), f(s, -1, 1, a));
      }
      if (r > 0.003)
        for (const u of sg)
          for (const v of sg) {
            const b = (a + 1) % 3,
              c = (a + 2) % 3;
            tri(f(-1, u, v, b), f(1, u, v, b), f(1, u, v, c));
            tri(f(-1, u, v, b), f(1, u, v, c), f(-1, u, v, c));
          }
    }
    if (r > 0.003)
      for (const x of sg) for (const y of sg) for (const z of sg) tri(K(x, y, z, 0), K(x, y, z, 1), K(x, y, z, 2));
  }
  const g = { p: new Float32Array(p), n: new Float32Array(n), i: ix };
  BX.set(key, g);
  BOXES.add(ix);
  return g;
}
/** Тела из колец: [колец, вершин в кольце]. Издалека хватает половины. */
const RINGS = new WeakMap<number[], [number, number]>();
const BOXES = new WeakSet<number[]>();
const PLAIN = new WeakMap<number[], number[]>();
/** Грани той же детали для взгляда с большого расстояния. */
function plain({ i, n }: Raw) {
  if (i === TILE.i) return TILE_FAR[1];
  let out = PLAIN.get(i);
  if (out) return out;
  out = i;
  const ring = RINGS.get(i);
  if (BOXES.has(i)) {
    // у ящика остаются шесть сторон, скруглённые рёбра меньше точки экрана
    const keep: number[] = [];
    for (let t = 0; t < i.length; t += 3) {
      const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3];
      const same = (q: number) => n[a] * n[q] + n[a + 1] * n[q + 1] + n[a + 2] * n[q + 2] > 0.999;
      if (same(b) && same(c)) keep.push(i[t], i[t + 1], i[t + 2]);
    }
    if (keep.length) out = keep;
  } else if (ring && ring[1] >= 6) {
    const [M, w] = ring;
    const rows: number[] = [];
    for (let a = 0; a < M - 1; a += M > 4 ? 2 : 1) rows.push(a);
    rows.push(M - 1);
    const cols: number[] = [];
    for (let b = 0; b < w; b += 2) cols.push(b);
    out = [];
    for (let r = 0; r < rows.length - 1; r++)
      for (let c = 0; c < cols.length; c++) {
        const [A, B] = [rows[r] * w, rows[r + 1] * w];
        const [e, f] = [cols[c], cols[(c + 1) % cols.length]];
        out.push(A + e, A + f, B + e, A + f, B + f, B + e);
      }
  }
  PLAIN.set(i, out);
  return out;
}
/** Список граней для взгляда издалека: вершины те же, граней меньше. */
function far(q: Part[], pick: (o: Part) => number[]) {
  let n = 0;
  for (const o of q) n += pick(o).length;
  const I = new Uint32Array(n);
  let b = 0,
    v = 0;
  for (const o of q) {
    const ix = pick(o);
    for (let i = 0; i < ix.length; i++) I[b + i] = ix[i] + v;
    b += ix.length;
    v += o.p.length / 3;
  }
  return new T.BufferAttribute(I, 1);
}
/** Ширина детали: средняя из трёх сторон. Тонкая доска издалека тоньше точки экрана, даже если длинная. */
const broad = new WeakMap<Part, boolean>();
function big(o: Part) {
  let y = broad.get(o);
  if (y === undefined) {
    const d = [0, 1, 2].map((k) => {
      let [a, b] = [1e9, -1e9];
      for (let i = k; i < o.p.length; i += 3) {
        if (o.p[i] < a) a = o.p[i];
        if (o.p[i] > b) b = o.p[i];
      }
      return b - a;
    });
    y = d.sort((a, b) => a - b)[1] > 0.15;
    broad.set(o, y);
  }
  return y;
}
const NOTHING: number[] = [];
/** Плоская глиняная черепица с закруглённым краем. */
export const TILE: Raw = (() => {
  const p: number[] = [],
    ix: number[] = [],
    U = 4,
    W = 4;
  for (let j = 0; j <= W; j++)
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1,
        v = j / W,
        e = clamp((v - 0.72) / 0.28, 0, 1),
        w = Math.sqrt(Math.max(0, 1 - e * e * 0.72));
      p.push(u * 0.5 * w, 0.05 * (1 - u * u * 0.5), v);
      if (i < U && j < W) {
        const k = j * (U + 1) + i;
        ix.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2);
      }
    }
  // толщина переднего края
  const n0 = p.length / 3,
    top = W * (U + 1);
  for (let i = 0; i <= U; i++)
    for (const d of [0, 0.13]) p.push(p[(top + i) * 3], p[(top + i) * 3 + 1] - d, p[(top + i) * 3 + 2]);
  for (let i = 0; i < U; i++)
    ix.push(n0 + i * 2, n0 + i * 2 + 1, n0 + i * 2 + 2, n0 + i * 2 + 2, n0 + i * 2 + 1, n0 + i * 2 + 3);
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
})();
/** Черепица издалека: те же вершины через одну, дальше только плоскость и передний край. */
const TILE_FAR = [
  [
    [0, 2, 4],
    [0, 3, 4],
  ],
  [
    [0, 4],
    [0, 4],
  ],
].map(([U, V]) => {
  const ix: number[] = [];
  for (let i = 0; i < U.length - 1; i++) {
    for (let j = 0; j < V.length - 1; j++) {
      const a = V[j] * 5 + U[i],
        b = V[j] * 5 + U[i + 1],
        c = V[j + 1] * 5 + U[i],
        d = V[j + 1] * 5 + U[i + 1];
      ix.push(a, c, b, b, c, d);
    }
    const a = 25 + U[i] * 2,
      b = 25 + U[i + 1] * 2;
    ix.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return ix;
});
/** Лист: две грани. */
export const LEAF: Raw = (() => {
  const P = new Float32Array([0, 0, 0, 0.5, 0.1, 0.42, 0, 0, 1, -0.5, 0.1, 0.42]),
    i = [0, 2, 1, 0, 3, 2];
  return { p: P, n: normals(P, i), i };
})();
// черепица: выпуклая пластинка с круглым краем
export const TILE_G: Raw = (() => {
  const p: number[] = [],
    ix: number[] = [],
    U = 5,
    W = 4;
  for (let j = 0; j <= W; j++)
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1,
        v = j / W,
        e = clamp((v - 0.5) / 0.5, 0, 1),
        w = Math.sqrt(Math.max(0, 1 - e * e * 0.94));
      p.push(u * 0.52 * w, 0.13 * (1 - u * u * 0.9) * (1 - e * e * 0.55) + 0.02, v);
      if (i < U && j < W) {
        const k = j * (U + 1) + i;
        ix.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2);
      }
    }
  const P = new Float32Array(p);
  return { p: P, n: normals(P, ix), i: ix };
})();
/** Материалы построек: штукатурка, бутовый камень, кирпич, солома, железо, стекло, дерево, черепица, лист, тёсаный камень, ткань, целая штукатурка. */
export const KIND = {
  auto: 0,
  plaster: 1,
  stone: 2,
  brick: 3,
  thatch: 4,
  iron: 5,
  glass: 6,
  wood: 7,
  tile: 8,
  leaf: 9,
  cut: 10,
  cloth: 11,
  clean: 12,
};
const hs = { h: 0, s: 0, l: 0 };
const known = new Map<number, [number, T.Color]>();
/** Из какого материала вещь такого цвета. */
function guess(col: Col): [number, T.Color] {
  const c = C(col),
    id = c.getHex(),
    was = known.get(id);
  if (was) return was;
  c.getHSL(hs, T.SRGBColorSpace);
  const { h, s, l } = hs;
  let r: [number, T.Color] = [0, c];
  if (id === 0xffd25a || id === 0xd6a040 || id === 0xe0b34e || id === 0xf0b95a) r = [KIND.iron, C(0xd0a040)];
  else if (h > 0.045 && h < 0.125 && s > 0.27 && s < 0.6 && l > 0.3 && l < 0.765)
    r = [KIND.wood, earthy(c, 0.75, 0.62)];
  else if (s < 0.17 && l > 0.4 && l < 0.78 && c.b > c.r) r = [KIND.iron, earthy(c, 0.5, 0.6)];
  else if (s < 0.34 && l > 0.55 && l < 0.9 && c.r >= c.b) r = [KIND.cut, earthy(c, 0.8, 0.82)];
  known.set(id, r);
  return r;
}
/** Обожжённая глина нужного оттенка. */
export const clay = (c: Col) => earthy(c, 0.62, 0.62).lerp(C(0x7a4a35), 0.22);
const green = (col: Col) => {
  C(col).getHSL(hs, T.SRGBColorSpace);
  return hs.h > 0.19 && hs.h < 0.42 && hs.s > 0.15;
};
const sprig = mul(77);
export class GB {
  q: Part[] = [];
  m: T.Matrix4 | null = null;
  /** Настоящие материалы вместо палитры: дерево, камень, железо узнаются по цвету. */
  constructor(
    public real = false,
    /** Свои правила для этой постройки: цвет палитры, материал, настоящий цвет. */
    public rule?: Map<number, [number, T.Color]>,
  ) {}
  /** Вид материала для matB, см. KIND. 0: угадать по цвету. */
  k = 0;
  /** Построить часть в одном материале. */
  as(kind: number, f: (b: GB) => void) {
    const was = this.k;
    this.k = kind;
    f(this);
    this.k = was;
    return this;
  }
  at(x: number, y: number, z: number, ry = 0, s = 1) {
    this.m = M4(x, y, z, 0, ry, 0, s);
    return this;
  }
  // j<0: краска без смягчения (глаза, блики); o.g=[y0,y1,тень,свет] и o.cc=[x,y,z,k]: пышность кроны
  put(g: Raw, m: T.Matrix4 | null, col: Col, j = 0.05, o: Tint = {}) {
    const mm: T.Matrix4 = this.m ? (m ? this.m.clone().multiply(m) : this.m) : m || M4(0, 0, 0),
      e = mm.elements,
      k = new T.Matrix3().getNormalMatrix(mm).elements,
      P = g.p,
      N = g.n,
      l = P.length,
      p = new Float32Array(l),
      n = new Float32Array(l),
      c = new Float32Array(l),
      auto =
        !this.k && j >= 0 && (this.real || this.rule)
          ? (this.rule?.get(C(col).getHex()) ?? (this.real ? guess(col) : null))
          : null,
      kind = auto ? auto[0] : this.k,
      K = kind ? new Float32Array(l) : undefined,
      b = auto?.[0] ? auto[1] : j < 0 || kind ? C(col) : soft(col),
      f = j < 0 ? 1 : 1 + (RJ() - 0.5) * 2 * j,
      G = o.g,
      cc = o.cc,
      L = m ? m.elements : null;
    for (let i = 0; i < l; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      let a = N[i],
        q = N[i + 1],
        r = N[i + 2];
      p[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      let u = k[0] * a + k[3] * q + k[6] * r,
        v = k[1] * a + k[4] * q + k[7] * r,
        w = k[2] * a + k[5] * q + k[8] * r,
        d = Math.hypot(u, v, w) || 1;
      u /= d;
      v /= d;
      w /= d;
      let t = j < 0 ? 1 : f * (0.965 + 0.05 * v);
      if (cc) {
        const X = p[i] - cc[0],
          Y = p[i + 1] - cc[1],
          Z = p[i + 2] - cc[2],
          D = Math.hypot(X, Y, Z) || 1;
        u = lerp(u, X / D, cc[3]);
        v = lerp(v, Y / D, cc[3]);
        w = lerp(w, Z / D, cc[3]);
        d = Math.hypot(u, v, w) || 1;
        u /= d;
        v /= d;
        w /= d;
      }
      if (G) t *= lerp(G[2], G[3], ss(G[0], G[1], L ? L[1] * x + L[5] * y + L[9] * z + L[13] : y));
      n[i] = u;
      n[i + 1] = v;
      n[i + 2] = w;
      c[i] = b.r * t;
      c[i + 1] = b.g * t;
      c[i + 2] = b.b * t;
    }
    if (K) {
      // развёртка по осям самой постройки: у дерева волокно вдоль длинной стороны
      const F = L ? new T.Matrix3().getNormalMatrix(m!).elements : [1, 0, 0, 0, 1, 0, 0, 0, 1],
        Q = new Float32Array(l),
        lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9],
        shift = kind === KIND.wood ? RJ() * 9 : 0;
      for (let i = 0; i < l; i += 3)
        for (let a = 0; a < 3; a++) {
          const v = L ? L[a] * P[i] + L[4 + a] * P[i + 1] + L[8 + a] * P[i + 2] + L[12 + a] : P[i + a];
          Q[i + a] = v;
          lo[a] = Math.min(lo[a], v);
          hi[a] = Math.max(hi[a], v);
        }
      const S = [0, 1, 2].map((a) => hi[a] - lo[a]),
        long = S[1] >= S[0] && S[1] >= S[2] ? 1 : S[0] > S[2] ? 0 : 2;
      for (let i = 0; i < l; i += 3) {
        const [nx, ny, nz] = [0, 1, 2].map((a) => Math.abs(F[a] * N[i] + F[3 + a] * N[i + 1] + F[6 + a] * N[i + 2]));
        const ax = ny > nx && ny > nz ? 1 : nx > nz ? 0 : 2;
        let u = ax === 0 ? 2 : 0,
          v = ax === 1 ? 2 : 1;
        if (kind === KIND.wood) {
          v = long;
          u = long === ax ? (ax + 1) % 3 : 3 - long - ax;
        }
        K[i] = Q[i + u] + shift;
        K[i + 1] = Q[i + v];
        K[i + 2] = kind;
        if (o.round) K[i] = Math.atan2(P[i], P[i + 2]) * o.round;
      }
    }
    this.q.push({ p, n, c, i: g.i, fine: !!o.fine || g === TILE_G, k: K });
    return this;
  }
  box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    col: Col,
    rx = 0,
    ry = 0,
    rz = 0,
    j?: number,
    r?: number,
  ) {
    r = r ?? Math.min(0.3 * Math.min(w, h, d), 0.14);
    return this.put(boxG(w / 2, h / 2, d / 2, r), M4(x, y, z, rx, ry, rz), col, j);
  }
  // тело вращения по профилю [[радиус, высота], …] снизу вверх; fold: складки ткани
  lathe(
    pts: number[][],
    x: number,
    y: number,
    z: number,
    col: Col,
    { n = 24, k = 3, fold, all, sz = 1, rx = 0, ry = 0, rz = 0, j, phi, g, cc, fine, round, s = 1 }: Lathe = {},
  ) {
    let q = pts;
    if (k > 1) {
      const c = new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))),
        m = (pts.length - 1) * k;
      q = [];
      for (let i = 0; i <= m; i++) {
        const t = c.getPoint(i / m);
        q.push([Math.max(0, t.x), t.y]);
      }
      q[0] = pts[0];
      q[m] = pts[pts.length - 1];
    }
    const w = phi ? n + 1 : n,
      M = q.length,
      P = new Float32Array(M * w * 3),
      I: number[] = [],
      y0 = pts[0][1],
      y1 = q[M - 1][1];
    for (let a = 0; a < M; a++)
      for (let b = 0; b < w; b++) {
        const f = phi ? phi[0] + ((phi[1] - phi[0]) * b) / n : (b / n) * 2 * PI,
          r =
            q[a][0] *
            (fold ? 1 + fold[1] * Math.cos(f * fold[0]) * (all ? 1 : 1 - ss(y0, lerp(y0, y1, 0.75), q[a][1])) : 1),
          e = (a * w + b) * 3;
        P[e] = Math.sin(f) * r;
        P[e + 1] = q[a][1];
        P[e + 2] = Math.cos(f) * r * sz;
        if (a < M - 1 && (!phi || b < n)) {
          const A = a * w + b,
            B = a * w + ((b + 1) % w);
          I.push(A, B, A + w, B, B + w, A + w);
        }
      }
    if (!phi) RINGS.set(I, [M, w]);
    const N = normals(P, I);
    for (let a = 0; a < M; a++)
      if (q[a][0] < 1e-4)
        for (let b = 0; b < w; b++) {
          const e = (a * w + b) * 3;
          N[e] = N[e + 2] = 0;
          N[e + 1] = a < M / 2 ? -1 : 1;
        }
    return this.put({ p: P, n: N, i: I }, M4(x, y, z, rx, ry, rz, s), col, j, { g, cc, fine, round });
  }
  cyl(
    a: number,
    b: number,
    h: number,
    x: number,
    y: number,
    z: number,
    col: Col,
    n = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    j?: number,
    e?: number,
  ) {
    const R = Math.max(a, b),
      H = h / 2;
    e = e ?? Math.min(0.3 * Math.max(0.02, Math.min(a || R, b || R)), 0.2 * h, 0.12);
    a = Math.max(a, R * 0.05);
    b = Math.max(b, R * 0.05);
    n = n > 12 ? n : R < 0.06 ? 7 : R < 0.2 ? 11 : R < 0.7 ? 18 : 30;
    const ea = Math.min(e, a * 0.9),
      eb = Math.min(e, b * 0.9),
      p =
        R < 0.05
          ? [
              [0, -H],
              [b, -H],
              [a, H],
              [0, H],
            ]
          : [
              [0, -H],
              [b - eb, -H],
              [b - 0.3 * eb, -H + 0.3 * eb],
              [b, -H + eb],
              [a, H - ea],
              [a - 0.3 * ea, H - 0.3 * ea],
              [a - ea, H],
              [0, H],
            ];
    return this.lathe(p, x, y, z, col, { n, k: 1, rx, ry, rz, j });
  }
  // трубка с круглыми концами: руки, ветки, рога, улыбки
  tube(pts: number[][], a: number, b: number, col: Col, { n = 10, m, j }: { n?: number; m?: number; j?: number } = {}) {
    const cu = new T.CatmullRomCurve3(pts.map((p) => V3(p[0], p[1], p[2]))),
      S = m || (pts.length - 1) * 4,
      F = cu.computeFrenetFrames(S, false),
      R: [T.Vector3, number, number][] = [],
      q = V3(0, 0, 0);
    for (let i = 0; i <= S; i++) {
      const t = i / S,
        r = lerp(a, b, t),
        c = cu.getPointAt(t);
      if (!i)
        for (const [o, k] of [
          [-1, 0],
          [-0.75, 0.66],
          [-0.35, 0.94],
        ])
          R.push([c.clone().addScaledVector(F.tangents[0], o * r), k * r, 0]);
      R.push([c, r, i]);
      if (i === S)
        for (const [o, k] of [
          [0.35, 0.94],
          [0.75, 0.66],
          [1, 0],
        ])
          R.push([c.clone().addScaledVector(F.tangents[S], o * r), k * r, S]);
    }
    const P = new Float32Array(R.length * n * 3),
      I: number[] = [];
    R.forEach(([c, r, i], A) => {
      for (let k = 0; k < n; k++) {
        const f = (k / n) * 2 * PI,
          e = (A * n + k) * 3;
        q.set(0, 0, 0).addScaledVector(F.normals[i], Math.cos(f)).addScaledVector(F.binormals[i], Math.sin(f));
        P.set([c.x + q.x * r, c.y + q.y * r, c.z + q.z * r], e);
        if (A < R.length - 1) {
          const B = A * n + ((k + 1) % n),
            D = A * n + k;
          I.push(D, B, D + n, B, B + n, D + n);
        }
      }
    });
    RINGS.set(I, [R.length, n]);
    const N = normals(P, I);
    for (const [A, s, i] of [
      [0, -1, 0],
      [R.length - 1, 1, S],
    ])
      for (let k = 0; k < n; k++) {
        const v = F.tangents[i];
        N.set([v.x * s, v.y * s, v.z * s], (A * n + k) * 3);
      }
    return this.put({ p: P, n: N, i: I }, null, col, j);
  }
  ball(
    r: number,
    x: number,
    y: number,
    z: number,
    col: Col,
    s: number | T.Vector3 = 1,
    d?: number,
    j?: number,
    o?: Tint & { rx?: number; ry?: number; rz?: number },
  ) {
    if (this.real && !this.k && !(j! < 0) && green(col)) {
      const q = typeof s === 'number' ? 1 : (s.x + s.y + s.z) / 3;
      return this.leaves(
        sprig,
        x,
        y,
        z,
        r * q * 1.15,
        Math.round(14 + r * 130),
        0.07 + r * 0.16,
        earthy(col, 0.75, 0.5),
      );
    }
    // мелочь проще, крупное глаже; явное d важнее
    d = d ?? (r < 0.17 ? 1 : r < 0.3 ? 2 : r < 0.6 ? 3 : 4);
    const g = ico(d);
    if (typeof s === 'number') s = V3(s, s, s);
    return this.put(
      { p: g.p, n: g.p, i: g.i },
      M4(x, y, z, o?.rx || 0, o?.ry || 0, o?.rz || 0, V3(r * s.x, r * s.y, r * s.z)),
      col,
      j,
      { ...o, fine: r < 0.16 },
    );
  }
  // мягкий неровный шар: валуны, кроны, шерсть
  blob(
    r: number,
    x: number,
    y: number,
    z: number,
    col: Col,
    {
      s = _o,
      d = 4,
      a = 0.16,
      f = 2.4,
      j,
      g,
      cc,
      sd = RJ() * 50,
      ry = 0,
    }: Tint & { s?: T.Vector3; d?: number; a?: number; f?: number; j?: number; sd?: number; ry?: number } = {},
  ) {
    if (this.real && !this.k && green(col))
      return this.leaves(sprig, x, y, z, r * 1.1, Math.round(40 + r * r * 420), 0.1 + r * 0.1, earthy(col, 0.75, 0.5));
    // валуны угловатые, а не круглые
    if (this.real && !this.k && r > 0.25 && guess(col)[0] === KIND.cut) {
      a = Math.max(a, 0.32);
      f = Math.min(f, 2);
    }
    const q = ico(d),
      P = new Float32Array(q.p.length);
    for (let i = 0; i < P.length; i += 3) {
      const X = q.p[i],
        Y = q.p[i + 1],
        Z = q.p[i + 2],
        k =
          1 +
          (a *
            (Math.sin(X * f + sd) +
              Math.sin(Y * f * 1.2 + sd * 2.1) +
              Math.sin(Z * f * 0.9 + sd * 3.3) +
              0.5 * Math.sin((X + Y) * f * 2.1 + sd) * Math.cos(Z * f * 1.9))) /
            2.6;
      P[i] = X * k;
      P[i + 1] = Y * k;
      P[i + 2] = Z * k;
    }
    return this.put(
      { p: P, n: normals(P, q.i), i: q.i },
      M4(x, y, z, 0, ry, 0, V3(r * s.x, r * s.y, r * s.z)),
      col,
      j,
      { g, cc },
    );
  }
  torus(
    R: number,
    r: number,
    x: number,
    y: number,
    z: number,
    col: Col,
    rx = 0,
    ry = 0,
    rz = 0,
    j?: number,
    arc = 2 * PI,
  ) {
    const g = new T.TorusGeometry(R, r, 10, Math.max(16, Math.round((40 * arc) / (2 * PI))), arc);
    return this.put(
      {
        p: g.attributes.position.array as Float32Array,
        n: g.attributes.normal.array as Float32Array,
        i: Array.from(g.index!.array),
      },
      M4(x, y, z, rx, ry, rz),
      col,
      j,
    );
  }
  /** Куст листьев в точке: плющ, ящик под окном, мох. n листьев в шаре r. */
  leaves(
    R: () => number,
    x: number,
    y: number,
    z: number,
    r: number,
    n: number,
    size: number,
    c: Col,
    out: [number, number, number] = [0, 1, 0],
  ) {
    const col = C(c);
    return this.as(KIND.leaf, () => {
      for (let i = 0; i < n; i++) {
        const a = R() * 7,
          e = R() * 2 - 1,
          q = r * Math.cbrt(R()),
          s = Math.sqrt(1 - e * e);
        this.put(
          LEAF,
          M4(
            x + Math.cos(a) * s * q * (1 - Math.abs(out[0]) * 0.6),
            y + e * q,
            z + Math.sin(a) * s * q * (1 - Math.abs(out[2]) * 0.6),
            R() * 1.2 - 0.3 + out[2] * 0.9,
            R() * 7,
            out[0] * -0.9 + R() - 0.5,
            size * (0.7 + R() * 0.6),
          ),
          col.clone().multiplyScalar(0.7 + R() * 0.6),
          -1,
          { fine: true },
        );
      }
    });
  }
  flower(x: number, y: number, z: number, col: Col, s = 1, j = 0.05) {
    if (this.real) return this.bloom(x, y, z, col, s * 0.036);
    this.lathe(
      [
        [0, 0],
        [0.05, 0.004],
        [0.085, 0.03],
        [0.05, 0.035],
        [0, 0.022],
      ],
      x,
      y,
      z,
      col,
      { n: 10, k: 1, fold: [5, 0.26], all: 1, s, j, rx: 0.25, ry: x * 7, fine: true },
    );
    return this.ball(0.026 * s, x, y + 0.035 * s, z + 0.008 * s, 0xffd25a, V3(1, 0.6, 1), 0, 0, { fine: true });
  }
  /** Настоящий цветок: два круга тонких лепестков и серединка. */
  bloom(x: number, y: number, z: number, col: Col, r: number) {
    const c = C(col),
      a0 = x * 7 + z * 3;
    return this.as(KIND.leaf, () => {
      for (const [n, q, up] of [
        [7, 1, 0.25],
        [5, 0.68, 0.7],
      ])
        for (let k = 0; k < n; k++)
          this.put(
            LEAF,
            M4(x, y, z, -up, a0 + up * 3 + (k / n) * 2 * PI, 0, V3(r * 0.85 * q, r * 0.6, r * q)),
            c.clone().multiplyScalar(0.62 + up * 0.35),
            -1,
            { fine: true },
          );
      this.ball(r * 0.17, x, y + r * 0.16, z, 0xc79a2e, 1, 1, -1, { fine: true });
    });
  }
  prism(w: number, h: number, l: number, x: number, y: number, z: number, col: Col, ry = 0, j?: number) {
    const a = w / 2,
      b = l / 2,
      v = [
        -a,
        0,
        b,
        a,
        0,
        b,
        0,
        h,
        b,
        a,
        0,
        -b,
        -a,
        0,
        -b,
        0,
        h,
        -b,
        a,
        0,
        b,
        a,
        0,
        -b,
        0,
        h,
        -b,
        a,
        0,
        b,
        0,
        h,
        -b,
        0,
        h,
        b,
        -a,
        0,
        -b,
        -a,
        0,
        b,
        0,
        h,
        b,
        -a,
        0,
        -b,
        0,
        h,
        b,
        0,
        h,
        -b,
        -a,
        0,
        -b,
        a,
        0,
        -b,
        a,
        0,
        b,
        -a,
        0,
        -b,
        a,
        0,
        b,
        -a,
        0,
        b,
      ],
      P = new Float32Array(v),
      I = [...Array(24).keys()];
    return this.put({ p: P, n: normals(P, I), i: I }, M4(x, y, z, 0, ry, 0), col, j);
  }
  // крыша: два ската с черепицей, конёк вдоль оси x
  /** Скаты из мелкой глиняной черепицы на досках. */
  tiles(L: number, D: number, H: number, y: number, col: Col, { ts = 0.29, ov = 0.35, x = 0, z = 0 } = {}) {
    const a = Math.atan2(H, D / 2),
      S = Math.hypot(H, D / 2) + ov,
      c = clay(col),
      n = Math.round(S / (ts * 0.86)),
      w = Math.round(L / ts),
      sx = L / w;
    return this.as(KIND.tile, () => {
      for (const s of sg) {
        const m = S / 2;
        this.box(
          L,
          0.07,
          S,
          x,
          y + H - m * Math.sin(a),
          z + s * m * Math.cos(a),
          c.clone().multiplyScalar(0.7),
          s * a,
          0,
          0,
          0.02,
          0,
        );
        for (let r = 0; r < n; r++)
          for (let k = 0; k < w + (r % 2); k++) {
            const u = (r * S) / n - 0.03,
              X = clamp(-L / 2 + (k + (r % 2 ? 0 : 0.5)) * sx, -L / 2 + sx * 0.3, L / 2 - sx * 0.3);
            this.put(
              TILE,
              M4(
                x + X,
                y + H - u * Math.sin(a) + 0.07,
                z + s * (u * Math.cos(a) + 0.04),
                a - 0.07,
                s > 0 ? 0 : PI,
                0,
                V3(sx * 0.97, ts * 2.3, (S / n) * 1.55),
              ),
              c.clone().multiplyScalar(0.78 + sprig() * 0.42),
              -1,
              { fine: true },
            );
          }
      }
      const q = Math.round(L / (ts * 1.5));
      for (let k = 0; k < q; k++)
        this.cyl(
          ts * 0.42,
          ts * 0.48,
          L / q + 0.05,
          x - L / 2 + ((k + 0.5) * L) / q,
          y + H + 0.06,
          z,
          c.clone().multiplyScalar(0.85 + sprig() * 0.3),
          12,
          0,
          0,
          PI / 2,
          0.02,
        );
    });
  }
  roof(L: number, D: number, H: number, y: number, col: Col, { ts = 0.62, ov = 0.35, x = 0, z = 0 } = {}) {
    if (this.real) return this.tiles(L, D, H, y, col, { ts: L > 20 ? 0.44 : Math.min(0.3, ts * 0.6), ov, x, z });
    const a = Math.atan2(H, D / 2),
      S = Math.hypot(H, D / 2) + ov,
      n = Math.round(S / (ts * 0.72)),
      st = S / n,
      w = Math.round(L / (ts * 0.86)),
      sx = L / w,
      d = C(col).multiplyScalar(0.93);
    for (const s of sg) {
      const m = S / 2;
      this.box(L, 0.14, S, x, y + H - m * Math.sin(a) + 0.02, z + s * m * Math.cos(a), d, s * a, 0, 0, 0.02, 0.05);
      for (let r = 0; r < n; r++)
        for (let k = 0; k <= w - (r % 2 ? 0 : 1); k++) {
          const u = r * st - 0.05,
            X = -L / 2 + (k + (r % 2 ? 0 : 0.5)) * sx,
            X2 = clamp(X, -L / 2 + sx * 0.3, L / 2 - sx * 0.3);
          this.put(
            TILE_G,
            M4(
              x + X2,
              y + H - u * Math.sin(a) + 0.1,
              z + s * u * Math.cos(a),
              a - 0.05,
              s > 0 ? 0 : PI,
              0,
              V3(sx * (X2 === X ? 1.04 : 0.62), 0.62, st * 1.5),
            ),
            (r + k) % 3 ? col : d,
            0.055,
          );
        }
    }
    const c = Math.round(L / 0.7);
    for (let k = 0; k < c; k++) {
      const X = x - L / 2 + ((k + 0.5) * L) / c;
      this.cyl(0.17, 0.2, L / c + 0.1, X, y + H + 0.12, z, col, 0, 0, 0, PI / 2, 0.04);
    }
    return this;
  }
  cross(s: number, x: number, y: number, z: number, col: Col = 0xf3c14b, ry = 0) {
    this.box(s * 0.15, s, s * 0.15, x, y + s / 2, z, col, 0, ry, 0, 0.02, s * 0.045);
    return this.box(s * 0.62, s * 0.15, s * 0.15, x, y + s * 0.66, z, col, 0, ry, 0, 0.02, s * 0.045);
  }
  geo(q: Part[] = this.q) {
    let a = 0,
      b = 0;
    for (const o of q) {
      a += o.p.length;
      b += o.i.length;
    }
    const P = new Float32Array(a),
      N = new Float32Array(a),
      K = new Float32Array(a),
      M = q.some((o) => o.k) ? new Float32Array(a) : null,
      I = new Uint32Array(b);
    a = b = 0;
    for (const o of q) {
      P.set(o.p, a);
      N.set(o.n, a);
      K.set(o.c, a);
      if (o.k) M!.set(o.k, a);
      const v = a / 3;
      for (let i = 0; i < o.i.length; i++) I[b + i] = o.i[i] + v;
      a += o.p.length;
      b += o.i.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(K, 3));
    if (M) g.setAttribute('mk', new T.BufferAttribute(M, 3));
    g.setIndex(new T.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    if (b > 9000) {
      const near = q.some((o) => o.i === TILE.i) ? far(q, (o) => (o.i === TILE.i ? TILE_FAR[0] : o.i)) : null;
      const low = far(q, plain);
      const tiny = far(q, (o) => (big(o) ? plain(o) : NOTHING));
      if (tiny.count < b * 0.8) g.userData.far = [near ?? g.index, low, tiny.count < low.count * 0.9 ? tiny : low];
    }
    return g;
  }
  mesh(sh = true, m: T.Material = mat, q?: Part[]) {
    const e = new T.Mesh(this.geo(q), m);
    e.castShadow = e.receiveShadow = sh;
    return e;
  }
  // большие постройки режем на участки, чтобы не рисовать то, что за спиной
  chunks(size = 40, m: T.Material = mat) {
    const M = new Map<string, Part[]>(),
      g = new T.Group();
    // участки стоят на месте: их можно подгружать (warm.ts)
    g.userData.fixed = true;
    for (const o of this.q) {
      const l = o.p.length,
        h = ((l / 6) | 0) * 3,
        // мелочь режем чаще: её граней больше всего
        part = o.fine ? size / 2 : size,
        at = (k: number) => Math.round((o.p[k] + o.p[h + k]) / 2 / part),
        key = [at(0), at(2), o.fine].join('_');
      const c = M.get(key);
      if (c) c.push(o);
      else M.set(key, [o]);
    }
    for (const q of M.values()) {
      const e = this.mesh(true, m, q);
      if (q[0].fine) {
        e.castShadow = false;
        FINE.push(e);
      }
      g.add(e);
    }
    return g;
  }
}
/** Участки с мелочью: цветы, черепица, камешки. Вдали их не рисуем. */
export const FINE: T.Mesh[] = [];
