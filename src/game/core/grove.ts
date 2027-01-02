/**
 * Дальний лес одним куском. Деревья, кусты и пни одного участка склеены в общую модель и рисуются за один вызов.
 * Участки собираются понемногу, когда герой подходит, и выбрасываются из памяти, когда он ушёл далеко.
 * Пока участок не готов, его деревья рисует обычный список (lod.ts), поэтому пустых мест не бывает.
 */
import * as T from 'three';
import { groveM, uBand } from './foliage';
import { cam, fog, sc } from './render';

/** Сторона участка. Координаты внутри него хранятся долями от SPAN. */
const SIDE = 72;
const SPAN = 110;
/** На сколько раньше собираем участок и на сколько позже забываем. */
const AHEAD = 24;
const BEHIND = 90;
/** Ближе этого половина деревьев участка подробные, поэтому их выгоднее рисовать по одному. */
const CLOSE = 30;

export interface Kin {
  /** Самая простая модель вида. */
  geo: T.BufferGeometry;
  /** Где стоят: матрицы всех растений вида подряд. */
  a: Float32Array;
  n: number;
  /** 1: растение уже рисует участок. */
  joined: Uint8Array;
  /** Докуда видно без поправки на видеокарту: дальние виды идут в модель первыми. */
  to: number;
  still: boolean;
  /** Списки пора пересчитать. */
  wake: () => void;
}
interface Plot {
  x: number;
  z: number;
  /** Какой вид, какое растение. */
  list: [number, number][];
  mesh: T.Mesh | null;
  /** Участок сейчас рисуется общей моделью. */
  on: boolean;
  /** Сколько граней рисовать, чтобы хватило видам с дальностью не меньше to. */
  cuts: { kind: number; end: number }[];
}
const kin: Kin[] = [];
const plots = new Map<string, Plot>();
/** Принять вид в общий лес. Вернёт его номер для границ видимости. */
export function settleIn(k: Kin) {
  const id = kin.push(k) - 1;
  if (id >= uBand.value.length) throw new Error('grove: uBand is full');
  for (let i = 0; i < k.n; i++) {
    const x = k.a[i * 16 + 12];
    const z = k.a[i * 16 + 14];
    const [u, v] = [Math.floor(x / SIDE), Math.floor(z / SIDE)];
    const key = u + ' ' + v;
    let p = plots.get(key);
    if (!p)
      plots.set(key, (p = { x: (u + 0.5) * SIDE, z: (v + 0.5) * SIDE, list: [], mesh: null, on: false, cuts: [] }));
    p.list.push([id, i]);
  }
  return id;
}

const q16 = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
function* build(p: Plot): Generator<void> {
  p.list.sort((a, b) => kin[b[0]].to - kin[a[0]].to || a[0] - b[0]);
  let [V, I] = [0, 0];
  let [lo, hi] = [1e9, -1e9];
  for (const [k, i] of p.list) {
    const { geo, a } = kin[k];
    V += geo.attributes.position.count;
    I += geo.index!.count;
    lo = Math.min(lo, a[i * 16 + 13]);
    hi = Math.max(hi, a[i * 16 + 13]);
  }
  const y0 = (lo + hi) / 2;
  const pos = new Int16Array(V * 4);
  const nor = new Int8Array(V * 4);
  const uv = new Float32Array(V * 2);
  const col = new Uint8Array(V * 4);
  const root = new Int16Array(V * 4);
  const ix = V > 65535 ? new Uint32Array(I) : new Uint16Array(I);
  let [v, c] = [0, 0];
  let top = 0;
  p.cuts = [];
  for (const [n, [k, i]] of p.list.entries()) {
    const { geo, a } = kin[k];
    const { position, normal, color, leaf, uv: tex } = geo.attributes;
    const [P, N, C, L] = [position.array, normal.array, color.array, leaf.array];
    const m = i * 16;
    const s = Math.hypot(a[m], a[m + 1], a[m + 2]);
    const [rx, ry, rz] = [a[m + 12] - p.x, a[m + 13] - y0, a[m + 14] - p.z].map((e) => q16(e / SPAN));
    // тот же оттенок, что у отдельного дерева: считаем, как видеокарта, но заранее
    const h = Math.sin(Math.fround(a[m + 12] * 12.98 + a[m + 14] * 78.23)) * 43758.5;
    const tint = Math.round((h - Math.floor(h)) * 255);
    uv.set(tex.array as Float32Array, v * 2);
    for (let j = 0; j < position.count; j++) {
      const [x, y, z] = [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]];
      const o = (v + j) * 4;
      const Y = a[m + 1] * x + a[m + 5] * y + a[m + 9] * z + a[m + 13] - y0;
      top = Math.max(top, Y);
      pos[o] = q16((a[m] * x + a[m + 4] * y + a[m + 8] * z + a[m + 12] - p.x) / SPAN);
      pos[o + 1] = q16(Y / SPAN);
      pos[o + 2] = q16((a[m + 2] * x + a[m + 6] * y + a[m + 10] * z + a[m + 14] - p.z) / SPAN);
      const [u, w, e] = [N[j * 3], N[j * 3 + 1], N[j * 3 + 2]];
      nor[o] = ((a[m] * u + a[m + 4] * w + a[m + 8] * e) / s) * 127;
      nor[o + 1] = ((a[m + 1] * u + a[m + 5] * w + a[m + 9] * e) / s) * 127;
      nor[o + 2] = ((a[m + 2] * u + a[m + 6] * w + a[m + 10] * e) / s) * 127;
      // краски бывают ярче единицы, поэтому храним половину
      for (let t = 0; t < 3; t++) col[o + t] = Math.min(255, C[j * 3 + t] * 127.5);
      col[o + 3] = tint;
      root[o] = rx;
      root[o + 1] = ry;
      root[o + 2] = rz;
      root[o + 3] = k * 4 + Math.round(L[j]) + 1;
    }
    const J = geo.index!.array;
    for (let j = 0; j < J.length; j++) ix[c + j] = J[j] + v;
    v += position.count;
    c += J.length;
    const last = p.cuts.at(-1);
    if (last?.kind === k) last.end = c;
    else p.cuts.push({ kind: k, end: c });
    if (n % 4 === 3) yield;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 4, true));
  g.setAttribute('normal', new T.BufferAttribute(nor, 4, true));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  // не color: с четвёртым числом three посчитал бы его прозрачностью
  g.setAttribute('dye', new T.BufferAttribute(col, 4, true));
  g.setAttribute('root', new T.BufferAttribute(root, 4));
  g.setIndex(new T.BufferAttribute(ix, 1));
  const half = (top - (lo - y0)) / 2 + 1;
  g.boundingSphere = new T.Sphere(
    new T.Vector3(0, (top + lo - y0) / 2 / SPAN, 0),
    Math.hypot(SIDE * 0.5 + 6, SIDE * 0.5 + 6, half) / SPAN,
  );
  // копия нужна только видеокарте: освобождаем память вкладки
  for (const k in g.attributes) (g.attributes[k] as T.BufferAttribute).onUpload(drop);
  g.index!.onUpload(drop);
  const q = (p.mesh = new T.Mesh(g, groveM));
  q.scale.setScalar(SPAN);
  q.position.set(p.x, y0, p.z);
  q.updateMatrixWorld();
  q.matrixAutoUpdate = false;
  q.receiveShadow = true;
  q.renderOrder = 1;
  q.visible = false;
  q.userData.grove = true;
  sc.add(q);
}
function drop(this: T.BufferAttribute) {
  (this as { array: unknown }).array = null;
}
function join(p: Plot, on: boolean) {
  if (p.on === on) return;
  p.on = on;
  for (const [k, i] of p.list) kin[k].joined[i] = +on;
  for (const k of new Set(p.list.map((e) => e[0]))) kin[k].wake();
}

let work: Generator<void> | null = null;
let busy: Plot | null = null;
/** far: докуда сейчас виден лес. budget: сколько миллисекунд можно потратить. */
export function groveTick(budget = 1.5) {
  const { x, z } = cam.position;
  const band = uBand.value;
  let best: Plot | null = null;
  let near = 1e9;
  const far = Math.min(fog.far, Math.max(0, ...band.map((b) => b.y)) * 1.12);
  for (const p of plots.values()) {
    const dx = Math.max(0, Math.abs(x - p.x) - SIDE / 2);
    const dz = Math.max(0, Math.abs(z - p.z) - SIDE / 2);
    const d = Math.hypot(dx, dz);
    if (p.mesh) {
      if (d > far + BEHIND) {
        join(p, false);
        sc.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh = null;
        continue;
      }
      // запас в пару метров, чтобы не переключаться туда и обратно
      join(p, d > CLOSE + (p.on ? 0 : 4));
      // у дальнего участка кусты уже не видны: они в конце списка граней
      let end = 0;
      if (d < fog.far) for (const c of p.cuts) if (band[c.kind].y * 1.12 > d) end = c.end;
      p.mesh.visible = p.on && end > 0;
      p.mesh.geometry.setDrawRange(0, end);
    } else if (p !== busy && d < far + AHEAD && d < near) {
      near = d;
      best = p;
    }
  }
  const until = performance.now() + budget;
  if (!work && best) {
    busy = best;
    work = build(best);
  }
  while (work && performance.now() < until)
    if (work.next().done) {
      work = null;
      busy = null;
    }
}
/** Для проверок. */
export const groves = () => [...plots.values()].filter((p) => p.mesh).length + '/' + plots.size;
