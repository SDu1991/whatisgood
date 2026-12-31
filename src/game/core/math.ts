/** Математика и воспроизводимая случайность. */
export const PI = Math.PI;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Плавная ступенька от a до b. */
export const ss = (a: number, b: number, x: number) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
/** Генератор случайных чисел с зерном: мир каждый раз строится одинаково. */
export function mul(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Расстановка предметов в мире. */
export const R0 = mul(714);
/** Оттенки красок: отдельный поток, чтобы правка моделей не двигала деревья. */
export const RJ = mul(99);
export const rr = (a: number, b: number) => a + Math.random() * (b - a);
export const r0 = (a: number, b: number) => a + R0() * (b - a);
export const sg = [-1, 1] as const;
const h2 = (x: number, y: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export { h2 };
/** Гладкий шум от 0 до 1. */
export function ns(x: number, y: number) {
  const a = Math.floor(x);
  const b = Math.floor(y);
  let u = x - a;
  let v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(lerp(h2(a, b), h2(a + 1, b), u), lerp(h2(a, b + 1), h2(a + 1, b + 1), u), v);
}
