import { PI } from '../../core/math';
import type { Scene } from '../director';
import { cloak, halo, helmet, sword } from '../looks';

const ARMOR = { c: 0xc3cdda, c2: 0xa8734c, hair: 0x6e4a32 };
const half = (b: Parameters<ReturnType<typeof cloak>>[0]) => cloak(0xe8605c, 0.5)(b);
export const mar: Scene = {
  id: 'mar',
  title: 'Половина плаща',
  role: 'Ты Мартин, солдат',
  ref: 'Сульпиций Север, «Житие Мартина»',
  intro:
    'Зима у ворот Амьена такая суровая, что многие замёрзли. Тебе восемнадцать. Жалованье ты уже раздал, остались только оружие и плащ.\n\nТы ещё не крещён, но готовишься.',
  costume: { look: ARMOR, head: helmet(), back: cloak(0xe8605c) },
  t: 0.66,
  rain: 3,
  area: [-20, -24, 20, 28],
  start: [1, 24, PI],
  ground: {
    c: 0xf1f6fb,
    c2: 0xe4edf8,
    rc: 0xd9dfe9,
    grass: false,
    roads: [
      [
        1.9,
        [
          [1, 28],
          [0, 8],
          [0, -10],
        ],
      ],
      [
        4,
        [
          [-5, -14],
          [6, -14],
        ],
      ],
    ],
    far: ['fir', 'dry', 'fir'],
  },
  build(k) {
    const snow = 0xf6faff;
    k.gate(0, 0, 0xd3cfd0);
    k.rampart(-4, 0, -18, 1, 4.6, 0xd3cfd0);
    k.rampart(4, 0, 18, 1, 4.6, 0xd3cfd0);
    k.tower(-18.8, 1, 6.5, 0xd3cfd0, snow);
    k.tower(18.8, 1, 6.5, 0xd3cfd0, snow);
    k.house(-11, -12, PI / 2, { c: 0xfbe8d2, r: snow });
    k.house(12, -12, -PI / 2, { c: 0xe9e3f0, r: snow });
    k.house(0, -23, 0, { c: 0xfff0dc, r: snow });
    k.tent(-10, 17, 1.2, 0xc96a5c);
    k.tent(11, 20, -1, 0x6f86b8);
    k.fire(-6.6, 14.4);
    k.lamp(3.6, 2.6);
    k.lamp(-4.6, -9);
    k.well(6.5, -16.5);
    for (const [x, z, s] of [
      [-14, 9, 1.1],
      [14, 9, 1.2],
      [8, 27, 1],
    ])
      k.tree('fir', x, z, s);
    k.tree('dry', -7, 24);
    k.rock(7.5, 13, 1, 0xeef4fb);
  },
  async play(s) {
    const pals = [
      s.man({ ...ARMOR, hair: 0x3a302c }, -7.4, 12.2, 0.6, { gear: { head: helmet(0x6f9fd8), back: cloak(0x8f5c5c) } }),
      s.man({ ...ARMOR, hair: 0xd9a45a }, -5, 16, -2.2, { gear: { head: helmet(0xffcf5c), back: cloak(0x8f5c5c) } }),
    ];
    const poor = s.man({ c: 0xbfae98, c2: 0x8a7a68, hair: 0x8a7a6a, beard: 0x8a7a6a }, 2.9, 3.4, -0.5, { pose: 'sit' });
    const rich = s.man({ c: 0xa983d0, c2: 0xffd25a, hat: 0x6a5a90, hair: 0x4a3a32, robe: 1 }, 3, 14, PI, {
      fixed: true,
    });
    s.stage.slow = 0.85;
    await s.use('Согрейся у костра', { x: -5.4, z: 13 }, 'Протянуть руки к огню', { r: 2.8 });
    await s.say('Солдаты', 'Эй, Мартин! Опять всё жалованье раздал? Ну хоть плащ на тебе казённый, его не раздашь.');
    void rich
      .walk(0.6, 4, 2.4)
      .then(() => rich.walk(0, -12, 2.4))
      .then(() => rich.hide());
    await s.go('Иди к городским воротам', 1, 6.4, 2.6);
    await s.say(
      'У ворот',
      'Почти раздетый человек сидит на снегу и просит милостыню. Люди идут мимо. Каждый, наверное, думает, что остановится следующий.',
    );
    for (let tried = false; ;) {
      const a = await s.ask(
        'Нищий',
        tried ? 'Он больше ничего не просит. Только дышит на пальцы.' : 'Подай, добрый человек…',
        [
          'Разрезать плащ пополам',
          'Отдать ему весь плащ',
          ...(tried ? [] : ['Поискать монету', 'Войти в город, там тепло']),
        ],
      );
      if (a === 0) break;
      tried = true;
      if (a === 1)
        await s.say(
          'Ты',
          'Половину плаща ты купил на свои деньги, она твоя. Вторая половина принадлежит войску, её отдать нельзя.',
          'Тогда половину',
        );
      else if (a === 2)
        await s.say('Ты', 'Пусто. Последнюю монету ты отдал вчера. У тебя есть только то, что на тебе.');
      else {
        await s.go('Войди в город', 0, -8, 2.4);
        await s.say('Ты', 'Здесь и правда нет ветра. А за спиной, у ворот, он есть.', 'Вернуться');
        await s.go('Вернись к воротам', 1.4, 4.4, 2.4);
      }
      if (a === 1) break;
    }
    await s.use('Отдай половину плаща', poor, 'Разрезать плащ мечом');
    s.wear({ look: ARMOR, head: helmet(), back: half, hand: sword });
    poor.model.add(s.mesh((b) => cloak(0xe8605c, 0.8)(b)));
    s.sparkle(30);
    await s.say('Нищий', 'Он молча закутался по самые глаза. Плащ был ещё тёплый от тебя.');
    for (const [i, p] of pals.entries()) void p.walk(s.x - 2.4 + i * 1.1, s.z + 2.6, 5);
    await s.pause(1.8);
    const b = await s.ask(
      'Солдаты',
      'Один смеётся: ну и вид у тебя, пол-Мартина! Другой молчит и смотрит на свой целый плащ.',
      ['Посмеяться вместе с ними', 'Мне хватит и половины'],
    );
    await s.say(
      'Солдаты',
      b
        ? 'Тот, что молчал, снял рукавицы и положил их на колени нищему.'
        : 'Смех у костра греет тоже. А тот, что молчал, снял рукавицы и положил их на колени нищему.',
      'Идти ночевать',
    );
    await s.cut('Ночью Мартину приснился сон', () => {
      s.stage.t = 0.93;
      s.stage.rain = 0;
      s.wear({ look: ARMOR, head: halo });
      s.place(0, -15, 0);
      poor.hide();
      pals.forEach((p) => p.hide());
      s.man({ c: 0xfffaf0, c2: 0xffd25a, robe: 1, hair: 0x8a5a3a, beard: 0x8a5a3a, long: 1 }, 0, -10.4, PI, {
        fixed: true,
        gear: { head: halo, back: half },
      });
      for (const x of [-2.2, 2.2])
        s.man({ c: 0xfff3d6, c2: 0xffd25a, robe: 1, hair: 0xf0c878 }, x, -9.2, PI - x * 0.25, {
          fixed: true,
          gear: { head: halo },
        });
    });
    await s.go('Подойди ближе', 0, -12, 1.7);
    await s.say(
      'Христос',
      'На Нём та самая половина плаща. Он говорит ангелам:\n\n«Мартин, ещё только готовясь к крещению, одел Меня этой одеждой».',
      'Проснуться',
    );
    return {
      text: 'Мартин крестился, оставил службу и стал епископом, хотя прятался от этого, как мог. Даже слово «капелла», часовня, происходит от его короткого плаща.',
      quote: '«…был наг, и вы одели Меня» (Мф 25, 36).',
    };
  },
};
