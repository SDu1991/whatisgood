/** Состояние игры и сохранение в браузере. */
import type { Good, Vice } from './data';
import { clamp } from './core/math';

export type Outcome = 'good' | 'bad' | 'fixed';
export interface Stone {
  i: number;
  k: Vice;
  t: string;
  /** Вес камня. */
  w: number;
  d: number;
  ref?: string;
  /** Утаён на исповеди. */
  hid?: number;
}
export interface Penance {
  id: string;
  t: string;
  done?: number;
}
export interface Lost {
  x: number;
  z: number;
  g: number;
}
type Marks = Record<string, number>;
export type Crop = 'carrot' | 'pumpkin' | 'straw';
export interface Bed {
  k: Crop;
  /** Сколько ночей росло. */
  n: number;
  /** На сколько ночей хватит воды. */
  wet: number;
}
export interface ChapelSave {
  /** Сколько частей построено, от 0 до 4. */
  s: number;
  stone: number;
  wood: number;
  coin: number;
  /** Прощённые на исповеди камни, которые ещё не легли в стену. */
  free: number;
  /** Кто уже помог. */
  by: Marks;
  /** Кто сегодня на стройке. */
  crew: string[];
  /** Кому посвящена. */
  name: string;
}
export interface Save {
  v: 1;
  name: string;
  sex: 'm' | 'f';
  /** Игра начата. */
  on: number;
  money: number;
  inv: Partial<Record<Good, number>>;
  grace: number;
  stones: Stone[];
  /** g: 1 доброе дело, 0 грех, 2 ни то ни другое. */
  log: { d: number; g: 0 | 1 | 2; t: string }[];
  good: number;
  sins: number;
  conf: number;
  /** Шаг истории. */
  q: Marks;
  /** Чем кончилась история. */
  r: Record<string, Outcome | undefined>;
  up: Marks;
  saints: Marks;
  th: { d: number; q: string; a: string }[];
  day: number;
  /** Время суток от 0 до 1. */
  t: number;
  pos: number[] | null;
  /** Отметки одного дня. */
  d: Marks;
  pen: Penance | null;
  ros: number;
  lost: Lost[] | null;
  wheat: Marks;
  dry: Marks;
  mush: Marks;
  seen: Marks;
  wolf: number;
  flag: Marks;
  mute: number;
  sid: number;
  sacks?: number;
  robbed?: number;
  robDay?: number;
  rv?: number;
  pies?: number;
  ate?: number;
  pn?: number;
  gave?: number;
  brd?: number;
  /** Двор: что построено. */
  house: Marks;
  /** Крыша и ставни, если дом перекрашен. */
  paint: [number, number] | null;
  beds: (Bed | null)[];
  /** Сколько раз за столом сидели гости. */
  feasts: number;
  /** День, когда последний раз стучали ночью. */
  knock: number;
  /** Мелкое добро и мелкие обиды: id жителя. */
  rel: Marks;
  /** День, когда закончилась история. */
  rd: Marks;
  /** Кто уже отблагодарил. */
  gifts: Marks;
  /** Кто ждёт сегодня у калитки. */
  visit: string | null;
  /** Кто сидит сегодня за столом. */
  guests: string[];
  ch: ChapelSave;
  /** Когда собраны кучи камней. */
  rocks: Marks;
  /** Пережитые сцены: притчи и жизни святых. */
  tales: Marks;
  /** Незнакомцы у дорог сегодня. */
  str: { id: string; x: number; z: number }[];
  /** Кого узнал под маской и с кем уже говорил. */
  masks: Marks;
  fin0?: number;
  fin1?: number;
}

export const KEY = 'uzkiy-put-1';
export const DEF = (): Save => ({
  v: 1,
  name: 'Марк',
  sex: 'm',
  on: 0,
  money: 5,
  inv: {},
  grace: 8,
  stones: [],
  log: [],
  good: 0,
  sins: 0,
  conf: 0,
  q: {},
  r: {},
  up: {},
  saints: {},
  th: [],
  day: 1,
  t: 0.3,
  pos: null,
  d: {},
  pen: null,
  ros: 0,
  lost: null,
  wheat: {},
  dry: {},
  mush: {},
  seen: {},
  wolf: 0,
  flag: {},
  mute: 0,
  sid: 1,
  house: {},
  paint: null,
  beds: [null, null, null, null, null, null],
  feasts: 0,
  knock: 0,
  rel: {},
  rd: {},
  gifts: {},
  visit: null,
  guests: [],
  ch: { s: 0, stone: 0, wood: 0, coin: 0, free: 0, by: {}, crew: [], name: '' },
  rocks: {},
  tales: {},
  str: [],
  masks: {},
});
/** Всё, что сохраняется между заходами. */
export const S: Save = DEF();
export function resetState(next: Partial<Save> = {}) {
  for (const k of Object.keys(S)) delete (S as unknown as Record<string, unknown>)[k];
  Object.assign(S, DEF(), next);
}

export type Carry = 'water' | 'sack' | 'pies' | 'flowers';
/** Герой прямо сейчас. */
export const P = {
  x: -14,
  z: 14,
  y: 0,
  vy: 0,
  yaw: 2.4,
  ride: false,
  carry: null as Carry | null,
  /** Открыт разговор или окно: герой стоит. */
  lock: false,
  /** Анимация работы, сытость, лёгкость после исповеди, покой. */
  act: 0,
  fed: 0,
  freeT: 0,
  /** Фаза шага и доля движения. */
  ph: 0,
  mv: 0,
};
/** Сцена, внутри которой сейчас герой. */
export interface Stage {
  title: string;
  role: string;
  /** Время суток, 0 сухо, 2 дождь, 3 снег. */
  t: number;
  rain: number;
  /** Множитель скорости героя. */
  slow: number;
  /** Где можно ходить: [x0, z0, x1, z1]. */
  area: number[];
  grass: ((x: number, z: number) => boolean) | null;
  /** Герой стоит на коленях. */
  kneel?: boolean;
  /** Куда вернуться. */
  back: { x: number; z: number; yaw: number };
  task: { text: string; x?: number; z?: number };
}
/** Временное: не сохраняется. */
export const RT = {
  playing: false,
  /** 0 сухо, 1 тучи, 2 дождь. */
  rain: 0,
  fish: null as { t: number; bite: boolean } | null,
  raven: null as { x: number; z: number; h: number; t: number; i: number } | null,
  ravenIn: 70,
  birds: 0,
  time: 0,
  stage: null as Stage | null,
  /** Герой катается: где, на каком месте, сколько осталось и где сойдёт. */
  trip: null as {
    id: 'carousel' | 'wheel' | 'swing' | 'coaster' | 'ship' | 'slide';
    seat: number;
    t: number;
    zoom: number;
    end: { x: number; z: number; yaw: number };
  } | null,
};

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (s && s.v === 1) {
      resetState(s);
      // пироги, взятые со стола перед закрытием страницы, возвращаются на стол
      if (S.q.pie === 1 && !S.r.pie && S.pies === 0 && S.pn && !S.gave) S.pies = S.pn;
    }
  } catch {
    /* повреждённое сохранение: начинаем заново */
  }
}
export function save() {
  // в главном меню герой ещё не на месте, сохранять нечего
  if (!S.on || !RT.playing) return;
  const at = RT.stage?.back ?? RT.trip?.end ?? P;
  S.pos = [at.x, at.z, at.yaw];
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {
    /* хранилище закрыто: играем без сохранения */
  }
}
export function wipe() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* нечего стирать */
  }
  resetState({ mute: S.mute });
  RT.playing = false;
  RT.stage = null;
  RT.trip = null;
}

/** Слово по роду героя. */
export const g = (m: string, f: string) => (S.sex === 'f' ? f : m);
export const plural = (n: number, a: string, b: string, c: string) => {
  const x = n % 100;
  const y = n % 10;
  return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c;
};
export const coins = (n: number) => n + ' ' + plural(n, 'монета', 'монеты', 'монет');
export const stonesText = (n: number) => n + ' ' + plural(n, 'камень', 'камня', 'камней');
/** Повозка везёт мешок вместо героя. */
export const towing = () => P.ride && !!S.up.cart;
export const burden = () => S.stones.reduce((a, s) => a + s.w, 0);
/** Шкала души: от −100 до 100. */
export const soul = () => clamp(Math.round(S.grace - burden()), -100, 100);
/** Помощь святого действует, пока на душе не темно. */
export const gift = (id: string) => !!S.saints[id] && soul() >= 0;
export const cap = () => (S.up.basket ? 24 : 12) + (S.up.bag ? 4 : 0) + (gift('jos') ? 10 : 0) + (S.up.cart ? 30 : 0);
export const filled = () => Object.values(S.inv).reduce((a, b) => a + (b ?? 0), 0);
export const has = (k: Good, n = 1) => (S.inv[k] ?? 0) >= n;
export const q = (id: string) => S.q[id] ?? 0;
