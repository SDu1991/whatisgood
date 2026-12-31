import { S, type Save } from '../game/state';
import { useUi } from '../game/store';

/** Состояние игры для React: компонент перерисуется, когда игра сообщит об изменении. */
export function useSave(): Save {
  useUi((s) => s.tick);
  return S;
}
