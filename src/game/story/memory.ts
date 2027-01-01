/** Память деревни: жители помнят, как с ними поступили, и отвечают тем же. */
import { clamp } from '../core/math';
import { P, S, save, type Outcome } from '../state';
import { hud, toast } from '../store';
import { bond as warm, gain, good } from '../soul';
import { say } from '../talk';
import { syncHome } from '../world/homestead';
import { PEOPLE, type Person } from './people';
import { isStranger } from './strangers';

/** Кого задела каждая история. */
const TOUCHED: Record<string, string[]> = {
  med: ['ann', 'tim'],
  bell: ['sav', 'kuz', 'pet'],
  net: ['ily', 'fom'],
  pot: ['pro', 'ego'],
  pie: ['laz', 'nik'],
  mill: ['zah'],
  let: ['mta', 'and'],
  rob: ['gav', 'luk'],
  wood: ['dar', 'ign'],
  stn: ['vit', 'jan'],
  hon: ['mrt'],
  wil: ['ezh', 'rut'],
  hil: ['naz', 'eva', 'zos'],
};
const storyOf = (id: string) => Object.keys(TOUCHED).find((k) => TOUCHED[k].includes(id));
/** Чем история обернулась именно для этого человека. */
function outcomeFor(id: string): Outcome | undefined {
  const k = storyOf(id);
  const r = k && S.r[k];
  if (r !== 'bad') return r || undefined;
  // в плохом конце страдает не каждый
  if (k === 'pot') return id === (S.flag.blame ? 'ego' : 'pro') ? 'bad' : undefined;
  return [
    'ann',
    'tim',
    'sav',
    'ily',
    'laz',
    'zah',
    'mta',
    'and',
    'gav',
    'dar',
    'vit',
    'mrt',
    'ezh',
    'naz',
    'eva',
  ].includes(id)
    ? 'bad'
    : undefined;
}
/** Отношение к герою: 3 и больше друг, −3 и меньше обида. */
export function bond(id: string) {
  const r = outcomeFor(id);
  let n = (S.rel[id] ?? 0) + (r === 'bad' ? -3 : r ? 3 : 0);
  if (id === 'laz' && S.flag.mock) n -= 4;
  if (id === 'tek' && S.flag.rumor) n -= 2;
  if (id === 'mat' && S.flag.apples) n -= 2;
  if (id === 'var' && S.flag.varv) n -= 2;
  return n;
}
export const friend = (id: string) => bond(id) >= 3;
/** Закрытая дверь: человек знает, кто его обидел, и ждёт извинения. */
const COLD: Record<string, string> = {
  ann: 'Анна видит тебя и отворачивается к окну. Рука трогает пустое ухо.',
  sav: 'Савва молча смотрит в землю. Потом поворачивается спиной.',
  ego: 'Егорка прячется за колодец. «Мне с тобой нельзя. И не хочется».',
  pro: 'Дверь мастерской хлопает. Изнутри: «Закрыто! Для тебя закрыто».',
  laz: 'Лазарь натягивает шапку на глаза. Он не просит. Он ждёт, пока ты пройдёшь.',
  zah: 'Захар продолжает перебирать мокрую муку, будто рядом никого нет.',
  mta: 'Марта закрывает ставни. Сначала одну, потом вторую.',
};
export const grudge = (id: string) =>
  !!COLD[id] && (outcomeFor(id) === 'bad' || (id === 'laz' && !!S.flag.mock)) && !S.d['ask_' + id];

const WHY: Record<string, Record<Outcome, string>> = {
  med: {
    good: 'Помнит отвар для Тимки.',
    bad: 'Помнит, чем пришлось платить за отвар.',
    fixed: 'Помнит, как вернулись серьги.',
  },
  bell: {
    good: 'Слышит в колоколе своё имя.',
    bad: 'Две монеты Саввы на колоколе никто не заметил.',
    fixed: 'Помнит, что имя на колоколе перебили.',
  },
  net: {
    good: 'Помнит, кто помирил две лодки.',
    bad: 'Вяжет порезанные сети.',
    fixed: 'Помнит узлы, связанные вместе.',
  },
  pot: {
    good: 'Помнит прощение за горшки.',
    bad: 'Помнит, что вышло из-за горшков.',
    fixed: 'Помнит, что правду всё-таки сказали.',
  },
  pie: {
    good: 'Помнит пироги и место за столом.',
    bad: 'Помнит запах пирогов, которые не достались.',
    fixed: 'Помнит хлеб, который ему принесли.',
  },
  mill: { good: 'Помнит пять сухих мешков.', bad: 'Помнит мокрую муку.', fixed: 'Помнит возвращённый долг.' },
  let: { good: 'Помнит правду о письме.', bad: 'Письмо всё ещё лежит в ящике.', fixed: 'Помнит, что ложь исправили.' },
  rob: {
    good: 'Помнит, как разжали капкан.',
    bad: 'Помнит, как остался в лесу.',
    fixed: 'Помнит, что к нему вернулись.',
  },
  wood: {
    good: 'Помнит вязанку дров и правду о ней.',
    bad: 'Дрова сгорели, а обида осталась.',
    fixed: 'Помнит, что правда всё-таки дошла.',
  },
  stn: {
    good: 'Помнит, как не испугались сказать правду.',
    bad: 'Помнит каменный крест, который «уронил ветер».',
    fixed: 'Помнит, что ложь взяли назад.',
  },
  hon: {
    good: 'Помнит честный мёд.',
    bad: 'Помнит вернувшиеся бочки.',
    fixed: 'Помнит, как вернули деньги купцу.',
  },
  wil: {
    good: 'Помнит закат на двоих.',
    bad: 'Помнит кружку, до которой не дотянуться.',
    fixed: 'Помнит, что к нему вернулись без спешки.',
  },
  hil: {
    good: 'Помнит, кто сказал «пусти».',
    bad: 'Помнит ночи в стогу.',
    fixed: 'Помнит, что дурной слух взяли назад.',
  },
};
export interface Standing {
  id: string;
  name: string;
  label: string;
  text: string;
  value: number;
}
export function standings(): Standing[] {
  return PEOPLE.filter((n) => !isStranger(n.id) && (!n.when || n.when()) && (S.seen['met_' + n.id] || bond(n.id)))
    .map((n) => {
      const value = bond(n.id);
      const r = outcomeFor(n.id);
      const label =
        value >= 3
          ? 'Друг'
          : value > 0
            ? 'Рад тебя видеть'
            : value === 0
              ? 'Знакомый'
              : value > -3
                ? 'Сторонится'
                : 'В обиде';
      const text = r
        ? WHY[storyOf(n.id)!][r]
        : value > 0
          ? 'Помнит твои маленькие добрые дела.'
          : value < 0
            ? 'Что-то между вами не сказано.'
            : 'Пока ничего особенного между вами не было.';
      return { id: n.id, name: n.name, label, text, value };
    })
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
}

/* ---------- доверие и цены ---------- */
const TOWNS = [
  ['tek', 'ann', 'tim', 'ego', 'son', 'pro', 'sav', 'tro', 'mat', 'zah'],
  ['var', 'kuz', 'nik', 'laz', 'mta', 'gla', 'zah'],
];
/** Насколько рынок платит больше или меньше обычного. */
export const trust = (far: boolean) => clamp(TOWNS[far ? 1 : 0].reduce((a, id) => a + bond(id), 0) * 0.025, -0.3, 0.25);
/** Хлеб дорожает, если мука пропала. */
export const breadPrice = () => (S.r.mill === 'bad' ? 6 : S.r.mill ? 2 : 3);

/* ---------- благодарность ---------- */
interface Thanks {
  id: string;
  story: string;
  text: () => string;
  take: string;
  give: () => void;
}
const into = (k: 'bread' | 'fish' | 'wood', n: number) => {
  S.inv[k] = (S.inv[k] ?? 0) + n;
};
/** Построить бесплатно, а если уже есть, то отдать другое. */
const build = (id: string, other: () => void) => {
  if (S.house[id]) other();
  else {
    S.house[id] = 1;
    syncHome();
  }
};
const THANKS: Thanks[] = [
  {
    id: 'ann',
    story: 'med',
    text: () => 'Я сшила тебе сумку. Тимка выбирал пуговицы, поэтому они разные. Носи, пожалуйста.',
    take: 'В корзину и сумку влезает на 4 больше',
    give: () => (S.up.bag = 1),
  },
  {
    id: 'zah',
    story: 'mill',
    text: () => 'С первого помола. Ещё тёплый. Четыре каравая, и не спорь, я мельник, мне виднее.',
    take: '+4 хлеба',
    give: () => into('bread', 4),
  },
  {
    id: 'gav',
    story: 'rob',
    text: () =>
      S.house.fence
        ? 'Забор у тебя уже есть. Ну, вот дрова. Колол сам, без капканов.'
        : 'Я с рассвета тут стучу. Забор у тебя теперь. Раньше я через такие лазил, так что знаю, как ставить.',
    take: 'Забор или дрова',
    give: () => build('fence', () => into('wood', 6)),
  },
  {
    id: 'ily',
    story: 'net',
    text: () => 'Мы с Фомой решили: первая рыба твоя. Он хотел сам прийти, да руль не бросишь.',
    take: '+4 рыбы',
    give: () => into('fish', 4),
  },
  {
    id: 'pro',
    story: 'pot',
    text: () =>
      'Слепил тебе кадку под воду. Большую! Раз наполнишь, и грядки две ночи пьют. Не треснет, я проверял. Головой.',
    take: 'Полива хватает на две ночи',
    give: () => (S.up.tub = 1),
  },
  {
    id: 'laz',
    story: 'pie',
    text: () =>
      'У меня ничего нет, ты знаешь. Но семена я сберёг. С той весны, когда жена была жива. Пусть у тебя растут.',
    take: 'Урожай с каждой грядки больше',
    give: () => (S.up.seed = 1),
  },
  {
    id: 'kuz',
    story: 'bell',
    text: () =>
      S.house.lantern
        ? 'Фонарь у тебя горит, видел. Тогда возьми монеты: осталось от колокола, а чужого мне не надо.'
        : 'От колокола осталась бронза. Я выковал фонарь и повесил у твоей калитки. Люди по ночам ходят, пусть видят, что тут не спят.',
    take: 'Фонарь или 15 монет',
    give: () => build('lantern', () => gain(15)),
  },
  {
    id: 'mta',
    story: 'let',
    text: () =>
      S.house.flowers
        ? 'Цветник у тебя свой, какой красивый! Тогда вот, возьми. Это нам на свадьбу надарили, а нам двоим много.'
        : 'Это цветы со свадьбы, с корнями. Андрей копал, я командовала. Теперь у тебя цветник.',
    take: 'Цветник или 12 монет',
    give: () => build('flowers', () => gain(12)),
  },
];
/** Утром решаем, кто придёт с благодарностью: не раньше чем через два дня. */
export function planVisit() {
  const ready = THANKS.find((t) => {
    const r = S.r[t.story];
    return (r === 'good' || r === 'fixed') && !S.gifts[t.id] && S.day - (S.rd[t.story] ?? 0) >= 2;
  });
  S.visit = ready?.id ?? null;
}
export const visitor = () => (S.visit && !S.gifts[S.visit] ? S.visit : null);
function thank(n: Person) {
  const t = THANKS.find((x) => x.id === n.id)!;
  say(
    n.name,
    (S.r[t.story] === 'fixed'
      ? 'Я долго думал' +
        (n.look.long ? 'а' : '') +
        ', идти или нет. Пришл' +
        (n.look.long ? 'а' : 'и ноги сами') +
        '.\n\n'
      : '') + t.text(),
    [
      [
        'Спасибо!',
        () => {
          S.gifts[n.id] = 1;
          t.give();
          toast(t.take, 'good');
          hud();
          save();
        },
        t.take,
      ],
    ],
  );
}

/** Подойти к жителю: сначала то, что между вами, потом обычный разговор. */
export function meet(n: Person) {
  if (isStranger(n.id)) return n.talk();
  S.seen['met_' + n.id] = 1;
  if (visitor() === n.id) return thank(n);
  if (grudge(n.id))
    return say(n.name, COLD[n.id], [
      [
        'Постучать и попросить прощения',
        () => {
          S.d['ask_' + n.id] = 1;
          n.talk();
        },
      ],
      ['Уйти'],
    ]);
  if (P.carry === 'flowers')
    return say(n.name, bond(n.id) < 0 ? 'Это мне? …После всего?' : 'Какие цветы! Кому такая красота?', [
      [
        'Это вам',
        () => {
          P.carry = null;
          warm(n.id, 1);
          good('bouquet', 'Букет из своего сада: ' + n.name, 3);
          say(
            n.name,
            n.look.beard
              ? 'Мне цветов с самой свадьбы не дарили. Да и тогда их держал не я.'
              : 'Поставлю на окно. Чтобы с улицы тоже видели.',
          );
        },
      ],
      ['Просто поговорить', n.talk],
    ]);
  n.talk();
}
