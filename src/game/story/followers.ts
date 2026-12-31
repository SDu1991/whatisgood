/** Кто идёт за героем: потерянная овца или коза с горшком. */
import type { Model, Paws } from '../world/creatures';

export type FollowerKind = 'sheep' | 'goat';
export const followers: { kind: FollowerKind; model: Model<Paws> }[] = [];
export const following = (kind: FollowerKind) => followers.some((f) => f.kind === kind);
export const dropFollower = (kind: FollowerKind) => {
  for (let i = followers.length - 1; i >= 0; i--) if (followers[i].kind === kind) followers.splice(i, 1);
};
