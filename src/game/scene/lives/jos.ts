import { mul, PI } from '../../core/math';
import { C } from '../../core/paint';
import { KIND, M4, type GB } from '../../core/shapes';
import type { Scene } from '../director';
import { baby, halo, lantern, spear, tunic } from '../looks';

/** Пирамида: ступени из глыб, у вершины остатки гладкой облицовки. */
const pyramid = (b: GB, x: number, z: number, s: number) => {
  const R = mul(Math.round(x) + 5);
  const n = 30;
  const [W, H] = [22 * s, 14 * s];
  const c = C(0xc2a473);
  b.as(KIND.cut, () => {
    for (let i = 0; i < n; i++) {
      const w = W * (1 - i / n);
      const h = H / n;
      const smooth = i > n * 0.8;
      const g = smooth ? 0 : 0.35 * s;
      b.box(
        w - g * R(),
        h * 1.02,
        w - g * R(),
        x + (R() - 0.5) * g * 0.4,
        (i + 0.5) * h - 1.5,
        z + (R() - 0.5) * g * 0.4,
        c.clone().multiplyScalar(smooth ? 1.08 : 0.8 + R() * 0.25),
        0,
        0.5,
        0,
        0.03,
        0.05,
      );
      // отколотые и сдвинутые глыбы по краям
      if (smooth) continue;
      for (let q = 0; q < 10; q++) {
        const a = 0.5 + ((q % 4) * PI) / 2;
        const t = (R() - 0.5) * w * 0.9;
        const r = w / 2 - 0.1;
        b.box(
          0.9 * s + R() * s,
          h * 0.96,
          0.7 * s,
          x + Math.sin(a) * r + Math.cos(a) * t,
          (i + 0.5) * h - 1.5,
          z + Math.cos(a) * r - Math.sin(a) * t,
          c.clone().multiplyScalar(0.7 + R() * 0.45),
          0,
          a + (R() - 0.5) * 0.1,
          0,
          0.04,
          0.06,
        );
      }
    }
  });
};
/** Иосиф в Евангелии молчит. Здесь он тоже ничего не говорит, только делает. */
export const jos: Scene = {
  id: 'jos',
  title: 'Ночь перед дорогой',
  role: 'Ты Иосиф',
  ref: 'Мф 2, 13–15',
  intro:
    '«Встань, возьми Младенца и Матерь Его и беги в Египет, и будь там, доколе не скажу тебе, ибо Ирод хочет искать Младенца, чтобы погубить Его».\n\nТы просыпаешься. Ещё темно. В Евангелии нет ни одного твоего слова, поэтому и здесь ты просто встаёшь и делаешь.',
  costume: { look: tunic(0xa98a6c, 0x6f8f6a, 0x5a4032, { beard: 0x5a4032 }), head: halo },
  t: 0.93,
  area: [-17, -58, 17, 30],
  start: [-3, 22, PI - 0.5],
  ground: {
    c: 0xe3c795,
    c2: 0xd9ba88,
    rc: 0xf3dfb6,
    roads: [
      [
        1.6,
        [
          [0, 30],
          [0, 14],
          [-4, -4],
          [4, -22],
          [-1, -40],
          [0, -58],
        ],
      ],
    ],
    h: (x, z) => Math.max(0, Math.abs(x) - 12) * 0.25 + Math.sin(x * 0.3 + z * 0.1) * 0.15,
    tint: (x, z) => (Math.hypot(x - 7, z + 47) < 6 ? 0xa9cc86 : null),
    far: ['olive', 'palm', 'dry'],
  },
  build(k) {
    k.hut(-8, 23, PI / 2, { w: 6.5, d: 6, c: 0xfbe8c8, door: 0x6f8fb0 });
    k.hut(9, 24, -PI / 2, { c: 0xf3d9bd });
    k.hut(10.5, 14, -PI / 2, { c: 0xfbe2cc, dome: 1.1 });
    k.table(-3.2, 17, 0.3, 2.4, 0xc99a68);
    k.barrel(-5.8, 18.6);
    k.tree('olive', -9, 14, 1.1);
    k.tree('palm', 6, 19);
    for (const [x, z, s] of [
      [-9, 2, 1.8],
      [8, -4, 2],
      [5.4, -11.5, 1.9],
      [-9, -14, 2.1],
      [-4.4, -20.5, 1.9],
      [11, -24, 1.9],
      [6, -31, 1.8],
      [-10, -32, 1.6],
    ])
      k.rock(x, z, s, 0xd3b48c);
    k.pool(8, -47, 2.6);
    k.tree('palm', 4.4, -49.5, 1.1);
    k.tree('palm', 11.8, -45);
    k.tree('palm', 10.5, -51, 1.2);
    k.hut(-8, -50, PI / 2, { c: 0xffe2c0, door: 0x6fb0b8 });
    k.hut(-7, -57, PI / 2, { c: 0xfbd6c4, dome: 1.2 });
    k.at(-25, -72);
    for (const [x, z, s] of [
      [0, 0, 1],
      [20, -9, 1.35],
      [39, -2, 0.8],
    ])
      pyramid(k.b, x, z, s);
    k.done();
    k.flowers(5, -44.5);
  },
  async play(s) {
    const mary = s.man({ c: 0x8fb8e8, c2: 0xfffaf0, scarf: 0xfffaf0, robe: 1 }, -3.4, 24.6, 1.6, {
      gear: { head: halo },
    });
    const donkey = s.beast('donkey', 2.4, 20.5, PI);
    await s.use('Разбуди Марию', mary, 'Тронуть за плечо');
    await s.say('Мария', 'Сейчас? …Хорошо. Он спит. Я заверну Его потеплее.');
    const babe = s.prop(
      (b) => {
        b.m = M4(0, -0.22, 0, 0, 0, 0, 1.05);
        baby(b);
        b.m = null;
        b.torus(0.15, 0.008, 0.24, 0.2, 0.016, 0xffdf7a, PI / 2);
      },
      -3.4,
      24.6,
    );
    s.tick(() => {
      babe.put(mary.x + Math.sin(mary.yaw) * 0.3, mary.z + Math.cos(mary.yaw) * 0.3, mary.yaw);
      babe.up = mary.up + 0.88 - (mary.pose === 'sit' ? 0.16 : 0);
    });
    const things = ['Хлеб и сушёные смоквы', 'Бурдюк с водой', 'Рубанок и молоток: там тоже надо будет работать'];
    await s.all(
      'Собери в дорогу',
      [
        [-3.2, 15.6, 'Взять хлеб'],
        [-5.8, 18.6, 'Набрать воды'],
        [-4.6, 21, 'Взять инструменты'],
      ],
      (i) => s.toast(things[i]),
    );
    const gold = await s.ask('У двери', 'На полке стоят дары волхвов: золото, ладан и смирна. Унести можно не всё.', [
      'Взять золото: дорога длинная',
      'Взять всё и оставить свою вторую одежду',
      'Оставить золото соседям, взять только хлеб',
    ]);
    s.toast(
      ['Золото легло на дно сумки', 'Ночи в пустыне холодные, но дары с тобой', 'Утром соседи найдут его у порога'][
        gold
      ],
    );
    await mary.walk(3.4, 21.4, 3);
    await s.use('Подсади Марию на ослика', donkey, 'Помочь сесть', { r: 3 });
    s.mount(mary, donkey);
    donkey.follow = 2.3;
    // дозор ходит поперёк дороги
    const men = [0, 1].map((i) =>
      s.man(
        { c: 0xc96a5c, c2: 0x8a5c4a, cap: 0xb9c2d0, beard: 0x4a3a32, hair: 0x4a3a32 },
        -14 + i * 1.6,
        -15.5 + i,
        PI / 2,
        { fixed: true, gear: { hand: i ? lantern : spear } },
      ),
    );
    let back = false;
    void (async () => {
      for (let r = 0; ; r++) {
        const to = r % 2 ? -13 : 13;
        await Promise.all(men.map((m, i) => m.walk(to + i * 1.4, -15.5 + i, 3.1)));
        await s.pause(3.4);
      }
    })();
    await s.go('Веди ослика из города', -4, -3, 2.6);
    await s.say(
      'Впереди',
      'Солдаты Ирода с фонарём ходят поперёк дороги. Дождись, пока отойдут к скалам, и пройди.',
      'Ждать',
    );
    s.task('Пройди, когда солдаты отойдут', 3.2, -27);
    const watch = s.tick(() => {
      if (back || s.z > -8 || s.z < -23.5) return;
      if (men.every((m) => Math.hypot(m.x - s.x, m.z - s.z) > 6)) return;
      back = true;
      void s
        .cut('Фонарь повернулся. Вы отступили за камни и ждёте', () => {
          s.place(-4, -2.5, PI);
          donkey.put(-3.6, 0, PI);
        })
        .then(() => (back = false));
    });
    await s.until(() => s.z < -23.6 && !back);
    watch();
    s.toast('Прошли. Младенец даже не проснулся');
    void s.sky(0.27, 0, 7);
    await s.go('Иди дальше через пустыню', 0, -38, 3);
    const rest = await s.ask('Мария', 'Ты идёшь пешком третью ночь. Может, отдохнёшь?', [
      'Напоить сначала ослика',
      'Поправить Младенцу одеяло',
      'Покачать головой и улыбнуться',
    ]);
    s.toast(['Ослик благодарно фыркнул', 'Ему снилось что-то хорошее', 'Она тоже улыбнулась'][rest]);
    await s.use('Дойди до воды под пальмами', { x: 5.2, z: -46 }, 'Сесть у воды', { r: 2.8 });
    return {
      text: 'Это уже Египет. Здесь никто вас не знает, и никто не ищет. Завтра ты спросишь, кому нужен плотник.\n\nЗа всю историю ты не произнёс ни слова.',
      quote: '«Он встал, взял Младенца и Матерь Его ночью и пошел в Египет» (Мф 2, 14).',
    };
  },
};
