/** Дальность: рядом подробная модель, вдали та же форма попроще. */
import * as T from 'three';
import { cam, coarse, sc } from './render';
import { FINE, V3 } from './shapes';

export interface LodOptions {
  R?: number;
  max?: number;
}
const LODS: Lod[] = [];
export class Lod {
  a: Float32Array;
  R: number;
  max: number;
  near: T.InstancedMesh;
  far: T.InstancedMesh;
  dirty = true;
  readonly n: number;
  constructor(near: T.BufferGeometry, far: T.BufferGeometry, n: number, m: T.Material, o: LodOptions = {}) {
    this.n = n;
    this.a = new Float32Array(n * 16);
    this.R = o.R || (coarse ? 27 : 46);
    this.max = o.max || 300;
    const mk = (g: T.BufferGeometry, sh: boolean) => {
      const q = new T.InstancedMesh(g, m, Math.max(1, n));
      q.count = 0;
      q.frustumCulled = false;
      q.castShadow = sh;
      q.receiveShadow = true;
      q.instanceMatrix.setUsage(T.DynamicDrawUsage);
      sc.add(q);
      return q;
    };
    this.near = mk(near, true);
    this.far = mk(far, false);
    LODS.push(this);
  }
  setMatrixAt(i: number, m: T.Matrix4) {
    m.toArray(this.a, i * 16);
    this.dirty = true;
  }
  refresh(x: number, z: number, dx: number, dz: number) {
    const a = this.a,
      N = this.near.instanceMatrix.array,
      F = this.far.instanceMatrix.array,
      R = this.R * this.R,
      X = this.max * this.max;
    let n = 0,
      f = 0;
    for (let i = 0; i < this.n; i++) {
      const k = i * 16,
        u = a[k + 12] - x,
        v = a[k + 14] - z,
        d = u * u + v * v;
      let A, o;
      if (d < R) {
        A = N;
        o = n++ * 16;
      } else {
        const t = u * dx + v * dz;
        if (d > X || t < -12 || t * t < d * 0.16) continue;
        A = F;
        o = f++ * 16;
      }
      for (let q = 0; q < 16; q++) A[o + q] = a[k + q];
    }
    this.near.count = n;
    this.far.count = f;
    this.near.instanceMatrix.needsUpdate = this.far.instanceMatrix.needsUpdate = true;
    this.dirty = false;
  }
}
const _ld = { x: 1e9, z: 0, a: 0 },
  _dv = V3(0, 0, 0);
export function lodTick(force = false) {
  cam.getWorldDirection(_dv);
  const p = cam.position,
    l = Math.hypot(_dv.x, _dv.z) || 1,
    a = Math.atan2(_dv.x, _dv.z),
    mv = force || Math.hypot(p.x - _ld.x, p.z - _ld.z) > 3 || Math.abs(Math.sin((a - _ld.a) / 2)) > 0.06;
  if (mv) {
    _ld.x = p.x;
    _ld.z = p.z;
    _ld.a = a;
    for (const m of FINE) {
      const { center, radius } = m.geometry.boundingSphere!;
      m.visible = Math.hypot(center.x - p.x, center.z - p.z) - radius < (coarse ? 45 : 85);
    }
  }
  for (const o of LODS) if (mv || o.dirty) o.refresh(p.x, p.z, _dv.x / l, _dv.z / l);
}
