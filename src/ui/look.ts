/**
 * Осмотр мышью и пальцем.
 * Мышь: кнопку держать не нужно. Браузер прячет курсор и отдаёт нам чистое движение; если он этого не разрешает
 * (например, игра встроена в чужую страницу), камера идёт за обычным курсором и крутится дальше у края окна.
 */
import { wakeAudio } from '../game/audio';
import { clamp } from '../game/core/math';
import { act, pause } from '../game/engine';
import { view } from '../game/hero';
import { useSettings } from '../game/settings';
import { setUi, ui, useUi } from '../game/store';

/** Насколько можно поднять взгляд, радиан. */
const SKYWARD = -1.1;
const turn = (dx: number, dy: number, k: number) => {
  view.yaw -= dx * k;
  view.pitch = clamp(view.pitch + dy * k * 0.7, SKYWARD, 1.2);
};
/** Герой гуляет, окон нет. */
const walking = () => {
  const s = ui();
  return s.screen === 'play' && !s.ending && s.curtain === null && !s.dialog && !s.panel;
};
const free = () => useSettings.getState().free && walking() && !ui().touch;
/** Доля окна у края, где камера поворачивается сама, и скорость поворота, радиан в секунду. */
const EDGE = 0.1;
const SPIN = 2.2;

export function look(el: HTMLElement) {
  const speed = (touch = false) => (touch ? 0.006 : 0.0045 * useSettings.getState().speed);
  const locked = () => document.pointerLockElement === el;

  /** Мы сами хотим держать курсор. Если он освободился против нашей воли, игрок нажал Escape. */
  let want = false;
  let again = 0;
  const grab = async (tries = 1) => {
    clearTimeout(again);
    if (!free() || locked() || !el.requestPointerLock) return;
    try {
      await el.requestPointerLock();
      want = locked();
      if (want && !free()) letGo();
    } catch {
      // сразу после Escape браузер ещё секунду не даёт спрятать курсор
      if (tries) again = window.setTimeout(() => void grab(tries - 1), 1500);
    }
  };
  const letGo = () => {
    clearTimeout(again);
    want = false;
    view.drift = 0;
    if (locked()) document.exitPointerLock();
  };
  const onLock = () => {
    view.drift = 0;
    setUi({ aim: locked() });
    if (locked()) want = true;
    else if (want) {
      want = false;
      if (walking()) pause();
    }
  };

  let drag: { id: number; x: number; y: number } | null = null;
  let seen: { x: number; y: number } | null = null;
  const start = (e: PointerEvent) => {
    wakeAudio();
    if (e.pointerType === 'mouse' && free()) {
      if (!locked()) void grab();
      else if (e.button === 0) act();
      return;
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (drag) {
      if (drag.id !== e.pointerId) return;
      turn(e.clientX - drag.x, e.clientY - drag.y, speed(e.pointerType === 'touch'));
      view.hold = 2.5;
      drag.x = e.clientX;
      drag.y = e.clientY;
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const was = seen;
    seen = { x: e.clientX, y: e.clientY };
    if (!free()) return;
    if (locked()) {
      // некоторые браузеры изредка присылают огромный скачок
      turn(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180), speed() * 0.6);
      seen = null;
    } else {
      if (was) turn(seen.x - was.x, seen.y - was.y, speed());
      const x = e.clientX / innerWidth;
      const side = x < EDGE ? x / EDGE - 1 : x > 1 - EDGE ? 1 - (1 - x) / EDGE : 0;
      // над кнопками у края камера стоит, чтобы по ним можно было попасть
      view.drift = e.target === el || el.contains(e.target as Node) ? side * SPIN : 0;
    }
    view.hold = 12;
  };
  const end = () => (drag = null);
  const out = () => {
    seen = null;
    view.drift = 0;
  };
  const wheel = (e: WheelEvent) => (view.zoom = clamp(view.zoom + e.deltaY * 0.006, 3.5, 13));

  let was = free();
  const sync = () => {
    const now = free();
    if (now === was) return;
    was = now;
    if (now) void grab();
    else letGo();
  };
  const offUi = useUi.subscribe(sync);
  const offSettings = useSettings.subscribe(sync);
  el.addEventListener('pointerdown', start);
  addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('wheel', wheel, { passive: true });
  document.addEventListener('pointerlockchange', onLock);
  document.documentElement.addEventListener('mouseleave', out);
  addEventListener('blur', out);
  return () => {
    letGo();
    offUi();
    offSettings();
    el.removeEventListener('pointerdown', start);
    removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    el.removeEventListener('wheel', wheel);
    document.removeEventListener('pointerlockchange', onLock);
    document.documentElement.removeEventListener('mouseleave', out);
    removeEventListener('blur', out);
  };
}
