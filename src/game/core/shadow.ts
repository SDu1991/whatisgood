/**
 * Тени без лишней работы. Неподвижный мир рисуется в карту теней по частям, за несколько кадров,
 * а всё живое дорисовывается поверх готовой карты каждый кадр. Вид тот же, работы в разы меньше.
 */
import * as T from 'three';
import { pace } from './pace';
import { ren, sc, sun } from './render';

/** Сторона карты теней. */
let edge = pace.shadow;
/** На сколько кадров растянута неподвижная карта. */
const PARTS = 10;
/** Слои: 2..11 части неподвижного мира, 12 живое. */
const BIT = 2;
const LIVE = 1 << (BIT + PARTS);

const target = () => {
  const t = new T.WebGLRenderTarget(edge, edge, {
    format: T.RedFormat,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const d = (t.depthTexture = new T.DepthTexture(edge, edge, T.UnsignedShortType));
  d.compareFunction = T.LessEqualCompare;
  d.minFilter = d.magFilter = T.LinearFilter;
  return t;
};
/** Готовая неподвижная карта, строящаяся неподвижная карта и та, которую видит кадр. */
let front = target();
let back = target();
let shown = target();
sun.shadow.mapSize.set(edge, edge);
/** Откуда светило солнце, когда карту рисовали. */
class Anchor {
  from = new T.Vector3();
  at = new T.Vector3(1e9, 0, 0);
}
let fore = new Anchor();
let rear = new Anchor();

interface Caster {
  o: T.Mesh;
  /** Где стоял в прошлый раз: сдвинулся, значит живой. */
  m: Float32Array;
  part: number;
  live: boolean;
  /** Виден только тенью: деревья за кадром. */
  hidden: boolean;
  seen: boolean;
}
const known = new Map<T.Object3D, Caster>();
let casters: Caster[] = [];
const load = new Float64Array(PARTS);
const weight = (o: T.Mesh) => {
  const g = o.geometry;
  const n = (g.index?.count ?? g.attributes.position.count) / 3;
  return o instanceof T.InstancedMesh ? n * Math.min(o.instanceMatrix.count, 40) : n;
};
function census() {
  casters = [];
  sc.traverse((o) => {
    if (!o.castShadow || !(o instanceof T.Mesh)) return;
    let c = known.get(o);
    if (!c) {
      let part = 0;
      for (let i = 1; i < PARTS; i++) if (load[i] < load[part]) part = i;
      load[part] += weight(o);
      c = { o, m: new Float32Array(16), part, live: false, hidden: !!o.userData.shadowOnly, seen: false };
      known.set(o, c);
      stir = true;
      o.layers.mask = (c.hidden ? 0 : 1) | (1 << (BIT + part));
    }
    casters.push(c);
  });
  if (known.size > casters.length * 1.5) {
    known.clear();
    load.fill(0);
    for (const c of casters) {
      known.set(c.o, c);
      load[c.part] += weight(c.o);
    }
  }
}
const shownNow = (o: T.Object3D | null) => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
/** Кто сдвинулся с прошлого кадра, тот дальше рисуется каждый кадр. */
function watch() {
  for (const c of casters) {
    if (c.live || !shownNow(c.o)) continue;
    const e = c.o.matrixWorld.elements;
    let same = true;
    for (let i = 0; i < 16; i++)
      if (Math.abs(c.m[i] - e[i]) > 1e-4) {
        same = false;
        c.m[i] = e[i];
      }
    if (!same && c.seen) {
      c.live = true;
      stir = true;
      load[c.part] -= weight(c.o);
      c.o.layers.mask = (c.hidden ? 0 : 1) | LIVE;
    }
    c.seen = true;
  }
}

/** Перед новой картой: деревья выбирают, кто отбрасывает тень в этом месте. */
type Gather = (at: T.Vector3, side: T.Vector3, up: T.Vector3) => void;
let gather: Gather = () => {};
export const onShadow = (f: Gather) => (gather = f);

const draw = ren.shadowMap.render.bind(ren.shadowMap);
const clear = ren.clear;
const skip = () => {};
const side = new T.Vector3();
const up = new T.Vector3();
const dir = new T.Vector3();
const sunAt = new T.Matrix4();
const aimAt = new T.Matrix4();
/** Один проход: какие слои рисуем, в какую карту, стирать ли её сначала. */
function pass(map: T.WebGLRenderTarget, a: Anchor, mask: number, wipe: boolean, scene: T.Scene, cam: T.Camera) {
  const s = sun.shadow;
  s.map = map;
  s.camera.layers.mask = mask;
  sun.matrixWorld.makeTranslation(a.from.x, a.from.y, a.from.z);
  sun.target.matrixWorld.makeTranslation(a.at.x, a.at.y, a.at.z);
  ren.clear = wipe ? clear : skip;
  draw([sun], scene, cam);
  ren.clear = clear;
}

const ball = new T.Sphere();
const spot = new T.Vector3();
/** Какой кусок карты занят живым: в прошлом кадре и в этом. */
const was = [0, 0, 0, 0];
const now = [0, 0, 0, 0];
function measure(a: Anchor) {
  dir.copy(a.from).sub(a.at).normalize();
  side.set(dir.z, 0, -dir.x).normalize();
  up.crossVectors(dir, side);
  const w = sun.shadow.camera.right;
  let [x0, y0, x1, y1] = [1, 1, -1, -1];
  for (const c of casters) {
    if (!c.live || !shownNow(c.o)) continue;
    const g = c.o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    ball.copy(g.boundingSphere!).applyMatrix4(c.o.matrixWorld);
    spot.copy(ball.center).sub(a.at);
    const r = ball.radius / w;
    const u = spot.dot(side) / w;
    const v = spot.dot(up) / w;
    if (u < -1 - r || u > 1 + r || v < -1 - r || v > 1 + r) continue;
    x0 = Math.min(x0, u - r);
    x1 = Math.max(x1, u + r);
    y0 = Math.min(y0, v - r);
    y1 = Math.max(y1, v + r);
  }
  const px = (k: number, e: number) => Math.max(0, Math.min(edge, Math.round((k * 0.5 + 0.5) * edge) + e));
  now[0] = px(x0, -4);
  now[1] = px(y0, -4);
  now[2] = px(x1, 4);
  now[3] = px(y1, 4);
  return x1 > x0;
}
/** Скопировать готовую карту в показываемую: целиком или только там, где ходят. */
function restore(whole: boolean) {
  const gl = ren.getContext() as WebGL2RenderingContext;
  const fb = (t: T.WebGLRenderTarget) =>
    (ren.properties.get(t) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer;
  ren.state.setScissorTest(false);
  ren.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(front));
  ren.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(shown));
  const [a, b, c, d] = whole ? [0, 0, edge, edge] : was;
  if (c > a && d > b) gl.blitFramebuffer(a, b, c, d, a, b, c, d, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  ren.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
}

let step = 0;
let tick = 0;
let fresh = true;
let beat = 0;
/** Кто-то тронулся с места или появился: неподвижную карту пора обновить. */
let stir = false;
let since = 0;
/** Всё сменилось разом: другая сцена или прыжок во времени. */
export const shadowsAnew = () => {
  tick = 0;
  fresh = true;
};
ren.initRenderTarget(shown);
/** Другая сторона карты: на слабых видеокартах меньше. */
function remap() {
  edge = pace.shadow;
  for (const t of [front, back, shown]) {
    t.depthTexture!.dispose();
    t.dispose();
  }
  front = target();
  back = target();
  shown = target();
  ren.initRenderTarget(shown);
  sun.shadow.mapSize.set(edge, edge);
  shadowsAnew();
}
ren.shadowMap.render = (_lights: T.Light[], scene: T.Scene, cam: T.Camera) => {
  if (scene !== sc) return;
  if (edge !== pace.shadow) remap();
  // слабой видеокарте хватает теней через кадр
  if (++beat % pace.live && !fresh) return;
  if (tick-- <= 0) {
    census();
    tick = 12;
  }
  watch();
  const held = ren.getRenderTarget();
  sunAt.copy(sun.matrixWorld);
  aimAt.copy(sun.target.matrixWorld);
  const from = new T.Vector3().setFromMatrixPosition(sunAt);
  const at = new T.Vector3().setFromMatrixPosition(aimAt);
  const lag = fore.at.distanceTo(at);
  const turn = dir.copy(from).sub(at).normalize().dot(spot.copy(fore.from).sub(fore.at).normalize());
  const all = fresh || lag > 16 || turn < 0.998;
  if (all) step = 0;
  let whole = false;
  // стоим на месте, солнце почти не сдвинулось, ничего не изменилось: прошлая карта ещё верна
  since++;
  const calm =
    !all && !step && !stir && since < 90 && lag < (pace.lite ? 3.5 : 2) && turn > (pace.lite ? 0.99999 : 0.999998);
  // быстро едем: догоняем большими частями
  for (let n = calm ? 0 : all ? PARTS : lag > 5 ? 3 : 1; n > 0; n--) {
    if (!step) {
      stir = false;
      since = 0;
      rear.from.copy(from);
      rear.at.copy(at);
      dir.copy(from).sub(at).normalize();
      side.set(dir.z, 0, -dir.x).normalize();
      up.crossVectors(dir, side);
      gather(rear.at, side, up);
    }
    pass(back, rear, 1 << (BIT + step), !step, scene, cam);
    if (++step === PARTS) {
      step = 0;
      [front, back] = [back, front];
      [fore, rear] = [rear, fore];
      whole = true;
      if (!all) break;
    }
  }
  fresh = false;
  const any = measure(fore);
  restore(whole);
  pass(shown, fore, LIVE, false, scene, cam);
  for (let i = 0; i < 4; i++) was[i] = any ? now[i] : 0;
  sun.matrixWorld.copy(sunAt);
  sun.target.matrixWorld.copy(aimAt);
  ren.setRenderTarget(held);
};
