/**
 * Держит плавность: если видеокарта не успевает за 60 кадров, понемногу снижает внутреннюю чёткость,
 * а когда появляется запас, возвращает её. Размер холста, свет и краски при этом не меняются.
 */
import { coarse } from './render';

const STEPS = coarse ? [1, 0.88, 0.77, 0.67, 0.58, 0.5] : [1, 0.9, 0.8, 0.72, 0.64, 0.57, 0.5];
const KEY = 'uzkiy-put-pace';
/** Кадр для 60 в секунду и немного запаса на неровный ход часов. */
const GOAL = 1000 / 60 + 0.9;
const stored = () => {
  try {
    return Math.min(STEPS.length - 1, Math.max(0, Number(localStorage.getItem(KEY)) || 0));
  } catch {
    return 0;
  }
};
export const pace = {
  step: stored(),
  /** Доля полной чёткости. */
  scale: 1,
  /** Совсем слабая видеокарта: без затенения в углах и лучей. */
  light: false,
  /** Средний кадр, мс. */
  ms: 16.7,
};
pace.scale = STEPS[pace.step];

let sum = 0;
let count = 0;
let slow = 0;
let good = 0;
/** Сколько секунд ровного хода нужно, чтобы попробовать чётче. Растёт после неудачи. */
let need = 6;
let quiet = 1.5;
/** Кадр до последнего снижения: если лучше не стало, дело не в чёткости. */
let before = 0;
let stuck = 0;
let tried = false;
function set(step: number) {
  pace.step = step;
  pace.scale = STEPS[step];
  quiet = 0.4;
  slow = good = 0;
  try {
    localStorage.setItem(KEY, String(step));
  } catch {
    // без памяти начнём в другой раз с полной чёткости
  }
}
/** Сцена сменилась или вкладка вернулась: первые кадры не показательны. */
export const settle = (sec = 1) => {
  quiet = Math.max(quiet, sec);
  sum = count = 0;
};
/** raw: сколько длился кадр. Вернёт true, если чёткость изменилась. */
export function keepPace(raw: number) {
  if (raw > 400 || raw <= 0) {
    settle();
    return false;
  }
  if (quiet > 0) {
    quiet -= raw / 1000;
    return false;
  }
  sum += raw;
  count++;
  if (sum < 500) return false;
  const ms = (pace.ms = sum / count);
  sum = count = 0;
  if (ms > GOAL) {
    good = 0;
    if (++slow < 2) return false;
    if (tried) {
      // попробовали чётче и не успели: вернёмся и подождём дольше
      tried = false;
      need = Math.min(180, need * 2.5);
    }
    // предел задаёт не чёткость (например, экономия заряда): не портим картинку зря
    if (before && ms > before * 0.94) stuck++;
    else stuck = 0;
    if (stuck >= 2) {
      before = 0;
      stuck = 0;
      quiet = 30;
      const back = Math.max(0, pace.step - 2);
      if (back === pace.step) return false;
      set(back);
      quiet = 30;
      return true;
    }
    before = ms;
    if (pace.step < STEPS.length - 1) {
      set(Math.min(STEPS.length - 1, pace.step + (ms > 26 ? 2 : 1)));
      return true;
    }
    slow = 0;
    if (ms > 24 && !pace.light) {
      pace.light = true;
      quiet = 1;
    }
    return false;
  }
  slow = 0;
  before = 0;
  stuck = 0;
  good += 0.5;
  if (tried && good > 3) {
    tried = false;
    need = 6;
  }
  if (good < need || !pace.step) return false;
  set(pace.step - 1);
  tried = true;
  return true;
}
