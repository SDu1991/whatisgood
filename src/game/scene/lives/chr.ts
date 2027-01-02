import { clamp, mul, PI } from '../../core/math';
import { KIND } from '../../core/shapes';
import type { Scene } from '../director';
import { halo, staff } from '../looks';

const GIANT = { c: 0xf0a05c, c2: 0x8a5c4a, hair: 0x6a4630, beard: 0x6a4630, s: 1.32 };
/** Река сносит, а ноша с каждым шагом тяжелее. */
export const chr: Scene = {
  id: 'chr',
  title: 'Через реку',
  role: 'Ты Христофор, великан',
  ref: 'Легенда',
  intro:
    'Ты искал самого сильного господина на свете, чтобы служить ему. Отшельник сказал: «Переноси людей через эту реку. Так ты Его и встретишь».\n\nМоста здесь нет.',
  costume: { look: GIANT, head: halo, hand: staff },
  t: 0.66,
  area: [-24, -23, 24, 23],
  start: [0, 18, PI],
  ground: {
    c: 0xb0d48c,
    c2: 0xc4da94,
    rc: 0xf0deb4,
    water: -0.35,
    h: (x, z) => {
      const d = Math.abs(z + Math.sin(x * 0.12) * 1.5);
      return -1.25 * (1 - clamp((d - 7) / 5, 0, 1));
    },
    roads: [
      [
        1.3,
        [
          [1, 23],
          [0, 13],
          [0, 11],
        ],
      ],
      [
        1.3,
        [
          [0, -11],
          [0, -14],
          [-2, -23],
        ],
      ],
    ],
    tint: (x, z) => (Math.abs(z + Math.sin(x * 0.12) * 1.5) < 11 ? 0xecd9ac : null),
    far: ['broad', 'fir', 'broad', 'lime'],
  },
  build(k) {
    k.house(-9, 18, PI / 2 + 0.5, { w: 5.5, d: 5, h: 2.7, c: 0xe9d2ac, r: 0xa9b87a });
    k.fire(-4, 16);
    k.cross(5.5, 16, 2.3, -0.4);
    k.tree('broad', 12, 17, 1.2);
    k.tree('lime', -16, -16, 1.2);
    k.tree('fir', 11, -18, 1.1);
    k.tree('fir', 15, -15, 1.2);
    for (const [x, z, s] of [
      [-11, 4, 0.9],
      [13, -3, 1.1],
      [18, 5, 0.8],
      [-17, -3, 1.2],
    ])
      k.rock(x, z, s, 0xbcc0c6);
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 4.9;
      const b = k.at(x, (i % 2 ? 10.5 : -10.5) - Math.sin(x * 0.12) * 1.5);
      for (let q = 0; q < 5; q++)
        b.tube(
          [
            [q * 0.14 - 0.3, -0.2, q * 0.05],
            [q * 0.16 - 0.3, 0.6 + (q % 3) * 0.2, 0.05],
            [q * 0.2 - 0.34, 1 + (q % 3) * 0.25, 0.14],
          ],
          0.03,
          0.012,
          0x8fc07a,
          { n: 5 },
        );
      k.done();
    }
    k.flowers(-6, 21);
    k.flowers(6, -19);
    k.lamp(3, 13);
  },
  async play(s) {
    let pull = 0;
    let heavy = 1;
    const inRiver = () => Math.abs(s.z + Math.sin(s.x * 0.12) * 1.5) < 10;
    s.tick((dt) => {
      const wet = inRiver();
      s.stage.slow = wet ? 0.62 * heavy : 1;
      if (wet) s.drift(clamp(s.x + pull * dt, -22, 22));
    });
    const old = s.man({ c: 0x9fb4c8, c2: 0x6b6a70, beard: 0xefeae0, hair: 0xefeae0, hat: 0xb99b70 }, -1.6, 13, 0);
    await s.use('Перенеси старика через реку', old, 'Посадить на плечи');
    old.hide();
    const load = s.shoulders({
      c: 0x9fb4c8,
      c2: 0x6b6a70,
      beard: 0xefeae0,
      hair: 0xefeae0,
      hat: 0xb99b70,
      man: 1,
      s: 0.86,
    });
    pull = 0.7;
    await s.go('Перейди реку', 0, -13, 2.6);
    load.removeFromParent();
    old.hide(false);
    old.put(-1.6, -15, 0);
    await s.say('Старик', 'Ноги сухие! А платить чем? Денег-то у меня нет.', 'И не надо');
    await s.cut('Так прошло много дней. Однажды ночью позвал детский голос', () => {
      s.stage.t = 0.93;
      s.place(-4.5, 13.8, PI - 0.6);
      old.hide();
    });
    const child = s.man({ c: 0xfffaf0, c2: 0xffe2a0, robe: 1, hair: 0xd9a45a, s: 0.6 }, 1.5, 12.4, -0.6, {
      gear: { head: (b) => void b.torus(0.33, 0.028, 0, 0.72, -0.04, 0xffe9a8, PI / 2) },
    });
    await s.use('Кто-то зовёт у воды', child, 'Подойти к ребёнку');
    await s.say('Ребёнок', 'Христофор, перенеси меня, пожалуйста.', 'Садись. Ты лёгкий');
    child.hide();
    const kid = s.shoulders({ c: 0xfffaf0, c2: 0xffe2a0, hair: 0xd9a45a, s: 0.6 });
    s.task('Перенеси ребёнка', 0, -13);
    // течение слабее шага: герой сильный, его сносит, но не уносит
    const steps: [number, string, number, number][] = [
      [5, 'Вода поднимается. Ребёнок стал тяжелее', 0.75, 0.55],
      [0.5, 'Он тяжёлый, как свинец. Течение тянет в сторону', 0.6, 0.65],
      [-4.5, 'Кажется, ты несёшь на плечах весь мир', 0.5, 0.7],
    ];
    for (const [z, text, h, p] of steps) {
      await s.until(() => s.z < z);
      s.toast(text);
      heavy = h;
      pull = p;
    }
    await s.until(() => s.z < -10.8);
    heavy = 1;
    pull = 0;
    kid.removeFromParent();
    child.put(s.x + 1.3, s.z - 0.8, PI);
    child.hide(false);
    void s.sky(0.28, 0, 5);
    const a = await s.ask('Ребёнок', 'Ты донёс.', ['Кто ты? Мне казалось, я держу весь мир', 'Молча отдышаться']);
    await s.say(
      'Ребёнок',
      (a ? 'Отдыхай.\n\n' : '') +
        'Не удивляйся. Ты держал не только мир, но и Того, кто его создал. Я Христос, которому ты служишь этим делом.\n\nВоткни свой посох в землю у хижины.',
    );
    await s.cut('К утру посох зацвёл', () => {
      child.hide();
      s.stage.t = 0.31;
      s.wear({ look: GIANT, head: halo });
      s.place(-3, -13, PI + 0.5);
      s.prop(
        (b) => {
          b.as(KIND.wood, () =>
            b.tube(
              [
                [0, 0, 0],
                [0.03, 0.9, 0.02],
                [-0.02, 1.9, 0],
              ],
              0.045,
              0.025,
              0x6b5038,
            ),
          );
          for (let k = 0; k < 14; k++) {
            const a = k * 2.4;
            const r = 0.5 - k * 0.026;
            const y = 1 + k * 0.075;
            b.as(KIND.wood, () =>
              b.tube(
                [
                  [0, y - 0.12, 0],
                  [Math.cos(a) * r, y + 0.1, Math.sin(a) * r],
                ],
                0.012,
                0.005,
                0x6b5038,
                { n: 5, m: 2 },
              ),
            );
            b.leaves(mul(k + 3), Math.cos(a) * r * 0.8, y + 0.08, Math.sin(a) * r * 0.8, 0.17, 26, 0.07, 0x5c7c38);
            b.flower(Math.cos(a) * r, y + 0.14, Math.sin(a) * r, k % 2 ? 0xffc4d4 : 0xfff6f2, 1.7);
          }
        },
        -4.6,
        -16,
      );
    });
    await s.use('Посмотри на посох', { x: -4.6, z: -16 }, 'Посмотреть');
    return {
      text: 'Христофор значит «несущий Христа». Поэтому его просят о помощи все, кто в дороге.',
      quote: '«…так как вы сделали это одному из сих братьев Моих меньших, то сделали Мне» (Мф 25, 40).',
    };
  },
};
