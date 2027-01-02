import { lang, tr } from './index';

export type Props = Record<string, unknown>;
const SPOKEN = ['title', 'label', 'placeholder', 'aria-label', 'alt'];
const RU = /[А-Яа-яЁё]/;
const isText = (c: unknown) => typeof c === 'string' || typeof c === 'number';
const isNone = (c: unknown) => c === null || c === undefined || typeof c === 'boolean';

/** «День», 3, «. Помог» рядом в разметке: это одна фраза, и переводить её надо целиком. */
function phrases(list: unknown[]) {
  const out = [...list];
  for (let i = 0; i < out.length; i++) {
    if (!isText(out[i])) continue;
    let text = '',
      j = i;
    for (; j < out.length && (isText(out[j]) || isNone(out[j])); j++) if (isText(out[j])) text += String(out[j]);
    if (RU.test(text)) {
      out[i] = tr(text);
      for (let k = i + 1; k < j; k++) out[k] = null;
    }
    i = j;
  }
  return out;
}
export function localize(props: Props): Props {
  if (lang() === 'ru') return props;
  let out = props;
  const put = (k: string, v: unknown) => {
    if (out === props) out = { ...props };
    out[k] = v;
  };
  for (const k of SPOKEN) if (typeof props[k] === 'string' && RU.test(props[k])) put(k, tr(props[k]));
  const c = props.children;
  if (typeof c === 'string') {
    if (RU.test(c)) put('children', tr(c));
  } else if (Array.isArray(c) && c.some((x) => typeof x === 'string' && RU.test(x))) put('children', phrases(c));
  return out;
}
