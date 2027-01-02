/** Места и предметы, с которыми можно что-то сделать. */
import { meal, nap } from '../needs';
import { SFX, tone } from '../audio';
import { mul, rr } from '../core/math';
import type { Lod } from '../core/lod';
import { sc } from '../core/render';
import { M4, V3 } from '../core/shapes';
import { SAINTS, VERSE } from '../data';
import { cap, filled, g, gift, has, P, q, RT, S } from '../state';
import { hud, toast, type Option } from '../store';
import { add, gain, good, neutral, pay, res, setq, sin, take } from '../soul';
import { later, market, prayers, say } from '../talk';
import { LIVES } from '../scene';
import { playScene } from '../scene/director';
import './book';
import './fair';
import { part } from '../world/creatures';
import { GRAVES, GROT, hAt, roadD } from '../world/layout';
import { APPL, DRY, dryM, dryStumpM, wheatM, WSET } from '../world/nature';
import { birdsUp, hareOff } from './animals';
import { confess } from './confession';
import { sleep } from './day';
import { ending } from './endings';
import { it } from './spots';

it(
  -19.3,
  17.4,
  3,
  () => (S.t > 0.68 || S.t < 0.2 ? 'Лечь спать' : 'Отдохнуть'),
  () => {
    if (S.t < 0.6 && S.t > 0.2)
      say('Дом', 'До вечера ещё далеко. Закончить день сейчас или только вздремнуть?', [
        ['Закончить день и спать', sleep],
        ['Вздремнуть часок', nap, 'бодрость'],
        ['Нет'],
      ]);
    else sleep();
  },
);
it(
  0,
  0,
  3,
  () => (P.carry === 'water' ? 'Вылить воду' : 'Набрать воды'),
  () => {
    if (P.carry === 'water') P.carry = null;
    else if (!P.carry) {
      P.carry = 'water';
      SFX.pick();
      toast('Ведро полное. Можно отнести бабе Тёкле, в дом с красной крышей, или полить грядки у дома');
    }
  },
);
it(
  9,
  7,
  3.2,
  () => 'Рынок',
  () => market('Рынок в Липовке'),
);
it(
  156,
  2,
  3.2,
  () => 'Рынок Заречья',
  () => market('Рынок в Заречье', 1.35),
);
// храм
it(-6.2, -80, 2.2, () => 'Исповедальня', confess);
it(
  6.6,
  -60.2,
  2.2,
  () => 'Поставить свечу',
  () =>
    say('Подсвечник', 'Тонкая свеча стоит одну монету. За кого?', [
      ...['За того, кому трудно', 'За того, кого я обидел' + g('', 'а'), 'За тех, кто умер'].map<Option>((t) => [
        t,
        () => {
          if (pay(1)) {
            good('candle', 'Свеча: ' + t.toLowerCase(), 2);
            tone(660, 1.5, 0.04);
          }
        },
        '1 монета',
      ]),
      ['Не сейчас'],
    ]),
);
it(
  -6.2,
  -59.4,
  2,
  () => 'Кружка для бедных',
  () =>
    say('Кружка для бедных', 'Внутри позвякивает. Рядом никого.', [
      [
        'Опустить пять монет',
        () => {
          if (pay(5)) good('box', 'Пять монет в кружку для бедных', 4);
        },
        '5 монет',
      ],
      !S.d.box && [
        'Вытрясти монеты себе',
        () => {
          S.d.box = 1;
          gain(11);
          sin('theft', 'Деньги из кружки для бедных', 12);
        },
        '+11 монет',
      ],
      ['Отойти'],
    ]),
);
it(
  0,
  -81.4,
  2.4,
  () => 'Помолиться перед алтарём',
  () => prayers(),
);
it(
  GROT[0],
  GROT[1] + 2,
  3.4,
  () => (P.carry === 'flowers' ? 'Оставить цветы Марии' : 'Грот Марии: розарий'),
  () => {
    if (P.carry !== 'flowers') return prayers(1);
    P.carry = null;
    good('bouquet', 'Цветы из сада для Марии', 3);
  },
);
it(
  GRAVES.x,
  GRAVES.z,
  6,
  () => 'Помолиться за усопших',
  () => {
    prayers(0, 'dead');
  },
);
SAINTS.forEach((s) =>
  it(
    s.x,
    s.z,
    2.8,
    () => (S.saints[s.id] ? s.name : 'Остановиться у образа'),
    () => {
      const n = !S.saints[s.id];
      say(s.name, s.txt + (n ? '' : '\n\n' + s.gift), [
        [
          n ? 'Попросить о помощи' : 'Постоять рядом',
          () => {
            if (n) {
              later(() => story(s), 1400);
              S.saints[s.id] = 1;
              good('saint_' + s.id, s.name + ': ' + s.gift.toLowerCase(), 4);
              SFX.free();
              const k = Object.keys(S.saints).length;
              if (k === SAINTS.length) later(() => toast('Все святые найдены', 'good'), 2600);
            }
          },
        ],
        // дождь не нужен, пока у Захара мешки под открытым небом
        s.id === 'don' &&
          gift('don') &&
          RT.rain !== 2 &&
          !(q('mill') && !S.r.mill) && [
            'Попросить дождя',
            () => {
              RT.rain = 2;
              tone(90, 1.2, 0.12, 'sine');
              toast('Потемнело, и пошёл дождь. Грядки напьются за ночь', 'good');
            },
          ],
        ['Где его помнят', () => memory(s)],
        !n && ['Войти в историю: ' + LIVES[s.id].title, () => void playScene(LIVES[s.id])],
        ['Идти дальше'],
      ]);
    },
  ),
);
/** Знаменитые храмы его имени и место, где хранятся мощи. */
const memory = (s: (typeof SAINTS)[number]) =>
  say(s.name, 'Храмы\n' + s.church + '\n\n' + (s.id === 'mic' ? 'След на земле' : 'Мощи') + '\n' + s.relic, [
    ['Понятно'],
  ]);
/** Найденный святой зовёт в сцену из своей жизни. */
function story(s: (typeof SAINTS)[number]) {
  const life = LIVES[s.id];
  say(
    s.name,
    'Образ потеплел под рукой, и вокруг стало тихо. Кажется, можно шагнуть внутрь и прожить одну сцену из этой жизни.\n\n' +
      life.title,
    [
      ['Шагнуть', () => void playScene(life)],
      ['Потом', () => toast('Вернуться можно у образа или в журнале, вкладка «Истории»')],
    ],
  );
}
// поле, лес, причал
WSET.forEach((p, i) =>
  it(
    p[0],
    p[1],
    2.5,
    () => (wheatUp(i) ? 'Жать пшеницу' : null),
    () => {
      const n = add('wheat', (S.up.sickle ? 2 : 1) * (gift('isi') ? 2 : 1));
      if (n) {
        S.wheat[i] = S.day;
        setWheat(i);
        SFX.chop();
        P.act = 0.35;
      }
    },
    true,
  ),
);
const wheatUp = (i: number) => S.wheat[i] === undefined || S.day - S.wheat[i] >= 2,
  dryUp = (i: number) => S.dry[i] === undefined || S.day - S.dry[i] >= 3;
function setI(m: Lod, L: number[][], i: number, on: boolean, s = 1) {
  const p = L[i];
  m.setMatrixAt(
    i,
    on
      ? M4(p[0], hAt(p[0], p[1]) - 0.05, p[1], 0, i * 1.7, 0, s)
      : M4(p[0], hAt(p[0], p[1]) - 0.02, p[1], 0, 0, 0, V3(1, 0.14, 1)),
  );
}
export const setWheat = (i: number) => setI(wheatM, WSET, i, wheatUp(i)),
  setDry = (i: number) => {
    // срубленное дерево оставляет пень
    const [x, z] = DRY[i],
      at = (s: number) => M4(x, hAt(x, z) - 0.05, z, 0, i * 1.7, 0, s);
    dryM.setMatrixAt(i, at(dryUp(i) ? 1 : 0));
    dryStumpM.setMatrixAt(i, at(dryUp(i) ? 0 : 0.8));
  };
const hits: Record<number, number> = {};
DRY.forEach((p, i) =>
  it(
    p[0],
    p[1],
    2.6,
    () => (dryUp(i) ? 'Рубить сухое дерево' : null),
    () => {
      if (filled() >= cap()) {
        toast('Корзина полна');
        return;
      }
      P.act = 0.35;
      SFX.chop();
      hits[i] = (hits[i] || 0) + (S.up.axe ? 3 : 1);
      if (hits[i] >= 3) {
        hits[i] = 0;
        S.dry[i] = S.day;
        setDry(i);
        add('wood', 3);
      }
    },
  ),
);
APPL.forEach((p) =>
  it(
    p[0],
    p[1],
    3,
    () => 'Яблоня Матвея',
    () =>
      say('Яблоня', 'Яблоки красные, тяжёлые. Дерево чужое. Матвей стоит у калитки и смотрит в другую сторону.', [
        [
          'Нарвать тайком',
          () => {
            const n = add('apple', 4);
            if (n) {
              S.flag.apples = 1;
              sin('theft', 'Яблоки из сада Матвея', 6);
            }
          },
          '+4 яблока',
        ],
        ['Не трогать'],
      ]),
  ),
);
const MUSH: number[][] = [];
{
  const R = mul(99);
  while (MUSH.length < 22) {
    const x = -62 - R() * 105,
      z = -80 + R() * 170,
      h = hAt(x, z);
    if (h > 0.2 && roadD(x, z) > 2 && roadD(x, z) < 22) MUSH.push([x, z]);
  }
}
MUSH.forEach((p) => {
  const m = part(
    (b) => {
      for (let k = 0; k < 3; k++) {
        const x = k * 0.22 - 0.2,
          z = (k % 2) * 0.2,
          s = [1, 0.7, 0.85][k];
        b.lathe(
          [
            [0, 0],
            [0.075, 0],
            [0.055, 0.1],
            [0.05, 0.24],
            [0, 0.25],
          ],
          x,
          0,
          z,
          0xfffaf0,
          { n: 12, s },
        );
        b.lathe(
          [
            [0, -0.01],
            [0.13, -0.015],
            [0.165, 0.03],
            [0.12, 0.11],
            [0, 0.15],
          ],
          x,
          0.22 * s,
          z,
          0xe8a25a,
          { n: 18, s },
        );
        for (let d = 0; d < 4; d++)
          b.ball(
            0.02 * s,
            x + Math.cos(d * 1.7) * 0.09 * s,
            0.32 * s,
            z + Math.sin(d * 1.7) * 0.09 * s,
            0xfff3df,
            V3(1, 0.6, 1),
          );
      }
    },
    p[0],
    hAt(p[0], p[1]),
    p[1],
  );
  m.scale.setScalar(1.5);
  sc.add(m);
});
MUSH.forEach((p, i) =>
  it(
    p[0],
    p[1],
    2.2,
    () => (S.mush[i] !== S.day ? 'Собрать грибы' : null),
    () => {
      if (add('mush', 2)) S.mush[i] = S.day;
    },
  ),
);
it(
  0,
  143,
  2.6,
  () => (RT.fish ? (RT.fish.bite ? 'Тяни!' : 'Ждать…') : 'Закинуть удочку'),
  () => {
    if (!RT.fish) {
      if (filled() >= cap()) {
        toast('Корзина полна');
        return;
      }
      RT.fish = { t: rr(1.8, 5.5), bite: false };
      tone(300, 0.2, 0.06, 'sine', 0, 140);
    } else if (RT.fish.bite) {
      add('fish', gift('nik') ? 2 : 1);
      RT.fish = null;
    } else {
      RT.fish = null;
      toast('Рано. Рыба ушла');
      SFX.no();
    }
  },
);
it(
  6,
  113.6,
  2.8,
  () => (q('net') === 1 ? 'Сети Ильи' : null),
  () =>
    say('Сети Ильи', 'Сеть сохнет на ветру. Узелок к узелку, видно, что вязали долго. Нож в руке.', [
      [
        'Подрезать',
        () => {
          res('net', 'bad');
          setq('net', 4);
          gain(25);
          sin('envy', 'Порезанные сети Ильи', 14, 'net');
        },
        '+25 монет',
      ],
      [
        'Выбросить нож в озеро',
        () => {
          setq('net', 2);
          good('knife', 'Нож на дне озера', 4);
          say('Озеро', 'Круги разошлись. Может, поговорить с самим Ильёй? Он на причале.');
        },
      ],
    ]),
);
it(
  46,
  -7.6,
  3,
  () => (q('mill') === 1 && !S.r.mill && !P.carry ? 'Взять мешок' : null),
  () => {
    P.carry = 'sack';
    toast('Тяжёлый. Неси к мельнице');
  },
);
it(
  62,
  -23.8,
  3.6,
  () => (P.carry === 'sack' ? 'Положить мешок' : null),
  () => {
    P.carry = null;
    S.sacks = (S.sacks || 0) + 1;
    SFX.chop();
    if (S.sacks >= 5) {
      RT.rain = 0;
      res('mill', 'good');
      good('mill', 'Пять мешков до дождя', 11);
      say('Мельник Захар', 'Все пять! И ни капли не попало. Честные руки. Держи каравай сверху.', [
        ['Спасибо', () => add('bread', 1)],
      ]);
    } else toast('Мешков на мельнице: ' + S.sacks + ' из 5');
  },
);
it(
  53,
  -16,
  3,
  () => (q('mill') === 1 && !S.r.mill && P.carry !== 'sack' ? 'Мягкое сено' : null),
  () =>
    say('Стог сена', 'Пахнет летом. Деньги уже в кармане. Мельник ушёл и не видит. Полежать часок?', [
      [
        'Лечь и закрыть глаза',
        () => {
          S.t = Math.min(0.74, S.t + 0.22);
          RT.rain = 2;
          res('mill', 'bad');
          sin('sloth', 'Мешки под дождём, пока спалось в сене', 10, 'mill');
          say('Стог сена', 'Проснул' + g('ся', 'ась') + ' от капель на лице. Мешки у телеги тёмные и мокрые.');
        },
      ],
      ['Встать и работать'],
    ]),
);
const pieTable = () => {
  const n = S.ate || 0;
  say(
    'Стол с пирогами',
    (n === 0
      ? 'Восемь пирогов: с вишней, с капустой, с грушей. Пар идёт.'
      : n < 3
        ? 'Вкусно!'
        : n < 4
          ? 'Уже сыт' + g('', 'а') + '. Но вот тот, с корицей…'
          : 'Живот как барабан. Рука тянется сама.') +
      '\n\nОсталось: ' +
      S.pies +
      '. За воротами сидит Лазарь.',
    [
      [
        'Съесть ' + (n ? 'ещё один' : 'пирог'),
        () => {
          S.pies = (S.pies ?? 0) - 1;
          S.ate = n + 1;
          SFX.pick();
          meal(30);
          if (S.ate === 4) {
            res('pie', 'bad');
            sin('glut', 'Четвёртый пирог на глазах у голодного', 8, 'pie');
          } else if ((S.pies ?? 0) > 0) pieTable();
          hud();
        },
      ],
      S.r.pie !== 'bad' && [
        'Собрать остальное для Лазаря',
        () => {
          S.pn = S.pies;
          S.pies = 0;
          P.carry = 'pies';
          toast('Отнеси Лазарю, он у ворот');
          hud();
        },
      ],
      ['Отойти'],
    ],
  );
};
it(156, -14, 3.6, () => (q('pie') === 1 && (S.pies ?? 0) > 0 && !P.carry ? 'Стол с пирогами' : null), pieTable);
it(
  -70,
  -22,
  3,
  () => (!S.d.hare ? 'Заяц в силке' : null),
  () =>
    say('Заяц в силке', 'Серый, дрожит, сердце стучит на весь лес.', [
      [
        'Выпустить',
        () => {
          S.d.hare = 1;
          hareOff();
          good('hare', 'Заяц на свободе', 2);
        },
      ],
      [
        'Забрать на продажу',
        () => {
          S.d.hare = 1;
          hareOff();
          gain(7);
          neutral('Заяц, проданный на жаркое');
          toast('Семь монет от проезжего охотника');
        },
        '+7 монет',
      ],
      ['Уйти'],
    ]),
);
it(
  -7,
  13,
  2.4,
  () => (!S.d.birds ? 'Покормить птиц' : null),
  () => {
    S.d.birds = 1;
    P.act = 0.5;
    good('birds', 'Крошки для птиц', 1);
    birdsUp();
  },
);
it(
  -100,
  -58,
  5,
  () => (S.wolf < 2 ? 'Волк' : 'Погладить волка'),
  () => {
    if (S.wolf >= 2) {
      toast('Волк зажмурился. Хвост метёт листья');
      good('wolfp', 'Погладить волка', 1);
      return;
    }
    say(
      'Волк',
      'Худой, рёбра видно. Рычит, но не бросается. ' +
        (gift('fra') ? 'Смотрит на тебя и вдруг опускает уши.' : 'Глаза голодные.'),
      [
        (has('fish') || has('bread')) && [
          'Дать еды',
          () => {
            if (has('fish')) take('fish');
            else take('bread');
            S.wolf++;
            good('wolf', 'Еда для голодного волка', 4);
            say(
              'Волк',
              S.wolf > 1
                ? 'Съел, подошёл и ткнулся носом в ладонь. Больше он овец не тронет.'
                : 'Съел и отошёл, оглядываясь. Приди ещё раз.',
            );
          },
        ],
        gift('fra') &&
          !S.wolf && [
            'Поговорить, как Франциск',
            () => {
              S.wolf = 1;
              good('wolf', 'Разговор с волком', 4);
              say('Волк', 'Непонятно, что он понял. Но рычать перестал. Теперь бы его накормить.');
            },
          ],
        [
          'Бросить камнем',
          () => {
            sin('cruel', 'Камень, брошенный в голодного волка', 6);
            toast('Волк взвизгнул и ушёл в кусты');
          },
        ],
        ['Отступить'],
      ],
    );
  },
);
// врата
it(
  0,
  -193.5,
  4,
  () => 'Узкие врата',
  () => {
    if (S.stones.length)
      return say(
        'Узкие врата',
        'Проход шириной в одного человека. ' +
          g('Ты протиснулся бы', 'Ты протиснулась бы') +
          ', а мешок с камнями застревает.\n\n«' +
          VERSE.gate +
          '»\n' +
          VERSE.gateR,
        [
          [
            'Попробовать протолкнуть мешок',
            () => {
              SFX.no();
              say(
                'Узкие врата',
                'Камни скрежещут о скалу. Нет. Врата не заперты, просто они по мерке человека, а не его груза.',
              );
            },
          ],
          ['Спуститься к храму'],
        ],
      );
    const left = 8 - Object.keys(S.r).length;
    say(
      'Узкие врата',
      'Мешок пуст, плечи свободны. С той стороны тёплый свет и чьи-то знакомые голоса.\n\n«' +
        VERSE.gate +
        '»\n' +
        VERSE.gateR +
        (left ? '\n\nВнизу ещё остались люди, которым ты можешь помочь: ' + left + '.' : ''),
      [['Войти', () => ending('narrow')], ['Вернуться вниз, там меня ждут']],
    );
  },
);
