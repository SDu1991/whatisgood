/** Дерево между камерой и героем становится прозрачным. */
import * as T from 'three';
import { clamp, lerp } from './math';

/** Крона как эллипсоид и ствол как столбик, в размерах самой модели. */
export interface Shape {
  y: number;
  r: number;
  h: number;
  trunk: number;
}
/** Измерить крону по листве. У сухих деревьев вместо листвы ветви. */
export function shapeOf(g: T.BufferGeometry): Shape {
  const p = g.attributes.position.array;
  const leaf = g.attributes.leaf?.array;
  let [lo, hi, r, n] = [1e9, -1e9, 0, 0];
  const any = leaf ? leaf.some((v) => v > 0.5) : false;
  for (let i = 0; i < p.length / 3; i++) {
    const y = p[i * 3 + 1];
    if (any ? leaf[i] < 0.5 : y < 1.4) continue;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
    r += Math.hypot(p[i * 3], p[i * 3 + 2]);
    n++;
  }
  // среднее расстояние листа от ствола, с небольшим запасом до края кроны
  return { y: (lo + hi) / 2, r: (r / Math.max(1, n)) * 1.35, h: (hi - lo) / 2, trunk: lo + 0.3 };
}
const a = new T.Vector3();
const d = new T.Vector3();
let far = 0;
/** Взгляд этого кадра: от камеры к груди героя. */
export function look(from: T.Vector3, to: T.Vector3) {
  a.copy(from);
  d.copy(to).sub(from);
  far = d.length() + 9;
}
/** Закрывает ли дерево героя. */
export function hides(s: Shape, x: number, y: number, z: number, k: number) {
  const X = a.x - x;
  const Z = a.z - z;
  if (Math.abs(X) > far || Math.abs(Z) > far) return false;
  // ствол: ближайшее место взгляда к оси
  const flat = d.x * d.x + d.z * d.z || 1e-6;
  const t = clamp(-(X * d.x + Z * d.z) / flat, 0, 0.95);
  if (Math.hypot(X + d.x * t, Z + d.z * t) < 0.3 + 0.35 * k && a.y + d.y * t - y < (s.trunk + 0.5) * k) return true;
  // крона: сжимаем пространство, чтобы она стала шаром
  const r = s.r * k;
  const h = s.h * k;
  const Y = a.y - y - s.y * k;
  const q = d.y / h;
  const len = flat / (r * r) + q * q;
  const u = clamp(-((X * d.x + Z * d.z) / (r * r) + (Y / h) * q) / len, 0, 0.95);
  return Math.hypot((X + d.x * u) / r, (Y + d.y * u) / h, (Z + d.z * u) / r) < 1;
}
/** Плавный переход: от непрозрачного нуля к единице и обратно. */
export const ease = (g: number, hidden: boolean, dt: number) => {
  const v = lerp(g, hidden ? 1 : 0, Math.min(1, dt * (hidden ? 9 : 5)));
  return hidden ? (v > 0.98 ? 1 : v) : v < 0.02 ? 0 : v;
};
