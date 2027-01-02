import type { Mesh } from 'three';
import { mul, PI } from '../../core/math';
import { KIND, V3, type GB } from '../../core/shapes';
import { BEAST } from '../../world/creatures';
import type { Scene } from '../director';
import { halo, wings } from '../looks';

const ROWS = [-9, -4.5, 0];
/** Где борозда начинается и кончается: за ней ещё должен поместиться вол. */
const [EAST, WEST] = [6, -12.4];
const STEPS = 48;
const SOIL = [0x5e4532, 0x6a4e39, 0x503a2a, 0x735641];
const dove = (c: number) => {
  const m = BEAST.raven(c, c);
  m.scale.setScalar(0.55);
  return m;
};
/** Плуг с дышлом: рукояти в руках у пахаря, вол впереди. */
const plough = (b: GB) => {
  b.tube(
    [
      [-0.2, 1.16, 0.38],
      [-0.2, 0.62, 0.8],
      [0, 0.1, 1.2],
    ],
    0.045,
    0.045,
    0x6e5238,
  );
  b.tube(
    [
      [0.2, 1.16, 0.38],
      [0.2, 0.62, 0.8],
      [0, 0.1, 1.2],
    ],
    0.045,
    0.045,
    0x6e5238,
  );
  b.as(KIND.iron, () => void b.box(0.1, 0.14, 0.62, 0, 0.08, 1.35, 0x6a6e74, 0.25, 0, 0, 0, 0.04));
  b.tube(
    [
      [0, 0.16, 1.5],
      [0, 0.5, 2],
      [0, 0.86, 2.5],
    ],
    0.035,
    0.03,
    0x6e5238,
  );
  for (const q of [-1, 1])
    b.tube(
      [
        [q * 0.04, 0.5, 2],
        [q * 0.3, 0.72, 2.5],
        [q * 0.34, 0.86, 3.5],
      ],
      0.012,
      0.012,
      0x4a3626,
      { n: 5 },
    );
};
/** Вол идёт на столько впереди пахаря. */
const AHEAD = 3.5;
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
      s.thing(
        dove(i % 2 ? 0xe6e8ee : 0x9aa4b8),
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
    const angels: ReturnType<typeof s.man>[] = [];
    const teams: ReturnType<typeof s.beast>[] = [];
    for (const [i, z] of ROWS.entries()) {
      // нечётные борозды идут обратно
      const dir = i % 2 ? 1 : -1;
      const yaw = (dir * PI) / 2;
      ox.face = yaw;
      void ox.walk((i % 2 ? WEST : EAST) + dir * AHEAD, z, 3);
      await s.use(`Борозда ${i + 1} из 3: встань в начало`, { x: i % 2 ? WEST : EAST, z }, 'Опустить плуг', { r: 2.6 });
      s.stage.slow = 0.6;
      s.turn(yaw);
      ox.aim = yaw;
      ox.lead = AHEAD;
      ox.put(ox.x, ox.z);
      const held = s.hold(plough);
      if (i === 1)
        for (const q of [0, 1]) {
          const ang = s.man(
            { c: 0xfffaf0, c2: 0xffd25a, robe: 1, hair: 0xf0c878 },
            -14 - q * 1.5,
            -11 + q * 9,
            PI / 2,
            { fixed: true, gear: { back: wings, head: halo } },
          );
          angels.push(ang);
          const gear = s.mesh(plough);
          gear.userData.hands = true;
          ang.model.add(gear);
          teams.push(s.beast('ox', ang.x + AHEAD, ang.z, PI / 2, 0xf3efe6));
          void ang.walk(2.5, ang.z, 1.9);
          void teams[q].walk(2.5 + AHEAD, ang.z, 1.9);
        }
      const end = i % 2 ? EAST : WEST;
      // земля переворачивается вслед за плугом
      const earth = s.prop(
        (b) => {
          const r = mul(40 + i);
          b.as(KIND.clean, () => {
            // посередине бороздка, по краям отвалы из мелких комьев
            for (let k = 0; k < STEPS; k++) {
              const at = (q: number) => dir * ((k + q) * (18.5 / STEPS) - 9.2);
              b.blob(0.5, at(0.5), -0.02, (r() - 0.5) * 0.12, SOIL[2], { d: 2, s: V3(0.8, 0.13, 1.25) });
              for (let n = 0; n < 15; n++) {
                const side = (n % 2 ? 1 : -1) * (0.2 + r() * 0.42);
                const size = 0.035 + r() * r() * 0.085;
                b.blob(size, at(r()), 0.05 + r() * 0.03, side, SOIL[(k + n * 5) % 4], {
                  d: 1,
                  s: V3(1 + r() * 0.5, 0.7 + r() * 0.3, 1),
                });
              }
            }
          });
        },
        -4,
        z,
      );
      const soil = (earth.model.children[0] as Mesh).geometry;
      const all = soil.index!.count;
      let done = 0;
      const dig = s.tick(() => {
        done = Math.max(done, (dir * (s.x + 4) + 10.6) / 18.5);
        soil.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, done)) * STEPS) * (all / STEPS));
      });
      await s.go(i === 1 ? 'Веди борозду. Кто это пашет рядом?' : 'Веди борозду до конца поля', end, z, 2.2);
      dig();
      soil.setDrawRange(0, all);
      s.stage.slow = 1;
      ox.lead = 0;
      held.removeFromParent();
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
