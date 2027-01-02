/** Время суток: солнце, небо, туман. Погода и состояние души тоже меняют свет. */
import * as T from 'three';
import { clamp, lerp, PI, ss } from './core/math';
import { matL, uEm, uMist, uRim, uSun, uSunC } from './core/paint';
import { pace } from './core/pace';
import { uHero } from './core/foliage';
import { fog, glow, hemi, sc, sun } from './core/render';
import { P, RT, S, soul } from './state';
import { FAIR, inNave } from './world/layout';
import { uDusk, winM } from './core/solid';
import { skyU } from './world/sky';

const tmp = new T.Color();
const MOON = new T.Vector3(-0.4, 0.7, 0.5).normalize();
const toSun = new T.Vector3();
const side = new T.Vector3();
const up = new T.Vector3();
const at = new T.Vector3();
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
  mix(skyU.a.value, 0x0b1230, 0x2f6fc0, day);
  tint(skyU.a.value, 0x5d6aa8, gold * 0.5);
  tint(skyU.a.value, 0x77808e, grey);
  mix(skyU.b.value, 0x26304f, 0xc4d8e6, day);
  tint(skyU.b.value, 0xf2b27c, gold * 0.75);
  tint(skyU.b.value, 0xa3a7ae, grey);
  skyU.n.value = (1 - day) * (1 - wet);
  skyU.cov.value = lerp(0.47, 0.86, Math.max(wet, sad * 0.8));
  skyU.dark.value = grey;
  fog.color.copy(skyU.b.value).multiplyScalar(lerp(1, 0.86, day));
  // на слабом компьютере лес кончается ближе, и туман ближе
  const open = 0.55 + 0.45 * pace.reach;
  fog.near = lerp(90, 30, wet) * open;
  fog.far = lerp(330, 190, Math.max(wet, sad * 0.8)) * open;
  // дымка в низинах: на рассвете гуще
  uMist.value = lerp(0.12, 0.5, Math.max(gold * 0.8, wet * 0.7, 1 - day));

  if (stage) {
    fog.near = lerp(50, 24, wet);
    fog.far = lerp(210, 120, wet);
  }
  mix(sun.color, 0x9db4ff, 0xfff1dc, day);
  tint(sun.color, 0xffa766, gold * 0.75);
  sun.intensity = lerp(0.75, 4.1, day) * (1 - wet * 0.75) * (1 - sad * 0.4);
  mix(hemi.color, 0x5f74b8, 0xa9c8ee, day);
  mix(hemi.groundColor, 0x2a3048, 0x8a7a52, day);
  hemi.intensity = lerp(0.62, 1.15, day) * (1 - sad * 0.2);
  sc.environmentIntensity = lerp(0.16, 0.4, day) * (1 - Math.max(sad, wet) * 0.2);
  uEm.value = lerp(0.05, 0.05, day);
  uRim.value = lerp(0.07, 0.06, day);
  // под сводом полумрак: светят окна и свечи
  const nave = !stage && RT.playing && inNave(P.x, P.z);
  if (nave) {
    hemi.intensity *= 0.62;
    hemi.groundColor.lerp(tmp.set(0xc9a070), 0.5);
    sc.environmentIntensity *= 0.6;
  }
  uSun.value.copy(from);
  uSunC.value.copy(sun.color).multiplyScalar(sun.intensity * 0.32);
  uHero.value.set(P.x, P.y + 1.3, P.z);

  // тени следуют за героем шагами в целый пиксель, чтобы края не дрожали
  const d = Math.max(from.y, 0.22);
  toSun.set(from.x, d, from.z).normalize();
  side.set(toSun.z, 0, -toSun.x).normalize();
  up.crossVectors(toSun, side);
  at.set(P.x + Math.sin(P.yaw) * 6, P.y, P.z + Math.cos(P.yaw) * 6);
  const texel = 88 / pace.shadow;
  const u = at.dot(side);
  const v = at.dot(up);
  at.addScaledVector(side, Math.round(u / texel) * texel - u).addScaledVector(up, Math.round(v / texel) * texel - v);
  sun.target.position.copy(at);
  sun.position.copy(at).addScaledVector(toSun, 120);
  winM.color.setScalar(lerp(2.2, 0.55, day));
  uDusk.value = 1 - day;
  matL.color.setScalar(lerp(1.5, 1.1, day));

  // вокруг светлого героя ночью видно дальше
  glow.position.set(P.x + Math.sin(P.yaw) * 0.7, P.y + 3, P.z + Math.cos(P.yaw) * 0.7);
  const own = stage ? 24 : s > 0 ? 8 + s * 0.55 : Math.max(0, 8 + s * 0.3);
  glow.intensity = (1 - day) * Math.max(S.up.lamp ? 26 : 0, own) + (P.freeT > 0 ? P.freeT * 8 : 0);
  // в церкви свет свечей, на празднике огни гирлянд
  const fest = stage ? 0 : ss(62, 40, Math.hypot(P.x - FAIR[0], P.z - FAIR[1])) * (1 - day);
  if (nave) {
    glow.position.y = P.y + 4.4;
    glow.intensity += 24;
  } else if (fest > 0) {
    glow.position.y += fest * 3.4;
    glow.intensity += fest * 55;
  }
}
