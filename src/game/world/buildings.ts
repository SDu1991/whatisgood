/** Собирает постройки в сцену. */
import * as T from 'three';
import './villages';
import './church';
import './shrines';
import { PI } from '../core/math';
import { matL } from '../core/paint';
import { sc } from '../core/render';
import { GB } from '../core/shapes';
import { B, GL, UPP, W } from './kit';
import { FY, hAt } from './layout';

/** Верх храма. */
export const upper = UPP.chunks(),
  winM = new T.MeshBasicMaterial({ vertexColors: true }),
  wins = W.mesh(false, winM),
  glass = GL.mesh(false, matL);
sc.add(B.chunks(), upper, wins, glass);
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
{
  const b = new GB();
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
  bell.add(b.mesh());
  bell.position.set(0, FY + 21.2, -53.4);
}
sc.add(bell);
