/**
 * Собирает все русские тексты игры в src/i18n/ru.txt, по одному на строку.
 * Переводы лежат рядом (lv.txt, pl.txt …) и совпадают с ru.txt номерами строк.
 * При повторном запуске строки переводов переезжают вместе с русскими, новые остаются пустыми.
 *
 *   {0} {1}   подставляется во время игры (имя, число, предмет)
 *   {он/она}  слово зависит от того, играют за мальчика или за девочку
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'vite';

const ROOT = new URL('../src/', import.meta.url).pathname,
  OUT = join(ROOT, 'i18n');
const RU = /[А-Яа-яЁё]/;
const HOLE = '\u0001';
/** Тексты только для подсказок в коде, на экран не попадают. */
const SKIP = /^(debug|i18n\/)/;

const files = (dir) =>
  readdirSync(join(ROOT, dir), { withFileTypes: true })
    .flatMap((f) => (f.isDirectory() ? files(dir + f.name + '/') : /\.tsx?$/.test(f.name) ? [dir + f.name] : []))
    .filter((f) => !SKIP.test(f));

const found = new Map();
/** Слово целиком: «сыт{/а}» превращается в «{сыт/сыта}». */
const whole = (t) => t.replace(/([а-яё]*)\{([^/{}]*)\/([^{}]*)\}([а-яё]*)/gi, '{$1$2$4/$1$3$4}');
const SENTENCE = /(?<=[.!?…»]) (?=[А-ЯЁ«{])/;
/** Строка игры: то, что между переносами. Составные тексты делятся ещё и на предложения. */
const add = (texts, where) => {
  let lines = new Set(texts.flatMap((t) => t.split('\n')).map((t) => t.trim()));
  if (lines.size > 2 && texts.length > 2) lines = new Set([...lines].flatMap((t) => t.split(SENTENCE)));
  for (const line of lines) {
    let n = 0;
    const key = whole(line.replaceAll(HOLE, () => `{${n++}}`));
    if (!RU.test(key) || /gl_|vec[234]|uniform /.test(key) || /^\/\//.test(key)) continue;
    if (!found.has(key)) found.set(key, where);
  }
};

/** Все варианты строки, которые может дать выражение. null: это не строка. */
const cross = (a, b) => a.flatMap((x) => b.map((y) => x + y));
const isStr = (n) => n?.type === 'Literal' && typeof n.value === 'string';
/** Сложение чисел отличаем от склейки строк. */
const wordy = (n) =>
  n.type === 'BinaryExpression'
    ? n.operator === '+' && (wordy(n.left) || wordy(n.right))
    : n.type === 'TemplateLiteral' ||
        n.type === 'ConditionalExpression' ||
        n.type === 'LogicalExpression' ||
        n.type === 'ParenthesizedExpression'
      ? kids(n).some(wordy) || n.type === 'TemplateLiteral'
      : n.type === 'CallExpression'
        ? n.callee.name === 'g' || (n.callee.type === 'MemberExpression' && wordy(n.callee.object))
        : isStr(n);
function variants(n, rest) {
  const hole = () => (rest.push(n), [HOLE]);
  switch (n?.type) {
    case 'Literal':
      return n.value === null || typeof n.value === 'boolean' ? [''] : [String(n.value)];
    case 'TemplateLiteral':
      return n.quasis.reduce(
        (all, q, i) =>
          cross(cross(all, [q.value.cooked]), i < n.expressions.length ? variants(n.expressions[i], rest) : ['']),
        [''],
      );
    case 'BinaryExpression':
      return n.operator === '+' && wordy(n) ? cross(variants(n.left, rest), variants(n.right, rest)) : hole();
    case 'ConditionalExpression':
      rest.push(n.test);
      return [...variants(n.consequent, rest), ...variants(n.alternate, rest)];
    case 'LogicalExpression':
      if (n.operator === '&&') return (rest.push(n.left), [...variants(n.right, rest), '']);
      return [...variants(n.left, rest), ...variants(n.right, rest)];
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSNonNullExpression':
      return variants(n.expression, rest);
    case 'CallExpression': {
      const f = n.callee;
      if (f.type === 'Identifier' && f.name === 'g')
        return cross(variants(n.arguments[0], rest), ['/']).flatMap((a) =>
          variants(n.arguments[1], rest).map((b) => `{${a}${b}}`),
        );
      if (f.type === 'MemberExpression' && f.property.name === 'replace' && isStr(n.arguments[0]))
        return variants(f.object, rest).flatMap((t) =>
          variants(n.arguments[1], rest).map((b) => t.replace(n.arguments[0].value, b)),
        );
      return hole();
    }
    default:
      return hole();
  }
}
const TEXTY = new Set([
  'Literal',
  'TemplateLiteral',
  'BinaryExpression',
  'ConditionalExpression',
  'LogicalExpression',
  'CallExpression',
]);
const kids = (n) =>
  Object.entries(n).flatMap(([k, v]) =>
    k === 'type' || !v || typeof v !== 'object'
      ? []
      : (Array.isArray(v) ? v : [v]).filter((x) => x && typeof x.type === 'string'),
  );
const hasJsx = (n) => n.type?.startsWith('JSX') || kids(n).some(hasJsx);
/** Пробелы в разметке по правилам React. */
const jsxText = (s) => {
  const L = s.split('\n').map((l, i, a) =>
    l
      .replace(/\t/g, ' ')
      .replace(i ? /^ +/ : /$^/, '')
      .replace(i < a.length - 1 ? / +$/ : /$^/, ''),
  );
  return L.filter(Boolean).join(' ');
};
const ENT = { '&nbsp;': '\u00a0', '&laquo;': '«', '&raquo;': '»' };

function walk(n, where) {
  if (!n || typeof n !== 'object') return;
  if (n.type === 'ImportDeclaration') return;
  if (n.type === 'JSXElement' || n.type === 'JSXFragment') {
    let run = [''];
    const rest = [],
      flush = () => {
        add(run, where);
        run = [''];
      };
    for (const c of n.children) {
      if (c.type === 'JSXText') run = cross(run, [jsxText(c.raw ?? c.value).replace(/&\w+;/g, (e) => ENT[e] ?? e)]);
      else if (
        c.type === 'JSXExpressionContainer' &&
        c.expression.type !== 'JSXEmptyExpression' &&
        !hasJsx(c.expression)
      )
        run = cross(run, variants(c.expression, rest));
      else if (c.type === 'JSXExpressionContainer' && c.expression.type === 'JSXEmptyExpression') continue;
      else {
        flush();
        rest.push(c);
      }
    }
    flush();
    if (n.openingElement) rest.push(...n.openingElement.attributes);
    rest.forEach((c) => walk(c, where));
    return;
  }
  if (TEXTY.has(n.type)) {
    const rest = [],
      all = variants(n, rest);
    if (all.some((t) => RU.test(t))) {
      if (all.length > 40) console.warn('много вариантов:', where, all.length, all[0].slice(0, 60));
      // голая дыра вокруг русского текста ничего не даёт, её части разбираются отдельно
      add(all, where);
      rest.filter((r) => r !== n).forEach((r) => walk(r, where));
      return;
    }
  }
  kids(n).forEach((c) => walk(c, where));
}

// порядок: сперва данные и интерфейс, потом жители и истории
for (const f of files('')) {
  const ast = parseAst(readFileSync(join(ROOT, f), 'utf8'), { lang: f.endsWith('x') ? 'tsx' : 'ts' });
  walk(ast, f);
}

const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8').replace(/\n$/, '').split('\n') : []);
const keys = [...found.keys()],
  before = read(join(OUT, 'ru.txt'));
for (const f of readdirSync(OUT).filter((f) => /^[a-z]+\.txt$/.test(f) && f !== 'ru.txt')) {
  const was = new Map(read(join(OUT, f)).map((t, i) => [before[i], t]));
  const now = keys.map((k) => was.get(k) ?? '');
  writeFileSync(join(OUT, f), now.join('\n') + '\n');
  console.log(f, 'без перевода:', now.filter((t) => !t).length);
}
writeFileSync(join(OUT, 'ru.txt'), keys.join('\n') + '\n');
if (process.argv[2]) writeFileSync(process.argv[2], keys.map((k) => found.get(k) + '\t' + k).join('\n'));
console.log('строк:', keys.length, 'знаков:', keys.join('').length);
