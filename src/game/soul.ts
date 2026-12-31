/** Душа, корзина и деньги. Грех ложится в мешок камнем, доброе дело добавляет света. */
import { SFX } from './audio';
import { clamp } from './core/math';
import { GOODS, type Good, type Vice } from './data';
import { sparkle } from './effects';
import { cap, filled, gift, S, save, type Outcome } from './state';
import { hud, toast } from './store';
import { later, say } from './talk';

/** id нужен, чтобы одно и то же малое дело светило всё слабее в течение дня. */
export function good(id: string, text: string, n: number) {
  const c = (S.d['g_' + id] = (S.d['g_' + id] ?? 0) + 1);
  let k = n / c;
  if (n <= 3 && gift('ter')) k += 1;
  S.grace = clamp(S.grace + k, 0, 100);
  S.good++;
  S.log.push({ d: S.day, g: 1, t: text });
  if (c < 4) {
    toast(text, 'good');
    SFX.good();
  }
  sparkle();
  checkPenance(id);
  hud();
  save();
}
export function sin(k: Vice, text: string, w: number, ref?: string) {
  S.stones.push({ i: S.sid++, k, t: text, w, d: S.day, ref });
  S.sins++;
  S.log.push({ d: S.day, g: 0, t: text });
  toast('Камень лёг в мешок: ' + text, 'sin');
  SFX.sin();
  hud();
  save();
  if (!S.seen.stone) {
    S.seen.stone = 1;
    later(() =>
      say(
        'Мешок за спиной',
        'Стало тяжелее. Каждый грех здесь превращается в камень: с ним медленнее идёшь и хуже видишь ночью.\n\nКамень не выбросить. Его можно только отдать на исповеди, в храме на холме. Идти или нет, решаешь ты.',
      ),
    );
  }
}
export function neutral(text: string) {
  S.log.push({ d: S.day, g: 2, t: text });
  save();
}
function checkPenance(id: string) {
  const p = S.pen;
  if (!p || p.done || p.id !== id) return;
  p.done = 1;
  S.grace = clamp(S.grace + 8, 0, 100);
  setTimeout(() => {
    toast('Епитимья исполнена', 'good');
    S.pen = null;
    hud();
    save();
  }, 1200);
}

export const setq = (id: string, v: number) => {
  S.q[id] = v;
  hud();
  save();
};
export const res = (id: string, v: Outcome) => {
  S.r[id] = v;
  hud();
  save();
};

export function add(k: Good, n: number) {
  const m = Math.min(n, cap() - filled());
  if (m <= 0) {
    toast('Корзина полна. Продай что-нибудь на рынке.');
    SFX.no();
    return 0;
  }
  S.inv[k] = (S.inv[k] ?? 0) + m;
  SFX.pick();
  toast('+' + m + ' ' + GOODS[k][0].toLowerCase());
  hud();
  return m;
}
export const take = (k: Good, n = 1) => {
  S.inv[k] = (S.inv[k] ?? 0) - n;
  hud();
};
export function gain(n: number) {
  S.money += n;
  SFX.coin();
  hud();
}
export function pay(n: number) {
  if (S.money < n) {
    toast('Не хватает монет: нужно ' + n + ', есть ' + S.money + '.');
    SFX.no();
    return false;
  }
  S.money -= n;
  SFX.coin();
  hud();
  return true;
}
