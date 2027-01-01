/** Общие наборы: в них складываются все неподвижные постройки. */
import { GB } from '../core/shapes';

/** Стены и предметы. */
export const B = new GB();
/** Светящиеся окна и огни. */
export const W = new GB();
/** Стены и верх костёла по сторонам: прячем только ту, что оказалась за камерой. b: стены, g: стекло и огни. */
const part = () => ({ b: new GB(), g: new GB() });
export const HALL = { w: part(), e: part(), n: part(), s: part(), top: part() };
/** Витражи. */
export const GL = new GB();
export const FLW = [0xff8f9c, 0xffd766, 0xfff4fb, 0xb79cf0];
