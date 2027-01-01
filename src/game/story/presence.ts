/** Кто сегодня не у себя: гости за столом, друг у калитки, помощники на стройке. */
import { PI } from '../core/math';
import { S } from '../state';
import { GATE, TABLE } from '../world/homestead';
import { CHAPEL } from '../world/layout';

export interface Spot {
  x: number;
  z: number;
  ry: number;
  sit?: boolean;
}
const SEATS: Spot[] = [0, 1, 2, 3, 4, 5].map((i) => {
  const left = i % 2 === 0;
  return {
    x: TABLE[0] + (left ? -1.25 : 1.25),
    z: TABLE[1] + (Math.floor(i / 2) - 1) * 1.15,
    ry: left ? PI / 2 : -PI / 2,
    sit: true,
  };
});
const [X, Z] = CHAPEL;
const SITE: Spot[] = [
  [-4.9, -4.2],
  [-4.9, 4.2],
  [-2.6, 5],
  [-2.6, -5],
  [-7.4, -4.9],
  [-7.4, 4.9],
  [0.2, -5],
  [-9.8, 4.4],
].map(([x, z]) => ({ x: X + x, z: Z + z, ry: Math.atan2(-x, -z) }));

export function spotOf(id: string): Spot | null {
  const way = S.str.find((s) => s.id === id);
  if (way) return { ...way, ry: Math.atan2(-way.x, -way.z) };
  const seat = S.guests.indexOf(id);
  if (seat >= 0) return SEATS[seat] ?? null;
  if (S.visit === id) return { x: GATE[0], z: GATE[1], ry: PI };
  const crew = S.ch.crew.indexOf(id);
  return crew >= 0 ? (SITE[crew] ?? null) : null;
}
export const PLACES_AT_TABLE = SEATS.length;
export const PLACES_ON_SITE = SITE.length;
