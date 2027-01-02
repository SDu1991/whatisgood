/**
 * Далёкие постройки и люди: те же вершины, но лишние грани мельче точки экрана не рисуются.
 * Форма, краски и фактура остаются, потому что меняется только список граней.
 */
import * as T from 'three';
import { pace } from './pace';
import { cam, coarse, sc } from './render';

/** Сторона клетки, в которой вершины сливаются, и расстояние, с которого это незаметно. */
const LEVELS = [
  { cell: 0.03, from: coarse ? 12 : 17 },
  { cell: 0.085, from: coarse ? 36 : 52 },
  // дальше пропадают детали уже 15 см: они тоньше точки экрана
  { cell: 0.16, from: coarse ? 80 : 115 },
];
/** Ближе этого не упрощаем даже на самой слабой видеокарте: стали бы видны щели. */
const NEAR = [5, 15, 55];
const MIN = 3000;
interface Big {
  m: T.Mesh;
  levels: T.BufferGeometry[];
  ready: boolean;
  /** Человек или зверь: вблизи всегда подробный. */
  body: boolean;
}
const bigs: Big[] = [];
const seen = new WeakSet<T.Mesh>();
const done = new WeakMap<T.BufferGeometry, T.BufferGeometry[]>();

/** Список граней, где близкие вершины одной стороны и одного материала заменены одной. */
function* merge(
  g: T.BufferGeometry,
  cell: number,
  I: ArrayLike<number> = g.index!.array,
): Generator<void, T.BufferAttribute> {
  const P = g.attributes.position.array;
  const N = g.attributes.normal.array;
  const n = P.length / 3;
  // волосы не сливаются с кожей, пряжка с поясом
  const K = g.attributes.kind?.array;
  let [x0, y0, z0] = [1e9, 1e9, 1e9];
  for (let i = 0; i < P.length; i += 3) {
    if (P[i] < x0) x0 = P[i];
    if (P[i + 1] < y0) y0 = P[i + 1];
    if (P[i + 2] < z0) z0 = P[i + 2];
  }
  const size = 1 << Math.ceil(Math.log2(n * 1.7 + 8));
  const slot = new Int32Array(size).fill(-1);
  const A = new Int32Array(n);
  const B = new Int32Array(n);
  const to = new Int32Array(n);
  const k = 1 / cell;
  for (let v = 0; v < n; v++) {
    if (v % 40000 === 39999) yield;
    const i = v * 3;
    const a = ((P[i] - x0) * k) | (((P[i + 1] - y0) * k) << 15);
    let b = ((P[i + 2] - z0) * k) | 0;
    const [u, w, e] = [N[i], N[i + 1], N[i + 2]];
    // стороны света нормали: рёбра остаются рёбрами
    b |=
      ((u > 0.45 ? 1 : u < -0.45 ? 2 : 0) + (w > 0.45 ? 3 : w < -0.45 ? 6 : 0) + (e > 0.45 ? 9 : e < -0.45 ? 18 : 0)) <<
      15;
    if (K) b |= K[v] << 20;
    A[v] = a;
    B[v] = b;
    let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)) >>> 0;
    h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) {
      const o = slot[h];
      if (o < 0) {
        slot[h] = v;
        to[v] = v;
        break;
      }
      if (A[o] === a && B[o] === b) {
        to[v] = o;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  yield;
  const out = new Uint32Array(I.length);
  let c = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, d] = [to[I[i]], to[I[i + 1]], to[I[i + 2]]];
    if (a === b || b === d || a === d) continue;
    out[c++] = a;
    out[c++] = b;
    out[c++] = d;
  }
  return new T.BufferAttribute(out.slice(0, c), 1);
}
function* prepare(o: Big) {
  const g = o.m.geometry;
  let L = done.get(g);
  if (!L) {
    L = [g];
    // у крыш свой готовый список граней
    const far = g.userData.far as T.BufferAttribute[] | undefined;
    for (const { cell } of LEVELS) {
      let ix = far?.[L.length - 1] ?? (yield* merge(g, cell));
      // каменная кладка из отдельных деталей почти не худеет: вдали сливаем её вершины
      if (far && L.length === LEVELS.length && ix.count > g.index!.count * 0.3) ix = yield* merge(g, cell, ix.array);
      const q = new T.BufferGeometry();
      for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
      q.setIndex(ix);
      if (!g.boundingSphere) g.computeBoundingSphere();
      q.boundingSphere = g.boundingSphere;
      L.push(q);
      yield;
    }
    done.set(g, L);
  }
  o.levels = L;
  o.ready = true;
}
/** Найти крупные модели. Вызывается изредка: люди и постройки появляются по ходу игры. */
function gather() {
  sc.traverse((m) => {
    if (!(m instanceof T.Mesh) || m instanceof T.InstancedMesh || seen.has(m)) return;
    seen.add(m);
    const g = m.geometry as T.BufferGeometry;
    if (!g.index || g.index.count < MIN * 3 || !g.attributes.normal) return;
    // людей и статуи можно упрощать: они гладкие, и их грани сливаются сами
    const body = /human|statue/.test((m.material as T.Material).customProgramCacheKey?.() ?? '');
    if (!g.userData.far && !body) return;
    bigs.push({ m, levels: [], ready: false, body });
  });
}
let work: Generator<void, unknown> | null = null;
let next = 0;
let wait = 0;
const at = new T.Vector3();
export function thinTick() {
  if (wait-- <= 0) {
    wait = 40;
    gather();
    for (let i = bigs.length - 1; i >= 0; i--) {
      // модель убрали со сцены
      let o: T.Object3D | null = bigs[i].m;
      while (o && o !== sc) o = o.parent;
      if (o) continue;
      seen.delete(bigs[i].m);
      bigs.splice(i, 1);
      next = 0;
    }
  }
  // готовим по капле, чтобы ни один кадр этого не заметил
  const until = performance.now() + 2;
  do {
    if (!work) {
      while (next < bigs.length && bigs[next].ready) next++;
      if (next >= bigs.length) break;
      work = prepare(bigs[next]);
    }
    if (work.next().done) work = null;
  } while (performance.now() < until);
  if (wait % 4) return;
  const k = Math.tan((cam.fov * Math.PI) / 360) / 0.554 / Math.max(0.2, pace.reach * pace.scale);
  for (const o of bigs) {
    if (!o.ready) continue;
    if (!o.levels.includes(o.m.geometry)) {
      // игра сама сменила модель: готовим заново
      o.ready = false;
      next = 0;
      continue;
    }
    const { center, radius } = o.levels[0].boundingSphere!;
    at.copy(center).applyMatrix4(o.m.matrixWorld);
    const gap = at.distanceTo(cam.position) - radius;
    const d = o.body && gap < 9 ? 0 : gap * k;
    let want = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      // небольшой запас, чтобы не переключаться туда и обратно
      const on = o.m.geometry === o.levels[i + 1] || want > i + 1;
      if (d > LEVELS[i].from - (on ? 2 : 0) && gap > NEAR[i]) want = i + 1;
    }
    const g = o.levels[want];
    if (o.m.geometry !== g) o.m.geometry = g;
  }
}
