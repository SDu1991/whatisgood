/** Что герой может сделать прямо сейчас. */
import { Vector3 } from 'three';
import { cam } from './core/render';
import { P, q, RT, S } from './state';
import { hud, toast, ui } from './store';
import { gain, setq, sin } from './soul';
import { goat, GOAT, lost } from './story/animals';
import { petDog } from './story/dog';
import { ravenTalk } from './story/encounters';
import { followers } from './story/followers';
import { meet } from './story/memory';
import { PLACES } from './story/spots';
import { villagers } from './story/villagers';
import { say } from './talk';

export interface Target {
  label: string;
  act: () => unknown;
}

function foundSheep(i: number) {
  const m = lost[i];
  say('Потерянная овца', 'Застряла в траве, смотрит жалобно. На рынке за такую дали бы пятнадцать монет.', [
    [
      'Пойдём домой',
      () => {
        followers.push({ kind: 'sheep', model: m });
        S.q.sheep = 1;
        hud();
        toast('Овца идёт за тобой. Загон у дороги к мельнице');
      },
    ],
    [
      'Продать проезжему купцу',
      () => {
        if (S.lost) S.lost[i].g = 1;
        m.visible = false;
        gain(15);
        sin('theft', 'Чужая овца, проданная на сторону', 11);
      },
      '+15 монет',
    ],
    ['Оставить'],
  ]);
}

/** Где на экране указатель, в долях от середины: чуть выше героя. */
export const AIM = 0.24;
const spot = new Vector3();
/** Из нескольких дел рядом выбираем то, на которое показывает указатель. */
function aimed(x: number, z: number) {
  if (!ui().aim) return 0;
  spot.set(x, P.y + 1.1, z).applyMatrix4(cam.matrixWorldInverse);
  if (spot.z > 0) return 0;
  spot.applyMatrix4(cam.projectionMatrix);
  return 2 * Math.max(0, 1 - Math.hypot(spot.x * cam.aspect, (spot.y - AIM) * 0.6) / 0.5);
}

export function findTarget(): Target | null {
  let best: Target | null = null;
  let bestD = 1e9;
  const offer = (d: number, label: string, act: () => unknown, x = 0, z = 0) => {
    if (x || z) d -= aimed(x, z);
    if (d >= bestD) return;
    bestD = d;
    best = { label, act };
  };
  const to = (x: number, z: number) => Math.hypot(P.x - x, P.z - z);

  for (const n of villagers) {
    if (!n.model.visible) continue;
    const d = to(n.x, n.z);
    if (d < 2.7) offer(d - 1.2, n.name, () => meet(n), n.x, n.z);
  }
  for (const i of PLACES) {
    const d = to(i.x, i.z);
    if (d >= i.r) continue;
    const label = i.label();
    if (label) offer(d + (i.low ? 1 : 0), label, i.act, i.x, i.z);
  }
  S.lost?.forEach((l, i) => {
    const m = lost[i];
    if (l.g || followers.some((f) => f.model === m)) return;
    const d = to(m.position.x, m.position.z);
    if (d < 3) offer(d - 1, 'Потерянная овца', () => foundSheep(i), m.position.x, m.position.z);
  });
  if (goat.visible && q('pot') === 1 && to(GOAT[0], GOAT[1]) < 3.2)
    offer(0, 'Коза с горшком на рогах', () => {
      setq('pot', 2);
      toast('Коза идёт за тобой. Покажи её Прохору', 'good');
    });
  const pet = petDog();
  if (pet) offer(pet.d + 2, 'Погладить пса', pet.act);
  const r = RT.raven;
  if (r && r.h < 0.5 && to(r.x, r.z) < 3.6) offer(-1, 'Послушать ворона', ravenTalk);
  return best;
}
