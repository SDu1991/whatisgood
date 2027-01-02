/** Настройки этого компьютера: графика и мышь. С сохранением игры не связаны и не стираются вместе с ним. */
import { create } from 'zustand';
import { clamp } from './core/math';
import { fix, LEVELS, pace, type Level } from './core/pace';

/** Графика, как её видит игрок. */
export interface Look {
  /** Чёткость, густота травы и дальность подробных моделей, в процентах. */
  sharp: number;
  grass: number;
  far: number;
  /** Сглаживание краёв: проб на точку. */
  edges: 0 | 2 | 4;
  /** Тени: 1 простые, 2 средние, 3 подробные. */
  shadows: 1 | 2 | 3;
  /** Полный свет и фактура. */
  light: boolean;
  ao: boolean;
  rays: boolean;
  bloom: boolean;
}
/** Готовые наборы и какому уровню они равны. */
export const PRESETS = { min: 7, low: 5, mid: 3, high: 0 } as const;
export type Mode = 'auto' | keyof typeof PRESETS | 'own';
interface Settings {
  mode: Mode;
  look: Look;
  /** Показывать кадры в секунду. */
  fps: boolean;
  /** Осмотр без зажатой кнопки и скорость мыши. */
  free: boolean;
  speed: number;
}

const KEY = 'uzkiy-put-settings';
const toLook = (l: Level): Look => ({
  sharp: Math.round(l.scale * 100),
  grass: Math.round(l.grass * 100),
  far: Math.round(l.far * 100),
  edges: l.msaa as Look['edges'],
  shadows: l.shadow > 2048 ? 3 : l.shadow > 1024 ? 2 : 1,
  light: !l.lite,
  ao: l.ao,
  rays: l.rays,
  bloom: l.bloom,
});
const toLevel = (k: Look): Level => ({
  scale: k.sharp / 100,
  grass: k.grass / 100,
  far: k.far / 100,
  msaa: k.edges,
  shadow: [1024, 2048, 4096][k.shadows - 1],
  live: k.shadows > 2 ? 1 : 2,
  lite: k.light ? 0 : 1,
  ao: k.ao,
  rays: k.rays,
  bloom: k.bloom,
  canvas: 1e9,
});

/** Память браузера могли стереть наполовину или поправить руками: берём только то, что похоже на правду. */
function read(): Settings {
  const s: Settings = { mode: 'auto', look: toLook(LEVELS[0]), fps: false, free: true, speed: 1 };
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    if (d.mode === 'auto' || d.mode === 'own' || (d.mode && Object.hasOwn(PRESETS, d.mode))) s.mode = d.mode;
    const k = (d.look ?? {}) as Partial<Look>;
    const num = (v: unknown, was: number, lo: number) => (Number.isFinite(v) ? clamp(Number(v), lo, 100) : was);
    s.look = {
      sharp: num(k.sharp, s.look.sharp, 40),
      grass: num(k.grass, s.look.grass, 0),
      far: num(k.far, s.look.far, 20),
      edges: k.edges === 0 || k.edges === 2 ? k.edges : 4,
      shadows: k.shadows === 1 || k.shadows === 2 ? k.shadows : 3,
      light: k.light !== false,
      ao: k.ao !== false,
      rays: k.rays !== false,
      bloom: k.bloom !== false,
    };
    s.fps = d.fps === true;
    s.free = d.free !== false;
    if (Number.isFinite(d.speed)) s.speed = clamp(Number(d.speed), 0.3, 2.5);
  } catch {
    // начнём с обычных настроек
  }
  return s;
}

export const useSettings = create<Settings>(read);
const apply = ({ mode, look }: Settings) =>
  fix(mode === 'auto' ? null : mode === 'own' ? toLevel(look) : LEVELS[PRESETS[mode]]);
apply(useSettings.getState());

export function change(next: Partial<Settings>) {
  const s = { ...useSettings.getState(), ...next };
  // сначала графика: размеры кадра считают уже по ней
  if (next.mode || next.look) apply(s);
  useSettings.setState(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // запомним до закрытия страницы
  }
}
/** Что на экране сейчас, какой бы набор ни был выбран. */
export const current = (): Look => (useSettings.getState().mode === 'own' ? useSettings.getState().look : toLook(pace));
/** Игрок тронул одну настройку: остальные остаются как на экране, набор становится своим. */
export const tune = (part: Partial<Look>) => change({ mode: 'own', look: { ...current(), ...part } });
