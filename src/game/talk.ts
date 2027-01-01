/** Разговоры и окна: открыть, выбрать, закрыть. */
import { tone } from './audio';
import { P, S } from './state';
import { hud, setUi, ui, type Option, type Panel } from './store';

let count = 0;
let shownAt = 0;
export type Options = (Option | false | 0 | '' | null | undefined)[];

export function say(who: string, text: string, options: Options = [['Идти дальше']]) {
  P.lock = true;
  shownAt = performance.now();
  setUi({ dialog: { id: ++count, who, text, options: options.filter((o): o is Option => !!o) }, prompt: null });
}
export function choose(i: number) {
  const d = ui().dialog;
  const o = d?.options[i];
  // защита от случайного двойного нажатия
  if (!d || !o || o[3] || performance.now() - shownAt < 180) return;
  tone(440, 0.05, 0.05, 'triangle');
  o[1]?.();
  if (ui().dialog?.id === d.id) shut();
}
export function shut() {
  setUi({ dialog: null });
  P.lock = !!ui().panel || !!ui().ending || ui().curtain !== null;
  hud();
}
/** Сделать позже, когда игрок освободится. */
export function later(f: () => void, ms = 900) {
  setTimeout(() => {
    if (P.lock || !S.on || ui().stage) later(f, 700);
    else f();
  }, ms);
}
export function openPanel(panel: Panel) {
  P.lock = true;
  setUi({ panel, prompt: null });
}
export function closePanel() {
  if (!ui().panel) return;
  setUi({ panel: null });
  if (!ui().dialog && !ui().ending && ui().curtain === null) P.lock = false;
  hud();
}
/** Книга притч и жизней святых. */
export const tales = () => openPanel({ kind: 'tales' });
export const journal = (tab = 0) => openPanel({ kind: 'journal', tab });
export const prayers = (tab = 0, prayer?: string) => openPanel({ kind: 'prayers', tab, prayer });
export const market = (title: string, rate = 1) => openPanel({ kind: 'market', title, rate });
export const bigMap = () => openPanel({ kind: 'map' });
