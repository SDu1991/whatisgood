/** Дальность: рядом подробная модель, вдали та же форма попроще. Одна проступает сквозь другую, без скачка. */
import * as T from 'three';
import { groveTick, settleIn, type Kin } from './grove';
import { uBand } from './foliage';
import { pace } from './pace';
import { cam, fog, coarse, sc } from './render';
import { onShadow } from './shadow';
import { FINE, V3 } from './shapes';
import { ease, hides, look, shapeOf, type Shape } from './veil';

export interface LodOptions {
  /** До какого расстояния видна подробная модель. */
  R?: number;
  /** До какого расстояния видна средняя, если моделей три. */
  R2?: number;
  max?: number;
  /** Дерево: становится прозрачным, когда заслоняет героя. */
  tree?: boolean;
  /** Вдали входит в общую модель участка. */
  join?: boolean;
}
/** Ширина перехода, та же доля в шейдере (foliage.ts). */
const BAND = 1.12;
/** На столько камера может уйти, пока списки не пересчитаны. */
const SLACK = 2;
interface Level {
  q: T.InstancedMesh;
  lv: T.InstancedBufferAttribute;
  /** Видна от и до. */
  from: number;
  to: number;
  /** Те же границы с поправкой на силу видеокарты. */
  a: number;
  b: number;
  n: number;
}
const LODS: Lod[] = [];
export class Lod {
  a: Float32Array;
  dirty = true;
  readonly n: number;
  private levels: Level[];
  private cast: T.InstancedMesh;
  /** Радиус модели: с запасом для тени и края кадра. */
  private r: number;
  private shape: Shape | null = null;
  /** Прозрачность каждого дерева и места в ближнем списке. */
  private g: Float32Array;
  private slots: Int32Array;
  private kin: Kin | null = null;
  private id = 0;
  private top: T.BufferGeometry;
  private join: boolean;
  constructor(models: T.BufferGeometry[], n: number, m: T.Material, o: LodOptions = {}) {
    this.n = n;
    this.a = new Float32Array(n * 16);
    this.g = new Float32Array(n);
    this.slots = new Int32Array(n);
    this.top = models[models.length - 1];
    this.join = !!o.join && n > 0;
    const max = o.max || 300;
    const edge = [0, o.R || (coarse ? 27 : 46)];
    if (models.length > 2) edge.push(o.R2 || (coarse ? 60 : 95));
    edge.push(max / BAND);
    this.levels = models.map((g, i) => {
      const q = new T.InstancedMesh(g, m, Math.max(1, n));
      const lv = new T.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
      g.setAttribute('lv', lv);
      for (const b of [q.instanceMatrix, lv]) b.setUsage(T.DynamicDrawUsage);
      q.count = 0;
      q.frustumCulled = false;
      q.receiveShadow = true;
      q.renderOrder = 1;
      sc.add(q);
      return { q, lv, from: edge[i], to: edge[i + 1], a: 0, b: 0, n: 0 };
    });
    if (o.tree) this.shape = shapeOf(models[0]);
    // тень всегда от одной и той же модели, поэтому она тоже не меняется
    const c = new T.BufferGeometry();
    const near = models[models.length > 2 ? 1 : 0];
    for (const k in near.attributes) if (k !== 'lv') c.setAttribute(k, near.attributes[k]);
    c.setIndex(near.index);
    this.cast = new T.InstancedMesh(c, m, Math.max(1, n));
    this.cast.count = 0;
    this.cast.frustumCulled = false;
    this.cast.castShadow = true;
    this.cast.userData.shadowOnly = true;
    this.cast.layers.mask = 0;
    this.cast.instanceMatrix.setUsage(T.DynamicDrawUsage);
    sc.add(this.cast);
    near.computeBoundingSphere();
    const { center, radius } = near.boundingSphere!;
    this.r = (center.length() + radius) * 1.3;
    LODS.push(this);
  }
  setMatrixAt(i: number, m: T.Matrix4) {
    m.toArray(this.a, i * 16);
    this.dirty = true;
  }
  /** Все места заданы: дальний вид можно отдать общему лесу. */
  settle(still: boolean) {
    if (!this.join) return;
    this.kin = {
      geo: this.top,
      a: this.a,
      n: this.n,
      joined: new Uint8Array(this.n),
      to: this.levels[this.levels.length - 1].to,
      still,
      wake: () => (this.dirty = true),
    };
    this.id = settleIn(this.kin);
  }
  /** Кто виден: камера в (x, z) смотрит вдоль (dx, dz), co и si задают ширину взгляда. */
  refresh(x: number, z: number, dx: number, dz: number, co: number, si: number) {
    const { a, g, levels, r } = this;
    // слабой видеокарте подробные модели нужны только вблизи, но лес на холмах остаётся
    const top = levels.length - 1,
      near = pace.reach,
      wide = 0.35 + 0.65 * near;
    levels.forEach((l, j) => {
      l.n = 0;
      l.a = l.from * near;
      l.b = l.to * (j < top ? near : wide);
    });
    const joined = this.kin?.joined;
    if (this.kin) uBand.value[this.id].set(levels[top].a, levels[top].b, this.kin.still ? 0 : 1);
    const end = Math.min(levels[top].b * BAND + SLACK, fog.far + r) ** 2;
    for (let i = 0; i < this.n; i++) {
      const k = i * 16,
        u = a[k + 12] - x,
        v = a[k + 14] - z,
        d2 = u * u + v * v;
      if (d2 > end || a[k + 5] === 0) continue;
      // вне взгляда: дальше своего размера за боковой плоскостью
      const t = u * dx + v * dz,
        side = Math.abs(u * dz - v * dx);
      if (side * co - t * si > r + SLACK) continue;
      const d = Math.sqrt(d2);
      for (let j = 0; j < levels.length; j++) {
        const l = levels[j];
        if (d < l.a - SLACK || d > l.b * BAND + SLACK || (j === top && joined?.[i])) continue;
        const A = l.q.instanceMatrix.array,
          o = l.n * 16;
        for (let q = 0; q < 16; q++) A[o + q] = a[k + q];
        const L = l.lv.array as Float32Array;
        L[l.n * 3] = l.a;
        L[l.n * 3 + 1] = l.b;
        L[l.n * 3 + 2] = this.shape ? 1 + g[i] : 0;
        if (!j) this.slots[l.n] = i;
        l.n++;
      }
    }
    for (const l of levels) {
      l.q.count = l.n;
      // нечего рисовать: не тратим вызов
      l.q.visible = l.n > 0;
      send(l.q.instanceMatrix, l.n * 16);
      send(l.lv, l.n * 3);
    }
    this.dirty = false;
  }
  /** Прозрачность тех, кто между камерой и героем. */
  veil(dt: number) {
    const { a, g, slots, shape } = this;
    const near = this.levels[0];
    if (!shape) return;
    let ch = false;
    for (let s = 0; s < near.n; s++) {
      const i = slots[s],
        k = i * 16,
        size = Math.hypot(a[k], a[k + 1], a[k + 2]),
        v = ease(g[i], hides(shape, a[k + 12], a[k + 13], a[k + 14], size), dt);
      if (v === g[i]) continue;
      g[i] = v;
      (near.lv.array as Float32Array)[s * 3 + 2] = 1 + v;
      ch = true;
    }
    if (ch) send(near.lv, near.n * 3);
  }
  /** Кто отбрасывает тень в этот участок. */
  shade(at: T.Vector3, side: T.Vector3, up: T.Vector3, w: number) {
    const { a, r } = this;
    const A = this.cast.instanceMatrix.array;
    let n = 0;
    for (let i = 0; i < this.n; i++) {
      const k = i * 16,
        x = a[k + 12] - at.x,
        y = a[k + 13] - at.y,
        z = a[k + 14] - at.z;
      if (a[k + 5] === 0) continue;
      const u = x * side.x + y * side.y + z * side.z,
        v = x * up.x + y * up.y + z * up.z;
      if (Math.abs(u) > w + r || Math.abs(v) > w + r) continue;
      for (let q = 0; q < 16; q++) A[n * 16 + q] = a[k + q];
      n++;
    }
    this.cast.count = n;
    this.cast.visible = n > 0;
    send(this.cast.instanceMatrix, n * 16);
  }
}
/** Передать видеокарте только занятую часть списка. */
function send(b: T.BufferAttribute, n: number) {
  b.clearUpdateRanges();
  b.addUpdateRange(0, n);
  b.needsUpdate = true;
}
onShadow((at, side, up) => {
  for (const o of LODS) o.shade(at, side, up, 46);
});

const _ld = { x: 1e9, z: 0, a: 0, w: 0, f: 0 },
  _dv = V3(0, 0, 0),
  _fc = V3(0, 0, 0);
export function lodTick(force = false, dt = 0, hero?: T.Vector3) {
  cam.getWorldDirection(_dv);
  const p = cam.position,
    l = Math.hypot(_dv.x, _dv.z) || 1,
    a = Math.atan2(_dv.x, _dv.z),
    // половина ширины взгляда; если камера смотрит вниз, охват больше
    wide = Math.atan((Math.tan((cam.fov * Math.PI) / 360) * Math.max(1, cam.aspect)) / Math.max(0.35, l)) + 0.14,
    mv =
      force ||
      Math.hypot(p.x - _ld.x, p.z - _ld.z) > SLACK * 0.9 ||
      Math.abs(Math.sin((a - _ld.a) / 2)) > 0.06 ||
      Math.abs(wide - _ld.w) > 0.05 ||
      Math.abs(pace.reach - _ld.f) > 0.02 ||
      (pace.reach === pace.far && _ld.f !== pace.far);
  if (mv) {
    Object.assign(_ld, { x: p.x, z: p.z, a, w: wide, f: pace.reach });
    for (const m of FINE) {
      const { center, radius } = m.geometry.boundingSphere!;
      _fc.copy(center).applyMatrix4(m.matrixWorld);
      m.visible = Math.hypot(_fc.x - p.x, _fc.z - p.z) - radius < (coarse ? 45 : 85) * Math.max(0.45, pace.reach);
    }
  }
  const co = Math.cos(Math.min(wide, 1.55)),
    si = Math.sin(Math.min(wide, 1.55));
  if (hero) look(p, hero);
  for (const o of LODS) {
    if (mv || o.dirty) o.refresh(p.x, p.z, _dv.x / l, _dv.z / l, co, si);
    if (hero) o.veil(dt);
  }
  groveTick(hero ? 1.5 : 5);
}
