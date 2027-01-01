import { PI } from '../../core/math';
import type { Scene } from '../director';
import { halo, lantern, purse } from '../looks';

/** Три ночи, три кошеля. Сторож ходит по улице с фонарём. */
export const nik: Scene = {
  id: 'nik',
  title: 'Три ночи в Мирах',
  role: 'Ты Николай',
  ref: 'Предание',
  intro:
    'Город Миры, глубокая ночь. Твой сосед разорился. У него три дочери, и без приданого их ждёт беда.\n\nТы мог бы просто отдать ему деньги. Но он гордый человек, ему будет стыдно. И ещё ты не хочешь, чтобы тебя благодарили.',
  costume: { look: { c: 0xd9667a, c2: 0xffd25a, robe: 1, beard: 0xd8cfc2, hair: 0xd8cfc2, cross: 1 }, head: halo },
  t: 0.95,
  area: [-22, -20, 22, 20],
  start: [-11, 7.4, 1.8],
  ground: {
    c: 0xa9c8a0,
    c2: 0xb8cfa4,
    rc: 0xdccdb4,
    roads: [
      [
        2.3,
        [
          [-22, 2],
          [22, 2],
        ],
      ],
      [
        1.5,
        [
          [-13, 12],
          [-12, 2],
        ],
      ],
      [
        1.5,
        [
          [8, 2],
          [9, -9],
        ],
      ],
    ],
    far: ['cypress', 'olive', 'palm', 'cypress'],
  },
  build(k) {
    k.hut(-14, 15, PI, { w: 6, c: 0xfff3dd, door: 0xd9667a });
    k.hut(9, -12, 0, { w: 7, d: 5, h: 3, c: 0xefe2d0, door: 0x8a6a50 });
    k.hut(-9, -7, 0, { w: 6.5, h: 4.2, c: 0xfbe0cc, door: 0x6f9fd8, dome: 1.3 });
    k.hut(-19, -6, 0.2, { c: 0xe9eef8, door: 0xa983d0 });
    k.hut(1, 11, PI, { w: 6, h: 3.9, c: 0xfbe8c6, door: 0x6f9f86 });
    k.hut(11, 11, PI, { c: 0xf6dcd8, door: 0xa8734c, dome: 1.2 });
    k.hut(19, 9, PI - 0.3, { c: 0xfff3dd });
    k.well(-3, -3.4);
    k.lamp(-6, 5);
    k.lamp(15.5, -2);
    k.tree('palm', 3.4, -9);
    k.tree('cypress', 15, -13);
    k.tree('cypress', -14.5, -12);
    k.bush(4.9, -7.6, 0x94bd88, 0.7);
    k.barrel(13.2, -8.6);
    k.flowers(-9, 11);
  },
  async play(s) {
    const guard = s.man({ c: 0x6a7fb0, c2: 0x4a4a6a, cap: 0x4a4a6a, beard: 0x6e5040, hair: 0x6e5040 }, 14, 2, -PI / 2, {
      fixed: true,
      gear: { hand: lantern },
    });
    let stop = false;
    void (async () => {
      for (let r = 0; !stop; r++) {
        await guard.walk(r % 2 ? 16 : -14, 2 + (r % 2), 2.7);
        await s.pause(1.2);
      }
    })();
    const near = (r: number) => Math.hypot(guard.x - s.x, guard.z - s.z) < r;
    const nights = ['Первая ночь. Старшей дочери', 'Вторая ночь. Средней дочери', 'Третья ночь. Младшей дочери'];
    let who: ReturnType<typeof s.man> | null = null;
    for (let n = 0; n < 3; n++) {
      await s.use(nights[n], { x: -12.6, z: 11.6 }, 'Взять кошель с золотом', { r: 3 });
      const gold = s.hold((b) => (b.at(0, 1.1, 0.42, 0, 0.7), purse(b)));
      let told = false;
      const eye = s.tick(() => {
        if (told || !near(2.6)) return;
        told = true;
        s.toast('Сторож поздоровался. Ты спрятал кошель под плащ');
      });
      if (n === 2) who = s.man({ c: 0xb8a58c, c2: 0x7a6450, beard: 0x8a7a6a, hair: 0x8a7a6a }, 12.6, -12, 0);
      await s.use('Проберись к окну соседа, когда сторож отойдёт', { x: 6.7, z: -8.3 }, 'Бросить кошель в окно', {
        r: 2.3,
        guard: () => (near(8) ? 'Сторож близко. Подожди, пока уйдёт' : null),
      });
      eye();
      gold.removeFromParent();
      s.sparkle(24);
      if (n < 2)
        await s.cut(
          [
            'Утром в доме плакали от радости. Никто не понял, откуда золото',
            'Сыграли вторую свадьбу. Отец решил выследить, кто приходит',
          ][n],
          () => {
            s.place(-11, 7.4, 1.8);
            guard.put(n ? -12 : 10, 2);
          },
        );
    }
    stop = true;
    await who!.walk(s.x + 1, s.z + 0.6, 6);
    const a = await s.ask('Сосед', 'Стой! Николай? Это был ты? Все три раза? Да я на всю площадь…', [
      'Никому не говори, пока я жив',
      'Благодари Бога, а не меня',
      'Тише, девочек разбудишь',
    ]);
    await s.say(
      'Сосед',
      [
        'Но это же нечестно: никто не узнает, какой ты.\n\nОн подумал.\n\nА, так ты этого и хочешь.',
        'Его поблагодарю. Но и тебя обниму, не отвертишься.',
        'Они давно не спят. Стоят за дверью и слушают.',
      ][a],
      'Уйти домой',
    );
    return {
      text: 'Сосед, как видишь, проговорился. Поэтому об этих ночах знает весь мир, и подарки до сих пор кладут тайком.',
      quote: '«…пусть левая рука твоя не знает, что делает правая» (Мф 6, 3).',
    };
  },
};
