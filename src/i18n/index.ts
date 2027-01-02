/**
 * Языки игры. Тексты в коде русские, а переводы лежат в соседних файлах строка к строке с ru.txt
 * (его собирает `npm run i18n`). Перевод происходит в последний миг, когда текст выходит на экран:
 * в разметке этим занят jsx-runtime.ts, на холстах карты и вывески функция tr.
 */
import { create } from 'zustand';

/** По алфавиту, как просил Станислав: сначала латиница, потом кириллица, в конце китайский и корейский. */
export const LANGS = [
  ['en', 'English'],
  ['es', 'Español'],
  ['fr', 'Français'],
  ['hr', 'Hrvatski'],
  ['it', 'Italiano'],
  ['ltg', 'Latgalīšu'],
  ['lv', 'Latviešu'],
  ['pl', 'Polski'],
  ['vi', 'Tiếng Việt'],
  ['be', 'Беларуская'],
  ['ru', 'Русский'],
  ['sr', 'Српски'],
  ['uk', 'Українська'],
  ['zh', '中文'],
  ['ko', '한국어'],
] as const;
export type Lang = (typeof LANGS)[number][0];

export const useLang = create<{ lang: Lang }>(() => ({ lang: 'ru' }));
export const lang = () => useLang.getState().lang;
/** Шрифт надписей, которые рисуются на холсте. В Philosopher съехали знаки над буквами ā, ī, ć, ś. */
export const headFont = () => (/^(lv|ltg|pl|hr)$/.test(lang()) ? 'Alegreya' : 'Philosopher');

const KEY = 'uzkiy-put-lang';
const load = import.meta.glob<string>('./*.txt', { query: '?raw', import: 'default' });
const RU = /[А-Яа-яЁё]/;
const SENTENCE = /(?<=[.!?…»]) (?=[А-ЯЁ«\d+−-])/;
interface Pattern {
  re: RegExp;
  wide: RegExp;
  to: string;
  size: number;
}

/** Точные строки, строки с подстановками и память о том, что уже перевели. */
let words: Map<string, string> | null = null;
let patterns: Pattern[] = [];
const memo = new Map<string, string>();
/** Готовые переводы: украинскую или сербскую строку нельзя принять за русскую. */
const done = new Set<string>();
/** Чего не хватило в словаре, видно в консоли: game.missed */
export const missed = new Set<string>();

const gender = (t: string, i: number) =>
  t.replace(/\{([^/{}]*)\/([^/{}]*)\}/g, (_, m: string, f: string) => (i ? f : m));
const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const whole = (k: string, hole: string) =>
  new RegExp(
    '^' +
      k
        .split(/\{\d\}/)
        .map(escape)
        .join(hole) +
      '$',
  );
/** Все подстановки знакомы: это числа или тексты из словаря. */
const known = (m: string[]) => m.slice(1).every((h) => !RU.test(h) || words!.has(h));

function build(ru: string, to: string) {
  const a = ru.split('\n'),
    b = to.split('\n');
  words = new Map();
  patterns = [];
  a.forEach((key, i) => {
    const text = b[i];
    if (!key || !text) return;
    for (const f of key.includes('/') ? [0, 1] : [0]) {
      const k = gender(key, f),
        v = gender(text, f);
      if (!/\{\d\}/.test(k)) {
        words!.set(k, v);
        const low = k.toLowerCase();
        if (low !== k && !words!.has(low)) words!.set(low, v[0].toLowerCase() + v.slice(1));
      } else
        patterns.push({
          re: whole(k, '([^]*?)'),
          wide: whole(k, '([^]*)'),
          to: v,
          size: k.replace(/\{\d\}/g, '').length,
        });
    }
  });
  patterns.sort((x, y) => y.size - x.size);
}

/** Строка целиком или по образцу. strict: в подстановку не должен попасть кусок соседней фразы. */
function find(t: string, strict: boolean): string | null {
  const exact = words!.get(t);
  if (exact !== undefined) return exact;
  for (const p of patterns) {
    let m = p.re.exec(t);
    // «Радуйся, Мария, 4 из 10»: запятая есть и внутри подстановки, тогда граница дальше
    if (m && !known(m)) {
      const far = p.wide.exec(t);
      if (far && known(far)) m = far;
    }
    if (!m || (p.size < 8 && m.slice(1).some((h) => h.length > 24 && !words!.has(h)))) continue;
    if (strict && m.slice(1).some((h) => SENTENCE.test(h) && !words!.has(h))) continue;
    return p.to.replace(/\{(\d)\}/g, (_, i: string) => tr(m[+i + 1]));
  }
  return null;
}
/** Как разнимать составной текст, если целиком его нет: до, разделитель, после. */
const CUTS = [
  /^()(· )([^]+)$/,
  /^(.+?)(\. |: |; | \+ )([^]+)$/,
  /^([^]+?)([»…]+[.,!?]?)()$/,
  /^()(«)([^]+)$/,
  /^([^]+?)([.!?,:]+)()$/,
  /^(.+?)(, | и )([^]+)$/,
  /^([+−-]?\d+)( )(.+)$/,
  /^(.+)( )([+−-]?\d+)$/,
];
/** Знаки препинания там, где они пишутся иначе: китайские и французские с пробелом перед знаком. */
const MARKS: Partial<Record<Lang, Record<string, string>>> = {
  zh: { '. ': '。', ': ': '：', '; ': '；', ', ': '，', '.': '。', ':': '：', ',': '，', '!': '！', '?': '？' },
  fr: { ': ': '\u00a0: ', '; ': '\u00a0; ', ':': '\u00a0:', '!': '\u00a0!', '?': '\u00a0?' },
};
const mark = (s: string) => MARKS[lang()]?.[s] ?? s;
/** Союз между частями: в корейском он прирастает к слову слева, в китайском пробелов нет. */
const and = () => (/zh|ko/.test(lang()) ? '' : ' ') + tr('и') + (lang() === 'zh' ? '' : ' ');
/** Составной текст: предложения, перечисления, «+2 рыбы». */
function line(t: string): string {
  const pair = /^([^:]+): (.+)$/.exec(t);
  if (pair && !words!.has(t) && words!.has(pair[1]) && words!.has(pair[2]))
    return words!.get(pair[1]) + mark(': ') + words!.get(pair[2]);
  const whole = find(t, true);
  if (whole !== null) return whole;
  const bare = t.endsWith('.') ? find(t.slice(0, -1), true) : null;
  if (bare !== null) return bare + mark('.');
  const gap = lang() === 'zh' ? '' : ' ',
    L = t.split(SENTENCE),
    parts: string[] = [];
  // самые длинные куски из целых предложений
  let clean = L.length > 1;
  for (let i = 0; L.length > 1 && i < L.length;) {
    let j = L.length,
      hit: string | null = null;
    for (; j > i; j--) if ((hit = find(L.slice(i, j).join(' '), true)) !== null) break;
    if (hit === null) {
      clean = false;
      j = i + 1;
    }
    if (hit !== null) done.add(hit);
    parts.push(hit ?? L[i]);
    i = j;
  }
  if (clean) return parts.join(gap);
  const loose = find(t, false);
  if (loose !== null) return loose;
  const quote = /^«([^«»]+)»([.,!?]*)$/.exec(t);
  if (quote) return '«' + tr(quote[1]) + '»' + quote[2];
  if (parts.length) return parts.map((x) => tr(x)).join(gap);
  for (const re of CUTS) {
    const m = re.exec(t);
    if (m) return tr(m[1]) + (m[2] === ' и ' ? and() : mark(m[2])) + tr(m[3]);
  }
  missed.add(t);
  return t;
}
/** Перевести всё, что видно игроку. Русский текст возвращается как есть. */
export function tr(text: string): string {
  if (!words || !RU.test(text) || done.has(text)) return text;
  const old = memo.get(text);
  if (old !== undefined) return old;
  const out = text
    .split('\n')
    .map((row) => {
      const t = row.trim();
      if (!RU.test(t) || done.has(t)) return row;
      const at = row.indexOf(t);
      return row.slice(0, at) + line(t) + row.slice(at + t.length);
    })
    .join('\n');
  if (memo.size > 4000) memo.clear();
  memo.set(text, out);
  done.add(out);
  return out;
}

export async function setLang(to: Lang) {
  const [ru, text] = to === 'ru' ? ['', ''] : await Promise.all([load['./ru.txt'](), load[`./${to}.txt`]()]);
  words = null;
  memo.clear();
  done.clear();
  missed.clear();
  if (to !== 'ru') build(ru, text);
  document.documentElement.lang = to;
  useLang.setState({ lang: to });
  document.title = tr('Узкий путь');
  try {
    localStorage.setItem(KEY, to);
  } catch {
    // без хранилища язык просто не запомнится
  }
}
/** Первый запуск: язык браузера, если игра его знает. */
export function firstLang(): Lang {
  const known = (c?: string | null) => LANGS.find(([l]) => l === c)?.[0];
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // хранилище закрыто
  }
  for (const c of [saved, ...navigator.languages.map((l) => l.split('-')[0])]) {
    const l = known(c);
    if (l) return l;
  }
  return 'en';
}

const rules = new Map<Lang, Intl.PluralRules>();
/** Какую форму слова взять с числом: 0 «монета», 1 «монеты», 2 «монет». */
export function form(n: number) {
  const l = lang();
  let r = rules.get(l);
  if (!r) rules.set(l, (r = new Intl.PluralRules(l === 'ltg' ? 'lv' : l)));
  const c = r.select(n);
  return c === 'one' ? 0 : c === 'few' ? 1 : 2;
}
