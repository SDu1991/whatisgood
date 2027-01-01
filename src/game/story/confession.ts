/** Исповедь: назвать каждый камень, утаить или не пожалеть. */
import { SFX } from '../audio';
import { clamp } from '../core/math';
import { VICE } from '../data';
import { sparkle } from '../effects';
import { g, P, S, save } from '../state';
import { hud, toast } from '../store';
import { say } from '../talk';

type Answer = 'admit' | 'hide' | 'proud';
const PRIEST = 'Отец Пётр';
const PENANCES = [
  { id: 'decade', t: 'Прочитать один десяток розария.' },
  { id: 'alms', t: 'Подать нищему Лазарю.' },
  { id: 'water', t: 'Принести бабе Тёкле воды из колодца.' },
  { id: 'candle', t: 'Поставить свечу за того, кому вышло плохо.' },
];

export function confess() {
  const all = S.stones.slice();
  if (!all.length) {
    say(PRIEST, 'Мешок твой пуст, и это видно по походке. Не ищи грехов, которых нет. Лучше поблагодари.', [
      ['Спасибо, отец'],
    ]);
    return;
  }
  const answers = new Map<number, Answer>();
  const which = (a: Answer) => all.filter((s) => answers.get(s.i) === a);

  const step = (i: number) => {
    if (i >= all.length) return finish();
    const s = all[i];
    const answer = (a: Answer) => () => {
      answers.set(s.i, a);
      step(i + 1);
    };
    say(
      `Исповедь: ${i + 1} из ${all.length}`,
      `${VICE[s.k]}. ${s.t}.\n\nЭто было на ${s.d}-й день.${s.hid ? ' В прошлый раз этот камень остался неназванным.' : ''}`,
      [
        ['Признаюсь, и мне жаль', answer('admit')],
        ['Утаить', answer('hide'), 'камень останется'],
        ['Мне не жаль', answer('proud'), 'камень останется'],
      ],
    );
  };

  const finish = () => {
    const admitted = which('admit');
    const hidden = which('hide');
    /** Утаённое на исповеди становится тяжелее. */
    const heavier = () =>
      hidden.forEach((s) => {
        s.hid = 1;
        s.w = Math.min(20, s.w + 2);
      });
    if (!admitted.length) {
      heavier();
      save();
      say(
        PRIEST,
        !hidden.length
          ? 'Спасибо, что не притворяешься. Без сожаления я не могу тебя отпустить, но честность уже начало. Приходи, когда станет жаль. Хоть ночью.'
          : 'Ты молчишь, а мешок скрипит. Я не стану выпытывать. Дверь открыта, и я тут каждый день.',
      );
      return;
    }
    const repair = admitted.some((s) => s.ref && S.r[s.ref] === 'bad');
    const penance = PENANCES[(S.conf + S.day) % PENANCES.length];
    const absolve = () => {
      S.stones = S.stones.filter((s) => answers.get(s.i) !== 'admit');
      heavier();
      S.conf++;
      S.ch.free += admitted.length;
      S.pen = { ...penance };
      S.grace = clamp(S.grace + 6, 0, 100);
      S.log.push({ d: S.day, g: 1, t: 'Исповедь' });
      SFX.free();
      SFX.bell(1);
      sparkle(60);
      P.freeT = 6;
      hud();
      save();
      say(PRIEST, 'Господь простил тебе грехи. Иди с миром.', [
        [
          'Благодарение Богу',
          () =>
            toast(
              S.ch.s === 0 && S.seen.chapel
                ? 'Камни сложены у храма. Из них можно строить часовню.'
                : S.stones.length
                  ? 'Стало легче. Что-то ещё лежит на дне.'
                  : 'Мешок пуст. Как легко идти!',
              'good',
            ),
        ],
      ]);
    };
    say(
      PRIEST,
      (admitted.length > 1 ? 'Много тяжёлого, а принести его сюда было ещё тяжелее.' : 'Это нелегко было сказать.') +
        ' Бог не устаёт прощать. ' +
        (hidden.length ? 'Кажется, ты чего-то не договариваешь. Это остаётся с тобой, пока сам не отдашь. ' : '') +
        `\n\nЕпитимья твоя: ${penance.t.toLowerCase()}` +
        (repair ? ' И ещё: прощение не отменяет разбитого. Сходи и поправь, что можно, там, где вышло плохо.' : ''),
      [['Господи, прости меня', absolve], ['Подожди, я не ' + g('готов', 'готова')]],
    );
  };

  say(
    PRIEST,
    'Садись. Здесь никто не торопит и никто, кроме Бога и меня, не услышит. Развяжем мешок и посмотрим на каждый камень.',
    [['Начать исповедь', () => step(0)], ['Прийти потом']],
  );
}
