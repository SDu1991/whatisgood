/** Время суток: солнце, небо, туман. Погода и состояние души тоже меняют свет. */
import * as T from 'three';
import { clamp, lerp, PI, ss } from './core/math';
import { matL, uEm, uRim } from './core/paint';
import { fog, glow, hemi, sc, sun } from './core/render';
import { P, RT, S, soul } from './state';
import { winM } from './world/buildings';
import { cloudM, skyU } from './world/sky';

const tmp = new T.Color();
const MOON = new T.Vector3(-0.4, 0.7, 0.5).normalize();
const mix = (out: T.Color, a: number, b: number, k: number) => out.set(a).lerp(tmp.set(b), k);
const tint = (out: T.Color, c: number, k: number) => out.lerp(tmp.set(c), k);

export function light() {
  const stage = RT.stage;
  const a = ((stage?.t ?? (RT.playing ? S.t : 0.335)) - 0.25) * 2 * PI;
  const height = Math.sin(a);
  const s = stage ? 0 : soul();
  const day = ss(-0.1, 0.25, height);
  const gold = ss(0.55, 0.05, Math.abs(height)) * day;
  const sad = clamp(-s / 90, 0, 1) * 0.7;
  const rain = stage ? stage.rain : RT.rain;
  const wet = rain === 2 ? 0.7 : rain ? 0.35 : 0;
  const grey = Math.max(sad, wet) * day;

  const dir = skyU.s.value.set(Math.cos(a) * 0.8, Math.max(height, -0.3), 0.45).normalize();
  const from = height > -0.05 ? dir : MOON;
  mix(skyU.a.value, 0x2a3a70, 0x74b6ee, day);
  tint(skyU.a.value, 0x9a90cc, gold * 0.45);
  tint(skyU.a.value, 0x98a0b4, grey);
  mix(skyU.b.value, 0x55659c, 0xf0f4ea, day);
  tint(skyU.b.value, 0xffd2a0, gold * 0.8);
  tint(skyU.b.value, 0xb9b8c4, grey);
  skyU.n.value = (1 - day) * (1 - wet);
  fog.color.copy(skyU.b.value);
  fog.near = lerp(60, 25, wet);
  fog.far = lerp(290, 150, Math.max(wet, sad * 0.8));

  if (stage) {
    fog.near = lerp(34, 22, wet);
    fog.far = lerp(135, 95, wet);
  }
  mix(sun.color, 0xb4c6ff, 0xfff2da, day);
  tint(sun.color, 0xffc890, gold * 0.6);
  sun.intensity = lerp(0.62, 1.9, day) * (1 - wet * 0.55) * (1 - sad * 0.35);
  mix(hemi.color, 0x8a9ade, 0xe6f0ff, day);
  hemi.intensity = lerp(0.42, 0.55, day) * (1 - sad * 0.2);
  sc.environmentIntensity = lerp(0.2, 0.46, day) * (1 - Math.max(sad, wet) * 0.25);
  uEm.value = lerp(0.1, 0.21, day);
  uRim.value = lerp(0.12, 0.2, day);
  cloudM.emissiveIntensity = lerp(0.1, 0.5, day);

  sun.target.position.set(P.x, P.y, P.z);
  sun.position.set(P.x + from.x * 110, P.y + Math.max(from.y, 0.22) * 110, P.z + from.z * 110);
  winM.color.setScalar(lerp(1.15, 0.85, day));
  matL.color.setScalar(lerp(0.85, 1, day));

  // вокруг светлого героя ночью видно дальше
  glow.position.set(P.x, P.y + 2.2, P.z);
  const own = stage ? 24 : s > 0 ? 8 + s * 0.55 : Math.max(0, 8 + s * 0.3);
  glow.intensity = (1 - day) * Math.max(S.up.lamp ? 26 : 0, own) + (P.freeT > 0 ? P.freeT * 8 : 0);
}
