/** Список всех мест, к которым можно подойти. Отдельно, чтобы его пополняли разные истории. */
export interface Place {
  x: number;
  z: number;
  /** Радиус, с которого доступно действие. */
  r: number;
  /** Надпись на кнопке, null: сейчас делать нечего. */
  label: () => string | null;
  act: () => unknown;
  /** Уступает другим местам рядом. */
  low?: boolean;
}
export const PLACES: Place[] = [];
export const it = (x: number, z: number, r: number, label: () => string | null, act: () => unknown, low = false) =>
  PLACES.push({ x, z, r, label, act, low });
/** Книга притч у входа в храм. */
export const BOOK = [3.9, -58.7];
