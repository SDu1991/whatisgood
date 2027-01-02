/** Еда и сон. Голод и усталость не убивают: герой только идёт медленнее. */
import { SFX } from './audio';
import { clamp } from './core/math';
import { coarse } from './core/render';
import type { Good } from './data';
import { P, S } from './state';
import { hud, toast } from './store';

/** Сутки идут 540 секунд: сытости хватает на день с небольшим, бодрости на день. */
const HUNGER = 100 / 640;
const TIRED = 100 / 560;
/** Ниже этого герой жалуется. */
const LOW = 25;
/** Что можно съесть на ходу и насколько это сытно. */
export const FOOD: Partial<Record<Good, number>> = {
  bread: 35,
  fish: 30,
  honey: 25,
  straw: 15,
  veg: 15,
  apple: 15,
  mush: 8,
};

/** Поел: сытость растёт, и ещё sec секунд бежится легче. */
export function meal(sec: number) {
  P.fed = sec;
  S.food = clamp(S.food + 25 + sec * 0.75, 0, 100);
}
/** Съесть что-нибудь из корзины: то, что ближе всего к голоду, чтобы не тратить лишнего. */
export function eat() {
  const lack = 100 - S.food;
  const have = (Object.keys(FOOD) as Good[]).filter((k) => (S.inv[k] ?? 0) > 0);
  if (!have.length)
    return toast(lack > 50 ? 'В корзине нет еды. Хлеб есть на рынке, яблоки в саду' : 'В корзине нет еды');
  if (lack < 8) return toast('Пока не хочется');
  const gap = (k: Good) => Math.abs(FOOD[k]! - lack);
  const k = have.sort((a, b) => gap(a) - gap(b))[0];
  S.inv[k]!--;
  S.food = Math.min(100, S.food + FOOD[k]!);
  SFX.pick();
  P.act = 0.5;
  toast(MEAL[k]!);
  hud();
}
const MEAL: Partial<Record<Good, string>> = {
  bread: 'Хлеб съеден',
  fish: 'Рыба съедена',
  honey: 'Мёд съеден',
  straw: 'Клубника съедена',
  veg: 'Овощи съедены',
  apple: 'Яблоко съедено',
  mush: 'Грибы съедены',
};
/** Выспался: бодрость полная, но к утру хочется есть. */
export function rested() {
  S.rest = 100;
  S.food = Math.max(20, S.food - 15);
}
/** Вздремнуть днём: проходит примерно два часа. */
export function nap() {
  S.t += 0.085;
  S.rest = Math.min(100, S.rest + 55);
  S.food = Math.max(0, S.food - 6);
  hud();
  toast('Час на подушке, и ноги снова лёгкие', 'good');
}
/** Насколько голод и усталость замедляют шаг. */
export const pep = () => (S.food < 1 ? 0.8 : S.food < LOW ? 0.92 : 1) * (S.rest < 1 ? 0.8 : S.rest < LOW ? 0.92 : 1);

let shown = '';
export function needsTick(dt: number, run: boolean) {
  const [f, r] = [S.food, S.rest];
  S.food = Math.max(0, f - dt * HUNGER);
  P.idle = P.mv < 0.1 && !P.swim ? P.idle + dt : 0;
  // верхом ноги отдыхают, а постоять на месте помогает отдышаться
  const work = P.ride ? 0.4 : run && P.mv > 0.5 ? 1.5 : 1;
  S.rest = P.idle > 4 && r < 40 ? Math.min(40, r + dt * 1.5) : Math.max(0, r - dt * TIRED * work);
  if (f >= LOW && S.food < LOW)
    toast(
      coarse ? 'Хочется есть. Нажми на полоску сытости, чтобы поесть из корзины' : 'Хочется есть. F: поесть из корзины',
    );
  else if (f > 0 && !S.food) toast('Совсем голодно, ноги еле идут');
  if (r >= LOW && S.rest < LOW) toast('Клонит в сон. Кровать ждёт дома, у площади Липовки');
  else if (r > 0 && !S.rest) toast('Сил не осталось. Постой немного или ляг спать');
  const now = Math.round(S.food) + ' ' + Math.round(S.rest);
  if (now === shown) return;
  shown = now;
  hud();
}
