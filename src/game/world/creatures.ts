/** Люди и звери. */
import * as T from 'three';
import { GB } from '../core/shapes';

export * from './human';
export { BEAST } from './beasts';
export interface Paws {
  legs: T.Mesh[];
  head: T.Mesh;
}
export interface Wings {
  wings: T.Mesh[];
}
/** Модель и её подвижные части. */
export type Model<P> = T.Group & { parts: P };
export const part = (f: (b: GB) => unknown, x = 0, y = 0, z = 0) => {
  const b = new GB();
  f(b);
  const m = b.mesh();
  m.position.set(x, y, z);
  return m;
};
export function trotAnim(g: Model<Paws>, ph: number, k: number) {
  const s = Math.sin(ph) * k;
  g.parts.legs.forEach((l, i) => (l.rotation.x = (i % 3 ? 1 : -1) * s * 0.6));
}
