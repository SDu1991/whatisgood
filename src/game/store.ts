/** Мост между игрой и React: всё, что показывает интерфейс. */
import { create } from 'zustand';

/** Вариант ответа: надпись, действие, пояснение справа, недоступен. */
export type Option = [label: string, act?: (() => unknown) | undefined, hint?: string, disabled?: boolean];
export interface Dialog {
  id: number;
  who: string;
  text: string;
  options: Option[];
}
export type Tone = 'info' | 'good' | 'sin';
export interface Toast {
  id: number;
  text: string;
  tone: Tone;
}
export type Panel =
  | { kind: 'journal'; tab: number }
  | { kind: 'prayers'; tab: number; prayer?: string }
  | { kind: 'market'; title: string; rate: number }
  | { kind: 'map' }
  | { kind: 'home'; tab: number }
  | { kind: 'chapel' }
  | { kind: 'tales' };
export interface UiState {
  screen: 'menu' | 'play';
  /** Растёт при каждом изменении состояния игры: интерфейс перечитывает S. */
  tick: number;
  dialog: Dialog | null;
  panel: Panel | null;
  toasts: Toast[];
  /** Подсказка действия рядом с героем. */
  prompt: string | null;
  zone: string;
  ending: 'narrow' | 'wide' | null;
  /** Занавес между сценами: экран светлеет, на нём несколько слов. */
  curtain: string | null;
  /** Герой внутри истории. */
  stage: boolean;
  touch: boolean;
  /** Курсор спрятан: игра рисует свой указатель. */
  aim: boolean;
}
export const useUi = create<UiState>(() => ({
  screen: 'menu',
  tick: 0,
  dialog: null,
  panel: null,
  toasts: [],
  prompt: null,
  zone: '',
  ending: null,
  curtain: null,
  stage: false,
  touch: false,
  aim: false,
}));
export const ui = useUi.getState;
export const setUi = useUi.setState;

/** Сообщить интерфейсу, что состояние изменилось. */
export const hud = () => setUi((s) => ({ tick: s.tick + 1 }));

let toastId = 0;
export function toast(text: string, tone: Tone = 'info') {
  const id = ++toastId;
  setUi((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
  setTimeout(() => setUi((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600 + text.length * 32);
}
