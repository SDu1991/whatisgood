import { PI } from '../../core/math';
import { V3 } from '../../core/shapes';
import type { Scene } from '../director';
import { halo, wings } from '../looks';

const ROWS = [-9, -4.5, 0];
/** Сначала молитва, потом плуг. За соседним плугом идут ангелы. */
export const isi: Scene = {
  id: 'isi',
  title: 'Ангелы на пашне',
  role: 'Ты Исидор, пахарь',
  ref: 'Предание',
  intro:
    'Поле под Мадридом. Земля чужая, ты на ней работник. До рассвета ты уже на ногах, и другие работники опять шепчутся у тебя за спиной.',
  costume: { look: { c: 0xc9a06c, c2: 0x7a5a40, hair: 0x5a4032, beard: 0x5a4032 }, head: halo },
  t: 0.285,
  area: [-20, -22, 20, 22],
  start: [10, 17, PI + 0.3],
  ground: {
    c: 0xd6d48a,
    c2: 0xe3d894,
    rc: 0xf0dcae,
    roads: [
      [
        1.3,
        [
          [13, 22],
          [10, 10],
          [13, 2],
          [12, -10],
          [6, -22],
        ],
      ],
    ],
    tint: (x, z) => (x > -15.5 && x < 7.5 && z > -12.5 && z < 3 ? 0xd9b98c : null),
    far: ['olive', 'broad', 'cypress'],
  },
  build(k) {
    k.church(14, -16, -0.4, 0xfff3dd, 0xd98a6c);
    k.cross(7, 9, 2.6, 0.3);
    k.house(-13, 14, 0.9, { c: 0xfdeed4, r: 0xd9775c });
    k.tree('olive', -4, 11, 1.1);
    k.tree('olive', 17, 6);
    k.tree('broad', -18, 5, 1.1);
    k.fence([
      [-16.5, 4],
      [-16.5, -13],
      [7, -13],
    ]);
    k.flowers(5.5, 7.6);
    k.flowers(8.6, 7.8);
    k.barrel(-8.4, 12);
    k.barrel(-7.6, 12.9, 0.9);
  },
  async play(s) {
    const boss = s.man({ c: 0x8f7fc0, c2: 0xffd25a, hat: 0x6a5a90, hair: 0x4a3a32, beard: 0x4a3a32 }, 17, -4, -1.6);
    s.man({ c: 0xe09a78, c2: 0x6b5a48, hat: 0xe3c078, hair: 0x7a4a2a }, 2, 6.5, 0.4);
    const ox = s.beast('ox', 9.5, -7.4, -PI / 2);
    await s.still('Помолись у креста перед работой', 7.4, 10.6, 7);
    const a = await s.ask(
      'Работник',
      'Опять стоишь? Солнце уже над полем, хозяин всё видит. Мы пашем, а ты молишься.',
      ['Я догоню. А без этого и пахать незачем', 'Идём вместе, я как раз закончил', 'Прости, что тебе пришлось ждать'],
    );
    await s.say('Работник', ['Догонит он. Ну-ну.', 'Хм. Ну идём.', 'Да я не то чтобы… Ладно. Пошли.'][a]);
    await s.use('Насыпь зерна в мешок у дома', { x: -8, z: 12.4 }, 'Взять зерно', { r: 3 });
    const birds = [0, 1, 2, 3, 4, 5, 6].map((i) =>
      s.prop(
        (b) => {
          b.ball(0.13, 0, 0.16, 0, i % 2 ? 0xe9edf6 : 0xb9c4dc, V3(0.9, 0.9, 1.35), 3);
          b.ball(0.075, 0, 0.31, 0.12, i % 2 ? 0xe9edf6 : 0xb9c4dc, 1, 3);
          b.cyl(0.005, 0.025, 0.07, 0, 0.3, 0.21, 0xffb45e, 0, PI / 2);
        },
        -3.4 + Math.cos(i * 2.4) * (0.5 + i * 0.14),
        7.6 + Math.sin(i * 2.4) * (0.5 + i * 0.14),
        i,
      ),
    );
    const feed = await s.ask(
      'По дороге',
      'Голуби сидят нахохлившись: земля сухая, есть нечего. Зерно у тебя на посев, считаное.',
      ['Насыпать им', 'Пройти мимо: зерно не моё'],
    );
    if (!feed) {
      await s.use('Накорми голубей', { x: -3.4, z: 7.6 }, 'Насыпать зерна');
      s.sparkle(24);
      await s.say('Работник', 'Половину мешка птицам? Смотрите, да мешок-то полный! Как это?', 'Не знаю. Идём пахать');
    } else for (const b of birds) b.hide();
    ox.follow = 2.2;
    const angels: ReturnType<typeof s.man>[] = [];
    const teams: ReturnType<typeof s.beast>[] = [];
    for (const [i, z] of ROWS.entries()) {
      await s.use(`Борозда ${i + 1} из 3: встань в начало`, { x: i % 2 ? -14 : 6, z }, 'Опустить плуг', { r: 2.6 });
      s.stage.slow = 0.6;
      const plough = s.hold((b) => {
        b.tube(
          [
            [-0.2, 1.16, 0.38],
            [-0.2, 0.62, 0.8],
            [0, 0.1, 1.2],
          ],
          0.045,
          0.045,
          0xa8784e,
        );
        b.tube(
          [
            [0.2, 1.16, 0.38],
            [0.2, 0.62, 0.8],
            [0, 0.1, 1.2],
          ],
          0.045,
          0.045,
          0xa8784e,
        );
        b.box(0.14, 0.12, 0.6, 0, 0.1, 1.35, 0xc3cdda, 0.25);
      });
      if (i === 1)
        for (const q of [0, 1]) {
          const ang = s.man(
            { c: 0xfffaf0, c2: 0xffd25a, robe: 1, hair: 0xf0c878 },
            -13 - q * 1.5,
            -11 + q * 9,
            PI / 2,
            { fixed: true, gear: { back: wings, head: halo } },
          );
          angels.push(ang);
          teams.push(s.beast('ox', -10.5 - q * 1.5, -11 + q * 9, PI / 2));
          void ang.walk(3.5, ang.z, 1.9);
          void teams[q].walk(6, ang.z, 1.9);
        }
      const end = i % 2 ? 6 : -14;
      await s.go(i === 1 ? 'Веди борозду. Кто это пашет рядом?' : 'Веди борозду до конца поля', end, z, 2.2);
      s.stage.slow = 1;
      plough.removeFromParent();
      s.prop(
        (b) => {
          for (let k = 0; k < 30; k++)
            for (const q of [-0.55, 0, 0.55])
              b.blob(0.34, -9.6 + k * 0.66, 0, q, k % 2 ? 0xb98a62 : 0xc4956c, { d: 2, s: V3(1.2, 0.5, 0.8) });
        },
        -4,
        z,
      );
    }
    void boss.walk(8.6, -1.5, 3.4);
    await s.use('Подойди к хозяину', boss, 'Выслушать хозяина');
    await s.say(
      'Хозяин',
      'Мне сказали, что ты бездельничаешь. Я спрятался и смотрел. И видел, что рядом с тобой пахали ещё двое, в белом, на белых волах.\n\nКто они?',
      'Я видел только поле',
    );
    return {
      text: 'Хозяин больше не слушал шёпот. А хлеба с этого поля каждый год хватало и ему, и работникам, и нищим у дороги.',
      quote: 'Исидор Мадридский жил в XII веке. Он покровитель крестьян, и жена его Мария тоже почитается святой.',
    };
  },
};
