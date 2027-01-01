import { useEffect, type RefObject } from 'react';
import { wakeAudio } from '../game/audio';
import { clamp } from '../game/core/math';
import { coarse } from '../game/core/render';
import { act, pause } from '../game/engine';
import { callDonkey, input, view } from '../game/hero';
import { setUi, ui } from '../game/store';
import { bigMap, choose, closePanel, journal, prayers } from '../game/talk';

type Hold = 'up' | 'down' | 'left' | 'right' | 'run';
const HOLD: Record<string, Hold> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};
const PRESS: Record<string, () => unknown> = {
  KeyE: act,
  Enter: act,
  Space: () => (input.jump = true),
  KeyM: () => ui().stage || bigMap(),
  KeyJ: () => ui().stage || journal(),
  KeyP: () => ui().stage || prayers(),
  KeyO: callDonkey,
  Escape: pause,
};
const release = () => Object.assign(input, { up: false, down: false, left: false, right: false, run: false });

/** Клавиатура, мышь и осмотр пальцем. */
export function useControls(host: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const now = ui();
      if (now.screen !== 'play' || now.ending || now.curtain !== null) return;
      wakeAudio();
      if (now.dialog) {
        const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
        if (n) choose(Number(n[1]) - 1);
        return;
      }
      if (now.panel) {
        if (['KeyM', 'KeyJ', 'KeyP'].includes(e.code)) closePanel();
        return;
      }
      const hold = HOLD[e.code];
      if (hold) input[hold] = true;
      const press = e.repeat ? undefined : PRESS[e.code];
      if (hold || PRESS[e.code]) e.preventDefault();
      press?.();
    };
    const up = (e: KeyboardEvent) => {
      const hold = HOLD[e.code];
      if (hold) input[hold] = false;
    };
    const touch = () => setUi({ touch: true });
    if (coarse) touch();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', release);
    addEventListener('touchstart', touch, { once: true, passive: true });
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', release);
      removeEventListener('touchstart', touch);
    };
  }, []);

  useEffect(() => {
    const el = host.current!;
    let drag: { id: number; x: number; y: number } | null = null;
    const start = (e: PointerEvent) => {
      wakeAudio();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const k = e.pointerType === 'touch' ? 0.006 : 0.0045;
      view.yaw -= (e.clientX - drag.x) * k;
      view.pitch = clamp(view.pitch + (e.clientY - drag.y) * k * 0.7, 0.06, 1.2);
      view.hold = 2.5;
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const end = () => (drag = null);
    const wheel = (e: WheelEvent) => (view.zoom = clamp(view.zoom + e.deltaY * 0.006, 3.5, 13));
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', wheel, { passive: true });
    return () => {
      el.removeEventListener('pointerdown', start);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.removeEventListener('wheel', wheel);
    };
  }, [host]);
}
