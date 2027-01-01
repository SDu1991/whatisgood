/** Часовня на лугу: общее дело, в котором помогают те, кому помог ты. */
import { SFX } from '../audio';
import { sparkle } from '../effects';
import { has, P, S, save } from '../state';
import { hud, toast, type Option } from '../store';
import { add, good, pay, take } from '../soul';
import { closePanel, openPanel, prayers, say } from '../talk';
import { sc } from '../core/render';
import { V3 } from '../core/shapes';
import { syncChapel } from '../world/chapel';
import { part } from '../world/creatures';
import { CHAPEL, circ, hAt } from '../world/layout';
import { bond, friend, grudge } from './memory';
import { PEOPLE, who } from './people';
import { it } from './spots';
import { PLACES_ON_SITE } from './presence';

export type Stuff = 'stone' | 'wood' | 'coin';
export interface Stage {
  name: string;
  txt: string;
  need: Partial<Record<Stuff, number>>;
  done: string;
}
export const STAGES: Stage[] = [
  {
    name: 'Стены',
    txt: 'От старой часовни остались пол и куски стен. Камни собирают у дорог, у поля и у реки.',
    need: { stone: 12, wood: 4 },
    done: 'Стены стоят. Внутри пока только небо, но это уже дом.',
  },
  {
    name: 'Крыша',
    txt: 'Стены ждут крышу. Нужны дрова и доски.',
    need: { wood: 14 },
    done: 'Последняя черепица легла на место. Ласточка тут же её проверила.',
  },
  {
    name: 'Дверь и окна',
    txt: 'Осталось вставить дверь и цветные стёкла. Стекло делают в городе, за него надо платить.',
    need: { wood: 6, coin: 30 },
    done: 'Солнце прошло сквозь стекло, и на полу легли цветные пятна.',
  },
  {
    name: 'Колокол и освящение',
    txt: 'Не хватает маленького колокола. Потом придёт отец Пётр.',
    need: { coin: 25 },
    done: '',
  },
];
export const STUFF: Record<Stuff, string> = { stone: 'Камни', wood: 'Дрова', coin: 'Монеты' };
export const stage = () => STAGES[S.ch.s] as Stage | undefined;
export const missing = (k: Stuff) => Math.max(0, (stage()?.need[k] ?? 0) - S.ch[k]);
export const ready = () => !!stage() && (Object.keys(STUFF) as Stuff[]).every((k) => !missing(k));

export function bring(k: Stuff) {
  const have = k === 'coin' ? S.money : (S.inv[k] ?? 0);
  const n = Math.min(have, missing(k), k === 'coin' ? 10 : 99);
  if (!n) return;
  if (k === 'coin') {
    if (!pay(n)) return;
  } else take(k, n);
  S.ch[k] += n;
  SFX.pick();
  hud();
  save();
}
/** Камни, снятые на исповеди, тоже годятся в стену. */
export function bringForgiven() {
  const n = Math.min(S.ch.free, missing('stone'));
  if (!n) return;
  S.ch.free -= n;
  S.ch.stone += n;
  SFX.free();
  toast('Бывшие грехи легли в стену часовни', 'good');
  hud();
  save();
}

/** Чем может помочь друг. */
const HELP: Record<string, [Stuff, number, string]> = {
  zah: ['stone', 4, 'Старый жёрнов расколю, как раз на угол пойдёт.'],
  gav: ['wood', 6, 'Таскать я умею. Раньше, правда, чужое.'],
  ily: ['wood', 4, 'Старую лодку разберём. Она своё отплавала, пусть теперь стоит.'],
  fom: ['wood', 4, 'Мачту отдам. Ровная, как твоё слово.'],
  kuz: ['coin', 15, 'Петли, гвозди и колокольчик с меня. Платы не надо.'],
  pro: ['stone', 3, 'Глины дам и камня. И покричу на всех, чтобы ровно клали.'],
  ann: ['coin', 8, 'Сошью покров на алтарь и продам два платка. Вот деньги.'],
  tim: ['stone', 1, 'Я принёс камень! Самый большой, какой смог!'],
  ego: ['stone', 2, 'Два камня и свисток. Свисток не для стены.'],
  laz: ['stone', 2, 'Силы мало, но два камня донесу. И спою, чтобы вам легче было.'],
  nik: ['coin', 12, 'Бери. Всё равно лежат. Пусть хоть раз полежат с толком.'],
  sav: ['coin', 2, 'Две монеты. Больше нет. Но эти от сердца.'],
  mta: ['coin', 8, 'Это нам на свадьбу подарили. Мы с Андреем решили, что так лучше.'],
  and: ['wood', 4, 'Доски для скамеек привёз. Посижу потом на своей.'],
  pet: ['stone', 3, 'Сутану подоткну и пойду. Камни я таскать умею, семинария была на горе.'],
  luk: ['stone', 3, 'Я как раз молился, чтобы было куда отнести эти три камня.'],
  tek: ['coin', 3, 'Держи, на свечи откладывала. Так и так Ему.'],
  mat: ['wood', 3, 'Старая яблоня упала. Пусть дальше послужит.'],
  gri: ['wood', 3, 'От загона жерди остались. Овцы не против.'],
  son: ['stone', 1, 'Вот камешек. Он похож на сердце, если смотреть отсюда.'],
};
export interface Helper {
  id: string;
  name: string;
  what: string;
  useful: boolean;
}
export const helpers = (): Helper[] =>
  Object.keys(HELP)
    .filter((id) => friend(id) && !S.ch.by[id] && !grudge(id) && (!who(id).when || who(id).when!()))
    .map((id) => {
      const [k, n] = HELP[id];
      return { id, name: who(id).name, what: STUFF[k].toLowerCase() + ' +' + n, useful: missing(k) > 0 };
    })
    .sort((a, b) => Number(b.useful) - Number(a.useful));
export function callHelper(id: string) {
  const [k, n, text] = HELP[id];
  if (S.ch.by[id] || !missing(k)) return;
  S.ch.by[id] = 1;
  S.ch[k] += n;
  if (!S.guests.includes(id) && S.visit !== id) S.ch.crew = [...S.ch.crew, id].slice(-PLACES_ON_SITE);
  SFX.good();
  closePanel();
  hud();
  save();
  say(who(id).name, text, [['Спасибо!', () => openPanel({ kind: 'chapel' })]]);
}

export function buildStage() {
  const now = stage();
  if (!now || !ready()) return;
  closePanel();
  if (S.ch.s === 3) return consecrate();
  S.ch.s++;
  S.ch.stone = S.ch.wood = S.ch.coin = 0;
  syncChapel();
  SFX.chop();
  sparkle(60);
  good('build' + S.ch.s, 'Часовня: ' + now.name.toLowerCase(), 6);
  const crew = S.ch.crew.map((id) => who(id).name);
  say('Часовня на лугу', (crew.length ? 'Сегодня здесь работали: ' + crew.join(', ') + '. И ты.\n\n' : '') + now.done);
}
const PATRONS: [string, string][] = [
  ['Святому Иосифу, который строил молча', 'Часовня святого Иосифа'],
  ['Святой Терезе, которая любила малое', 'Часовня святой Терезы'],
  ['Деве Марии', 'Часовня Девы Марии'],
  ['Блудному сыну, который вернулся', 'Часовня Возвращения'],
];
function consecrate() {
  say(
    'Отец Пётр',
    'Ну вот. Здесь двадцать лет росла крапива. А теперь тесно от людей. Кому посвятим?',
    PATRONS.map<Option>(([t, name]) => [
      t,
      () => {
        S.ch.s = 4;
        S.ch.name = name;
        S.ch.stone = S.ch.wood = S.ch.coin = 0;
        const all = PEOPLE.map((n) => n.id).filter(
          (id) =>
            id !== 'pet' &&
            (S.ch.by[id] || friend(id)) &&
            !grudge(id) &&
            !S.guests.includes(id) &&
            (!who(id).when || who(id).when!()),
        );
        S.ch.crew = ['pet', ...all.sort((a, b) => bond(b) - bond(a))].slice(0, PLACES_ON_SITE);
        syncChapel();
        SFX.bell(4);
        sparkle(90);
        good('chapel', name + ' освящена', 15);
        say(
          name,
          'Маленький колокол звонит впервые, немного робко. Отец Пётр кропит стены, а заодно и всех, кто стоит близко. ' +
            (all.length > 2
              ? 'Народу столько, что половина слушает снаружи.'
              : 'Людей немного. Но дверь открыта, и дорога рядом.'),
          [['Аминь']],
        );
      },
    ]),
  );
}

/* ---------- места ---------- */
it(
  CHAPEL[0] - 5.4,
  CHAPEL[1],
  3.4,
  () => (S.ch.s > 3 ? S.ch.name : S.ch.s ? 'Стройка часовни' : 'Развалины часовни'),
  () => {
    if (S.ch.s < 4) {
      if (S.seen.chapel) return openPanel({ kind: 'chapel' });
      S.seen.chapel = 1;
      return say(
        'Развалины часовни',
        'Здесь молились рыбаки перед ловлей. Потом была буря, потом все были заняты. На камне ещё видно: «Дом Мой…» Дальше мох.\n\nОдному тут работы на месяц. А если позвать людей, которым ты помогал?',
        [['Посмотреть, что нужно', () => openPanel({ kind: 'chapel' })], ['Потом']],
      );
    }
    say(S.ch.name, 'Внутри прохладно и пахнет деревом. Кто-то уже оставил на подоконнике полевые цветы.', [
      ['Помолиться', () => prayers()],
      !S.d.quiet && [
        'Побыть в тишине',
        () => {
          S.d.quiet = 1;
          P.freeT = 25;
          good('quiet', 'Тишина в часовне', 4);
        },
      ],
      ['Идти дальше'],
    ]);
  },
);
/** Кучи камней: через два дня находятся новые. */
export const ROCKS = [
  [40, 66],
  [26, 88],
  [44, 84],
  [88, 60],
  [32, 40],
  [22, -34],
  [50, -38],
  [-36, 54],
  [13, 70],
  [70, 72],
];
const piles = ROCKS.map(([x, z], i) => {
  const m = part(
    (b) => {
      for (let k = 0; k < 6; k++) {
        const a = k * 1.1 + i;
        const r = k < 5 ? 0.42 : 0;
        b.blob(
          0.27 + (k % 3) * 0.05,
          Math.cos(a) * r,
          k < 5 ? 0.14 : 0.42,
          Math.sin(a) * r,
          [0xd8cfc0, 0xc9bfb2, 0xe2d9ca][k % 3],
          {
            d: 3,
            s: V3(1.15, 0.8, 1),
          },
        );
      }
    },
    x,
    hAt(x, z),
    z,
  );
  circ(x, z, 0.45);
  sc.add(m);
  return m;
});
const rocksUp = (i: number) => S.rocks[i] === undefined || S.day - S.rocks[i] >= 2;
ROCKS.forEach(([x, z], i) =>
  it(
    x,
    z,
    2.2,
    () => (rocksUp(i) ? 'Собрать камни' : null),
    () => {
      if (!add('stone', 3)) return;
      S.rocks[i] = S.day;
      syncRocks();
    },
  ),
);
export function syncRocks() {
  piles.forEach((m, i) => {
    const up = rocksUp(i);
    m.scale.setScalar(up ? 1 : 0.55);
  });
}
/** Нести нечего, но часовня уже рядом: для списка дел. */
export const hasStuff = () =>
  (Object.keys(STUFF) as Stuff[]).some((k) => missing(k) && (k === 'coin' ? S.money > 20 : has(k)));
