import { PI } from '../../core/math';
import { KIND } from '../../core/shapes';
import { BEAST } from '../../world/creatures';
import type { Scene } from '../director';
import { cloak, helmet, spear } from '../looks';

/** Змей дышит огнём и устаёт. Подойти можно, пока он переводит дух. */
export const geo: Scene = {
  id: 'geo',
  title: 'Змей у озера',
  role: 'Ты Георгий, воин',
  ref: '«Золотая легенда»',
  intro:
    'В озере у города Силена поселился змей. Сначала ему отдавали овец. Овцы кончились, и теперь люди тянут жребий.\n\nСегодня жребий выпал дочери царя.',
  costume: { look: { c: 0xc3cdda, c2: 0xa8734c, hair: 0xb5804a }, head: helmet(), hand: spear, back: cloak(0xe8605c) },
  t: 0.44,
  area: [-22, -30, 22, 26],
  start: [3, 22, PI],
  ground: {
    c: 0xbfd98a,
    c2: 0xd2df96,
    rc: 0xf0dcb0,
    water: -0.5,
    h: (x, z) => -2.6 * Math.max(0, 1 - Math.hypot(x / 13, (z + 27) / 9) ** 2),
    roads: [
      [
        1.5,
        [
          [-16, 20],
          [0, 10],
          [2, -4],
          [0, -14],
        ],
      ],
      [
        1.2,
        [
          [3, 26],
          [0, 10],
        ],
      ],
    ],
    tint: (x, z) => (Math.hypot(x / 16, (z + 27) / 12) < 1 ? 0xead8a8 : null),
    far: ['olive', 'cypress', 'broad'],
  },
  build(k) {
    k.gate(-16, 15);
    k.rampart(-20, 15, -24, 15, 4.6, 0xf0dcc0);
    k.rampart(-12, 15, -5, 19, 4.6, 0xf0dcc0);
    k.tower(-4.4, 19.6, 6.5, 0xf0dcc0);
    k.hut(-18, 23, 1.2, { c: 0xfbe0cc, door: 0x6f9fd8, dome: 1.2 });
    k.hut(-9.5, 24, -0.6, { c: 0xfff3dd });
    for (const [x, z, s] of [
      [9, 12, 1.2],
      [-9, 4, 1.1],
      [13, -2, 1.1],
      [-14, -5, 1.2],
      [17, 16, 1],
    ])
      k.tree('olive', x, z, s);
    for (const [x, z, s] of [
      [7, -7, 1.2],
      [-8, -10, 1.3],
      [12, -13, 1.6],
      [-15, -16, 1.5],
    ])
      k.rock(x, z, s, 0xd5c6b0);
    k.flowers(4, 4);
    k.flowers(-4, 0);
    k.bush(10, 4);
  },
  async play(s) {
    const girl = s.man({ c: 0xffb0c4, c2: 0xffd25a, robe: 1, hair: 0x6e4a32, long: 1 }, 1, -7, PI, {
      gear: { head: (b) => void b.torus(0.26, 0.035, 0, 0.53, -0.02, 0xffd25a, PI / 2 - 0.1) },
    });
    const folk = [
      [-17, 12.5],
      [-15, 12],
      [-13.6, 13],
    ].map(([x, z], i) =>
      s.man(
        {
          c: [0x8f7fc0, 0xe8a05c, 0x6fb89a][i],
          c2: 0x6b5a48,
          robe: i === 1 ? 1 : 0,
          hair: [0xd8d2c6, 0x4a3a32, 0xb5703a][i],
          beard: i ? undefined : 0xd8d2c6,
        },
        x,
        z,
        2.4,
        { fixed: true },
      ),
    );
    await s.use('Кто это стоит одна у озера?', girl, 'Подойти к девушке');
    const a = await s.ask(
      'Дочь царя',
      'Уезжай скорее, добрый воин, а то погибнешь вместе со мной. Одной меня довольно.',
      ['Не бойся. Я никуда не уеду', 'Почему ты сама не бежишь?'],
    );
    await s.say(
      'Дочь царя',
      a
        ? 'Тогда жребий потянут снова. И выпадет кому-то другому.'
        : 'Ты меня даже не знаешь…\n\nОна оглянулась на воду и замолчала.',
    );
    const worm = s.thing(BEAST.dragon(), 0, -22, 0);
    worm.up = -3.4;
    await s.say('Озеро', 'Вода пошла кругами.', 'Перекреститься и взять копьё');
    void girl.walk(4, 3, 4.6);
    s.tick((dt) => {
      if (worm.up < 0) worm.up = Math.min(0, worm.up + dt * 1.6);
    });
    await worm.walk(0, -14.5, 2.4);
    const fire = s.burn(
      Array.from({ length: 16 }, (_, k) => [
        Math.sin(k * 2.2) * k * 0.035,
        -k * 0.13,
        0.1 + k * 0.24,
        0.34 + k * 0.095,
        1,
      ]),
      0,
      -11,
    );
    let t = 0;
    let hot = false;
    let calm = false;
    const stop = s.tick((dt) => {
      t += dt;
      hot = !calm && t % 5.4 < 2.7;
      fire.hide(!hot);
      fire.put(worm.x + Math.sin(worm.yaw) * 3.5, worm.z + Math.cos(worm.yaw) * 3.5, worm.yaw);
      fire.up = 2.85;
      fire.model.scale.setScalar(0.9 + Math.sin(t * 22) * 0.1);
      worm.yaw += (Math.atan2(s.x - worm.x, s.z - worm.z) - worm.yaw) * Math.min(1, dt * 2);
      if (hot && Math.hypot(s.x - worm.x, s.z - worm.z) < 6.4) {
        s.push(worm.x, worm.z, dt * 9);
        if (!warm) s.toast('Горячо! Отойди и подожди, пока он выдохнется');
        warm = 1.6;
      }
      warm = Math.max(0, warm - dt);
    });
    let warm = 0;
    for (let i = 0; i < 3; i++) {
      await s.use(
        `Подойди, пока змей переводит дух: ${i} из 3`,
        worm,
        ['Отвести его лапу копьём', 'Прижать хвост', 'Прижать копьём к земле'][i],
        { r: 4.2, guard: () => (hot ? 'Он дышит огнём. Подожди' : null) },
      );
      s.sparkle(16);
      t = 0;
      if (i < 2) {
        s.toast(['Змей удивился: обычно от него бегут', 'Он уже не такой страшный, скорее усталый'][i]);
        await s.pause(0.6);
      }
    }
    calm = true;
    fire.hide();
    stop();
    void girl.walk(s.x + 1.6, s.z + 1.4, 5);
    await s.pause(1.5);
    await s.say('Ты', '«Сними пояс и надень ему на шею. Не бойся».', 'Помочь ей');
    await s.use('Помоги ей надеть пояс', worm, 'Завязать пояс', { r: 4.4 });
    worm.model.add(
      s.mesh((b) => void b.as(KIND.cloth, () => void b.torus(0.385, 0.045, 0, 2.06, 1.58, 0xd88a9c, -1.1))),
    );
    await s.say(
      'Дочь царя',
      'Он дрожит. Он сам нас боялся!\n\nИ змей пошёл за ней, как самая смирная собака.',
      'Веди его в город',
    );
    worm.follow = 5;
    girl.follow = 2.2;
    await s.go('Отведи змея к городским воротам', -12.6, 10, 3);
    for (const f of folk) f.fixed = false;
    await s.say(
      'Горожане',
      'Все бросились кто куда. Потом выглянули. Потом вышли.\n\nОн нас не съест? А что ты хочешь за это? Серебро? Полцарства?',
    );
    const b = await s.ask('Ты', 'Что им ответить?', [
      'Раздайте серебро бедным',
      'Не бойтесь больше. Вас спас Бог, а не я',
      'Позаботьтесь о ней. Она вышла к озеру одна',
    ]);
    await s.say(
      'Царь',
      [
        'Раздадим. Сегодня же, пока помним, как боялись.',
        'Тогда расскажи нам о Нём. Мы сядем тут, только змея отодвинь.',
        'Он посмотрел на дочь так, будто увидел её впервые, и заплакал.',
      ][b],
    );
    return {
      text: 'Это легенда. А настоящий Георгий был воином, который отказался отречься от Христа перед императором, и этого змея победить было труднее.\n\nЧем кончилось со змеем, рассказывают по-разному. В этой игре он живёт в озере и ест траву.',
      quote: '«Не бойся, ибо Я с тобою» (Ис 41, 10).',
    };
  },
};
