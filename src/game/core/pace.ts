/**
 * Держит плавность на любом компьютере. Есть несколько уровней: от полной картины до самой лёгкой.
 * Не успеваем за 60 кадров: спускаемся сразу на столько, сколько нужно. Появился запас: пробуем подняться.
 * Правила игры, люди, здания и звуки на всех уровнях одни и те же.
 */
import { coarse, ren } from './render';

export interface Level {
  /** Доля полной чёткости. */
  scale: number;
  /** Сглаживание краёв, проб на точку. */
  msaa: number;
  /** Затенение в углах, лучи солнца, сияние ярких мест. */
  ao: boolean;
  rays: boolean;
  bloom: boolean;
  /** Как далеко видны подробные модели. */
  far: number;
  /** Густота травы и мелочи под ногами. */
  grass: number;
  /** Тени живых обновляются раз в столько кадров. */
  live: number;
  /** Простые тени, фактура и облака. */
  lite: number;
  /** Сколько точек самое большее на холсте и какова сторона карты теней. */
  canvas: number;
  shadow: number;
}
const row = (
  s: number,
  msaa: number,
  fx: number,
  far: number,
  grass: number,
  live: number,
  lite: number,
  canvas = 1e9,
  shadow = coarse ? 1024 : 4096,
): Level => ({
  scale: s,
  msaa,
  ao: fx > 2,
  rays: fx > 1,
  bloom: fx > 0,
  far,
  grass,
  live,
  lite,
  canvas,
  shadow,
});
export const LEVELS: Level[] = [
  row(1, 4, 3, 1, 1, 1, 0),
  row(0.88, 4, 3, 1, 1, 1, 0),
  row(0.78, 4, 3, 0.86, 0.85, 1, 0),
  row(0.72, 2, 2, 0.74, 0.7, 1, 0),
  row(0.66, 2, 1, 0.62, 0.52, 2, 1, 2.1e6),
  row(0.58, 2, 1, 0.5, 0.36, 2, 1, 1.5e6, coarse ? 1024 : 2048),
  row(0.5, 0, 0, 0.4, 0.22, 2, 1, 8e5, 1024),
  row(0.42, 0, 0, 0.2, 0.06, 3, 1, 1, 1024),
];
const LAST = LEVELS.length - 1;
const KEY = 'uzkiy-put-level';
/** Кадр для 60 в секунду и немного запаса на неровный ход часов. */
const GOAL = 1000 / 60 + 0.9;

/** Имя видеокарты. */
function card() {
  const gl = ren.getContext();
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}
/** Видеокарты нет или браузеру запрещено ею пользоваться: всё рисует процессор. */
export const noCard = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card());
/** С чего начать в первый раз. Дальше игра подстроится сама. */
function guess() {
  if (noCard) return LAST;
  const name = card();
  if (/GMA|HD Graphics( [2-5]\d{3})?\b(?! [56]\d\d)|Mali-[4T]|Adreno \(TM\) [3-5]|PowerVR/i.test(name)) return 5;
  if (/Intel|UHD|Iris|Radeon\(TM\) (Graphics|R[2-7]|Vega)|Mali|Adreno/i.test(name) && !/Arc/.test(name)) return 3;
  return 0;
}
function first() {
  try {
    const s = localStorage.getItem(KEY);
    if (s) return Math.min(LAST, Math.max(0, Number(s) || 0));
  } catch {
    // без памяти судим по видеокарте
  }
  return guess();
}
/** Упрощённые тени и фактура; прозрачность точками, когда края не сглаживаются. */
export const uLite = { value: 0 };
export const uDots = { value: 0 };
export const pace = {
  step: 0,
  ...LEVELS[0],
  /** Доля чёткости мира от чёткости холста. */
  zoom: 1,
  /** Дальность сейчас: вверх растёт плавно, чтобы ничего не выскакивало. */
  reach: 1,
  lawn: 1,
  /** Средний кадр, мс. */
  ms: 16.7,
  /** Кадров в секунду за последние полсекунды, для счётчика на экране. */
  fps: 0,
};

let sum = 0;
/** Кадры последнего отрезка. */
let run: number[] = [];
let slow = 0;
let good = 0;
/** Сколько секунд ровного хода нужно, чтобы попробовать красивее. Растёт после неудачи. */
let need = 6;
let quiet = 1.5;
/** С какого уровня начали спуск и каким был кадр. */
let from: { step: number; ms: number } | null = null;
/** Сколько ждать, если спуск не помог: предел задаёт не видеокарта, а, например, экономия заряда. */
let hold = 60;
let tried = false;
function put(level: Level) {
  Object.assign(pace, level);
  pace.reach = Math.min(pace.reach, pace.far);
  pace.lawn = Math.min(pace.lawn, pace.grass);
  uLite.value = pace.lite;
  uDots.value = coarse || pace.msaa ? 0 : 1;
}
function set(step: number, keep = true) {
  pace.step = step;
  put(LEVELS[step]);
  quiet = 0.35;
  slow = good = 0;
  if (!keep) return;
  try {
    localStorage.setItem(KEY, String(step));
  } catch {
    // в другой раз подстроимся заново
  }
}
set(first(), false);
pace.reach = pace.far;
pace.lawn = pace.grass;
quiet = 1.5;
/** Графику выбрал игрок: сами ничего не меняем. */
let fixed = false;
/** Держать такую графику, а с null снова подбирать самим. */
export function fix(level: Level | null) {
  if (!level && !fixed) return;
  fixed = !!level;
  from = null;
  tried = false;
  if (level) put(level);
  else set(first(), false);
  pace.reach = pace.far;
  pace.lawn = pace.grass;
}
/** Только для проверок: держать один уровень. */
export const pin = (step: number) => {
  pace.step = step;
  fix(LEVELS[step]);
};
/** Сцена сменилась или вкладка вернулась: первые кадры не показательны. */
export const settle = (sec = 1) => {
  quiet = Math.max(quiet, sec);
  sum = 0;
  run = [];
};
let beats = 0;
let span = 0;
/** raw: сколько длился кадр. Вернёт true, если уровень изменился. */
export function keepPace(raw: number) {
  const up = Math.min(raw, 50) / 1000;
  pace.reach = Math.min(pace.far, pace.reach + up * 0.12);
  pace.lawn = Math.min(pace.grass, pace.lawn + up * 0.2);
  beats++;
  span += raw;
  if (span > 500) {
    pace.fps = Math.round((beats * 1000) / span);
    beats = span = 0;
  }
  if (fixed) return false;
  if (raw > 3000 || raw <= 0) {
    settle();
    return false;
  }
  if (quiet > 0) {
    quiet -= raw / 1000;
    return false;
  }
  sum += raw;
  run.push(raw);
  if (sum < 450 || run.length < 2) return false;
  // редкие рывки графикой не лечатся: самые долгие кадры отрезка не считаем
  run.sort((a, b) => a - b);
  const calm = run.slice(0, Math.ceil(run.length * 0.86));
  const ms = (pace.ms = calm.reduce((a, b) => a + b, 0) / calm.length);
  sum = 0;
  run = [];
  if (ms > GOAL) {
    good = 0;
    // один плохой отрезок бывает случайно, если только он не совсем плохой
    if (++slow < 2 && ms < 24) return false;
    if (tried) {
      // попробовали красивее и не успели: вернёмся и подождём дольше
      tried = false;
      need = Math.min(240, need * 2.5);
    }
    from ??= { step: pace.step, ms };
    if (pace.step < LAST) {
      set(Math.min(LAST, pace.step + Math.min(4, Math.max(1, Math.round(Math.log(ms / 16.7) / 0.32)))));
      return true;
    }
    slow = 0;
    if (from.step < LAST && ms > from.ms * 0.88) {
      // легче не стало: не портим картинку зря
      const back = from.step;
      from = null;
      set(back);
      quiet = hold;
      hold = Math.min(900, hold * 3);
      return true;
    }
    return false;
  }
  slow = 0;
  from = null;
  good += 0.45;
  if (tried && good > 4) {
    tried = false;
    need = Math.max(6, need * 0.5);
  }
  if (good < need || !pace.step) return false;
  set(pace.step - 1);
  tried = true;
  return true;
}
