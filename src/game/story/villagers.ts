/** Фигуры жителей: прогулки, приветствия, значок над головой. */
import * as T from 'three';
import { lerp, PI, rr } from '../core/math';
import { paint } from '../core/paint';
import { sc } from '../core/render';
import { GB } from '../core/shapes';
import { P, RT } from '../state';
import { person, walkAnim, type Model, type Rig } from '../world/creatures';
import { gy, push } from '../world/layout';
import { PEOPLE, type Person } from './people';

interface Villager extends Person {
  model: Model<Rig>;
  badge: T.Mesh;
  /** Куда идёт, сколько ещё стоит, куда смотрит, фаза шага. */
  tx: number;
  tz: number;
  wait: number;
  yaw: number;
  ph: number;
}
const badgeG = (() => {
  const b = new GB();
  b.lathe(
    [
      [0, 0],
      [0.05, 0.02],
      [0.13, 0.16],
      [0.115, 0.3],
      [0, 0.36],
    ],
    0,
    0.06,
    0,
    0xffcf4a,
    { n: 20, j: -1 },
  );
  b.ball(0.055, 0, -0.03, 0, 0xffcf4a, 1, 3, -1);
  return b.geo();
})();
const badgeM = paint({ emissive: 0x7a5a10, roughness: 0.3 });
/** Поворот от a к b по короткой дуге. */
export const turn = (a: number, b: number) => {
  let d = (b - a) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return d;
};
export const villagers = PEOPLE.map((p) => {
  const model = person(p.look);
  const badge = new T.Mesh(badgeG, badgeM);
  model.add(badge);
  sc.add(model);
  return Object.assign(p, { model, badge, tx: p.x, tz: p.z, wait: rr(1, 5), yaw: p.ry, ph: 0 }) as Villager;
});

export function villagersTick(dt: number) {
  const time = RT.time;
  for (const n of villagers) {
    const d = Math.hypot(P.x - n.x, P.z - n.z);
    n.model.visible = (!n.when || !!n.when()) && d < 95;
    if (!n.model.visible) continue;
    let walking = false;
    if (n.wander && !P.lock) {
      n.wait -= dt;
      if (n.wait < 0) {
        n.wait = rr(3, 9);
        const a = Math.random() * 7;
        const r = Math.random() * n.wander;
        n.tx = n.hx + Math.cos(a) * r;
        n.tz = n.hz + Math.sin(a) * r;
      }
      const dx = n.tx - n.x;
      const dz = n.tz - n.z;
      const l = Math.hypot(dx, dz);
      if (l > 0.3 && d > 2) {
        walking = true;
        n.x += (dx / l) * dt * 2.2;
        n.z += (dz / l) * dt * 2.2;
        push(n, 0.3);
        n.yaw += turn(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
        n.ph += dt * 7;
      }
    }
    if (!walking) {
      const look = d < 5 ? Math.atan2(P.x - n.x, P.z - n.z) : n.wander ? n.yaw : n.ry;
      n.yaw += turn(n.yaw, look) * Math.min(1, dt * 4);
    }
    n.model.position.set(n.x, gy(n.x, n.z), n.z);
    n.model.rotation.y = n.yaw;
    walkAnim(n.model, walking ? n.ph : 0, walking ? 1 : 0);
    if (!walking) {
      const { body, head, aR } = n.model.parts;
      body.rotation.z = Math.sin(time * 1.3 + n.hx) * 0.015;
      head.rotation.z = Math.sin(time * 0.8 + n.hz) * 0.05;
      if (d < 4) aR.rotation.x = -0.3 - Math.sin(time * 2.5) * 0.18;
    }
    n.badge.visible = !!n.mark?.();
    n.badge.rotation.y = time * 2;
    n.badge.position.y = lerp(2.12, 2.24, Math.sin(time * 3) * 0.5 + 0.5);
  }
}
