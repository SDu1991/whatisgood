/** Режиссёр: переносит героя внутрь истории и ведёт её шаг за шагом. */
import * as T from 'three';
import { SFX } from '../audio';
import { clamp, lerp, PI } from '../core/math';
import { sc } from '../core/render';
import { shadowsAnew } from '../core/shadow';
import { flames } from '../core/flame';
import { earthy } from '../core/paint';
import { GB, KIND } from '../core/shapes';
import { matB } from '../core/solid';
import { sparkle } from '../effects';
import { heroModel, input, view, wear, type Costume } from '../hero';
import { P, RT, S, save, type Carry } from '../state';
import { hud, setUi, toast, ui } from '../store';
import { good } from '../soul';
import { closePanel, later, say, shut } from '../talk';
import { turn } from '../story/villagers';
import {
  BEAST,
  dress,
  kneel,
  person,
  ride,
  sit,
  talkPose,
  trotAnim,
  walkAnim,
  type Gear,
  type Look,
  type Model,
  type Paws,
  type Rig,
  part,
} from '../world/creatures';
import { sheet } from '../world/yard';
import { flood } from '../world/ground';
import { clearStage, gy, hAt, setFloor, STAGE_X as SX } from '../world/layout';
import { floorOf, groundMesh, Kit, openView, roadDist, type Crown, type Ground } from './kit';

export interface Scene {
  id: string;
  title: string;
  /** Кем становится герой. */
  role: string;
  /** Откуда история. */
  ref: string;
  intro: string;
  costume: Costume;
  t: number;
  rain?: number;
  ground: Ground;
  area: number[];
  /** x, z и куда смотрит. */
  start: [number, number, number];
  build: (k: Kit) => void;
  play: (s: Director) => Promise<Finale>;
}
export interface Finale {
  text: string;
  quote?: string;
}
export type Pose = 'stand' | 'sit' | 'kneel' | 'lie';
interface ActorOptions {
  pose?: Pose;
  /** Не поворачивается к герою. */
  fixed?: boolean;
  gear?: Gear;
}
/** Участник сцены: человек, зверь или вещь. */
export class Actor {
  x: number;
  z: number;
  yaw: number;
  pose: Pose;
  fixed: boolean;
  /** Идёт за героем на таком расстоянии. */
  follow = 0;
  /** Идёт впереди героя на таком расстоянии: вол в упряжке. */
  lead = 0;
  /** Куда смотрит упряжка и куда повернуться, когда дошёл. */
  aim = 0;
  face: number | null = null;
  /** Поднять над землёй. */
  up = 0;
  /** Сидит верхом. */
  riding = false;
  /** Спит на кровати: x, z, поворот изголовья. */
  bed: [number, number, number] | null = null;
  speed = 3;
  private path: { x: number; z: number; done: () => void } | null = null;
  private ph = 0;
  readonly model: T.Group;
  private rig?: Rig;
  private paws?: Paws;
  constructor(model: T.Group, x: number, z: number, yaw: number, o: ActorOptions = {}) {
    this.model = model;
    const parts = (model as Partial<Model<Rig & Paws>>).parts;
    if (parts && 'aR' in parts) this.rig = parts;
    else if (parts && 'legs' in parts) this.paws = parts;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.pose = o.pose ?? 'stand';
    this.fixed = !!o.fixed;
  }
  /** Дойти до места. */
  walk(x: number, z: number, speed = 3) {
    this.speed = speed;
    return new Promise<void>((done) => (this.path = { x, z, done }));
  }
  put(x: number, z: number, yaw = this.yaw) {
    Object.assign(this, { x, z, yaw, path: null });
  }
  /** Дать вещь по ходу истории. */
  dress(o: Gear) {
    dress(this.model as Model<Rig>, o);
  }
  hide(off = true) {
    this.model.visible = !off;
  }
  tick(dt: number) {
    const hx = P.x - SX;
    let going = 0;
    let to = this.path as { x: number; z: number; done?: () => void } | null;
    const gap = Math.hypot(hx - this.x, P.z - this.z);
    if (!to && this.follow && gap > this.follow) to = { x: hx, z: P.z };
    if (!to && this.lead) {
      // место впереди поворачивает вместе с героем, но не рывком
      this.aim += turn(this.aim, P.yaw) * Math.min(1, dt * 2.5);
      const dx = hx + Math.sin(this.aim) * this.lead - this.x;
      const dz = P.z + Math.cos(this.aim) * this.lead - this.z;
      const d = Math.hypot(dx, dz);
      const s = Math.min(d, clamp(d * 7, 0, 8) * dt);
      if (d > 0.01) {
        this.x += (dx / d) * s;
        this.z += (dz / d) * s;
      }
      this.yaw += turn(this.yaw, this.aim) * Math.min(1, dt * 6);
      going = Math.min(1, s / Math.max(dt, 1e-3));
      this.ph += s * 2.3;
    } else if (to) {
      const dx = to.x - this.x;
      const dz = to.z - this.z;
      const d = Math.hypot(dx, dz);
      const v = this.path ? this.speed : clamp(gap * 1.6, 2, 9);
      const s = Math.min(d, v * dt);
      if (d > 0.05) {
        this.x += (dx / d) * s;
        this.z += (dz / d) * s;
        this.yaw += turn(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 9);
        going = 1;
        this.ph += s * 2.3;
      }
      if (this.path && d < 0.12) {
        const { done } = this.path;
        this.path = null;
        done();
      }
    } else if (this.face !== null) this.yaw += turn(this.yaw, this.face) * Math.min(1, dt * 4);
    else if (!this.fixed && this.rig && gap < 6 && this.pose === 'stand')
      this.yaw += turn(this.yaw, Math.atan2(hx - this.x, P.z - this.z)) * Math.min(1, dt * 4);
    const m = this.model;
    m.position.set(SX + this.x, hAt(SX + this.x, this.z) + this.up, this.z);
    m.rotation.set(0, this.yaw, 0);
    if (this.paws) trotAnim(m as Model<Paws>, this.ph, going);
    if (!this.rig) return;
    walkAnim(
      m as Model<Rig>,
      this.ph,
      going,
      m.children.some((c) => c.userData.hands),
    );
    const { aL, aR, fL, fR } = this.rig;
    const man = m as Model<Rig>;
    if (going) return;
    if (this.pose === 'sit') {
      if (this.riding) ride(man);
      else sit(man);
    } else if (this.pose === 'kneel') kneel(man);
    else if (this.pose === 'lie') {
      m.rotation.order = 'YXZ';
      m.rotation.x = -PI / 2;
      m.position.y += 0.13;
      if (this.bed) {
        // голова на подушке, ноги под одеялом
        const k = 1.63 * m.scale.y - 0.72;
        const [x, z, ry] = this.bed;
        m.position.set(SX + x + Math.sin(ry) * k, hAt(SX + x, z) + 0.64, z + Math.cos(ry) * k);
        m.rotation.y = ry;
        aL.rotation.set(-0.35, 0, 0.1);
        aR.rotation.set(-0.35, 0, -0.1);
        fL.rotation.x = fR.rotation.x = -1;
      }
    } else if (gap < 6) talkPose(man, RT.time * 1.8 + this.x);
  }
}

interface Use {
  /** Может двигаться: волк, раненый на ослике. */
  at: { x: number; z: number };
  r: number;
  label: string;
  act: () => void;
}
let scene: Scene | null = null;
let crowns: Crown[] = [];
/** Огонь светит сам и не темнеет в тени. */
const fireM = new T.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.86 });
let set: T.Group | null = null;
let actors: Actor[] = [];
let uses: Use[] = [];
let waits: { ok: (dt: number) => boolean; done: () => void }[] = [];
let ticks: ((dt: number) => void)[] = [];
let kept: Carry | null = null;
/** Номер запуска: шаги прошлой сцены больше ни на что не влияют. */
let run = 0;

const wait = (ok: (dt: number) => boolean) => new Promise<void>((done) => waits.push({ ok, done }));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FADE = 480;

export class Director {
  readonly id = run;
  /** Где герой, в координатах сцены. */
  get x() {
    return P.x - SX;
  }
  get z() {
    return P.z;
  }
  get stage() {
    return RT.stage!;
  }
  private live<V>(v: V): Promise<V> {
    // сцену покинули: дальше истории нет
    return this.id === run && RT.stage ? Promise.resolve(v) : new Promise<V>(() => {});
  }
  task(text: string, x?: number, z?: number) {
    if (RT.stage) RT.stage.task = { text, x, z };
    hud();
  }
  /** Дело сделано: метка на экране больше никуда не зовёт. */
  private reached() {
    if (this.id === run && RT.stage) RT.stage.task = { text: RT.stage.task.text };
  }
  say(who: string, text: string, button = 'Дальше') {
    return new Promise<void>((done) => say(who, text, [[button, () => done()]])).then(() => this.live(undefined));
  }
  /** Вопрос с выбором: возвращает номер ответа. */
  ask(who: string, text: string, answers: string[]) {
    return new Promise<number>((done) =>
      say(
        who,
        text,
        answers.map((a, i) => [a, () => done(i)]),
      ),
    ).then((v) => this.live(v));
  }
  async go(text: string, x: number, z: number, r = 2.6) {
    this.task(text, x, z);
    await wait(() => !P.lock && Math.hypot(this.x - x, this.z - z) < r);
    this.reached();
    return this.live(undefined);
  }
  /** Ждать, пока что-то случится. */
  async until(ok: () => boolean) {
    await wait(() => !P.lock && ok());
    return this.live(undefined);
  }
  async pause(sec: number) {
    await wait((dt) => (sec -= dt) < 0);
    return this.live(undefined);
  }
  /** Одно действие в одном месте. Если guard вернул слова, ещё рано. */
  async use(
    text: string,
    at: { x: number; z: number },
    label: string,
    o: { r?: number; guard?: () => string | null } = {},
  ) {
    this.task(text, at.x, at.z);
    const stop = this.tick(() => RT.stage && Object.assign(RT.stage.task, { x: at.x, z: at.z }));
    await new Promise<void>((done) => {
      const u: Use = {
        at,
        r: o.r ?? 2.5,
        label,
        act: () => {
          const no = o.guard?.();
          if (no) return toast(no);
          uses = uses.filter((v) => v !== u);
          P.act = 0.5;
          SFX.pick();
          done();
        },
      };
      uses.push(u);
    });
    stop();
    this.reached();
    return this.live(undefined);
  }
  /** Несколько дел в любом порядке. */
  async all(
    text: string,
    list: [x: number, z: number, label: string][],
    each?: (i: number) => unknown,
    o: { r?: number; guard?: (i: number) => string | null } = {},
  ) {
    const left = new Set(list.keys());
    const near = () => {
      let best = -1;
      let bd = 1e9;
      for (const i of left) {
        const d = Math.hypot(list[i][0] - this.x, list[i][1] - this.z);
        if (d < bd) [bd, best] = [d, i];
      }
      const n = list.length - left.size;
      if (RT.stage && best >= 0)
        RT.stage.task = { text: `${text}: ${n} из ${list.length}`, x: list[best][0], z: list[best][1] };
    };
    near();
    hud();
    const stop = this.tick(near);
    await new Promise<void>((done) => {
      list.forEach(([x, z, label], i) => {
        const u: Use = {
          at: { x, z },
          r: o.r ?? 2.4,
          label,
          act: async () => {
            const no = o.guard?.(i);
            if (no) return toast(no);
            uses = uses.filter((v) => v !== u);
            P.act = 0.5;
            SFX.pick();
            left.delete(i);
            near();
            hud();
            await each?.(i);
            if (!left.size) done();
          },
        };
        uses.push(u);
      });
    });
    stop();
    this.reached();
    return this.live(undefined);
  }
  /** Постоять на месте в тишине: молитва, ожидание. */
  async still(text: string, x: number, z: number, sec = 6, o: { r?: number; kneel?: boolean } = {}) {
    const near = () => Math.hypot(this.x - x, this.z - z) < (o.r ?? 2.2);
    let left = sec;
    this.task(text, x, z);
    await wait((dt) => {
      const calm = near() && !P.lock && P.mv < 0.15;
      if (RT.stage) {
        RT.stage.kneel = o.kneel !== false && calm;
        RT.stage.task = calm
          ? { text: text + ': ' + Math.ceil(left) }
          : { text: near() ? 'Постой спокойно' : text, x, z };
      }
      if (calm) left -= dt;
      hud();
      return left <= 0;
    });
    if (RT.stage) RT.stage.kneel = false;
    return this.live(undefined);
  }
  /** Посадить одного на другого. */
  mount(rider: Actor, on: Actor, up = 0.47) {
    Object.assign(rider, { pose: 'sit', fixed: true, up, riding: true });
    return this.tick(() => rider.put(on.x, on.z, on.yaw));
  }
  /** Занавес: слова, пока за ним всё меняется. */
  async cut(text: string, change: () => void, hold = 900 + text.length * 34) {
    setUi({ curtain: text });
    P.lock = true;
    await sleep(FADE);
    await this.live(undefined);
    if (RT.stage) RT.stage.kneel = false;
    change();
    view.hold = 0;
    await sleep(Math.min(hold, 3800));
    await this.live(undefined);
    setUi({ curtain: null });
    shut();
    return this.live(undefined);
  }
  tick(f: (dt: number) => unknown) {
    const g = (dt: number) => void f(dt);
    ticks.push(g);
    return () => {
      ticks = ticks.filter((t) => t !== g);
    };
  }
  /** Поставить героя. */
  place(x: number, z: number, yaw: number) {
    P.x = SX + x;
    P.z = z;
    P.y = gy(P.x, z);
    P.yaw = view.yaw = yaw;
  }
  /** Плавно повернуть героя и камеру. */
  turn(yaw: number, sec = 0.7) {
    const stop = this.tick((dt) => {
      P.yaw += turn(P.yaw, yaw) * Math.min(1, dt * 7);
      view.yaw += turn(view.yaw, yaw) * Math.min(1, dt * 7);
      if ((sec -= dt) < 0) stop();
    });
  }
  /** Снести в сторону, например течением. */
  drift(x: number) {
    P.x = SX + x;
  }
  /** Оттолкнуть от точки. */
  push(x: number, z: number, d: number) {
    const l = Math.hypot(this.x - x, P.z - z) || 1;
    P.x += ((this.x - x) / l) * d;
    P.z += ((P.z - z) / l) * d;
  }
  wear(c: Costume) {
    wear(c);
  }
  carry(c: Carry | null) {
    P.carry = c;
  }
  private add(a: Actor) {
    actors.push(a);
    set?.add(a.model);
    a.tick(0);
    return a;
  }
  man(look: Look, x: number, z: number, yaw = 0, o: ActorOptions = {}) {
    const m = person(look);
    if (o.gear) dress(m, o.gear);
    return this.add(new Actor(m, x, z, yaw, o));
  }
  /** Человек в постели под одеялом. Встанет, когда сменится поза. */
  sleeper(look: Look, bed: [number, number, number], c: number) {
    const a = this.man(look, bed[0], bed[1], bed[2], { pose: 'lie', fixed: true });
    a.bed = bed;
    const s = a.model.scale.y;
    const cover = part((b) => {
      const wool = earthy(c, 0.5, 0.72);
      const L = 1.55 * s + 0.1;
      b.as(KIND.cloth, () => {
        // одеяло лежит по телу и свисает по краям
        b.put(
          sheet(
            (u, v) => {
              const t = (u - 0.5) * 2;
              const x = Math.max(-0.56, Math.min(0.56, t * 0.8));
              const over = Math.max(0, Math.abs(t) * 0.8 - 0.56);
              const body = Math.exp(-((x / 0.27) ** 2)) * (0.2 - v * 0.07 + (v > 0.86 ? 0.05 : 0));
              return [
                x + Math.sign(t) * over * 0.14,
                0.68 + body + Math.sin(x * 9 + v * 7) * 0.008 + Math.sin(v * 17 - x * 5) * 0.007 - over * 0.95,
                -0.36 + v * L,
              ];
            },
            30,
            30,
          ),
          null,
          wool,
          -1,
        );
        b.box(1.14, 0.05, 0.28, 0, 0.72, -0.3, 0xe4dccb, 0.08, 0, 0, 0.01, 0.02);
        b.box(0.36, 0.14, 0.05, 0, 0.77, -0.3, 0xe4dccb, 0.3, 0, 0, 0.01, 0.02);
      });
    });
    cover.position.set(SX + bed[0], hAt(SX + bed[0], bed[1]), bed[1]);
    cover.rotation.y = bed[2];
    set!.add(cover);
    this.tick(() => {
      cover.visible = a.pose === 'lie';
      cover.scale.y = 1 + Math.sin(RT.time * 1.5 + bed[1]) * 0.015;
    });
    return a;
  }
  beast(
    k: 'sheep' | 'goat' | 'wolf' | 'dog' | 'donkey' | 'pig' | 'ox' | 'hare',
    x: number,
    z: number,
    yaw = 0,
    col?: number,
  ) {
    return this.add(new Actor(k === 'ox' ? BEAST.ox(col) : BEAST[k](), x, z, yaw, { fixed: true }));
  }
  /** Вещь, которую можно двигать и прятать. */
  prop(f: (b: GB) => void, x: number, z: number, yaw = 0) {
    const b = new GB(true);
    f(b);
    const g = new T.Group();
    g.add(b.mesh(true, matB));
    return this.add(new Actor(g, x, z, yaw, { fixed: true }));
  }
  /** Светящаяся вещь: огонь, лампада. */
  glow(f: (b: GB) => void, x: number, z: number) {
    const b = new GB();
    f(b);
    const g = new T.Group();
    g.add(b.mesh(false, fireM));
    return this.add(new Actor(g, x, z, 0, { fixed: true }));
  }
  /** Готовая модель. */
  thing(m: T.Object3D, x: number, z: number, yaw = 0) {
    const g = new T.Group();
    g.add(m);
    return this.add(new Actor(g, x, z, yaw, { fixed: true }));
  }
  /** Живой огонь: языки в координатах вещи. */
  burn(list: number[][], x: number, z: number) {
    return this.thing(flames(list), x, z);
  }
  candle(x: number, z: number, h = 0.4) {
    this.prop(
      (b) => {
        b.cyl(0.034, 0.038, h, 0, h / 2, 0, 0xe9dfc4, 14);
        b.as(KIND.iron, () => b.cyl(0.11, 0.09, 0.03, 0, 0.015, 0, 0x8a7040, 18));
      },
      x,
      z,
    );
    return this.burn([[0, h, 0, 0.15]], x, z);
  }
  mesh(f: (b: GB) => void) {
    const b = new GB(true);
    f(b);
    return b.mesh(true, matB);
  }
  /** Прикрепить вещь к герою. */
  hold(f: (b: GB) => void, hands = true) {
    const b = new GB(true);
    f(b);
    const m = b.mesh(true, matB);
    m.userData.hands = hands;
    heroModel().add(m);
    return m;
  }
  /** Посадить кого-нибудь герою на плечи. */
  shoulders(look: Look) {
    const m = person(look);
    ride(m, false);
    m.position.set(0, 1.64 - 0.9 * (look.s ?? 1), -0.1);
    heroModel().add(m);
    return m;
  }
  clear(...list: Actor[]) {
    for (const a of list) {
      a.model.removeFromParent();
      actors = actors.filter((v) => v !== a);
    }
  }
  toast(text: string) {
    toast(text, 'good');
  }
  sparkle(n?: number) {
    sparkle(n);
  }
  /** Плавно сменить время суток и погоду. */
  async sky(t: number, rain = this.stage.rain, sec = 2.5) {
    const from = this.stage.t;
    let k = 0;
    this.stage.rain = rain;
    await wait((dt) => {
      k = Math.min(1, k + dt / sec);
      if (RT.stage) RT.stage.t = lerp(from, t, k);
      return k >= 1;
    });
    return this.live(undefined);
  }
}

function enter(s: Scene) {
  closePanel();
  const back = RT.stage?.back ?? { x: P.x, z: P.z, yaw: P.yaw };
  tidy();
  const f = floorOf(s.ground, s.area);
  setFloor(f);
  RT.stage = {
    title: s.title,
    role: s.role,
    t: s.t,
    rain: s.rain ?? 0,
    slow: 1,
    area: s.area,
    grass:
      s.ground.grass === false
        ? null
        : (x, z) =>
            f(x, z) < 7 &&
            f(x, z) > (s.ground.water ?? -99) + 0.2 &&
            roadDist(s.ground, x, z) > 0.5 &&
            !s.ground.tint?.(x, z),
    back,
    task: { text: '' },
  };
  scene = s;
  set = new T.Group();
  set.add(groundMesh(s.ground, s.area, f));
  const k = new Kit(s.ground);
  s.build(k);
  if (s.ground.far) k.forest(s.ground.far, s.area);
  set.add(k.group());
  crowns = k.crowns;
  sc.add(set);
  shadowsAnew();
  flood(SX, s.ground.water ?? -60, s.ground.water === undefined ? undefined : f);
  P.ride = false;
  kept = P.carry;
  P.carry = null;
  P.vy = 0;
  const [x, z, yaw] = s.start;
  P.x = SX + x;
  P.z = z;
  P.y = gy(P.x, z);
  P.yaw = view.yaw = yaw;
  view.pitch = 0.3;
  view.hold = 0;
  Object.assign(input, { up: false, down: false, left: false, right: false, run: false, jump: false });
  wear(s.costume);
  setUi({ stage: true, prompt: null });
}
function tidy() {
  run++;
  set?.traverse((m) => {
    if (m instanceof T.Mesh && !m.userData.shared) m.geometry.dispose();
    if (m instanceof T.InstancedMesh) m.dispose();
  });
  if (set) sc.remove(set);
  set = null;
  actors = [];
  uses = [];
  waits = [];
  ticks = [];
  crowns = [];
  clearStage();
  shadowsAnew();
}
/** Убрать сцену без занавеса: новая игра или выход. */
export function dropStage() {
  tidy();
  scene = null;
  setFloor(null);
  flood(0);
  const back = RT.stage?.back;
  RT.stage = null;
  setUi({ stage: false, curtain: null });
  if (!back) return wear(null);
  P.carry = kept;
  kept = null;
  P.x = back.x;
  P.z = back.z;
  P.yaw = view.yaw = back.yaw;
  P.y = gy(P.x, P.z);
  P.vy = 0;
  wear(null);
}
/** Выйти из истории по своей воле. */
export async function leaveStage() {
  if (!RT.stage || ui().curtain !== null) return;
  const me = ++run;
  setUi({ curtain: '', dialog: null });
  P.lock = true;
  await sleep(FADE);
  if (me !== run) return;
  dropStage();
  shut();
}

export const played = (id: string) => S.tales[id] ?? 0;
export async function playScene(s: Scene) {
  if (ui().curtain !== null) return;
  closePanel();
  setUi({ curtain: s.title });
  P.lock = true;
  await sleep(FADE);
  enter(s);
  const d = new Director();
  await sleep(1100);
  if (d.id !== run) return;
  setUi({ curtain: null });
  shut();
  await d.say(s.title, s.intro, 'Начать');
  const end = await s.play(d);
  if (d.id !== run) return;
  SFX.free();
  sparkle(50);
  d.task('');
  await d.say(s.title, end.text + (end.quote ? '\n\n' + end.quote : ''), 'Вернуться в долину');
  setUi({ curtain: '' });
  P.lock = true;
  await sleep(FADE);
  if (d.id !== run) return;
  dropStage();
  shut();
  const first = !S.tales[s.id];
  S.tales[s.id] = (S.tales[s.id] ?? 0) + 1;
  if (first) good('tale_' + s.id, 'Пережито: ' + s.title, 5);
  if (first && s.id === 'chr') later(() => toast('Теперь ты умеешь плавать: смело заходи в воду', 'good'), 2600);
  hud();
  save();
}

export function stageTick(dt: number) {
  for (const f of ticks) f(dt);
  for (const a of actors) a.tick(dt);
  openView(crowns, dt);
  // герой не проходит сквозь людей
  if (!P.lock)
    for (const a of actors) {
      if (!a.model.visible || a.follow || a.up > 1.5) continue;
      const dx = P.x - SX - a.x;
      const dz = P.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.7 && d > 0.01) {
        P.x += (dx / d) * (0.7 - d);
        P.z += (dz / d) * (0.7 - d);
      }
    }
  const ready = waits.filter((w) => w.ok(dt));
  if (!ready.length) return;
  waits = waits.filter((w) => !ready.includes(w));
  for (const w of ready) w.done();
}
export function stageTarget() {
  let best: Use | null = null;
  let bd = 1e9;
  for (const u of uses) {
    const d = Math.hypot(P.x - SX - u.at.x, P.z - u.at.z);
    if (d < u.r && d < bd) [bd, best] = [d, u];
  }
  return best && { label: best.label, act: best.act };
}
/** Для проверок: что сейчас можно сделать. */
export const stageUses = () => uses;
export const sceneNow = () => scene;
