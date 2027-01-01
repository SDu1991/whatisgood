/** Общие наборы: в них складываются все неподвижные постройки. */
import * as T from 'three';
import { C } from '../core/paint';
import { GB, KIND } from '../core/shapes';

/** Окна в старых описаниях нарисованы этой краской: это стекло. */
export const PANE = new Map<number, [number, T.Color]>([[0xffe2a0, [KIND.glass, C(0xffcf86)]]]);
/** Стены и предметы. */
export const B = new GB(true);
/** Светящиеся окна и огни. */
export const W = new GB(false, PANE);
/** Стены и верх костёла по сторонам: прячем только ту, что оказалась за камерой. b: стены, g: стекло и огни. */
const PALE: [number, [number, T.Color]][] = [
  [0xfffaf0, [KIND.clean, C(0xe6dcc8)]],
  ...[0xe8d9bc, 0xf0dcb0, 0xdccba9, 0xd8ccb8, 0xcfc2ac, 0xe9dcc0].map((c): [number, [number, T.Color]] => [
    c,
    [KIND.cut, C(0xc4b08c)],
  ]),
  [0xb5aca0, [KIND.stone, C(0xb5aa98)]],
  [0xcac1b4, [KIND.stone, C(0xb5aa98)]],
  [0xd9a93f, [KIND.iron, C(0xd0a040)]],
  [0x5f9183, [KIND.iron, C(0x5f9183)]],
];
/** Костёл: светлая штукатурка, песчаник, позолота, патина на шлемах. */
export const PAL = new Map(PALE.map(([c, v]) => [C(c).getHex(), v]));
const part = () => ({ b: new GB(true, PAL), g: new GB() });
export const HALL = { w: part(), e: part(), n: part(), s: part(), top: part() };
/** Витражи. */
export const GL = new GB();
export const FLW = [0xff8f9c, 0xffd766, 0xfff4fb, 0xb79cf0];
