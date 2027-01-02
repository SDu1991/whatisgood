import { eat } from '../game/needs';
import { useEffect, type RefObject } from 'react';
import { look } from './look';
import { wakeAudio } from '../game/audio';
import { coarse } from '../game/core/render';
import { act, pause } from '../game/engine';
import { callDonkey, input } from '../game/hero';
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
  KeyF: () => ui().stage || eat(),
  Escape: pause,
};
const release = () => Object.assign(input, { up: false, down: false, left: false, right: false, run: false });

/** Клавиатура; мышь и палец в look.ts. */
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

  useEffect(() => look(host.current!), [host]);
}
