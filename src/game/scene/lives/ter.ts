import { PI, sg } from '../../core/math';
import { C } from '../../core/paint';
import { KIND, LEAF, M4, V3, type GB } from '../../core/shapes';
import { casement, doorway } from '../../world/house';
import { sheet, wood } from '../../world/yard';
import type { Scene } from '../director';
import type { Kit } from '../kit';
import { halo } from '../looks';

const NUN = { c: 0xa07e64, c2: 0x7a5c48, scarf: 0x4f4450, robe: 1, apron: 0 };
const ROSE = [0xc2506a, 0xa8324a, 0xe0a8b0];
/** Роза: лепестки по спирали, внутри плотнее. */
const rose = (b: GB, c: number) =>
  b.as(KIND.leaf, () => {
    for (let k = 0; k < 26; k++) {
      const t = k / 26;
      const a = k * 2.4;
      const r = 0.012 + t * 0.075;
      b.put(
        sheet(
          (u, v) => {
            const w = Math.sin(u * PI) ** 0.6;
            const e = (v - 0.5) * (0.03 + t * 0.085) * w;
            const y = u * (0.1 - t * 0.035);
            const q = r * (0.55 + u * 0.75) + (u > 0.75 ? (u - 0.75) * 0.1 * t : 0);
            return [Math.cos(a) * q - Math.sin(a) * e, y, Math.sin(a) * q + Math.cos(a) * e];
          },
          6,
          4,
        ),
        null,
        C(c).multiplyScalar(0.55 + t * 0.55),
        -1,
      );
    }
  });
/** Крытая галерея: колонны, арки, стена с окнами и черепица. */
function gallery(k: Kit) {
  const Z = -10.6;
  const wall = C(0xd8ccb6);
  const cut = C(0xc9bda8);
  for (let i = 0; i < 6; i++) k.column(-10 + i * 4, Z, 2.5, 0xf0e6d4);
  const b = k.at(0, Z);
  const arch = (w: number) => {
    const r = w / 2 - 0.42;
    b.as(KIND.plaster, () => {
      for (let q = 0; q < 14; q++) {
        const u = ((q + 0.5) / 14) * 2 - 1;
        const y = 3.1 + Math.sqrt(1 - u * u) * r * 0.62;
        b.box((w - 0.84) / 14 + 0.004, 4.5 - y, 0.6, u * r, (y + 4.5) / 2, 0, wall, 0, 0, 0, 0.02, 0);
      }
    });
    b.as(KIND.cut, () => {
      for (let q = 0; q < 15; q++) {
        const a = ((q + 0.5) / 15) * PI;
        b.box(
          0.26,
          ((r * PI) / 15) * 0.86,
          0.68,
          Math.cos(a) * (r + 0.08),
          3.1 + Math.sin(a) * (r * 0.62 + 0.08),
          0,
          cut.clone().multiplyScalar(0.86 + (q % 3) * 0.08),
          0,
          0,
          Math.atan2(Math.sin(a) * 0.62, Math.cos(a)),
          0.03,
          0.02,
        );
      }
    });
  };
  const own = b.m!;
  for (let i = 0; i < 5; i++) {
    b.m = own.clone().multiply(M4(-8 + i * 4, 0, 0));
    arch(4);
  }
  b.m = own;
  b.as(KIND.plaster, () => {
    for (let i = 0; i < 6; i++) b.box(0.86, 1.45, 0.6, -10 + i * 4, 3.78, 0, wall, 0, 0, 0, 0.02, 0);
    b.box(23, 5, 0.5, 0, 2, -3.6, wall, 0, 0, 0, 0.02, 0.03);
    for (const s of sg) b.box(0.5, 5, 3.4, s * 11.3, 2, -1.9, wall, 0, 0, 0, 0.02, 0.03);
  });
  b.as(KIND.cut, () => {
    b.box(21.6, 0.16, 0.82, 0, 4.5, 0, cut, 0, 0, 0, 0.03, 0.03);
    b.box(22.4, 0.1, 4, 0, 0.03, -1.8, 0xb5a994, 0, 0, 0, 0.03, 0.02);
  });
  b.roof(23, 4.4, 1.25, 4.5, 0xb5603f, { z: -1.8 });
  b.m = k.lit.m = own.clone().multiply(M4(0, 0, -3.36));
  for (const x of [-8, -4, 4, 8]) casement(b, k.lit, x, 2, 0, 0.95, 1.35);
  doorway(b, 1.3, 2.3, 0);
  k.done();
  // по бокам двора колонны несут балки, по балкам вьётся зелень
  for (const s of sg) {
    for (let i = 1; i < 5; i++) k.column(s * 14, -10 + i * 4, 2.6, 0xf0e6d4);
    const p = k.at(s * 14, 0);
    wood(p, 0.24, 0.26, 13.4, 0, 3.25, 0, 0x5f4a36);
    for (let i = 0; i < 12; i++) wood(p, 1.7, 0.12, 0.1, 0, 3.42, -6.2 + i * 1.13, 0x6b5440);
    for (let i = 0; i < 15; i++) p.leaves(k.rnd, (k.rnd() - 0.5) * 0.7, 3.5, -6.3 + i * 0.9, 0.5, 90, 0.12, 0x4f6a30);
    k.done();
  }
}
/** Малый путь: дела, которых никто не замечает. */
export const ter: Scene = {
  id: 'ter',
  title: 'Малый путь',
  role: 'Ты сестра Тереза',
  ref: '«История одной души»',
  intro:
    'Монастырь в Лизьё. Тебе двадцать с небольшим. Ты хотела стать миссионером, мученицей, всем сразу. А сегодня надо подмести двор.',
  costume: { look: { ...NUN, collar: 1, cross: 1 }, head: halo },
  t: 0.38,
  area: [-16, -15, 16, 16],
  start: [0, 11, PI],
  ground: {
    c: 0xb9d98c,
    c2: 0xc8df98,
    rc: 0xeadfce,
    hills: 5,
    roads: [
      [
        1.3,
        [
          [-12, 8],
          [12, 8],
          [12, -8],
          [-12, -8],
          [-12, 8],
        ],
      ],
      [
        1.1,
        [
          [0, 9],
          [0, -9],
        ],
      ],
      [
        1.1,
        [
          [-12, 0],
          [12, 0],
        ],
      ],
    ],
    far: ['lime', 'broad', 'apple'],
  },
  build(k) {
    gallery(k);
    k.wall(0, -14.2, 24, 1);
    k.church(-14, -24, 0, 0xfff3e2, 0x8f9fc0);
    k.pool(0, 0, 1.7, true);
    k.cross(6, 4, 2.3, -0.5);
    k.tree('apple', -6.5, 4.4, 1.05);
    k.tree('apple', 7, -4.5);
    k.tree('lime', -7, -4.6, 0.9);
    for (const [x, z] of [
      [-4, 2.6],
      [4, -2.6],
      [-3, -3],
      [9.4, 5],
    ])
      k.flowers(x, z, 11, 1.2);
    for (const x of [-9, 9]) k.bush(x, 13, 0xa9cf8c, 0.9);
    k.table(9, 12.6, PI / 2, 3);
  },
  async play(s) {
    const old = s.man({ ...NUN, s: 0.92 }, -11.5, 5.4, 0.8);
    const busy = s.man(NUN, 10.6, 10.4, -1);
    const prior = s.man({ ...NUN, cross: 1 }, 2.6, -7.6, 0.2);
    const leaves = [
      [-10, 8.3],
      [2.2, 8.4],
      [10.4, 7.2],
    ].map(([x, z]) =>
      s.prop(
        (b) => {
          b.as(KIND.leaf, () => {
            for (let k = 0; k < 150; k++) {
              const r = 0.85 * Math.sqrt((k + 0.5) / 150);
              b.put(
                LEAF,
                M4(
                  Math.cos(k * 2.4) * r,
                  0.02 + (1 - r) * 0.13 * ((k * 7) % 10) * 0.1,
                  Math.sin(k * 2.4) * r,
                  Math.sin(k * 5) * 0.5,
                  k * 1.7,
                  Math.cos(k * 3) * 0.5,
                  V3(0.07, 0.06, 0.16),
                ),
                C([0xb0702c, 0x94492a, 0xc39a3a, 0x7a5a30][k % 4]).multiplyScalar(0.7 + ((k * 13) % 10) * 0.05),
                -1,
              );
            }
          });
        },
        x,
        z,
      ),
    );
    const broom = s.hold((b) => {
      wood(b, 0.03, 1.45, 0.03, 0.06, 0.95, 0.5, 0x8a6c4c, -0.16);
      b.as(KIND.thatch, () => b.cyl(0.04, 0.16, 0.4, 0.06, 0.16, 0.63, 0xb39a5c, 14, -0.16));
    });
    await s.all(
      'Подмети двор',
      leaves.map((l) => [l.x, l.z, 'Подмести']),
      (i) => leaves[i].hide(),
    );
    broom.removeFromParent();
    await s.use('Старенькой сестре Сен-Пьер пора в трапезную', old, 'Предложить руку');
    await s.say(
      'Сестра Сен-Пьер',
      'Ты слишком молода, чтобы меня водить. Непременно уронишь. Ну, веди. Только не беги! И не отставай!',
    );
    s.stage.slow = 0.55;
    let far = 0;
    let warned = false;
    const walk = s.tick((dt) => {
      const d = Math.hypot(old.x - s.x, old.z - s.z);
      if (d > 1.3) void old.walk(s.x, s.z, 1.7);
      else old.put(old.x, old.z);
      far = d > 3 ? far + dt : 0;
      if (far > 0.6 && !warned) {
        warned = true;
        s.toast('«Ты идёшь слишком быстро, я упаду!» Подожди её');
      }
      if (d < 2) warned = false;
    });
    s.task('Доведи её до двери, не торопясь', 0, -8.6);
    await s.until(() => s.z < -6.6 && Math.hypot(old.x - s.x, old.z - s.z) < 2.4);
    walk();
    s.stage.slow = 1;
    const care = await s.ask('Сестра Сен-Пьер', 'Ну вот, опять не за тот рукав держала. Иди уже.', [
      'Нарезать ей хлеб: руки у неё больные',
      'Просто улыбнуться на прощание',
    ]);
    await s.say(
      'Сестра Сен-Пьер',
      care
        ? 'И чего ты всё улыбаешься…\n\nНо сама тоже улыбнулась.'
        : 'Я не просила.\n\nОна помолчала.\n\nА завтра придёшь?',
    );
    await s.use('Подними булавку с дорожки', { x: 1, z: -3.2 }, 'Поднять булавку');
    s.sparkle(14);
    s.toast('Никто не видел. Ты подняла её ради одной души, которой сейчас трудно');
    await s.use('Сестра у стола чем-то расстроена', busy, 'Подойти');
    await s.say('Сестра', 'Кто разбил вазу у окна? Это ты, Тереза? Всегда ты витаешь в облаках!');
    const vase = await s.ask('Ты', 'Вазу разбила не ты.', [
      'Попросить прощения и собрать осколки',
      'Сказать спокойно: это не я',
      'Обидеться',
    ]);
    await s.say(
      'Сестра',
      [
        'Ну… будь внимательнее.\n\nВечером она узнала, как было, и долго не могла заснуть.',
        'Да? Прости, я погорячилась. Помоги мне тогда найти веник.',
        'Вот видишь, ещё и дуешься.\n\nТы постояла у яблони, пока обида не стала маленькой. Тоже дело, и тоже никто не видел.',
      ][vase],
    );
    await s.use('Мать-настоятельница зовёт тебя', prior, 'Подойти');
    await s.say('Настоятельница', 'Что ты сегодня делала, дитя?');
    const a = await s.ask('Ты', 'Что ответить?', ['Ничего особенного, матушка', 'Училась любить. По чуть-чуть']);
    await s.say(
      'Настоятельница',
      a
        ? 'И как?\n\nМедленно. Примерно со скоростью сестры Сен-Пьер.'
        : 'Ничего? А двор чистый, и сестра Сен-Пьер сегодня ни на кого не ворчит.',
    );
    await s.cut('Она обещала: «После смерти я пролью дождь из роз»', () => {
      s.place(0, 6.5, PI);
      s.stage.t = 0.31;
      const roses = Array.from({ length: 46 }, (_, i) => {
        const p = s.prop(
          (b) => {
            rose(b, ROSE[i % 3]);
          },
          Math.cos(i * 2.4) * (1 + i * 0.16),
          4 + Math.sin(i * 2.4) * (1 + i * 0.16),
          i,
        );
        p.up = 2 + (i % 9) * 0.9;
        return p;
      });
      s.tick((dt) => roses.forEach((r, i) => (r.up = r.up < 0.05 ? 0.04 : r.up - dt * (0.55 + (i % 4) * 0.12))));
    });
    await s.pause(4.5);
    return {
      text: 'Тереза умерла в 24 года. За стены монастыря она почти не выходила, а теперь она покровительница миссионеров.',
      quote: 'Она писала, что поднятая с любовью булавка может обратить душу.',
    };
  },
};
