import { PI, sg } from '../../core/math';
import { KIND, V3, type GB } from '../../core/shapes';
import { wicker } from '../../world/yard';
import type { Scene } from '../director';
import { halo, lantern } from '../looks';

const basket = (b: GB) => {
  // плетёная корзина, а в ней спелёнутый младенец
  wicker(b, 0.36, 0.22, 0.7);
  b.as(KIND.cloth, () => {
    b.blob(0.2, -0.05, 0.19, 0, 0xe4dccb, { s: V3(1.35, 0.62, 0.85), a: 0.06, j: -1 });
    for (let k = 0; k < 4; k++) b.torus(0.125, 0.014, -0.2 + k * 0.09, 0.2, 0, 0xd2c8b2, 0, PI / 2 + 0.25);
    b.ball(0.094, 0.235, 0.262, 0, 0xe4dccb, V3(0.95, 0.92, 1), 4, -1);
  });
  b.ball(0.08, 0.228, 0.285, 0.016, 0xe8b898, V3(0.92, 0.9, 0.92), 4, -1);
  b.ball(0.014, 0.226, 0.363, 0.016, 0xe2a888, V3(1, 0.8, 1), 2, -1);
  for (const s of sg)
    b.tube(
      [
        [0.25, 0.345, 0.016 + s * 0.02],
        [0.247, 0.35, 0.016 + s * 0.032],
        [0.25, 0.341, 0.016 + s * 0.044],
      ],
      0.0025,
      0.0025,
      0x6a4a3a,
      { n: 4, m: 4 },
    );
};
const KIDS = [
  [-15, -2],
  [13, -11],
  [-6, -19],
];
/** Плач слышен всё громче, когда ты идёшь верно. */
export const vin: Scene = {
  id: 'vin',
  title: 'Зимняя ночь в Париже',
  role: 'Ты Винсент де Поль',
  ref: 'Париж, 1638 год',
  intro:
    'Каждую ночь в Париже кто-то оставляет у дверей младенцев. До утра доживают не все.\n\nТы берёшь фонарь и идёшь по снегу. Слушай: где-то плачут.',
  costume: {
    look: { c: 0x5a5468, c2: 0x3a3648, robe: 1, collar: 1, hair: 0xd8d2c6, beard: 0xd8d2c6, cap: 0x3a3648 },
    head: halo,
    hand: lantern,
  },
  t: 0.95,
  rain: 3,
  area: [-20, -24, 20, 20],
  start: [3, 11, PI],
  ground: {
    c: 0xe6ecf8,
    c2: 0xd6e0f2,
    rc: 0xc9cfdf,
    grass: false,
    hills: 4,
    roads: [
      [
        2,
        [
          [0, 20],
          [0, -22],
        ],
      ],
      [
        1.7,
        [
          [-18, 0],
          [18, 0],
        ],
      ],
      [
        1.5,
        [
          [0, -11],
          [16, -11],
        ],
      ],
      [
        1.4,
        [
          [0, -19],
          [-12, -19],
        ],
      ],
    ],
    far: ['dry', 'fir'],
  },
  build(k) {
    const snow = 0xf4f8ff;
    const h = (x: number, z: number, ry: number, c: number, up = 4.2) =>
      k.house(x, z, ry, { w: 6.2, d: 6, h: up, c, r: snow });
    h(7.5, 15, -PI / 2, 0xffeccc, 4);
    h(-7.4, 14, PI / 2, 0xe9dff0);
    h(-7.6, 6, PI / 2, 0xfbdcd0, 4.8);
    h(8.4, 5.6, -PI / 2, 0xdce8f4);
    h(-14, 7, PI, 0xf6e6d0);
    h(8.5, -5.4, 0, 0xf6e0c8, 4.8);
    h(16, -4.8, 0, 0xe6e0f4);
    h(-8, -6, PI, 0xfff0d8);
    h(-15, -8, 0, 0xfbd9cc, 4.6);
    h(8, -17, PI, 0xe3ecf2);
    h(-10, -13.5, 0, 0xf3e3ee);
    h(15.4, -18, PI, 0xffe9cf);
    k.church(0, -33, 0, 0xe3dff0, snow);
    k.fire(4, 18);
    for (const [x, z] of [
      [2.6, 3],
      [-2.6, -9],
      [2.6, -15],
      [-12, 2.4],
      [12, 2.4],
      [14, -9],
    ])
      k.lamp(x, z);
    k.barrel(4.8, -2.2);
    k.barrel(-4.2, -16.8, 0.9);
  },
  async play(s) {
    const sister = s.man({ c: 0x7f93b8, c2: 0x5a6a90, scarf: 0xffffff, robe: 1, collar: 1 }, 3.2, 13.4, -0.9);
    const left = new Set([0, 1, 2]);
    const cradle = KIDS.map(([x, z]) => s.prop(basket, x, z, x));
    await s.use('Сестра милосердия открыла дверь', sister, 'Поговорить с сестрой Луизой');
    await s.say(
      'Луиза де Марийяк',
      'Печь горячая, молоко есть. Кроваток у нас всего три. Сколько их сегодня, отец Винсент?',
      'Сколько найду',
    );
    let held: ReturnType<typeof s.hold> | null = null;
    for (let n = 0; n < 3; n++) {
      let found = -1;
      let told = 99;
      s.task(`Иди на плач. Принесено: ${n} из 3`);
      const ear = s.tick(() => {
        let d = 99;
        for (const i of left) {
          const q = Math.hypot(KIDS[i][0] - s.x, KIDS[i][1] - s.z);
          if (q < d) [d, found] = [q, i];
        }
        const now = d < 7 ? 0 : d < 13 ? 1 : 2;
        if (now === told) return;
        told = now;
        s.stage.task = {
          text: `${['Плачут совсем рядом', 'Плач слышен яснее', 'Плач далеко, его почти заглушает ветер'][now]}. Принесено: ${n} из 3`,
          ...(now ? {} : { x: KIDS[found][0], z: KIDS[found][1] }),
        };
      });
      await s.until(() => left.size > 0 && [...left].some((i) => Math.hypot(KIDS[i][0] - s.x, KIDS[i][1] - s.z) < 2.6));
      ear();
      await s.use('Возьми ребёнка на руки', { x: KIDS[found][0], z: KIDS[found][1] }, 'Поднять корзинку', { r: 2.8 });
      left.delete(found);
      cradle[found].hide();
      held = s.hold((b) => (b.at(0, 1.08, 0.48, 0, 0.8), basket(b)));
      s.stage.slow = 0.85;
      const words = [
        'Он сразу замолчал и схватил тебя за палец',
        'Ты прикрыл его полой плаща',
        'Этот даже не плакал. Ты пошёл быстрее',
      ];
      s.toast(words[n]);
      await s.use('Отнеси его в тепло', sister, 'Передать ребёнка Луизе');
      held.removeFromParent();
      s.stage.slow = 1;
      s.sparkle(20);
      await s.say(
        'Луиза де Марийяк',
        [
          'Тёплый ещё. Слава Богу. Иди, я слышу ещё одного.',
          'Девочка. Назовём её Мари. Отдохни хоть минуту? Нет? Ну иди.',
          'Успел. Садись к печке, на тебе лица нет.',
        ][n],
      );
    }
    await s.cut('Денег больше нет. Богатые дамы решают, помогать ли дальше', () => {
      s.stage.t = 0.42;
      s.stage.rain = 0;
      s.place(0, 4, PI);
      sister.put(-1.8, 3, PI);
    });
    const ladies = [0, 1, 2].map((i) =>
      s.man(
        {
          c: [0xa983d0, 0xe8a0b8, 0x6fb0b8][i],
          c2: 0xffd25a,
          robe: 1,
          hair: [0x4a3a32, 0xd9a45a, 0xd8d2c6][i],
          long: 1,
          hat: [0x7a5aa0, 0xc97890, 0x4f8f98][i],
        },
        -2.2 + i * 2.2,
        -0.4,
        0,
      ),
    );
    await s.use('Поговори с дамами', ladies[1], 'Подойти');
    let yes = 0;
    for (const [q, a] of [
      [
        'Отец Винсент, это дорого. Их всё больше. И потом… чьи они? Кто их матери?',
        ['Теперь вы их матери', 'Ребёнок не виноват ни в чём'],
      ],
      ['А если мы перестанем платить, что будет?', ['Вы сами это знаете', 'Пойдёмте, посмотрите на них']],
    ] as [string, string[]][])
      yes += await s.ask('Дамы', q, a);
    await s.say(
      'Дамы',
      (yes ? 'Они пошли за тобой, увидели три кроватки и долго молчали.' : 'Стало очень тихо.') +
        '\n\nОдна сняла с пальца кольцо. За ней вторая. Третья сказала: «Я буду приходить по вторникам. Я умею шить».',
    );
    return {
      text: 'Дом для найдёнышей остался и рос. Сёстры милосердия работают по всему миру до сих пор.',
      quote: '«…кто примет одно такое дитя во имя Мое, тот Меня принимает» (Мф 18, 5).',
    };
  },
};
