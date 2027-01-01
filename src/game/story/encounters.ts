/** Встречи в пути: ворон-искуситель и засада на лесной тропе. */
import { SFX } from '../audio';
import { rr } from '../core/math';
import { sc } from '../core/render';
import { RAVEN } from '../data';
import { coins, gift, P, RT, S, save } from '../state';
import { hud, toast } from '../store';
import { gain, good, sin } from '../soul';
import { say } from '../talk';
import { BEAST } from '../world/creatures';
import { CHAPEL, gy, hAt, inNave, solid } from '../world/layout';

const model = BEAST.raven();
model.visible = false;
sc.add(model);

export function ravenTick(dt: number) {
  const r = RT.raven;
  if (!r) {
    // у освящённой часовни ворон не садится
    if (S.ch.s > 3 && Math.hypot(P.x - CHAPEL[0], P.z - CHAPEL[1]) < 45) return;
    RT.ravenIn -= dt;
    if (RT.ravenIn < 0 && !P.lock && !inNave(P.x, P.z) && !P.ride && S.flag.beads) {
      const a = P.yaw + rr(-0.5, 0.5);
      const x = P.x + Math.sin(a) * 7;
      const z = P.z + Math.cos(a) * 7;
      if (hAt(x, z) < 0 || solid(x, gy(x, z) + 0.5, z)) {
        RT.ravenIn = 4;
        return;
      }
      S.rv = (S.rv ?? 0) + 1;
      RT.raven = { x, z, h: 12, t: 30, i: (S.day * 3 + S.rv) % RAVEN.length };
      SFX.caw();
      toast('Ворон опустился рядом и что-то шепчет. Можно и не слушать.', 'sin');
    }
  } else {
    r.h = Math.max(0, r.h - dt * 8);
    r.t -= dt;
    if (r.t < 0) {
      r.h += dt * 20;
      if (r.h > 14) {
        RT.raven = null;
        RT.ravenIn = rr(110, 190) * (gift('mic') ? 1.7 : 1);
      }
    }
  }
  const now = RT.raven;
  model.visible = !!now;
  if (!now) return;
  model.position.set(now.x, gy(now.x, now.z) + now.h, now.z);
  model.rotation.y = Math.atan2(P.x - now.x, P.z - now.z);
  const flap = now.h > 0.1 ? Math.sin(RT.time * 18) * 0.8 : -1.2;
  model.parts.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * flap));
}

/** Станислав помогает говорить «нет». */
const firm = () => (gift('sta') ? 2 : 1);
export function ravenTalk() {
  const at = RT.raven;
  if (!at) return;
  const r = RAVEN[at.i];
  const off = () => {
    if (RT.raven) Object.assign(RT.raven, { t: -1, h: 0.5 });
  };
  say('Ворон', r.t, [
    [
      r.a,
      () => {
        if (r.m) gain(r.m);
        sin(r.k, r.s, r.w);
        if (at.i === 2) S.flag.rumor = 1;
        if (at.i === 3) S.flag.mock = 1;
        off();
      },
      r.m ? '+' + coins(r.m) : '',
    ],
    [
      r.r,
      () => {
        good('resist', 'Искушение прошло мимо', 2 * firm());
        off();
      },
    ],
    [
      'Перекреститься и идти',
      () => {
        good('resist', 'Молитва против искушения', 3 * firm());
        off();
      },
    ],
  ]);
}

export function robbery() {
  if (S.q.rob || P.lock || Math.hypot(P.x + 104, P.z - 36) > 7) return;
  const half = Math.max(0, Math.ceil(S.money / 2));
  const done = () => {
    S.q.rob = 1;
    S.robDay = S.day;
    hud();
    save();
  };
  say('Человек с дубиной', 'Стой! Лес мой, тропа моя. Половину монет на пенёк, и расходимся.', [
    [
      'Отдать половину',
      () => {
        S.money -= half;
        S.robbed = half;
        done();
      },
      half ? '−' + coins(half) : 'пусто',
    ],
    gift('geo') && [
      'Выпрямиться и сказать «нет»',
      () => {
        S.robbed = 0;
        good('brave', 'Мужество на лесной тропе', 5);
        done();
        say(
          'Человек с дубиной',
          'Ты чего не бежишь? Все бегут… Ладно. Проходи. Дубина всё равно тяжёлая, рука от неё болит.',
        );
      },
    ],
    [
      'Бежать со всех ног',
      () => {
        const k = Math.min(4, S.money);
        S.money -= k;
        S.robbed = k;
        P.fed = 12;
        done();
        toast('Из кармана высыпалось: ' + coins(k));
      },
    ],
    [
      'Ударить первым',
      () => {
        S.robbed = 0;
        sin('wrath', 'Удар камнем по голове в лесу', 10);
        done();
      },
    ],
  ]);
}
