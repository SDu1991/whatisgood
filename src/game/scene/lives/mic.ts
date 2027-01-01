import * as T from 'three';
import { clamp, PI, sg } from '../../core/math';
import { C } from '../../core/paint';
import { KIND, V3 } from '../../core/shapes';
import { BEAST } from '../../world/creatures';
import type { Scene } from '../director';
import { halo, sword, wings } from '../looks';

const STARS = [
  [-11, 6],
  [10, 3],
  [-8, -10],
  [9, -13],
];
const LIES: [string, string[], string][] = [
  [
    'Ты светишься ярче всех. Почему же служишь ты, а не тебе?',
    ['Кто как Бог?', 'И правда, почему?'],
    'Если свет только мой, он погаснет вместе со мной. А этот не гаснет.',
  ],
  [
    'Люди маленькие, глупые и злые. Не стоят они того, чтобы их защищать.',
    ['Кто как Бог? Он их любит', 'Иногда и мне так кажется'],
    'Он знает о них всё и всё равно любит. Мне этого довольно.',
  ],
  [
    'Никто не узнает, если один раз ты просто отвернёшься.',
    ['Кто как Бог? Он видит', 'Один раз…'],
    'Один раз я уже видел, как отворачиваются. С этого и началась тьма.',
  ],
  [
    'Ты один. Остальные давно со мной.',
    ['Кто как Бог? С Ним я не один', 'Мне страшно'],
    'Страшно. Но вон горят огни, и за каждым кто-то стоит.',
  ],
];
/** Древний змей: тот же зверь, но из ночи. */
const night = () => {
  const m = BEAST.dragon();
  m.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const c = o.geometry.attributes.color as T.BufferAttribute;
    for (let i = 0; i < c.count; i++) {
      const l = c.getX(i) * 0.4 + c.getY(i) * 0.4 + c.getZ(i) * 0.2;
      c.setXYZ(i, l * 0.34, l * 0.27, l * 0.46);
    }
  });
  m.scale.setScalar(1.5);
  return m;
};
/** Шёпот выглядит дружелюбно, пока не назовёшь его. */
export const mic: Scene = {
  id: 'mic',
  title: 'Кто как Бог?',
  role: 'Ты архангел Михаил',
  ref: 'Откр 12, 7–9',
  intro:
    'Самый светлый из ангелов решил, что он не хуже Бога. Вокруг него темнеет, и темнота умеет говорить ласково.\n\nТвоё имя на древнем языке и есть вопрос: «Кто как Бог?»',
  costume: {
    look: { c: 0xfffaf0, c2: 0xffd25a, robe: 1, hair: 0xf0c060, long: 1, man: 1 },
    head: halo,
    back: wings,
    hand: sword,
  },
  t: 0.87,
  area: [-17, -24, 17, 17],
  start: [0, 13, PI],
  ground: {
    c: 0xf3f0ff,
    c2: 0xdcdcfa,
    grass: false,
    hills: -30,
    h: (x, z) => Math.sin(x * 0.45) * Math.cos(z * 0.4) * 0.28,
  },
  build(k) {
    // море облаков вокруг и редкие клочья на самой площади
    const R = k.rnd;
    for (let i = 0; i < 210; i++) {
      const a = i * 2.39996;
      const r = 18 + 46 * Math.sqrt((i + 0.5) / 210);
      k.cloud(Math.cos(a) * r, -3 + Math.sin(a) * (r + 3), 2.6 + R() * 3.4 + (r - 18) * 0.05, (r - 18) * 0.03);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const r = 8.5 + 7.5 * Math.sqrt(R());
      k.cloud(Math.cos(a) * r, -3 + Math.sin(a) * (r + 2), 0.8 + R() * 0.9, -0.1);
    }
    for (const s of sg) for (let i = 0; i < 4; i++) k.column(s * 5.5, 8 - i * 7.5, 5, 0xf3ece0);
    // мраморная дорога между колоннами
    for (let i = 0; i < 17; i++)
      for (let q = -2; q < 3; q++) {
        const z = 10.6 - i * 1.62;
        k.at(q * 1.62, z).as(KIND.cut, (b) =>
          b.box(
            1.58,
            0.24,
            1.58,
            0,
            -0.02 + R() * 0.02,
            0,
            C((i + q) % 2 ? 0xd9d2c4 : 0xc4bcb0).multiplyScalar(0.9 + R() * 0.15),
            0,
            0,
            0,
            0.02,
            0.025,
          ),
        );
      }
    for (const [x, z] of STARS) {
      const b = k.at(x, z);
      b.as(KIND.cut, () =>
        b.lathe(
          [
            [0.5, 0],
            [0.52, 0.12],
            [0.36, 0.2],
            [0.26, 0.36],
            [0.24, 0.72],
            [0.34, 0.86],
            [0.36, 0.95],
            [0, 0.95],
          ],
          0,
          0,
          0,
          0xd9d2c4,
          { n: 36, k: 3 },
        ),
      );
      b.as(KIND.iron, () =>
        b.lathe(
          [
            [0.12, 0],
            [0.18, 0.05],
            [0.48, 0.16],
            [0.6, 0.34],
            [0.63, 0.36],
            [0.56, 0.33],
            [0.42, 0.22],
            [0, 0.15],
          ],
          0,
          0.94,
          0,
          0xb8862f,
          { n: 40, k: 3 },
        ),
      );
      k.done();
      k.round(x, z, 0.6);
    }
  },
  async play(s) {
    const dark = (x: number, z: number) =>
      s.man({ c: 0x1a1722, c2: 0x0e0c14, robe: 1, skin: 0x17141d, hair: null, scarf: 0x1a1722 }, x, z, 0, {
        fixed: true,
        gear: {
          // под капюшоном видны только глаза
          head: (b) => {
            for (const q of sg) b.ball(0.011, q * 0.032, 0.115, 0.1, 0xffe9a8, V3(1.5, 0.7, 0.6), 2, -1);
          },
        },
      });
    await s.go('Иди вперёд, к первым огням', 0, 4);
    await s.say('Шёпот', 'Огни на краю неба погасли. Возле каждого стоит тень и приветливо улыбается.');
    const shades = STARS.map(([x, z]) => dark(x + 1.1, z + 0.9));
    s.tick((dt) =>
      shades.forEach(
        (d, i) => (
          (d.up = 0.15 + Math.sin(Date.now() / 600 + i) * 0.1),
          (d.yaw = Math.atan2(s.x - d.x, s.z - d.z)),
          void dt
        ),
      ),
    );
    let lit = 0;
    await s.all(
      'Зажги огни',
      STARS.map(([x, z]) => [x, z, 'Подойти к огню']),
      async (i) => {
        const [q, a, own] = LIES[i];
        const v = await s.ask('Тень', q, a);
        if (v) {
          await s.say('Тень', 'Вот и умница. Слышишь, как тихо стало?\n\nСтало тихо. И темно.', 'Вспомнить своё имя');
          await s.say('Ты', own + '\n\nКто как Бог?');
        } else await s.say('Тень', 'Улыбка съёжилась. ' + own, 'Зажечь огонь');
        shades[i].hide();
        const [x, z] = STARS[i];
        s.burn(
          [
            [0, 1.08, 0, 0.95],
            [0.16, 1.08, 0.08, 0.62],
            [-0.15, 1.08, -0.06, 0.68],
          ],
          x,
          z,
        );
        lit++;
        s.sparkle(20);
        void s.sky(0.87 - lit * 0.02, 0, 1);
      },
      { r: 2.8 },
    );
    const big = s.thing(night(), 0, -21, 0);
    let grow = 0;
    s.tick((dt) => {
      grow = clamp(grow + dt, 0, 1);
      big.up = 0.2 + Math.sin(Date.now() / 900) * 0.15;
    });
    await s.go('Дракон ждёт в конце дороги', 0, -14.2, 2.4);
    const last = [
      'Ты пришёл драться? Давай. Ты ведь хочешь победить. Чтобы все видели, как ты велик.',
      'Меч у тебя красивый. Не то что у остальных. Ты и сам похож на бога.',
    ];
    for (const q of last) {
      const a = await s.ask('Дракон', q, ['Кто как Бог?', 'Я сильнее тебя']);
      if (a)
        await s.say(
          'Дракон',
          'Вот! Вот это я и хотел услышать.\n\nОн вырос ещё на голову, и ты понял, на чём он растёт.',
          'Опустить меч и сказать иначе',
        );
      big.model.scale.multiplyScalar(0.72);
      s.toast('Дракон стал меньше');
    }
    await s.use('Скажи последнее слово', { x: 0, z: -18 }, 'Кто как Бог?', { r: 5 });
    s.sparkle(70);
    big.hide();
    void s.sky(0.34, 0, 3);
    await s.pause(2.6);
    return {
      text: 'Тьма упала, как падает то, что само себя держало. Меч почти не понадобился.\n\nС тех пор она шепчет внизу, людям. Голос у неё всё такой же приветливый, теперь ты его узнаешь.',
      quote: '«…но они не устояли, и не нашлось уже для них места на небе» (Откр 12, 8).',
    };
  },
};
