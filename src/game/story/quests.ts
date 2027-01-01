/** Список дел: что показать в журнале, на карте и в подсказке. */
import { gift, P, q, S } from '../state';
import { bedOpen, NIGHTS, SIGN } from '../world/homestead';
import { CHAPEL, GROT } from '../world/layout';
import { BOOK } from './spots';
import { stage } from './chapel';
import { following } from './followers';
import { visitor } from './memory';
import { who } from './people';
import { spotOf } from './presence';

type Spot = { x: number; z: number } | null | undefined;
export interface Task {
  n: string;
  t: string;
  x?: number;
  z?: number;
  done?: boolean;
}
const at = (id: string): Spot => {
  const spot = spotOf(id);
  if (spot) return { x: spot.x, z: spot.z };
  const n = who(id);
  return { x: n.hx, z: n.hz };
};
export function questList() {
  const L: Task[] = [],
    Q = (n: string, t: string, p?: Spot, done = false) => L.push({ n, t, ...(p || {}), done });
  const r = S.r;
  const guest = visitor();
  if (guest) Q('Гость у калитки', who(guest).name + ' ждёт тебя у дома.', at(guest));
  if (S.pen)
    Q(
      'Епитимья',
      S.pen.t,
      S.pen.id === 'alms'
        ? at('laz')
        : S.pen.id === 'water'
          ? at('tek')
          : S.pen.id === 'candle'
            ? { x: 6.6, z: -60 }
            : { x: GROT[0], z: GROT[1] },
    );
  if (q('med') && !r.med)
    Q(
      'Отвар для Тимки',
      q('med') === 1 ? 'Купи отвар у травницы Варвары в Заречье, за мостом.' : 'Отвар у тебя. Анна ждёт в Липовке.',
      at(q('med') === 1 ? 'var' : 'ann'),
    );
  if (q('mill') && !r.mill)
    Q(
      'Мука и дождь',
      'Перенеси мешки от телеги на мельницу: ' + (S.sacks || 0) + ' из 5.',
      P.carry === 'sack' ? { x: 62, z: -24 } : { x: 46, z: -8 },
    );
  if (q('pot') && !r.pot)
    Q(
      'Кто побил горшки',
      q('pot') === 1 ? 'Следы копыт ведут на север от дворов.' : 'Коза идёт за тобой. Покажи её Прохору.',
      q('pot') === 1 ? { x: 36, z: -34 } : at('pro'),
    );
  if (q('bell') && !r.bell)
    Q(
      'Новый колокол',
      q('bell') === 1 ? 'Принеси литейщику Кузьме в Заречье 30 монет.' : 'Кузьма ждёт, чьё имя выбить.',
      at('kuz'),
    );
  if (q('net') && !r.net)
    Q(
      'Две лодки',
      ['', 'Сети Ильи висят у берега в Рыбачьем.', 'Поговори с Ильёй на причале.', 'Передай Фоме слова Ильи.'][
        q('net')
      ] || '',
      q('net') === 1 ? { x: 6, z: 113 } : at(q('net') === 2 ? 'ily' : 'fom'),
    );
  if (q('let') && !r.let)
    Q(
      'Чужое письмо',
      q('let') === 1 ? 'Письмо для Марты в кармане. Решать тебе.' : 'Марта ничего не знает про Вадима.',
      at('mta'),
    );
  if (q('pie') && !r.pie && ((S.pies ?? 0) > 0 || P.carry === 'pies'))
    Q(
      'Праздничный стол',
      P.carry === 'pies' ? 'Отнеси пироги Лазарю.' : 'Пироги во дворе купца Никона.',
      P.carry === 'pies' ? at('laz') : { x: 156, z: -12 },
    );
  if (S.q.rob && !r.rob && S.day > (S.robDay || 0)) Q('Человек в лесу', 'У лесной тропы кто-то стонет.', at('gav'));
  if (q('water') && !S.d.g_water)
    Q(
      'Вода для Тёклы',
      P.carry === 'water' ? 'Отнеси ведро бабе Тёкле.' : 'Набери воды в колодце на площади.',
      P.carry === 'water' ? at('tek') : { x: 0, z: 0 },
    );
  if (q('sheep') && S.lost && S.lost.some((l) => !l.g))
    Q(
      'Потерянная овца',
      following('sheep') ? 'Отведи овцу в загон у дороги к мельнице.' : 'Ищи белое пятно на лугах и у реки.',
      following('sheep') ? { x: 69, z: 8 } : gift('ant') ? S.lost.find((l) => !l.g) : null,
    );
  if (q('wood') && !r.wood) Q('Вязанка дров', 'Отнеси дрова вдове Дарье в Ельниках.', at('dar'));
  if (q('stn') && !r.stn) Q('Расколотый крест', 'Поговори с каменотёсом Витом в Каменке.', at('vit'));
  if (q('wil') && !r.wil) Q('Час у постели', 'Посиди со старым Ежи в Вербах.', at('ezh'));
  const bad = Object.entries(r)
    .filter((e) => e[1] === 'bad')
    .map((e) => e[0]);
  bad.forEach((k) =>
    Q(
      'Можно исправить',
      {
        med: 'Анна осталась без серёг.',
        bell: 'На колоколе только твоё имя.',
        net: 'Илья вяжет порезанные сети.',
        pot: S.flag.blame ? 'Егорку наказали за чужое.' : 'Прохор сердится за горшок.',
        pie: 'Лазарь остался голодным. Принеси ему хлеба дважды.',
        mill: 'Мельник остался без муки.',
        let: 'Марта плачет из-за письма.',
        rob: 'Гаврила всё ещё в лесу.',
        wood: 'Дарья думает, что Игнат о ней забыл.',
        stn: 'Янек солгал мастеру Виту и боится его.',
        hon: 'Мартин продал разбавленный мёд под твоё слово.',
        wil: 'Старый Ежи остался один.',
        hil: 'Погорельцы ночуют в стогу.',
      }[k]!,
      at(
        {
          med: 'ann',
          bell: 'kuz',
          net: 'ily',
          pot: S.flag.blame ? 'ego' : 'pro',
          pie: 'laz',
          mill: 'zah',
          let: 'mta',
          rob: 'gav',
          wood: 'dar',
          stn: 'vit',
          hon: 'mrt',
          wil: 'ezh',
          hil: 'naz',
        }[k]!,
      ),
    ),
  );
  if (!L.length) {
    if (!S.flag.beads) Q('Первое утро', 'Поздоровайся с бабой Тёклой у дома с красной крышей.', at('tek'));
    else if (!r.med) Q('Кому нужна помощь', 'Анна в Липовке чем-то встревожена.', at('ann'));
    else if (!r.mill) Q('Работа есть', 'Мельник Захар ищет помощника.', at('zah'));
    else if (!r.net) Q('За озером неспокойно', 'Загляни к рыбакам в Рыбачье.', at('fom'));
    else if (!q('bell')) Q('Треснувший колокол', 'Отец Пётр в храме расскажет, в чём дело.', at('pet'));
    else if (!q('pie')) Q('Праздник в Заречье', 'Купец Никон накрыл стол.', at('nik'));
    else if (!r.pot && S.day > 1) Q('Крик на площади', 'Гончар Прохор чем-то недоволен.', at('pro'));
    else if (!r.let && S.day > 1) Q('Разговор в Заречье', 'Сын купца Вадим кого-то ищет.', at('vad'));
    else if (!r.rob) Q('Лесная тропа', 'Говорят, на развилке в лесу неспокойно.', { x: -104, z: 36 });
    else if (!(r.wood && r.stn && r.hon && r.wil && r.hil))
      Q(
        'Дальние деревни',
        'На тропах к образам святых стоят Ельники, Каменка, Медовка, Вербы и Холмовка. Загляни к людям.',
        at(!r.hil ? 'zos' : !r.wil ? 'rut' : !r.wood ? 'ign' : !r.stn ? 'jan' : 'mrt'),
      );
    else if (S.stones.length) Q('Тяжёлый мешок', 'Камни снимает только исповедь. Храм на холме.', at('pet'));
    else Q('Узкий путь', 'Тропа за храмом ведёт на гору, к узким вратам.', { x: 0, z: -194 });
  }
  // дела без срока: дом и часовня
  if (S.flag.beads) {
    const empty = S.beds.some((b, i) => !b && bedOpen(i));
    const ripe = S.beds.some((b) => b && b.n >= NIGHTS[b.k]);
    const dry = S.beds.some((b) => b && b.wet <= 0 && b.n < NIGHTS[b.k]);
    Q(
      'Дом и сад',
      ripe
        ? 'На грядках созрел урожай.'
        : dry
          ? 'Грядкам нужна вода из колодца.'
          : empty
            ? 'За дедушкиным домом пустые грядки. Посади что-нибудь.'
            : !S.house.table
              ? 'Загляни к табличке у дома: двор можно обустроить.'
              : 'Накрой стол и позови кого-нибудь.',
      { x: SIGN[0], z: SIGN[1] },
    );
    if (!Object.keys(S.tales).length)
      Q('Книга у входа в храм', 'В истории из этой книги можно войти самому.', { x: BOOK[0], z: BOOK[1] });
    const now = stage();
    if (now)
      Q(
        'Часовня на лугу',
        S.seen.chapel
          ? 'Сейчас строим: ' + now.name.toLowerCase() + '.'
          : 'По дороге к рыбакам стоят развалины. Сходи посмотри.',
        { x: CHAPEL[0] - 6, z: CHAPEL[1] },
      );
    else Q(S.ch.name, 'Построена вместе.', null, true);
  }
  const nm: Record<string, string> = {
    med: 'Отвар для Тимки',
    bell: 'Новый колокол',
    net: 'Две лодки',
    pot: 'Кто побил горшки',
    pie: 'Праздничный стол',
    mill: 'Мука и дождь',
    let: 'Чужое письмо',
    rob: 'Человек в лесу',
    wood: 'Вязанка дров',
    stn: 'Расколотый крест',
    hon: 'Честный мёд',
    wil: 'Час у постели',
    hil: 'Погорельцы',
  };
  for (const k in r) if (r[k] !== 'bad') Q(nm[k], r[k] === 'good' ? 'Закончилось хорошо.' : 'Исправлено.', null, true);
  return L;
}
/** Главное дело сейчас. */
export const quest = () => questList()[0];
