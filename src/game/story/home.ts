/** Дом и сад: обустройство, грядки, стол для гостей, ночной стук. */
import { SFX } from '../audio';
import { GOODS, VERSE, type Good } from '../data';
import { sparkle } from '../effects';
import { g, gift, has, P, RT, S, save, type Crop } from '../state';
import { hud, toast, type Option } from '../store';
import { add, bond as warm, gain, good, neutral, pay, sin, take } from '../soul';
import { openPanel, prayers, say } from '../talk';
import { ALTAR, bedOpen, BEDS, BUNCH, HIVE, NIGHTS, OVEN, SIGN, syncHome, TABLE } from '../world/homestead';
import { friend, grudge } from './memory';
import { PEOPLE, who } from './people';
import { it } from './spots';
import { PLACES_AT_TABLE } from './presence';

export interface HomeItem {
  id: string;
  name: string;
  txt: string;
  wood?: number;
  coin?: number;
}
export const HOME: HomeItem[] = [
  { id: 'fence', name: 'Забор с калиткой', txt: 'Двор сразу становится двором. Калитка не запирается.', wood: 8 },
  { id: 'beds', name: 'Ещё три грядки', txt: 'Всего будет шесть.', wood: 4, coin: 8 },
  { id: 'table', name: 'Большой стол', txt: 'Можно звать гостей и кормить голодных.', wood: 8, coin: 10 },
  { id: 'flowers', name: 'Цветник', txt: 'Раз в день можно срезать букет и кому-нибудь подарить.', coin: 12 },
  { id: 'lantern', name: 'Фонарь у калитки', txt: 'Ночью на свет приходят путники.', coin: 15 },
  { id: 'oven', name: 'Печь во дворе', txt: 'Из двух снопов пшеницы выходит три хлеба.', wood: 6, coin: 18 },
  { id: 'hive', name: 'Улей', txt: 'Раз в день горшочек мёда.', wood: 2, coin: 25 },
  {
    id: 'altar',
    name: 'Уголок для молитвы',
    txt: 'Маленькая Мария под навесом. Розарий можно читать дома.',
    wood: 4,
    coin: 12,
  },
];
export function buildItem(o: HomeItem) {
  if (S.house[o.id]) return;
  if (o.wood && !has('wood', o.wood))
    return toast('Не хватает дров: нужно ' + o.wood + '. Их рубят из сухих деревьев в лесу');
  if (o.coin && !pay(o.coin)) return;
  if (o.wood) take('wood', o.wood);
  S.house[o.id] = 1;
  syncHome();
  SFX.chop();
  SFX.good();
  toast(o.name + ': готово', 'good');
  hud();
  save();
}
export const PAINT_PRICE = 6;
export const ROOFS = [0x5fa3ab, 0xd9775c, 0xa983b0, 0x92b574, 0xe09a55, 0x7a96c0];
export const SHUTTERS = [0xe0798a, 0x5fa8a8, 0xffcf5c, 0x8fbf72, 0x9a86c8, 0xfff4e0];
export function paintHome(roof: number, shutters: number) {
  if (!pay(PAINT_PRICE)) return;
  S.paint = [roof, shutters];
  syncHome();
  toast('Дом перекрашен', 'good');
  save();
}

/* ---------- огород ---------- */
const CROPS: Record<Crop, { name: string; of: string; seed: number; good: Good; n: number; note: string }> = {
  carrot: { name: 'Морковь', of: 'моркови', seed: 1, good: 'veg', n: 3, note: 'две ночи' },
  pumpkin: { name: 'Тыквы', of: 'тыкв', seed: 2, good: 'veg', n: 6, note: 'три ночи' },
  straw: { name: 'Клубника', of: 'клубники', seed: 4, good: 'straw', n: 3, note: 'две ночи, растёт снова' },
};
/** Ночью растёт то, что полито. */
export function growGarden() {
  for (const b of S.beds) {
    if (!b) continue;
    if (RT.rain === 2) b.wet = Math.max(b.wet, 1);
    if (b.wet > 0) {
      b.n++;
      b.wet--;
    }
  }
}
const ripe = (i: number) => {
  const b = S.beds[i];
  return !!b && b.n >= NIGHTS[b.k];
};
function sow(i: number) {
  say('Грядка', 'Земля мягкая, дедушка её любил. Что посадить?', [
    ...(Object.keys(CROPS) as Crop[]).map<Option>((k) => [
      CROPS[k].name + ', ' + CROPS[k].note,
      () => {
        if (!pay(CROPS[k].seed)) return;
        S.beds[i] = { k, n: 0, wet: 0 };
        P.act = 0.5;
        syncHome();
        save();
        toast('Посажено. Принеси воды из колодца на площади');
      },
      CROPS[k].seed + (CROPS[k].seed === 1 ? ' монета' : ' монеты'),
    ]),
    ['Потом'],
  ]);
}
function water() {
  P.carry = null;
  P.act = 0.6;
  for (const b of S.beds) if (b) b.wet = S.up.tub ? 2 : 1;
  SFX.pick();
  syncHome();
  hud();
  save();
  toast(S.up.tub ? 'Полито. Воды в кадке хватит на две ночи' : 'Полито. За ночь подрастёт', 'good');
}
BEDS.forEach(([x, z], i) =>
  it(
    x,
    z,
    1.75,
    () => {
      if (!bedOpen(i)) return null;
      const b = S.beds[i];
      if (!b) return 'Посадить';
      if (ripe(i)) return 'Собрать: ' + CROPS[b.k].name.toLowerCase();
      if (b.wet > 0) return CROPS[b.k].name + ': растёт';
      return P.carry === 'water' ? 'Полить все грядки' : CROPS[b.k].name + ': нужна вода';
    },
    () => {
      const b = S.beds[i];
      if (!b) return sow(i);
      const c = CROPS[b.k];
      if (ripe(i)) {
        if (!add(c.good, c.n + (S.up.seed ? 2 : 0))) return;
        P.act = 0.5;
        // клубника даёт новые ягоды с того же куста
        S.beds[i] = b.k === 'straw' ? { k: 'straw', n: 0, wet: 0 } : null;
        syncHome();
        save();
      } else if (b.wet > 0) toast('Полито. Осталось ночей: ' + (NIGHTS[b.k] - b.n));
      else if (P.carry === 'water') water();
      else toast('Сухо. Ведро набирают в колодце на площади');
    },
  ),
);

/* ---------- двор ---------- */
it(
  SIGN[0],
  SIGN[1],
  2.3,
  () => 'Дом и сад',
  () => openPanel({ kind: 'home', tab: 0 }),
);
it(
  BUNCH[0],
  BUNCH[1],
  2,
  () => (S.house.flowers && !S.d.bunch && !P.carry ? 'Срезать букет' : null),
  () => {
    S.d.bunch = 1;
    P.carry = 'flowers';
    SFX.pick();
    toast('Подари букет кому хочешь или отнеси Марии к гроту');
  },
);
it(
  OVEN[0],
  OVEN[1],
  2.6,
  () => (S.house.oven ? 'Испечь хлеб' : null),
  () => {
    if (!has('wheat', 2)) return toast('Нужно два снопа пшеницы. Её жнут на поле за твоим домом');
    take('wheat', 2);
    add('bread', 3);
    toast('Корочка хрустит. Пахнет на всю улицу', 'good');
  },
);
it(
  HIVE[0],
  HIVE[1],
  1.9,
  () => (S.house.hive && !S.d.honey ? 'Взять мёд' : null),
  () => {
    if (add('honey', 1)) S.d.honey = 1;
  },
);
it(
  ALTAR[0],
  ALTAR[1],
  1.9,
  () => (S.house.altar ? 'Помолиться в саду' : null),
  () => prayers(1),
);

/* ---------- стол ---------- */
const FOOD: Good[] = ['veg', 'bread', 'fish', 'straw', 'mush', 'apple', 'honey'];
/** Людовик умел накрыть стол на всех. */
const need = () => (gift('lou') ? 2 : 4);
const food = () => FOOD.reduce((a, k) => a + (S.inv[k] ?? 0), 0);
/** На стол идёт то, чего больше. */
function serve() {
  const dishes = new Set<string>();
  const n = need();
  for (let i = 0; i < n; i++) {
    const k = FOOD.reduce((a, b) => ((S.inv[b] ?? 0) > (S.inv[a] ?? 0) ? b : a));
    take(k);
    dishes.add(GOODS[k][0].toLowerCase());
  }
  S.d.feast = 1;
  return [...dishes].join(', ');
}
const free = (id: string) => {
  const n = who(id);
  return (!n.when || !!n.when()) && !grudge(id) && S.visit !== id && !S.ch.crew.includes(id);
};
const names = (ids: string[]) => ids.map((id) => who(id).name).join(', ');
function invite(ids: string[]) {
  S.guests = ids.slice(0, PLACES_AT_TABLE);
  S.feasts++;
  S.guests.forEach((id) => warm(id, 1));
  sparkle(40);
  hud();
  save();
}
const TALES = [
  'Лазарь поёт вполголоса, остальные подстукивают ложками. Получается почти в лад.',
  'Кто-то рассказывает про рыбу размером с лодку. С каждым куском рыба растёт.',
  'На минуту все замолчали. Хорошо замолчали, не потому что нечего сказать.',
  'Соня считает, сколько раз ты улыбнулся. Говорит, сбилась.',
];
it(
  TABLE[0],
  TABLE[1],
  3.1,
  () => (!S.house.table ? null : S.guests.length ? 'Посидеть с гостями' : S.d.feast ? null : 'Накрыть стол'),
  () => {
    if (S.guests.length) {
      S.t = Math.min(0.99, S.t + 0.015);
      return say(
        'За столом',
        TALES[(S.feasts + Math.floor(S.t * 40)) % TALES.length].replace('улыбнулся', g('улыбнулся', 'улыбнулась')),
      );
    }
    const enough = food() >= need();
    const hungry = ['laz', 'sav', 'ego', 'son', 'gav'].filter(free);
    const near = PEOPLE.map((n) => n.id).filter((id) => friend(id) && free(id) && !hungry.includes(id));
    const hint = enough ? need() + ' продукта' : 'мало еды';
    say(
      'Большой стол',
      enough
        ? 'Еды хватит на всех, кого позовёшь. Кого позвать?'
        : 'Стол пустой: нужно ' +
            need() +
            ' любых продукта, а есть ' +
            food() +
            '. Годятся овощи, хлеб, рыба, грибы, ягоды.',
      [
        hungry.length > 0 && [
          'Тех, кому есть нечего',
          () => {
            const menu = serve();
            invite(hungry);
            good('feast', 'Обед для голодных', 9);
            say(
              'Большой стол',
              'На столе ' + menu + '. Пришли: ' + names(S.guests) + '.\n\n«' + VERSE.feast + '»\n' + VERSE.feastR,
            );
          },
          hint,
          !enough,
        ],
        near.length > 0 && [
          'Друзей',
          () => {
            const menu = serve();
            invite(near);
            good('party', 'Друзья за одним столом', 4);
            say(
              'Большой стол',
              'На столе ' + menu + '. Пришли: ' + names(S.guests) + '. Шумно и тесно, как и должно быть.',
            );
          },
          hint,
          !enough,
        ],
        enough && [
          'Никого. Съесть всё ' + g('самому', 'самой'),
          () => {
            serve();
            P.fed = 60;
            sin('glut', 'Пир для одного при закрытой калитке', 6);
          },
          need() + ' продукта',
        ],
        ['Не сейчас'],
      ],
    );
  },
);

/* ---------- ночной стук ---------- */
const STRANGERS: [string, string, string][] = [
  [
    'Паломник',
    'Седой человек с посохом. «Увидел свет. Мне бы до утра под крышу, я тихий».',
    'На столе лежит деревянный крестик и шесть монет. Ни имени, ни записки.',
  ],
  [
    'Женщина с ребёнком',
    'Ребёнок спит у неё на плече. «Мы к сестре, за реку. Не успели до темноты».',
    'Постель заправлена лучше, чем была. Под кружкой шесть монет и детский рисунок: дом с фонарём.',
  ],
  [
    'Промокший возчик',
    'С шапки капает. «Ось сломалась. В трёх домах не открыли».',
    'У крыльца сложены дрова, а на них шесть монет. Возчик уехал до рассвета.',
  ],
];
/** Возвращает true, если в дверь постучали: тогда день закончится после ответа. */
export function nightKnock(next: () => void) {
  if (!S.house.lantern || S.day - S.knock < 2 || S.t < 0.2) return false;
  const [name, text] = STRANGERS[S.day % STRANGERS.length];
  S.knock = S.day;
  const meal = FOOD.find((k) => has(k));
  const end = (note: number) => {
    S.flag.note = note;
    S.flag.noteBy = S.day % STRANGERS.length;
    next();
  };
  say('Ночной стук', 'Ты уже засыпаешь, когда в дверь стучат.\n\n' + name + '. ' + text, [
    meal && [
      'Впустить и накормить',
      () => {
        take(meal);
        good('shelter', 'Ночлег и ужин для путника', 9);
        end(2);
      },
      GOODS[meal][0].toLowerCase(),
    ],
    [
      'Впустить переночевать',
      () => {
        good('shelter', 'Ночлег для путника', 6);
        end(1);
      },
    ],
    [
      'Пустить за пять монет',
      () => {
        gain(5);
        neutral('Ночлег для путника за пять монет');
        end(0);
      },
      '+5 монет',
    ],
    [
      'Сделать вид, что никого нет дома',
      () => {
        neutral('Ночной стук, на который никто не ответил');
        end(3);
      },
    ],
  ]);
  return true;
}
/** Что осталось утром после ночного гостя. */
export function guestNote(): string | null {
  const n = S.flag.note;
  S.flag.note = 0;
  if (!n) return null;
  if (n === 3) return 'У калитки на мокрой земле следы. Они подходят к двери, долго стоят и уходят к дороге.';
  gain(6);
  return STRANGERS[S.flag.noteBy ?? 0][2] + (n === 2 ? '\n\n«' + VERSE.guest + '»\n' + VERSE.guestR : '');
}
