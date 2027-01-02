/** Герой: облик, ходьба, мешок с камнями, ослик. */
import { pep } from './needs';
import * as T from 'three';
import { SFX, tone } from './audio';
import { clamp, lerp, PI } from './core/math';
import { sc } from './core/render';
import { V3 } from './core/shapes';
import { flowerPrint, ripple } from './effects';
import { burden, gift, P, S, RT, soul, towing, type Carry } from './state';
import { toast } from './store';
import { cart, cartTick, donkey } from './story/animals';
import { turn, villagers } from './story/villagers';
import {
  dress,
  freePerson,
  HIP,
  kneel,
  part,
  person,
  raise,
  ride,
  sit,
  swim,
  trotAnim,
  walkAnim,
  type Gear,
  type Look,
  type Model,
  type Rig,
} from './world/creatures';
import { FLW } from './world/kit';
import { beyond, deckAt, gy, hAt, inNave, LIM, push, STAGE_X, WY } from './world/layout';

/** Ввод: клавиши и экранный джойстик. */
export const input = { up: false, down: false, left: false, right: false, run: false, jump: false, joyX: 0, joyY: 0 };
/** Камера: поворот, наклон, расстояние и пауза автоповорота после ручного осмотра. */
export const view = { yaw: 2.4, pitch: 0.36, zoom: 7, hold: 0, drift: 0 };

interface Hero {
  model: Model<Rig>;
  sack: T.Mesh;
  stones: T.Mesh[];
  halo: T.Mesh;
  carry: Record<Carry, T.Mesh>;
}
let hero: Hero | null = null;
const haloM = new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, fog: false });

/** Кем герой стал внутри истории: одежда и вещи. */
export interface Costume extends Gear {
  look: Look;
}
let costume: Costume | null = null;
export function wear(c: Costume | null) {
  costume = c;
  buildHero();
}
export const heroModel = () => hero!.model;
export function buildHero() {
  if (hero) {
    sc.remove(hero.model);
    freePerson(hero.model);
  }
  const model = person(
    costume?.look ?? {
      c: S.sex === 'f' ? 0xe8697e : 0x5b8fe8,
      c2: S.sex === 'f' ? 0x8a74a8 : 0x9a7452,
      hair: S.sex === 'f' ? 0xb06a42 : 0x8a5a38,
      long: S.sex === 'f' ? 1 : 0,
      s: 0.98,
    },
  );
  if (costume) dress(model, costume);
  const cloth = 0xd9b57e;
  const sack = part((b) => {
    b.blob(0.34, 0, 0, 0, cloth, { s: V3(1, 1.08, 0.82), a: 0.06, sd: 4 });
    b.lathe(
      [
        [0.1, 0],
        [0.09, 0.06],
        [0.15, 0.16],
        [0.2, 0.2],
        [0.15, 0.17],
        [0, 0.1],
      ],
      0,
      0.3,
      0,
      cloth,
      { n: 24, fold: [7, 0.12], all: 1 },
    );
    b.torus(0.105, 0.025, 0, 0.35, 0, 0xb0764a, PI / 2);
    b.box(0.16, 0.16, 0.02, 0.1, -0.06, -0.275, 0xe8c896, -0.1, 0, 0.2, 0.02, 0.01);
  });
  const stones = Array.from({ length: 6 }, (_, i) => {
    const m = part(
      (b) => b.blob(0.13, 0, 0, 0, [0xa39cab, 0x948b9c, 0xb2a9b8][i % 3], { d: 3, sd: i * 5, a: 0.14 }),
      ((i % 3) - 1) * 0.17,
      0.42 + Math.floor(i / 3) * 0.14,
      -0.02,
    );
    sack.add(m);
    return m;
  });
  const halo = new T.Mesh(new T.TorusGeometry(0.34, 0.028, 12, 48).rotateX(PI / 2), haloM);
  halo.scale.setScalar(0.62);
  halo.position.y = 0.37;
  const carry = {
    water: part((b) => {
      b.lathe(
        [
          [0, 0],
          [0.15, 0],
          [0.2, 0.28],
          [0.18, 0.28],
          [0.17, 0.22],
          [0, 0.22],
        ],
        0,
        0.6,
        0.42,
        0xb98a5c,
        { n: 24, k: 1 },
      );
      b.torus(0.185, 0.014, 0, 0.8, 0.42, 0x9aa2b0, PI / 2);
      b.torus(0.162, 0.014, 0, 0.66, 0.42, 0x9aa2b0, PI / 2);
      b.cyl(0.17, 0.17, 0.02, 0, 0.85, 0.42, 0x9adcec);
      b.tube(
        [
          [-0.19, 0.87, 0.42],
          [-0.12, 1.05, 0.42],
          [0.12, 1.05, 0.42],
          [0.19, 0.87, 0.42],
        ],
        0.012,
        0.012,
        0x9aa2b0,
        { n: 6 },
      );
    }),
    sack: part((b) => {
      b.blob(0.36, 0, 0.85, 0.45, 0xfaf0da, { s: V3(1.2, 0.8, 0.8), a: 0.06, sd: 2 });
      b.ball(0.1, 0.44, 0.88, 0.45, 0xf0e2c4, V3(1, 0.8, 0.9), 3);
    }),
    flowers: part((b) => {
      b.lathe(
        [
          [0.03, 0],
          [0.05, 0.1],
          [0.16, 0.3],
          [0.2, 0.34],
        ],
        0,
        0.72,
        0.42,
        0xfff4e0,
        { n: 20, rx: 0.35 },
      );
      for (let i = 0; i < 11; i++)
        b.flower(
          Math.cos(i * 2.4) * 0.055 * Math.sqrt(i),
          1.06 + (i % 3) * 0.03,
          0.55 + Math.sin(i * 2.4) * 0.045 * Math.sqrt(i),
          FLW[i % 4],
          2.1,
        );
    }),
    pies: part((b) => {
      b.box(0.62, 0.06, 0.42, 0, 0.78, 0.45, 0xb98a5c, 0, 0, 0, 0.02, 0.02);
      for (let i = 0; i < 6; i++)
        b.ball(0.11, ((i % 3) - 1) * 0.19, 0.85, 0.36 + Math.floor(i / 3) * 0.18, 0xf0bd72, V3(1, 0.62, 1), 3);
    }),
  };
  // вещи подняты к ладоням
  for (const [k, y] of [
    ['water', 0.33],
    ['sack', 0.27],
    ['flowers', 0.3],
    ['pies', 0.4],
  ] as const)
    carry[k].position.set(0, y, -0.03);
  model.parts.body.add(sack);
  model.parts.head.add(halo);
  model.add(...Object.values(carry));
  sc.add(model);
  hero = { model, sack, stones, halo, carry };
}
export const hideHero = () => {
  if (hero) hero.model.visible = false;
};

export function callDonkey() {
  if (RT.stage) return toast('Ослик подождёт снаружи истории');
  if (!S.up.donkey) return toast('Ослик продаётся на рынке');
  if (inNave(P.x, P.z)) return toast('Огурец ждёт снаружи');
  if (P.carry && !S.up.cart) return toast('Руки заняты');
  if (P.swim) return toast('Огурец в воду не пойдёт');
  P.ride = !P.ride;
  if (!P.ride) {
    // встать рядом с осликом, а не внутри него
    const side = { x: P.x + Math.cos(P.yaw) * 1.3, z: P.z - Math.sin(P.yaw) * 1.3 };
    push(side, 0.38);
    if (walkable(side.x, side.z)) Object.assign(P, side);
  }
  tone(P.ride ? 300 : 240, 0.3, 0.08, 'sawtooth', 0, P.ride ? 190 : 300);
}

/** Плавать учит история святого Христофора. */
const canSwim = () => !!S.tales.chr && !P.ride && !P.carry && !RT.stage;
/** На этой глубине ноги ещё достают до дна. */
const DEEP = WY - 0.9;
/** Земля под ногами. Пловец видит дно, а не мост над головой. */
const under = (x: number, z: number) => {
  const g = gy(x, z);
  return !RT.stage && P.y < -1 && g - P.y > 1.15 ? hAt(x, z) : g;
};
const walkable = (x: number, z: number) => {
  const g = under(x, z);
  return (g > -1.45 || canSwim()) && g - P.y < 1.15 && !beyond(x, z);
};
let hint = 0;
/** Герой упёрся в глубокую воду: один раз подсказать почему. */
function shore(x: number, z: number) {
  if (RT.stage || under(x, z) > -1.45 || RT.time < hint) return;
  hint = RT.time + 25;
  toast(
    P.ride
      ? 'Огурец в воду не пойдёт'
      : !S.tales.chr
        ? 'Глубоко. Плавать учит история святого Христофора: его образ стоит у моста'
        : 'С ношей в руках не поплывёшь',
  );
}
let stride = 0;
export function moveHero(dt: number) {
  const run = input.run || Math.hypot(input.joyX, input.joyY) > 0.93;
  let mx = Number(input.right) - Number(input.left) + input.joyX;
  let mz = Number(input.up) - Number(input.down) - input.joyY;
  let l = P.lock ? 0 : Math.hypot(mx, mz);
  if (l > 1) {
    mx /= l;
    mz /= l;
    l = 1;
  }
  const stage = RT.stage;
  const b = stage ? 0 : burden();
  let speed =
    (run ? 7.6 : 4.8) *
    (S.up.boots ? 1.15 : 1) *
    (gift('chr') ? 1.125 : 1) *
    (P.fed > 0 ? 1.12 : 1) *
    (P.freeT > 0 ? 1.25 : 1) *
    pep() *
    (1 - Math.min(0.48, b / 130));
  if (P.ride) speed = Math.max(speed, (gift('geo') ? 16.5 : 13) * (1 - Math.min(0.35, b / (S.up.cart ? 400 : 200))));
  if (P.carry === 'sack' && !P.ride) speed *= 0.62;
  if (P.swim) speed *= 0.5;
  if (stage) speed = (run ? 7.6 : 4.8) * stage.slow;

  if (l > 0.05) {
    const fx = Math.sin(view.yaw);
    const fz = Math.cos(view.yaw);
    const vx = fx * mz - fz * mx;
    const vz = fz * mz + fx * mx;
    const s = speed * dt;
    const ox = P.x;
    const oz = P.z;
    P.yaw += turn(P.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 11);
    let nx = P.x + vx * s;
    let nz = P.z + vz * s;
    // вдоль берега или обрыва скользим
    if (!walkable(nx, nz)) {
      shore(nx, nz);
      if (walkable(nx, P.z)) nz = P.z;
      else if (walkable(P.x, nz)) nx = P.x;
      else {
        nx = ox;
        nz = oz;
      }
    }
    if (stage) {
      const [x0, z0, x1, z1] = stage.area;
      P.x = STAGE_X + clamp(nx - STAGE_X, x0, x1);
      P.z = clamp(nz, z0, z1);
    } else {
      P.x = clamp(nx, -LIM, LIM);
      P.z = clamp(nz, -LIM, LIM);
    }
    push(P, 0.38);
    for (const n of villagers) {
      if (!n.model.visible) continue;
      const dx = P.x - n.x;
      const dz = P.z - n.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.75 && d > 0.01) {
        P.x = n.x + (dx / d) * 0.75;
        P.z = n.z + (dz / d) * 0.75;
      }
    }
    if (!walkable(P.x, P.z)) {
      P.x = ox;
      P.z = oz;
    }
    P.ph += s * (P.ride ? 1.1 : 2.1);
    stride += s;
    if (stride > (P.ride ? 2.6 : 1.7)) {
      stride = 0;
      if (P.swim) {
        SFX.splash();
        ripple();
      } else SFX.step();
      if (!stage && !P.swim && soul() > 35 && !inNave(P.x, P.z) && deckAt(P.x, P.z) < 0) flowerPrint();
    }
    if (view.hold <= 0 && mz > -0.4) view.yaw += turn(view.yaw, P.yaw) * Math.min(1, dt * 1.1);
  }
  P.mv = lerp(P.mv, l > 0.05 ? 1 : 0, Math.min(1, dt * 10));

  const bed = under(P.x, P.z);
  const ground = canSwim() ? Math.max(bed, DEEP) : bed;
  const afloat = ground > bed && P.y < ground + 0.3 ? 1 : 0;
  if (afloat && !P.swim) {
    SFX.splash(2);
    ripple(3);
  }
  P.swim = afloat;
  if (input.jump && !P.swim && P.y <= ground + 0.05 && !P.lock)
    P.vy = P.ride ? 6.5 : 5.8 * (1 - Math.min(0.45, b / 110));
  input.jump = false;
  P.vy -= 16 * dt;
  P.y += P.vy * dt;
  if (P.y < ground) {
    P.y = P.y < ground - 0.4 ? ground : lerp(P.y, ground, 0.6);
    if (ground - P.y < 0.02) P.y = ground;
    P.vy = Math.max(0, P.vy);
  } else if (P.vy <= 0 && P.y - ground < 0.35) P.y = ground;
}

let crawl = 0;
export function poseHero(dt: number) {
  if (!hero) return;
  const { model, sack, stones, halo, carry } = hero;
  const u = model.parts;
  const stage = RT.stage;
  const b = stage ? 0 : burden();
  model.visible = true;
  model.position.set(P.x, P.y + (P.ride ? 0.47 : 0), P.z);
  model.rotation.set(0, P.yaw, 0);
  walkAnim(
    model,
    P.ph,
    P.mv * (P.ride ? 0 : 1),
    !!P.carry || (!!stage && model.children.some((m) => m.userData.hands)),
  );
  if (P.ride) {
    ride(model);
    donkey.position.set(P.x, P.y, P.z);
    donkey.rotation.y = P.yaw;
    trotAnim(donkey, P.ph, P.mv);
  }
  donkey.visible = !!S.up.donkey;
  cartTick();
  if (towing()) {
    // возница на скамейке
    sit(model, -0.35);
    model.position.set(0, 0.27, 0.62).applyEuler(cart.rotation).add(cart.position);
    model.rotation.copy(cart.rotation);
  }
  if (P.act > 0) {
    P.act -= dt;
    raise(model, 'R', -1.1 + Math.sin(P.act * 18) * 0.5, -0.9);
  }
  crawl = lerp(crawl, P.swim, Math.min(1, dt * 5));
  if (crawl > 0.02) {
    swim(model, P.ph * 0.55, P.mv, crawl, RT.time);
    // грудь у самой воды: лёжа ноги почти вровень с ней, стоя уходят вниз
    const tilt = model.rotation.x;
    const back = Math.sin(tilt) * 0.95 * crawl;
    model.position.x -= Math.sin(P.yaw) * back;
    model.position.z -= Math.cos(P.yaw) * back;
    model.position.y = lerp(
      P.y,
      WY + 0.02 + P.mv * 0.03 - 1.28 * Math.cos(tilt) + Math.sin(RT.time * 2.1) * 0.03,
      crawl,
    );
  }
  if (stage?.kneel) kneel(model);
  // чем тяжелее мешок, тем ниже наклон
  const lean = Math.min(0.4, b / 150);
  u.body.rotation.x += lean;
  u.head.rotation.x -= lean * 0.6;
  const k = 0.5 + Math.min(1, b / 70) * 0.75;
  sack.visible = !stage && crawl < 0.5 && S.stones.length > 0;
  sack.scale.setScalar(k);
  sack.position.set(0, 1.24 - HIP - k * 0.1, -0.12 - k * 0.24);
  stones.forEach((m, i) => (m.visible = i < S.stones.length));
  haloM.opacity = clamp((soul() - 30) / 55, 0, 0.95);
  halo.visible = !stage && haloM.opacity > 0.02;
  halo.rotation.z = Math.sin(RT.time) * 0.05;
  for (const c of ['water', 'sack', 'pies', 'flowers'] as const) carry[c].visible = P.carry === c;
}
