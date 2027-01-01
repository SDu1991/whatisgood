/** Все истории, в которые можно войти. */
import type { Scene } from './director';
import { prodigal } from './tales/prodigal';
import { samaritan } from './tales/samaritan';
import { talents } from './tales/talents';

import { nik } from './lives/nik';
import { fra } from './lives/fra';
import { isi } from './lives/isi';
import { chr } from './lives/chr';
import { ant } from './lives/ant';
import { jos } from './lives/jos';
import { ter } from './lives/ter';
import { mar } from './lives/mar';
import { mic } from './lives/mic';
import { sta } from './lives/sta';
import { lou } from './lives/lou';
import { don } from './lives/don';
import { geo } from './lives/geo';
import { vin } from './lives/vin';
import { roc } from './lives/roc';

export const PARABLES: Scene[] = [prodigal, samaritan, talents];
export const LIVES: Record<string, Scene> = {
  nik,
  fra,
  isi,
  chr,
  ant,
  jos,
  ter,
  mar,
  mic,
  sta,
  lou,
  don,
  geo,
  vin,
  roc,
};
