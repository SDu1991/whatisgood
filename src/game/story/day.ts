/** Смена дня: овцы, погода, вести утром и вечерний разбор совести. */
import { rested } from '../needs';
import { SFX } from '../audio';
import { mul, rr } from '../core/math';
import { ASK } from '../data';
import { P, RT, S, save } from '../state';
import { toast, type Option } from '../store';
import { closePanel, later, say } from '../talk';
import { DRY, WSET } from '../world/nature';
import { refreshAnimals, SPOTS } from './animals';
import { syncChapel } from '../world/chapel';
import { syncHome } from '../world/homestead';
import { syncRocks } from './chapel';
import { dropFollower } from './followers';
import { growGarden, guestNote, nightKnock } from './home';
import { planVisit, visitor } from './memory';
import { moveGav, who } from './people';
import { planStrangers } from './strangers';
import { setDry, setWheat } from './places';

export function newDay() {
  const random = mul(S.day * 77 + 5);
  const a = Math.floor(random() * 10);
  const b = (a + 3 + Math.floor(random() * 4)) % 10;
  S.lost = [a, b].slice(0, random() > 0.55 ? 2 : 1).map((i) => ({ x: SPOTS[i][0], z: SPOTS[i][1], g: 0 }));
  S.q.sheep = 0;
  S.q.water = 0;
  if (P.carry !== 'pies') P.carry = null;
  dropFollower('sheep');
  growGarden();
  S.guests = [];
  S.ch.crew = [];
  planVisit();
  planStrangers();
  RT.rain = random() < 0.18 ? 2 : 0;
  RT.ravenIn = rr(50, 90);
  refresh();
}
/** Привести мир в соответствие с сохранением. */
export function refresh() {
  WSET.forEach((_, i) => setWheat(i));
  DRY.forEach((_, i) => setDry(i));
  refreshAnimals();
  syncHome();
  syncChapel();
  syncRocks();
  if (S.r.rob === 'good' || S.r.rob === 'fixed') moveGav();
}

const BAD_NEWS: Record<string, string> = {
  net: 'Из Рыбачьего пришли вести: Илья нашёл сети порезанными. Дети сегодня без ухи.',
  mill: 'Лавка в Заречье закрыта: мука отсырела. У ворот стоят женщины с пустыми корзинами.',
  let: 'Утром кто-то видел Марту. Она несла к реке белое платье.',
  pot: 'На площади тихо. Егоркин свист сегодня не слышен.',
  pie: 'Говорят, Лазарь ночевал под мостом. Пахло пирогами, а досталось ветру.',
  med: 'Анна шла мимо с шитьём. Работает с рассвета, без серёг, и всё равно здоровается первой.',
};
const GOOD_NEWS: Record<string, string> = {
  net: 'С озера слышна песня на два голоса, один фальшивит.',
  mill: 'Утро пахнет свежим хлебом. В обеих деревнях.',
  let: 'Кто-то привязал к колодцу белую ленту. Свадьба скоро.',
  med: 'Под окном хохот: Тимка гоняет мяч.',
  bell: 'Утренний колокол. Чистый, далеко слышно.',
  pie: 'Из Заречья приехал воз: Никон прислал пирогов на все дома.',
};
/** Утром видно, к чему привели вчерашние поступки. */
function morning() {
  const guest = visitor();
  if (guest) later(() => toast(who(guest).name + ' ждёт тебя у калитки', 'good'), 1500);
  const note = guestNote();
  if (note) {
    later(() => say('Утро, день ' + S.day, note, [['Встать']]), 700);
    return;
  }
  for (const k in S.r) {
    const bad = S.r[k] === 'bad';
    const text = (bad ? BAD_NEWS : GOOD_NEWS)[k];
    const seen = 'm' + k + bad;
    if (!text || S.seen[seen]) continue;
    S.seen[seen] = 1;
    later(() => say('Утро, день ' + S.day, text, [['Встать']]), 700);
    return;
  }
}

export function sleep() {
  if (!nightKnock(evening)) evening();
}
/** Вечерний разбор совести, потом новый день. */
function evening() {
  const today = S.log.filter((l) => l.d === S.day);
  const list = (kind: number) =>
    [...new Set(today.filter((l) => l.g === kind).map((l) => l.t))]
      .slice(0, 5)
      .map((t) => '· ' + t)
      .join('\n');
  const light = list(1);
  const heavy = list(0);
  const [question, answers] = ASK[(S.day * 5 + 2) % ASK.length];
  const next = () => {
    closePanel();
    if (S.t > 0.2) {
      S.day++;
      S.d = {};
      newDay();
    }
    S.t = 0.27;
    rested();
    SFX.bell(2);
    save();
    toast('День ' + S.day);
    morning();
  };
  say(
    'Вечер, день ' + S.day,
    (today.length
      ? 'День проходит перед глазами.\n' +
        (light ? '\nСветлое:\n' + light + '\n' : '') +
        (heavy ? '\nТяжёлое:\n' + heavy + '\n' : '')
      : 'Сегодня был тихий день: ни хорошего, ни плохого.\n') +
      '\nИ вопрос из тишины. ' +
      question,
    [
      ...answers.map<Option>((a) => [
        a,
        () => {
          S.th.push({ d: S.day, q: question, a });
          next();
        },
      ]),
      ['Не хочу об этом думать', next],
    ],
  );
}
