/** Город Довольства: аттракционы, игры, сладости и шатёр, из которого не хочется уходить. */
import { SFX, tone } from '../audio';
import { ss } from '../core/math';
import { VERSE } from '../data';
import { callDonkey, view } from '../hero';
import { g, P, RT, S, soul } from '../state';
import { hud, toast, type Option } from '../store';
import { gain, good, pay, sin } from '../soul';
import { later, say } from '../talk';
import { person, walkAnim, type Look, type Model, type Rig } from '../world/creatures';
import {
  BALLOONS,
  BOOTHS,
  CAROUSEL,
  fairAnim,
  GY,
  seats,
  SHIP,
  SLIDE,
  STAGE,
  SWING,
  TENT,
  WHEEL,
  type Seat,
} from '../world/fair';
import { FAIR, push } from '../world/layout';
import { sc } from '../core/render';
import { skyU } from '../world/sky';
import { ending } from './endings';
import { it } from './spots';

const [FX, FZ] = FAIR;
const fun = () => S.d.fun ?? 0;
/** Сколько длится круг, где выйти, откуда смотрит камера. */
const RIDES: Record<
  Seat,
  { name: string; at: [number, number]; r: number; pr: number; len: number; zoom: number; seat: number; words: string }
> = {
  carousel: {
    name: 'Карусель',
    at: [CAROUSEL.x, CAROUSEL.z + 7.4],
    r: 4,
    pr: 2,
    len: 34,
    zoom: 9,
    seat: 2,
    words: 'Лошадки в гирляндах едут по кругу. Они очень стараются и никуда не приезжают.',
  },
  wheel: {
    name: 'Колесо обозрения',
    at: [WHEEL.x, WHEEL.z + 6.4],
    r: 3.6,
    pr: 3,
    len: 38,
    zoom: 8,
    seat: 0,
    words: 'Сверху видно всю долину. Говорят, если присмотреться, на горе видно и другие врата, узкие.',
  },
  swing: {
    name: 'Цепочная карусель',
    at: [SWING.x, SWING.z + 5.4],
    r: 3.6,
    pr: 2,
    len: 26,
    zoom: 11,
    seat: 3,
    words: 'Ноги болтаются, ветер в лицо, внизу мелькают огни.',
  },
  coaster: {
    name: 'Горки',
    at: [26.6, 20],
    r: 3.4,
    pr: 4,
    len: 42,
    zoom: 8,
    seat: 1,
    words: 'Вагончики грохочут, кто-то визжит, и непонятно, от страха или от счастья.',
  },
  ship: {
    name: 'Корабль-качели',
    at: [SHIP.x - 3.4, SHIP.z + 1],
    r: 3,
    pr: 2,
    len: 26,
    zoom: 11,
    seat: 0,
    words: 'Ладья с золотым носом летит вверх, замирает и падает вниз. Плывёт весь день и всё у того же причала.',
  },
  slide: {
    name: 'Горка-маяк',
    at: [SLIDE.x + 4.6, SLIDE.z + 2.4],
    r: 2.8,
    pr: 1,
    len: 9,
    zoom: 9,
    seat: 0,
    words: 'Наверх по лесенке долго, вниз по жёлобу быстро. Дети спорят, кто съехал уже сто раз.',
  },
};
/** Сесть. Номер места подбираем так, чтобы кабина была внизу. */
function board(id: Seat) {
  const r = RIDES[id];
  if (P.ride) callDonkey();
  let seat = r.seat;
  if (id === 'wheel') {
    let low = 1e9;
    for (let k = 0; k < WHEEL.n; k++) {
      const y = seats.wheel(RT.time, k)[1];
      if (y < low) {
        low = y;
        seat = k;
      }
    }
  }
  RT.trip = { id, seat, t: r.len, zoom: view.zoom, end: { x: FX + r.at[0], z: FZ + r.at[1], yaw: 0 } };
  view.zoom = r.zoom;
  P.carry = null;
  S.d.fun = fun() + 1;
  // время здесь летит незаметно
  S.t = Math.min(0.94, S.t + 0.03);
  SFX.free();
  hud();
}
export function getOff() {
  const trip = RT.trip;
  if (!trip) return;
  RT.trip = null;
  view.zoom = trip.zoom;
  Object.assign(P, { x: trip.end.x, z: trip.end.z, vy: 0 });
  P.y = GY;
  hud();
  if (fun() === 3) later(() => toast('Кажется, прошло пять минут. А солнце уже передвинулось'), 900);
}
/** Герой сидит: место считается вместе с аттракционом. */
export function tripTick(dt: number) {
  const trip = RT.trip;
  if (!trip) return;
  const [x, y, z, yaw] = seats[trip.id](trip.id === 'slide' ? 1 - trip.t / RIDES.slide.len : RT.time, trip.seat);
  Object.assign(P, { x, y, z, vy: 0, mv: 0 });
  if (trip.id !== 'wheel') {
    P.yaw = yaw;
    if (view.hold <= 0) {
      let d = (yaw - view.yaw) % 6.28318;
      if (d > 3.14159) d -= 6.28318;
      if (d < -3.14159) d += 6.28318;
      view.yaw += d * Math.min(1, dt * 1.6);
    }
  } else P.yaw = view.yaw;
  trip.t -= dt;
  if (trip.t < 0 && (trip.id !== 'wheel' || y < GY + 2.2)) getOff();
}
for (const id in RIDES) {
  const r = RIDES[id as Seat];
  it(
    FX + r.at[0],
    FZ + r.at[1],
    r.r,
    () => r.name,
    () => {
      const n = fun();
      const late = n >= 5;
      const go = () => {
        if (!pay(r.pr)) return;
        if (late && !S.d.funsin) {
          S.d.funsin = 1;
          sin('sloth', 'Весь день на аттракционах, пока дела ждали', 5);
        }
        board(id as Seat);
      };
      say(
        r.name,
        late
          ? 'Билетёр зевает: «Снова ты? День всё равно пропал, катайся до темноты. Дела никуда не денутся. Их кто-нибудь другой сделает».'
          : r.words,
        [
          [late ? 'Махнуть рукой на дела и кататься' : 'Прокатиться', go, r.pr + ' ' + (r.pr < 5 ? 'монеты' : 'монет')],
          [late ? 'Хватит на сегодня' : 'Не сейчас'],
        ],
      );
    },
  );
}
const place = (b: number[], out = 2.5): [number, number] => [
  FX + b[0] + Math.sin(b[2]) * out,
  FZ + b[1] + Math.cos(b[2]) * out,
];
it(
  ...place(BOOTHS.sweet),
  2.8,
  () => 'Сладости',
  () => {
    const n = S.d.sweet ?? 0;
    say(
      'Лавка сладостей',
      n < 2
        ? 'Сахарная вата, яблоки в карамели, пряники с глазурью. Пахнет так, что ноги сами подошли.'
        : 'Живот уже просит пощады. Продавец подмигивает: «Третья порция вкуснее второй! Четвёртая ещё вкуснее!»',
      [
        [
          n < 2 ? 'Съесть сахарную вату' : 'Съесть ещё, хотя уже не лезет',
          () => {
            if (!pay(2)) return;
            S.d.sweet = n + 1;
            P.fed = 60;
            SFX.pick();
            if (n === 2) sin('glut', 'Сладкое через силу, лишь бы ещё', 5);
            else toast('Сладко! Минуту бежишь быстрее');
            hud();
          },
          '2 монеты',
        ],
        ['Пройти мимо'],
      ],
    );
  },
);
it(
  ...place(BOOTHS.rings),
  2.8,
  () => 'Набрось кольцо',
  () =>
    say(
      'Набрось кольцо',
      'Пять бутылок, три кольца. Хозяин прищурился: «Попадёшь дважды, приз твой. Тут всё честно. Почти».',
      [
        [
          'Бросить',
          () => {
            if (!pay(3)) return;
            const hits = [0, 1, 2].filter(() => Math.random() < 0.52).length;
            SFX.chop();
            if (hits > 1) {
              gain(hits === 3 ? 12 : 6);
              toast('Попал' + g('', 'а') + ' ' + hits + ' раза из трёх!', 'good');
            } else
              toast(hits ? 'Одно кольцо на горлышке, два в траве' : 'Все три в траве. Бутылки будто сами отодвинулись');
          },
          '3 монеты',
        ],
        ['Не сегодня'],
      ],
    ),
);
const luck = (): void => {
  const n = S.d.luck ?? 0;
  say(
    'Колесо удачи',
    n < 3
      ? 'Колесо трещит, стрелка дрожит. «Поставь пять, забери пятнадцать! Кому-то же сегодня повезёт».'
      : 'Пальцы сами тянутся к кошельку. «Отыграешься! Ещё один раз. Последний». Рядом на скамейке человек смотрит в пустые ладони.',
    [
      [
        n < 3 ? 'Поставить пять монет' : 'Поставить ещё, чтобы отыграться',
        () => {
          if (!pay(5)) return;
          S.d.luck = n + 1;
          const win = Math.random() < 0.27;
          for (let i = 0; i < 9; i++) tone(700 + (i % 2) * 90, 0.04, 0.05, 'square', i * 0.09 + i * i * 0.008);
          if (win) gain(15);
          toast(win ? 'Стрелка замерла на золотом!' : 'Чуть-чуть не дошла. Всегда чуть-чуть', win ? 'good' : undefined);
          if (n === 3) sin('greed', 'Ставка за ставкой, чтобы отыграться', 6);
          else later(luck, 700);
        },
        '5 монет',
      ],
      ['Отойти от колеса'],
    ],
  );
};
it(...place(BOOTHS.luck), 2.8, () => 'Колесо удачи', luck);
it(
  ...place(BOOTHS.toys),
  2.6,
  () => 'Игрушки',
  () =>
    say('Лавка игрушек', 'Волчки, вертушки, деревянные солдатики. У каждого нарисована одна и та же улыбка.', [
      !S.d.toy && [
        'Купить вертушку и подарить ребёнку в толпе',
        () => {
          if (!pay(3)) return;
          S.d.toy = 1;
          good('toy', 'Вертушка для незнакомого ребёнка', 2);
        },
        '3 монеты',
      ],
      ['Пойти дальше'],
    ]),
);
it(
  FX + BALLOONS[0],
  FZ + BALLOONS[1],
  2.6,
  () => 'Продавец шаров',
  () =>
    say(
      'Продавец шаров',
      '«Один шарик, одна монета. Отпустишь, улетит выше всех! Вернётся ли? Нет, у нас тут ничего не возвращается».',
      [
        [
          'Купить и отпустить в небо',
          () => {
            if (!pay(1)) return;
            SFX.free();
            toast('Красная точка стала крошечной и пропала в облаках');
          },
          '1 монета',
        ],
        [
          'Спросить, как выйти',
          () => say('Продавец шаров', '«Выйти? Туда же, где вошёл. Странно, об этом почти никто не спрашивает».'),
        ],
        ['Идти дальше'],
      ],
    ),
);
// заблудившаяся девочка и уставший скрипач
const GIRL: [number, number] = [FX - 9, FZ + 37];
it(
  ...GIRL,
  2.6,
  () => (S.d.girl ? null : 'Девочка плачет'),
  () =>
    say(
      'Девочка',
      'Лет шести, кулачки мокрые. «Я каталась и каталась. А теперь не помню, где мама. Она сказала ждать у ворот, а тут везде одинаковые огни…»',
      [
        [
          'Взять за руку и отвести к воротам',
          () => {
            S.d.girl = 1;
            S.t = Math.min(0.95, S.t + 0.01);
            good('lostgirl', g('Отвёл', 'Отвела') + ' потерявшуюся девочку к маме', 5);
            say('У ворот', 'Мама обняла её так, что шарик лопнул. Никто из них этого даже не заметил.');
          },
        ],
        ['Дать монету на карусель', () => pay(1) && toast('Девочка посмотрела на монету и заплакала громче')],
        ['Сказать, что некогда'],
      ],
    ),
);
it(
  FX + STAGE.x + Math.sin(2.2) * 4.6,
  FZ + STAGE.z + Math.cos(2.2) * 4.6,
  3,
  () => 'Музыканты',
  () =>
    say(
      'Скрипач',
      'Улыбка нарисована, глаза закрываются. Он шепчет, не опуская смычка: «Нам нельзя останавливаться. Если музыка смолкнет, все услышат, как тихо внутри».',
      [
        [
          S.d.play ? 'Ещё послушать' : 'Постоять рядом и спросить, как его зовут',
          () => {
            if (S.d.play) return toast('Вальс пошёл на новый круг');
            S.d.play = 1;
            good('fiddler', 'Разговор с усталым скрипачом', 3);
            say(
              'Скрипач',
              '«Йозеф. …Меня давно никто не спрашивал. Знаешь, я ведь раньше играл в церкви на горе. Там после последней ноты можно было помолчать».',
            );
          },
        ],
        ['Танцевать дальше', () => toast('Раз-два-три, раз-два-три')],
      ],
    ),
);
// шатёр: здесь решается, остаться ли насовсем
it(
  FX + TENT.x,
  FZ + TENT.z + 12.6,
  4.4,
  () => 'Шатёр вечного праздника',
  () =>
    say(
      'Шатёр вечного праздника',
      'Распорядитель в золотом камзоле приподнимает занавес. Внутри столы без конца, музыка без пауз, и ни одного окна.\n\n«Оставайся! Завтра не наступит, никто ни о чём не спросит, мешок можно не снимать, у нас все с мешками. Только обратно здесь обычно не ходят».\n\n«' +
        VERSE.gate +
        '»\n' +
        VERSE.gateR,
      [
        ['Остаться навсегда', () => ending('wide')],
        [
          'Опустить занавес и уйти',
          () => {
            if (S.stones.length && S.d.turn === undefined) {
              S.d.turn = 1;
              good('turn', g('Ушёл', 'Ушла') + ' из шатра вечного праздника', 4);
            }
          },
        ],
      ],
    ),
);
it(
  183.6,
  -140.6,
  3.4,
  () => 'Привратник широких врат',
  () =>
    say(
      'Широкие врата',
      'Музыка, огни, запах карамели. Привратник улыбается: «С мешком? Конечно, с мешком! У нас все с мешками. Ничего менять не надо. Никогда. Проходи, врата всегда открыты».',
      [
        ['Войти на праздник', () => toast('Горки, карусели и колесо обозрения впереди, у площади')],
        [
          'Повернуть назад',
          () =>
            S.stones.length && S.d.turn === undefined && ((S.d.turn = 1), good('turn', 'Шаг назад от широких врат', 4)),
        ],
      ] as Option[],
    ),
);

/* ---------- толпа ---------- */
interface Guest {
  m: Model<Rig>;
  kind: 'walk' | 'dance' | 'stand' | 'sit';
  x: number;
  z: number;
  ry: number;
  r: number;
  a: number;
  v: number;
  ph: number;
}
const crowd: Guest[] = [];
const CLOTH = [0xd8443c, 0xe8b23c, 0x2f9c9a, 0xe86a96, 0x3f6fc4, 0x7fb84a, 0x7a4a9c, 0xf08a3c, 0xf2ead8];
const HAIR = [0x6a4a36, 0xb5703a, 0x3a302c, 0xd9b070, 0x8a5a3a, 0xc9c2b8];
const SKIN = [0xf7d5b8, 0xeec3a0, 0xd9a47c, 0xa87450];
const guest = (i: number, o: Partial<Guest> & { kind: Guest['kind'] }, look: Look = {}) => {
  const m = person({
    c: CLOTH[(i * 5) % 9],
    c2: CLOTH[(i * 7 + 3) % 9],
    hair: HAIR[i % 6],
    skin: SKIN[i % 4],
    long: i % 2,
    hat: i % 5 === 0 ? CLOTH[(i + 4) % 9] : undefined,
    s: i % 6 === 4 ? 0.68 : 0.92 + (i % 3) * 0.05,
    ...look,
  });
  m.visible = false;
  sc.add(m);
  crowd.push({ m, x: 0, z: 0, ry: 0, r: 0, a: 0, v: 0, ph: i * 1.7, ...o });
};
// гуляют по двум кругам, танцуют парами у помоста, стоят в очередях, торгуют
for (let i = 0; i < 9; i++)
  guest(i, { kind: 'walk', r: i % 2 ? 13.5 : 19.5, a: i * 0.7, v: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.25) });
for (let i = 0; i < 4; i++)
  for (const s of [0, 1])
    guest(
      20 + i * 2 + s,
      { kind: 'dance', x: -29 + (i % 2) * 5, z: 24 + Math.floor(i / 2) * 5 - (i % 2) * 2, a: s * Math.PI, r: 0.55 },
      { long: s },
    );
(
  [
    [WHEEL.x + 3.4, WHEEL.z + 7.6, Math.PI],
    [WHEEL.x + 4.8, WHEEL.z + 8, Math.PI],
    [SWING.x - 3.2, SWING.z + 6.4, 2.6],
    [25, 24.4, 1.57],
    [3, 7.9, 3.1],
    [BOOTHS.rings[0] - 2.6, BOOTHS.rings[1] - 2.2, 0.5],
    [-28.6, 11.4, 2.9],
  ] as [number, number, number][]
).forEach(([x, z, ry], i) => guest(40 + i, { kind: 'stand', x, z, ry }));
const seller = (b: number[], i: number, look: Look) =>
  guest(i, { kind: 'stand', x: b[0] - Math.sin(b[2]) * 0.55, z: b[1] - Math.cos(b[2]) * 0.55, ry: b[2] }, look);
seller(BOOTHS.sweet, 60, { c: 0xfff3dc, apron: 0xe86a96, hat: 0xfff3dc });
seller(BOOTHS.rings, 61, { c: 0x2f9c9a, beard: 0x6a4a36, hat: 0x3a4a86 });
seller(BOOTHS.luck, 62, { c: 0x7a4a9c, hat: 0x2a2430, beard: 0x2a2430 });
seller(BOOTHS.toys, 63, { c: 0x3f6fc4, hair: 0xd8d2c6, beard: 0xd8d2c6 });
guest(64, { kind: 'stand', x: BALLOONS[0], z: BALLOONS[1], ry: 0.4 }, { c: 0xe8b23c, hat: 0xd8443c });
guest(
  65,
  { kind: 'stand', x: TENT.x + 2.2, z: TENT.z + 12.4, ry: 0 },
  { c: 0xe8b23c, c2: 0x7a2f3c, hat: 0x7a2f3c, beard: 0x3a302c },
);
guest(
  66,
  { kind: 'stand', x: 182.4 - FX, z: -141.6 - FZ, ry: 0.5 },
  { c: 0x7a2f3c, c2: 0xe8b23c, hat: 0xe8b23c, beard: 0xb5703a },
);
guest(
  67,
  { kind: 'stand', x: GIRL[0] - FX, z: GIRL[1] - FZ, ry: 0.6 },
  { c: 0xe86a96, hair: 0xd9b070, long: 1, s: 0.62, hat: undefined },
);
const girl = crowd[crowd.length - 1];
for (let i = 0; i < 3; i++) {
  // музыканты на помосте
  const u = (i - 1) * 2.1,
    ry = 2.2;
  guest(
    70 + i,
    {
      kind: 'stand',
      x: STAGE.x + Math.cos(ry) * u + Math.sin(ry) * 0.4,
      z: STAGE.z - Math.sin(ry) * u + Math.cos(ry) * 0.4,
      ry,
      r: 0.86,
    },
    { c: 0x3a4a86, c2: 0xe8b23c, hat: 0xd8443c, s: 1 },
  );
}
const band = crowd.slice(-3);

const WALTZ = [
  392, 494, 587, 587, 0, 784, 784, 0, 587, 587, 0, 494, 440, 494, 523, 494, 440, 392, 330, 392, 440, 392, 0, 0,
];
let beat = 0;
let beatIn = 0;
const p = { x: 0, z: 0 };
export function fairTick(dt: number) {
  const d = Math.hypot(P.x - FX, P.z - FZ);
  const near = d < 290;
  const dark = skyU.n.value;
  fairAnim(RT.time, dt, near, dark);
  for (const n of crowd) {
    const close = d < 130 && (n !== girl || !S.d.girl);
    n.m.visible = close;
    if (!close) continue;
    let x = n.x,
      z = n.z,
      y = 0,
      ry = n.ry,
      k = 0;
    if (n.kind === 'walk') {
      n.a += (n.v * dt) / n.r;
      x = Math.cos(n.a) * n.r;
      z = Math.sin(n.a) * n.r;
      ry = -n.a + (n.v < 0 ? Math.PI : 0);
      n.ph += Math.abs(n.v) * dt * 2.4;
      k = 0.8;
    } else if (n.kind === 'dance') {
      const t = RT.time * 1.7 + n.x;
      x += Math.cos(t + n.a) * n.r;
      z += Math.sin(t + n.a) * n.r;
      ry = -(t + n.a) - Math.PI / 2;
      y = Math.abs(Math.sin(RT.time * 3.9 + n.x)) * 0.09;
      n.ph += dt * 6;
      k = 0.35;
    } else if (n.r) y = n.r;
    p.x = FX + x;
    p.z = FZ + z;
    if (n.kind === 'walk') push(p, 0.3);
    const toHero = Math.hypot(P.x - p.x, P.z - p.z);
    if (n.kind === 'stand' && toHero < 5 && !band.includes(n)) ry = Math.atan2(P.x - p.x, P.z - p.z);
    n.m.position.set(p.x, GY + y, p.z);
    n.m.rotation.y = ry;
    walkAnim(n.m, n.ph, k);
    const { aL, aR, body, head } = n.m.parts;
    if (n.kind === 'dance') aL.rotation.x = aR.rotation.x = -1.35;
    else if (band.includes(n)) {
      aL.rotation.x = -1.5;
      aR.rotation.x = -1.2 + Math.sin(RT.time * 7 + n.ph) * 0.35;
      body.rotation.z = Math.sin(RT.time * 3.9) * 0.05;
    } else if (n === girl) {
      aL.rotation.x = aR.rotation.x = -2.3;
      head.rotation.x = 0.35;
      body.position.y += Math.sin(RT.time * 9) * 0.004;
    } else if (n.kind === 'stand') {
      body.rotation.z = Math.sin(RT.time * 1.2 + n.ph) * 0.02;
      if (toHero < 9) aR.rotation.x = -2.6 + Math.sin(RT.time * 6 + n.ph) * 0.3;
    }
  }
  // вальс слышен ещё с дороги
  if (d < 150 && RT.playing) {
    beatIn -= dt;
    if (beatIn < 0) {
      beatIn = 0.27;
      const v = 0.045 * ss(150, 30, d) * (soul() < -30 ? 0.7 : 1);
      const note = WALTZ[beat % WALTZ.length];
      if (note) tone(note, 0.34, v, 'triangle');
      if (beat % 3 === 0) tone([196, 147, 165, 147][Math.floor(beat / 6) % 4], 0.3, v * 1.1, 'sine');
      else tone([494, 440, 494, 440][Math.floor(beat / 6) % 4], 0.12, v * 0.35, 'triangle');
      beat++;
    }
  }
}
