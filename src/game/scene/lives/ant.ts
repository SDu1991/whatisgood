import { clamp, PI } from '../../core/math';
import { V3 } from '../../core/shapes';
import type { Scene } from '../director';
import { halo } from '../looks';

/** Люди не слушают, и проповедь выходит послушать рыба. */
export const ant: Scene = {
  id: 'ant',
  title: 'Проповедь рыбам',
  role: 'Ты Антоний',
  ref: '«Цветочки Франциска», гл. 40',
  intro: 'Римини, город у моря. Ты пришёл рассказать о Боге, но здесь давно решили тебя не слушать.',
  costume: { look: { c: 0xa98a6c, c2: 0xf3e6cf, robe: 1, hair: 0x5a4032, bald: 1 }, head: halo },
  t: 0.36,
  area: [-22, -17, 22, 22],
  start: [0, 18, PI],
  ground: {
    c: 0xc6d890,
    c2: 0xd6dc98,
    rc: 0xf0deb8,
    water: -0.5,
    hills: 0,
    roads: [
      [
        3.6,
        [
          [-8, 12],
          [8, 12],
        ],
      ],
      [
        1.4,
        [
          [0, 22],
          [0, -4],
        ],
      ],
    ],
    h: (_x, z) => -3.2 * clamp((-7 - z) / 16, 0, 1),
    tint: (_x, z) => (z < -1 + Math.sin(_x * 0.5) ? 0xf8e6bc : null),
  },
  build(k) {
    k.house(-13, 14, PI / 2, { c: 0xfbe0cc, r: 0xd9775c });
    k.house(13, 15, -PI / 2, { c: 0xe9f0f6, r: 0xd98a6c });
    k.house(-12, 5, PI / 2 + 0.2, { w: 6, c: 0xfff3dd, r: 0xc9785c });
    k.stall(8, 8, -0.9, 0x6f9fd8, 'fruit');
    k.well(4.5, 15);
    k.tree('cypress', -7, 20);
    k.tree('cypress', 8, 21);
    k.tree('palm', -6.5, 0);
    k.tree('palm', 12, 0, 1.1);
    k.barrel(9.5, 2);
    k.barrel(10.4, 2.6, 0.9);
    for (const [x, z] of [
      [-14, -4],
      [15, -5],
    ]) {
      const b = k.at(x, z, x * 0.1);
      b.lathe(
        [
          [0, 0],
          [0.5, 0.05],
          [0.9, 0.35],
          [1, 0.7],
          [0.92, 0.7],
          [0.8, 0.4],
          [0, 0.25],
        ],
        0,
        0,
        0,
        0xc98a5c,
        { n: 30, sz: 2.2 },
      );
      b.box(1.5, 0.1, 0.4, 0, 0.6, 0.4, 0xe2c49a);
      k.done();
      k.round(x, z, 1.4);
    }
    k.flowers(-4, 17);
  },
  async play(s) {
    const folk = [
      s.man({ c: 0x8f7fc0, c2: 0xffd25a, hat: 0x6a5a90, hair: 0x4a3a32 }, -4, 11, 1.4),
      s.man({ c: 0x6fb89a, c2: 0x5a4a3a, apron: 1, hair: 0x7a4a2a, long: 1, robe: 1 }, 6.2, 9.8, -0.6),
      s.man({ c: 0xe8a05c, c2: 0x6b5a48, beard: 0x8a7a6a, hair: 0x8a7a6a }, 2.8, 13, -1.2),
    ];
    const no = [
      'Мы всё это уже слышали. Проходи, брат, не мешай.',
      'У меня торговля стоит. Вон морю расскажи.',
      'Я тебя слушаю. Слушаю…\n\nОн зевнул и отвернулся.',
    ];
    const fixed = new Set<number>();
    await s.all(
      'Попробуй поговорить с людьми',
      folk.map((f) => [f.x, f.z, 'Заговорить']),
      async (i) => {
        await s.say('Горожане', no[i], 'Отойти');
        folk[i].yaw += PI;
        folk[i].fixed = true;
        fixed.add(i);
      },
    );
    await s.go('Иди к морю', 0, -6.2, 2.4);
    await s.say('Ты', '«Слушайте слово Божие вы, рыбы морские и речные, раз люди не хотят слушать».');
    const C = [0xff9f6e, 0x7fb6e0, 0xffd25a, 0xa9d6c0, 0xf2a0b4, 0xb3a4e0];
    const fish = Array.from({ length: 33 }, (_, i) => {
      const row = Math.floor(i / 11);
      const f = s.prop(
        (b) => {
          const c = C[i % 6];
          const r = 0.2 + row * 0.07;
          b.ball(r, 0, 0, 0, c, V3(0.8, 1.55, 0.95), 4);
          b.ball(r * 0.72, 0, -0.02, r * 0.42, 0xfff6e6, V3(0.75, 1.5, 0.7), 4);
          for (const q of [-1, 1]) {
            b.ball(r * 0.24, q * r * 0.62, r * 0.75, r * 0.4, 0xffffff, 1, 3, -1);
            b.ball(r * 0.13, q * r * 0.72, r * 0.77, r * 0.56, 0x3a3a4a, 1, 3, -1);
            b.ball(r * 0.5, q * r * 0.95, -r * 0.3, 0, c, V3(0.7, 0.4, 0.25), 3, 0, { rz: q * 0.6 });
          }
          b.ball(r * 0.16, 0, r * 0.3, r * 0.98, 0xe8697e, V3(1, 0.7, 0.5), 3, 0);
        },
        -10 + (i % 11) * 2 + (row % 2) * 0.9,
        -10.4 - row * 2.1,
        0,
      );
      f.hide();
      return f;
    });
    const level = [0, 0, 0];
    s.tick((dt) =>
      fish.forEach((f, i) => {
        const row = Math.floor(i / 11);
        level[row] += (0.022 * dt * (shown > row ? 30 : 0)) / 11;
        const y = Math.min(1, level[row] * 1.2 - (i % 4) * 0.12);
        f.hide(y <= 0);
        f.up =
          -0.5 -
          (f.z < -7 ? 3.2 * ((f.z + 7) / 16) : 0) -
          0.55 +
          Math.max(0, y) * 0.62 +
          Math.sin(i * 2 + t * 2.4) * 0.05;
      }),
    );
    let t = 0;
    let shown = 0;
    s.tick((dt) => (t += dt));
    shown = 1;
    await s.pause(1.6);
    s.toast('Из воды показались головы. Маленькие рыбки впереди');
    const says = [
      ['Бог дал вам такой большой дом', 'Вам дали плавники, и вы идёте, куда хотите'],
      ['Во время потопа только вы остались целы', 'Вы сохранили пророка Иону'],
      ['Благословите Бога, как умеете', 'Спасибо, что пришли'],
    ];
    for (let i = 0; i < 3; i++) {
      const a = await s.ask(
        'Ты',
        [
          'Что ты им скажешь?',
          'Рыбы стоят ровно, рядами, и не уплывают.',
          'Подошли и большие, стали позади. Тихо так, что слышно капли.',
        ][i],
        says[i],
      );
      shown = i + 2;
      s.toast(['Рыбы открыли рты', 'Рыбы наклонили головы', 'Волна прошла по всем рядам сразу'][i]);
      await s.pause(2 + a * 0.2);
    }
    for (const [i, f] of folk.entries()) {
      f.fixed = false;
      void f.walk([-2.6, 2.8, 1.1][i], [-3, -3.4, -1.4][i], 4.4);
    }
    await s.pause(2.4);
    await s.say(
      'Горожане',
      'Весь город бежит к берегу и смотрит на рыб. Потом на тебя. Потом садится прямо на песок.\n\nРасскажи и нам.',
      'Садитесь ближе',
    );
    return {
      text: 'Он говорил, пока не стемнело, и отпустил рыб с благословением. А Антония с тех пор слушали даже те, кто всё уже слышал.',
      quote: 'Антоний Падуанский умер в 36 лет. Святым его назвали меньше чем через год.',
    };
  },
};
