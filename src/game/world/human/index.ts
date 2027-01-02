/** Человек: скелет, две подробности сетки, одежда по описанию, походка и позы. */
import * as T from 'three';
import { clamp, lerp, mul, PI, sg, ss } from '../../core/math';
import { C, mat, type Col } from '../../core/paint';
import { coarse } from '../../core/render';
import { GB } from '../../core/shapes';
import { ELBOW, HIP, KNEE, makeArm, makeLeg, makeTorso, NECK, SHOULDER, WRIST, type Wear } from './clothes';
import { EYE, makeBeard, makeCap, makeHair, makeHat, makeHead, makeScarf, type Face, type Style } from './head';
import type { Worn } from './gear';
import { HEAD, K, Mesher } from './sheet';
import { humanM, statueM } from './skin';

export interface Look {
  /** Главный цвет одежды, второй цвет: штаны, пояс, отделка. */
  c?: number;
  c2?: number;
  skin?: number;
  /** null: волос не видно. */
  hair?: number | null;
  beard?: number;
  robe?: number;
  apron?: number;
  collar?: number;
  cross?: number;
  scarf?: number;
  hat?: number;
  cap?: number;
  /** Длинные волосы: женщина, если нет бороды. */
  long?: number;
  bald?: number;
  /** Рост, 1 взрослый. Меньше 0.8 ребёнок. */
  s?: number;
  /** Мужчина с длинными волосами. */
  man?: number;
  /** Только повязка на бёдрах. */
  bare?: number;
}
export interface Rig {
  body: T.Object3D;
  head: T.Object3D;
  aL: T.Object3D;
  aR: T.Object3D;
  /** Локти и колени. */
  fL: T.Object3D;
  fR: T.Object3D;
  lL: T.Object3D;
  lR: T.Object3D;
  kL: T.Object3D;
  kR: T.Object3D;
}
export type Person = T.Group & { parts: Rig };

const hs = { h: 0, s: 0, l: 0 };
/** Краска из трав и глины: тише и темнее, чем на палитре. */
const dye = (c: Col, l = 0.66) => {
  const q = C(c);
  q.getHSL(hs, T.SRGBColorSpace);
  // насыщенность бледных цветов обманчива: белёный лён остаётся белым
  const was = hs.s * (1 - Math.abs(2 * hs.l - 1)),
    L = clamp(hs.l * lerp(l, 0.84, ss(0.84, 0.95, hs.l)), 0.12, 0.84);
  const s = Math.min(0.5, (was * 0.62) / (1 - Math.abs(2 * L - 1)));
  return q.setHSL(hs.h, s, L, T.SRGBColorSpace);
};
const flesh = (c: Col) => {
  const q = C(c);
  const s = q.getHex(T.SRGBColorSpace);
  return q.setRGB(
    ((s >> 16) / 255) * 0.86,
    (((s >> 8) & 255) / 255) * 0.755,
    ((s & 255) / 255) * 0.7,
    T.SRGBColorSpace,
  );
};
const strands = (c: Col) => {
  const q = C(c);
  q.getHSL(hs, T.SRGBColorSpace);
  return q.setHSL(hs.h, hs.s * (hs.l > 0.7 ? 0.5 : 0.75), hs.l * (hs.l > 0.7 ? 0.9 : 0.72), T.SRGBColorSpace);
};
const EYES = [0x4a2f1c, 0x5d7f9a, 0x5a7048, 0x3a2416, 0x6f8fae, 0x7a5a34];
const num = (o: Look) => {
  let h = 7;
  for (const k of ['c', 'c2', 'skin', 'hair', 'beard', 's', 'hat', 'cap', 'scarf'] as const)
    h = Math.imul(h ^ (Number(o[k] ?? 77) * (k === 's' ? 999 : 1)), 16777619) >>> 0;
  return h;
};
/** Всё, что нужно знать, чтобы построить человека. */
function plan(o: Look) {
  const R = mul(num(o));
  const seed = R();
  const child = (o.s ?? 1) < 0.8;
  const woman = !o.beard && !o.man && !o.bald && !o.collar && (!!o.scarf || !!o.long);
  const hairC = o.hair ?? o.beard ?? 0x7a5236;
  C(hairC).getHSL(hs, T.SRGBColorSpace);
  const grey = hs.s < 0.3 && hs.l > 0.6;
  const age = child ? 0 : grey ? 0.95 : R() * 0.45;
  const face: Face = {
    skin: flesh(o.skin || 0xfbdcc2),
    hair: strands(hairC),
    eye: C(EYES[Math.floor(R() * 6)]),
    woman,
    child,
    age,
    stubble: woman || child ? 0 : o.beard ? 0.5 : R() * 0.9,
    seed,
  };
  const c = dye(o.c ?? 0x7fb0d0),
    c2 = dye(o.c2 ?? 0x9a7a60, 0.58);
  const vest = !woman && !child && !o.robe && !o.apron && R() < 0.5;
  const linen = C([0xcfc2a8, 0xbfae90, 0xd6cdb9][Math.floor(R() * 3)]);
  const wear: Wear = {
    top: c,
    sleeve: vest || (woman && R() < 0.55) ? linen : c.clone().multiplyScalar(0.96),
    low: woman ? (R() < 0.5 ? c : c.clone().lerp(c2, 0.75)) : c2,
    boot: C([0x4a3222, 0x5a3e28, 0x3a2a20][Math.floor(R() * 3)]),
    belt: o.robe ? dye(o.c2 ?? 0xd8c8a0, 0.85) : C([0x4f3524, 0x3a281c][Math.floor(R() * 2)]),
    skin: face.skin,
    trim: c2.clone().lerp(linen, 0.25),
    woman,
    child,
    cut: o.robe ? 1 : woman ? 2 : 0,
    hem: o.robe ? 0.075 : woman ? (child ? 0.34 : 0.11) : 0.66,
    vest,
    rolled: !o.robe && R() < 0.45,
    apron: o.apron ? C(0xd9d0bd) : undefined,
    collar: !!o.collar,
    build: child ? -0.3 : (o.apron && !woman ? 0.7 : 0) + (R() - 0.4) * 0.8,
    seed,
  };
  if (o.bare)
    Object.assign(wear, {
      top: face.skin,
      sleeve: face.skin,
      low: face.skin,
      boot: face.skin,
      trim: linen,
      bare: true,
      vest: false,
      rolled: false,
      build: -0.5,
      hem: 0.7,
    });
  const style: Style = o.bald
    ? 'bald'
    : !o.long
      ? 'short'
      : child
        ? 'braid'
        : !woman
          ? 'loose'
          : (['loose', 'braid', 'bun'] as const)[Math.floor(R() * 3)];
  return { face, wear, style, seed, woman, child };
}
function build(o: Look, q: number, worn: Worn[]) {
  const { face, wear, style, seed } = plan(o);
  const m = new Mesher(q);
  makeTorso(m, wear);
  for (const s of sg) {
    makeArm(m, s, wear);
    makeLeg(m, s, wear);
  }
  const from = m.p.length / 3;
  const brow = face.hair.clone().multiplyScalar(0.62);
  const shape = makeHead(m, face, brow);
  if (o.hair !== null && !o.scarf) makeHair(m, face.hair, style, seed);
  if (o.beard) makeBeard(m, shape, strands(o.beard), face.age > 0.6 ? 0.07 : 0.012 + seed * 0.03, seed);
  if (o.scarf) makeScarf(m, dye(o.scarf, 0.82), seed);
  if (o.hat) makeHat(m, dye(o.hat, 0.8), seed);
  if (o.cap) makeCap(m, dye(o.cap));
  for (const w of worn) if (w.at === 'head') w.make(m);
  // голова строилась от глаз: ставим на плечи
  for (let i = from; i < m.p.length / 3; i++) {
    m.p[i * 3 + 1] += EYE;
    m.p[i * 3 + 2] += 0.008;
  }
  if (o.cross) {
    const g = C(0xa8843c);
    for (const s of sg)
      m.tube(
        [
          [s * 0.055, 1.49, 0.045],
          [s * 0.05, 1.4, 0.13],
          [0, 1.27, 0.152],
        ],
        0.0022,
        0.0022,
        g,
        [0, 1],
        K.metal,
        5,
        14,
      );
    m.tube(
      [
        [0, 1.275, 0.155],
        [0, 1.18, 0.158],
      ],
      0.0062,
      0.0062,
      g,
      [0, 1],
      K.metal,
      6,
      3,
    );
    m.tube(
      [
        [-0.027, 1.245, 0.157],
        [0.027, 1.245, 0.157],
      ],
      0.0062,
      0.0062,
      g,
      [0, 1],
      K.metal,
      6,
      3,
    );
  }
  for (const w of worn) if (w.at === 'body') w.make(m);
  return m.geo();
}

/* ---------- скелет ---------- */
const REST: Record<keyof Rig, [keyof Rig | null, number, number, number]> = {
  body: [null, 0, HIP, 0],
  head: ['body', 0, NECK, -0.004],
  aL: ['body', -SHOULDER[0], SHOULDER[1], SHOULDER[2]],
  aR: ['body', SHOULDER[0], SHOULDER[1], SHOULDER[2]],
  fL: ['aL', -ELBOW[0], ELBOW[1], ELBOW[2]],
  fR: ['aR', ELBOW[0], ELBOW[1], ELBOW[2]],
  lL: [null, -0.094, HIP, 0],
  lR: [null, 0.094, HIP, 0],
  kL: ['lL', -0.1, KNEE, 0.004],
  kR: ['lR', 0.1, KNEE, 0.004],
};
const NAMES = Object.keys(REST) as (keyof Rig)[];
const INV = NAMES.map((k) => {
  const [, x, y, z] = REST[k];
  return new T.Matrix4().makeTranslation(-x, -y, -z);
});
const ONE = new T.Matrix4();
const NEAR = coarse ? 5 : 9;
const eyeV = new T.Vector3(),
  hisV = new T.Vector3();
/** Сетка строится, когда человека впервые видно; издали рисуется простая. */
class Figure extends T.LOD {
  readonly worn: Worn[] = [];
  private done: (T.SkinnedMesh | null)[] = [null, null];
  constructor(
    private look: Look,
    private skeleton: T.Skeleton,
    private stone = false,
  ) {
    super();
  }
  private make(i: number) {
    const g = build(this.look, i ? 0.42 : 1, this.worn);
    const m = new T.SkinnedMesh(g, this.stone ? statueM : humanM);
    m.castShadow = m.receiveShadow = true;
    m.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.35);
    m.bind(this.skeleton, ONE);
    this.add(m);
    m.updateWorldMatrix(true, false);
    m.updateMatrixWorld(true);
    return (this.done[i] = m);
  }
  /** Одежда сменилась: сшить заново. */
  reset() {
    for (const q of this.done) {
      q?.geometry.dispose();
      q?.removeFromParent();
    }
    this.done = [null, null];
  }
  override update(cam: T.Camera) {
    eyeV.setFromMatrixPosition(cam.matrixWorld);
    hisV.setFromMatrixPosition(this.matrixWorld);
    const d = eyeV.distanceTo(hisV);
    // с запасом, чтобы на границе не мигало
    const i = d < (this.done[0]?.visible ? NEAR * 1.15 : NEAR) ? 0 : 1;
    const m = this.stone && d > 170 ? null : (this.done[i] ?? this.make(i));
    for (const q of this.done) if (q) q.visible = q === m;
  }
}
/** stone: раскрашенная статуя. */
export function person(o: Look, stone = false): Person {
  const g = new T.Group();
  const parts = {} as Rig;
  const bones = NAMES.map((k) => {
    const b = new T.Bone(),
      [up, x, y, z] = REST[k];
    const u = up ? REST[up] : null;
    b.position.set(x - (u?.[1] ?? 0), y - (u?.[2] ?? 0), z - (u?.[3] ?? 0));
    (up ? parts[up] : g).add(b);
    parts[k] = b;
    return b;
  });
  const fig = new Figure(o, new T.Skeleton(bones, INV), stone);
  g.add(fig);
  // у детей голова крупнее
  if ((o.s ?? 1) < 0.8) parts.head.scale.setScalar(1.24);
  g.scale.setScalar(o.s || 1);
  g.userData.fig = fig;
  g.userData.stone = stone;
  g.userData.ph = num(o) % 97;
  return Object.assign(g, { parts });
}
/** Освободить память: герой переодевается. */
export const freePerson = (g: T.Object3D) =>
  g.traverse((m) => {
    if (m instanceof T.SkinnedMesh) m.skeleton.dispose();
    if (m instanceof T.Mesh) m.geometry.dispose();
  });

export type Item = ((b: GB) => void) | Worn;
/** Вещи поверх одежды: на голове, за спиной, в правой руке. */
export interface Gear {
  /** Центр головы на высоте 0.27, радиус 0.3. */
  head?: Item | Item[];
  back?: Item | Item[];
  hand?: Item | Item[];
}
const thing = (f: (b: GB) => void) => {
  const b = new GB();
  f(b);
  return b.mesh(true, mat);
};
const list = (q?: Item | Item[]) => (q ? [q].flat() : []);
export function dress(m: Person, o: Gear) {
  const u = m.parts,
    fig = m.userData.fig as Figure;
  for (const q of list(o.head)) {
    if (typeof q !== 'function') {
      fig.worn.push(q);
      continue;
    }
    const t = thing(q);
    t.scale.set(0.335, 0.37, 0.37);
    t.position.set(0, EYE - NECK + 0.008 - 0.27 * 0.37, 0.008);
    u.head.add(t);
  }
  for (const q of list(o.back)) {
    if (typeof q !== 'function') {
      fig.worn.push(q);
      continue;
    }
    const t = thing(q);
    t.scale.set(0.93, 1.27, 0.78);
    t.position.y = -HIP + 0.01;
    u.body.add(t);
  }
  fig.reset();
  for (const q of list(o.hand)) {
    // держим в кулаке и всегда отвесно
    const h = new T.Group();
    h.position.set(WRIST[0] - ELBOW[0], WRIST[1] - ELBOW[1] - 0.085, WRIST[2] - ELBOW[2] + 0.012);
    let t: T.Mesh;
    if (typeof q === 'function') {
      t = thing(q);
      t.scale.set(0.8, 1.16, 0.8);
      t.position.set(0, 0.475 * 1.16, -0.08 * 0.8);
    } else {
      const k = new Mesher(1);
      q.make(k);
      t = new T.Mesh(k.geo(), m.userData.stone ? statueM : humanM);
      t.castShadow = t.receiveShadow = true;
    }
    h.add(t);
    u.fR.add(h);
    m.userData.held = h;
  }
}

/* ---------- движение ---------- */
/** Предмет в руке остаётся отвесным. */
const level = (g: Person) => {
  const h = g.userData.held as T.Object3D | undefined;
  if (h) h.rotation.x = -(g.parts.aR.rotation.x + g.parts.fR.rotation.x) * 0.94;
};
/** ph: фаза шага, k: 0 стоит, 1 идёт. */
export function walkAnim(g: Person, ph: number, k: number, carry = false) {
  const u = g.parts,
    t = performance.now() / 1000 + (g.userData.ph as number),
    s = Math.sin(ph),
    c = Math.cos(ph),
    idle = 1 - k;
  for (const e of sg) {
    const leg = e < 0 ? u.lL : u.lR,
      knee = e < 0 ? u.kL : u.kR,
      a = e < 0 ? s : -s,
      // нога летит вперёд согнутой и ставится почти прямой
      fly = Math.max(0, e < 0 ? -c : c);
    leg.rotation.set(a * 0.56 * k - 0.05 * k, 0, e * 0.025 * idle);
    knee.rotation.set((0.1 + fly * 0.95 + Math.max(0, a) * 0.28) * k + idle * 0.02, 0, 0);
  }
  const lift = Math.abs(c) * 0.022 * k;
  for (const q of [u.lL, u.lR]) q.position.y = HIP - 0.018 * k + lift;
  u.body.position.set(Math.sin(t * 0.7) * 0.006 * idle, HIP - 0.018 * k + lift + Math.sin(t * 1.5) * 0.0015 * idle, 0);
  u.body.rotation.set(
    0.045 * k + Math.sin(t * 1.5) * 0.006,
    -s * 0.11 * k,
    c * 0.02 * k + Math.sin(t * 0.7) * 0.008 * idle,
  );
  u.head.rotation.set(-0.03 * k + Math.sin(t * 0.6) * 0.025 * idle, s * 0.09 * k + Math.sin(t * 0.43) * 0.07 * idle, 0);
  for (const e of sg) {
    const arm = e < 0 ? u.aL : u.aR,
      fore = e < 0 ? u.fL : u.fR,
      a = e < 0 ? -s : s;
    if (carry) {
      arm.rotation.set(-0.42, 0, -e * 0.06);
      fore.rotation.set(-1.28, 0, -e * 0.22);
    } else {
      arm.rotation.set(a * 0.5 * k + 0.02, 0, e * (0.02 + 0.03 * k));
      fore.rotation.set(
        -0.16 - (0.22 + Math.max(0, -a) * 0.35) * k - Math.sin(t * 0.9 + e) * 0.02 * idle,
        0,
        -e * 0.03,
      );
    }
  }
  level(g);
}
/** Плыть: на ходу кролем, на месте стоя в воде. k: насколько уже в воде. */
export function swim(g: Person, ph: number, move: number, k: number, t: number) {
  const u = g.parts;
  g.rotation.order = 'YXZ';
  g.rotation.x = (0.22 + move * 1.12) * k;
  g.rotation.z = Math.sin(ph) * 0.16 * move * k;
  const mix = (a: number, b: number) => a + (b - a) * k;
  u.head.rotation.x = mix(u.head.rotation.x, -0.12 - move * 0.75);
  for (const e of sg) {
    const [leg, knee, arm, fore] = e < 0 ? [u.lL, u.kL, u.aL, u.fL] : [u.lR, u.kR, u.aR, u.fR];
    const kick = Math.sin(t * (3 + move * 7) + (e > 0 ? Math.PI : 0));
    leg.rotation.x = mix(leg.rotation.x, kick * (0.3 - move * 0.06) - 0.12 * (1 - move));
    knee.rotation.x = mix(knee.rotation.x, 0.25 + Math.max(0, -kick) * 0.35);
    // гребок: рука идёт над водой вперёд и под водой назад
    const a = ph + (e > 0 ? Math.PI : 0);
    const turn = ((((a % TAU) + TAU) % TAU) / TAU) * -TAU;
    const over = Math.max(0, Math.sin(a + 0.4));
    arm.rotation.x = mix(arm.rotation.x, move * turn + (1 - move) * (-0.75 + Math.sin(t * 2.2) * 0.12));
    arm.rotation.z = mix(arm.rotation.z, e * (0.12 + (1 - move) * (0.75 + Math.cos(t * 2.2) * 0.25)));
    fore.rotation.x = mix(fore.rotation.x, -0.15 - over * 0.7 * move - (1 - move) * 0.35);
  }
}
/** Сесть: бёдра вперёд, голени вниз. Ноль модели остаётся на земле под сиденьем высотой 0.46. */
export function sit(g: Person, arms = -0.45) {
  const u = g.parts,
    k = g.scale.y;
  g.position.y += 0.53 - HIP * k;
  for (const e of sg) {
    (e < 0 ? u.lL : u.lR).rotation.set(-1.46, 0, e * 0.1);
    (e < 0 ? u.kL : u.kR).rotation.set(1.42, 0, 0);
    (e < 0 ? u.aL : u.aR).rotation.set(arms, 0, e * 0.05);
    (e < 0 ? u.fL : u.fR).rotation.set(-0.85, 0, -e * 0.25);
  }
  level(g);
}
/** Верхом: колени в стороны, голени вниз. Бёдра остаются на высоте модели. */
export function ride(g: Person, reins = true) {
  const u = g.parts;
  for (const e of sg) {
    (e < 0 ? u.lL : u.lR).rotation.set(-0.95, e * 0.55, e * 0.5);
    (e < 0 ? u.kL : u.kR).rotation.set(1.05, 0, 0);
    if (!reins) continue;
    (e < 0 ? u.aL : u.aR).rotation.set(-0.3, 0, e * 0.04);
    (e < 0 ? u.fL : u.fR).rotation.set(-1.0, 0, -e * 0.34);
  }
  level(g);
}
/** Лицо в ладонях. */
export function weep(g: Person, t: number) {
  const u = g.parts;
  for (const e of sg) {
    (e < 0 ? u.aL : u.aR).rotation.set(-1.02, 0, -e * 0.12);
    (e < 0 ? u.fL : u.fR).rotation.set(-1.95, -e * 0.2, -e * 0.42);
  }
  u.head.rotation.x = 0.38;
  u.body.rotation.x = 0.12 + Math.sin(t * 9) * 0.006;
}
/** На коленях со сложенными руками. */
export function kneel(g: Person) {
  const u = g.parts;
  g.position.y -= (KNEE - 0.055) * g.scale.y;
  for (const e of sg) {
    (e < 0 ? u.lL : u.lR).rotation.set(-0.06, 0, 0);
    (e < 0 ? u.kL : u.kR).rotation.set(1.6, 0, 0);
    (e < 0 ? u.aL : u.aR).rotation.set(-0.62, 0, -e * 0.16);
    (e < 0 ? u.fL : u.fR).rotation.set(-1.62, -e * 0.25, -e * 0.5);
  }
  u.body.rotation.x = 0.1;
  u.head.rotation.x = 0.28;
  level(g);
}
/** Ладони вместе у груди. */
export function pray(g: Person) {
  const u = g.parts;
  for (const e of sg) {
    (e < 0 ? u.aL : u.aR).rotation.set(-0.5, 0, -e * 0.1);
    (e < 0 ? u.fL : u.fR).rotation.set(-1.75, -e * 0.25, -e * 0.62);
  }
  u.head.rotation.x = 0.16;
  level(g);
}
/** Помахать рукой. */
export function wave(g: Person, t: number) {
  const u = g.parts;
  u.aR.rotation.set(-0.5, 0, 1.15);
  u.fR.rotation.set(-0.5, 0, 1.25 + Math.sin(t) * 0.35);
  level(g);
}
/** Жест в разговоре: рука чуть впереди, ладонь движется. */
export function talkPose(g: Person, t: number, k = 1) {
  const u = g.parts,
    q = ss(-0.2, 0.9, Math.sin(t * 0.31)) * k;
  u.aR.rotation.x = lerp(u.aR.rotation.x, -0.38 + Math.sin(t) * 0.07, q);
  u.fR.rotation.x = lerp(u.fR.rotation.x, -1.15 + Math.sin(t * 1.3) * 0.18, q);
  u.fR.rotation.z = -0.18 * q;
  level(g);
}
/** Ход рукой от плеча: 0 опущена, 1 поднята вверх. */
export function raise(g: Person, side: 'L' | 'R', x: number, bend = -0.35) {
  const u = g.parts;
  (side === 'L' ? u.aL : u.aR).rotation.x = x;
  (side === 'L' ? u.fL : u.fR).rotation.x = bend;
  level(g);
}
export { HIP };
export const TAU = 2 * PI;
export { HEAD };
