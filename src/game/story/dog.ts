/** Пёс святого Роха: сначала ждёт у образа, потом ходит за героем. */
import { SAINTS } from '../data';
import { cap, filled, gift, P, RT, S } from '../state';
import { add, good } from '../soul';
import { toast } from '../store';
import { part, BEAST, trotAnim } from '../world/creatures';
import { gy, hAt, inNave } from '../world/layout';
import { sc } from '../core/render';
import { V3 } from '../core/shapes';

const HOME = SAINTS.find((s) => s.id === 'roc')!;
const model = BEAST.dog();
sc.add(model);
const loaf = part((b) => b.ball(0.075, 0, 0, 0, 0xf0bd72, V3(1.5, 0.7, 0.8), 3), 0, -0.06, 0.25);
model.parts.head.add(loaf);

const at = { x: HOME.x + 1.5, z: HOME.z - 1.3, yaw: Math.PI, phase: 0 };
/** Сколько секунд пёс уже гуляет рядом сегодня. */
let walk = 0;
let day = 0;

export function dogTick(dt: number) {
  const mine = !!S.saints.roc;
  let moved = 0;
  if (!mine) {
    at.x = HOME.x + 1.5;
    at.z = HOME.z - 1.3;
    at.yaw = Math.PI;
  } else if (!inNave(P.x, P.z)) {
    // держится чуть сбоку и позади
    const x = P.x - Math.sin(P.yaw - 0.7) * 2;
    const z = P.z - Math.cos(P.yaw - 0.7) * 2;
    const dx = x - at.x;
    const dz = z - at.z;
    const d = Math.hypot(dx, dz);
    if (d > 30) {
      at.x = x;
      at.z = z;
    } else if (d > 0.5) {
      moved = Math.min(d - 0.4, Math.max(2, d * 3.2) * dt);
      const nx = at.x + (dx / d) * moved;
      const nz = at.z + (dz / d) * moved;
      if (gy(nx, nz) > -0.9 || d > 12) {
        at.x = nx;
        at.z = nz;
      } else moved = 0;
      const turn = Math.atan2(dx, dz) - at.yaw;
      at.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
    }
    if (day !== S.day) {
      day = S.day;
      walk = 0;
    }
    if (!P.lock) walk += dt;
    if (walk > 45 && !S.d.dog && gift('roc') && filled() < cap()) {
      S.d.dog = 1;
      add('bread', 1);
      toast('Пёс принёс хлеб. Где взял, не говорит', 'good');
    }
  }
  model.visible = Math.hypot(P.x - at.x, P.z - at.z) < 70;
  if (!model.visible) return;
  loaf.visible = !mine;
  model.position.set(at.x, mine ? gy(at.x, at.z) : hAt(at.x, at.z), at.z);
  model.rotation.y = at.yaw;
  at.phase += moved * 7;
  trotAnim(model, at.phase, Math.min(1, moved / Math.max(dt, 0.001) / 3));
  model.parts.head.rotation.x = Math.sin(RT.time * 1.7) * 0.07 - 0.1;
}
/** Раз в день пса можно погладить. */
export function petDog() {
  const d = Math.hypot(P.x - at.x, P.z - at.z);
  if (!S.saints.roc || S.d.pet || d > 2.6 || P.ride) return null;
  return {
    d,
    act: () => {
      S.d.pet = 1;
      good('pet', 'Ласка для верного пса', 1);
    },
  };
}
