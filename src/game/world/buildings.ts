/** Собирает постройки в сцену. */
import * as T from 'three';
import './villages';
import './church';
import './shrines';
import { PI } from '../core/math';
import { matL } from '../core/paint';
import { sc } from '../core/render';
import { matB } from '../core/solid';
import { GB } from '../core/shapes';
import { B, GL, HALL, W } from './kit';
import { FY, hAt } from './layout';

export const winM = new T.MeshBasicMaterial({ vertexColors: true });
sc.add(B.chunks(40, matB), W.mesh(false, winM), GL.mesh(false, matL));
/** Костёл по частям. */
const hall = Object.fromEntries(
  Object.entries(HALL).map(([k, { b, g }]) => {
    const q = new T.Group();
    q.add(b.chunks(60, matB));
    if (g.q.length) q.add(g.mesh(false, matL));
    sc.add(q);
    return [k, q];
  }),
) as Record<keyof typeof HALL, T.Group>;
/** Лучи из окон: видны только внутри, днём. */
const beamM = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
  fog: false,
});
const beams = (() => {
  const p: number[] = [],
    c: number[] = [],
    ix: number[] = [];
  for (let k = 0; k < 5; k++)
    for (let q = 0; q < 4; q++) {
      const z = -60 - k * 6 - 0.66 + q * 0.44,
        v = p.length / 3;
      p.push(-8, FY + 6.8, z, -8, FY + 3.1, z, 2.6, FY + 0.05, z - 2.2, 5.4, FY + 0.05, z - 2.2);
      c.push(0.2, 0.18, 0.13, 0.2, 0.18, 0.13, 0, 0, 0, 0, 0, 0);
      ix.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return new T.Mesh(g, beamM);
})();
sc.add(beams);
/** Снаружи костёл целый. Внутри исчезает только та стена, что осталась за камерой. */
export function hallView(inside: boolean, c: T.Vector3, day: number) {
  hall.w.visible = !inside || c.x > -7.7;
  hall.e.visible = !inside || c.x < 7.7;
  hall.n.visible = !inside || c.z > -87.5;
  hall.s.visible = !inside || c.z < -59.4;
  hall.top.visible = !inside || c.y < FY + 7.2;
  beams.visible = inside && day > 0.05;
  beamM.color.setScalar(day * 0.3);
}
// крылья мельницы и колокол
export const sails = new T.Group();
{
  const b = new GB();
  b.ball(0.42, 0, 0, 0.05, 0xb98a5c);
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2,
      s = Math.sin(a),
      c = Math.cos(a),
      P = (u: number, v: number, z: number): [number, number, number] => [-s * v + c * u, c * v + s * u, z];
    b.tube([P(0, 0, 0), P(0, 5.8, 0)], 0.13, 0.09, 0xa8784e);
    for (let q = 0; q < 6; q++)
      b.tube([P(0, 1.3 + q * 0.86, 0.02), P(1.25, 1.3 + q * 0.86, 0.02)], 0.045, 0.04, 0xb98a5c, { n: 6, m: 1 });
    b.box(1.15, 4.5, 0.09, ...P(0.64, 3.45, 0.07), 0xfffaf0, 0, 0, a, 0.01, 0.04);
  }
  sails.add(b.mesh());
  sails.position.set(62, hAt(62, -28) + 7.4, -25);
}
sc.add(sails);
export const bell = new T.Group();
for (const s of [-1, 1]) {
  const b = new GB(),
    one = new T.Group();
  b.lathe(
    [
      [0, 0],
      [0.98, 0],
      [1.12, 0.1],
      [0.98, 0.28],
      [0.74, 0.7],
      [0.62, 1.2],
      [0.5, 1.55],
      [0.2, 1.72],
      [0, 1.74],
    ],
    0,
    -1.8,
    0,
    0xf0b95a,
    { n: 36 },
  );
  b.torus(0.76, 0.05, 0, -1.1, 0, 0xffe09a, PI / 2);
  b.ball(0.2, 0, -1.85, 0, 0xd99a4a);
  one.add(b.mesh());
  one.position.set(s * 6.05, FY + 20.4, -53.2);
  bell.add(one);
}
sc.add(bell);
