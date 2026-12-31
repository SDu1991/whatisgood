/** Общие наборы: в них складываются все неподвижные постройки. */
import { GB } from '../core/shapes';

/** Стены и предметы. */
export const B = new GB();
/** Светящиеся окна и огни. */
export const W = new GB();
/** Верх храма: исчезает, когда герой внутри. */
export const UPP = new GB();
/** Витражи. */
export const GL = new GB();
export const FLW = [0xff8f9c, 0xffd766, 0xfff4fb, 0xb79cf0];
