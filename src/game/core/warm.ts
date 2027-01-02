/** Всё тяжёлое готовим заранее: шейдеры до первого кадра, модели понемногу, пока игрок в меню. */
import * as T from 'three';
import { target } from './post';
import { cam, fog, ren, sc } from './render';

/** Собрать шейдеры всего мира, не останавливая страницу. */
export async function prime() {
  const held = ren.getRenderTarget();
  ren.setRenderTarget(target());
  sc.updateMatrixWorld();
  const ready = ren.compileAsync(sc, cam);
  ren.setRenderTarget(held);
  await Promise.race([ready, new Promise((r) => setTimeout(r, 6000))]);
}

const tiny = new T.WebGLRenderTarget(1, 1);
const plain = new T.MeshBasicMaterial({ colorWrite: false });
const eye = new T.Camera();
const room = new T.Scene();
const proxy = new T.Mesh(new T.BufferGeometry(), plain);
proxy.frustumCulled = false;
room.add(proxy);
/** Неподвижная модель мира: в памяти видеокарты она лежит, только пока герой рядом. */
interface Piece {
  m: T.Mesh;
  at: T.Vector3;
  r: number;
  /** Геометрии, которые уже у видеокарты: издали модель рисуется упрощённой. */
  held: Set<T.BufferGeometry>;
}
/** За сколько метров до тумана готовим и насколько позже забываем. */
const AHEAD = 70;
const BEHIND = 110;
/** Мелочь дешевле держать всегда. */
const SMALL = 1500;
let pieces: Piece[] | null = null;
const big = new Set<T.Object3D>();
const mid = new T.Vector3();
/** Грибы, вёдра, птицы и прочая мелочь: издали это пара точек, а работы как на целый дом. */
function specks(x: number, z: number) {
  sc.traverseVisible((m) => {
    if (!(m instanceof T.Mesh) || m instanceof T.InstancedMesh || big.has(m) || m.userData.grove || m.userData.land)
      return;
    const g = m.geometry as T.BufferGeometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const { center, radius } = g.boundingSphere!;
    const e = m.matrixWorld.elements;
    const r = radius * Math.hypot(e[0], e[1], e[2]);
    mid.copy(center).applyMatrix4(m.matrixWorld);
    if (Math.hypot(mid.x - x, mid.z - z) > Math.min(70 + r * 170, fog.far + r)) m.layers.disable(0);
    else m.layers.enable(0);
  });
}
let rest: T.BufferGeometry[] = [];
let wait = 0;
let queue: Piece[] = [];
let [wasX, wasZ] = [1e9, 0];
function survey() {
  const users = new Map<T.BufferGeometry, T.Mesh[]>();
  sc.traverse((m) => {
    if (!(m instanceof T.Mesh) || m instanceof T.InstancedMesh || m.userData.grove) return;
    const g = m.geometry as T.BufferGeometry;
    const u = users.get(g);
    if (u) u.push(m);
    else users.set(g, [m]);
  });
  pieces = [];
  for (const [g, [m, twin]] of users) {
    // земля видна всегда: её дальние холмы стоят в дымке
    let still = !twin && !m.userData.land && g.attributes.position.count > SMALL;
    // люди, звери и всё, что входит в них, ходит по миру
    for (let o: T.Object3D | null = m; o && o !== sc; o = o.parent)
      if ((o !== m && !o.userData.fixed) || o.userData.moves) still = false;
    if (!still) {
      rest.push(g);
      continue;
    }
    if (!g.boundingSphere) g.computeBoundingSphere();
    const { center, radius } = g.boundingSphere!;
    big.add(m);
    pieces.push({ m, at: center.clone().applyMatrix4(m.matrixWorld), r: radius, held: new Set() });
  }
  rest.sort((a, b) => a.attributes.position.count - b.attributes.position.count);
}
/**
 * Передать видеокарте несколько моделей, которых ещё не было в кадре: потом поворот камеры не дёрнется.
 * Большие модели грузятся по мере приближения героя, а оставшиеся далеко позади освобождают память.
 * spot: где герой окажется после меню.
 */
export function warmTick(spot?: number[] | null) {
  if (!pieces) survey();
  const { x, z } = cam.position;
  // внутри истории большой мир ждёт как есть
  if (x > 1000) return;
  if (wait-- <= 0 || Math.hypot(x - wasX, z - wasZ) > 8) {
    wait = 20;
    [wasX, wasZ] = [x, z];
    queue = [];
    const gap = new Map<Piece, number>();
    for (const p of pieces!) {
      let d = Math.hypot(p.at.x - x, p.at.z - z);
      // за туманом постройку не видно: камера её пропускает, остаются только бледные холмы
      if (d - p.r > fog.far + 9) p.m.layers.disable(0);
      else p.m.layers.enable(0);
      if (spot) d = Math.min(d, Math.hypot(p.at.x - spot[0], p.at.z - spot[1]));
      d -= p.r + fog.far;
      if (d > BEHIND) {
        for (const g of p.held) g.dispose();
        p.held.clear();
      } else {
        const g = p.m.geometry;
        if (p.held.has(g)) continue;
        if (d < 0 && p.m.visible && !spot) p.held.add(g);
        else if (d < AHEAD) {
          gap.set(p, d);
          queue.push(p);
        }
      }
    }
    specks(x, z);
    queue.sort((a, b) => gap.get(b)! - gap.get(a)!);
  }
  if (!rest.length && !queue.length) return;
  const held = ren.getRenderTarget();
  ren.setRenderTarget(tiny);
  for (let n = 0; n < 40000 && (rest.length || queue.length);) {
    const p = queue.pop();
    const g = p ? p.m.geometry : rest.pop()!;
    p?.held.add(g);
    n += g.attributes.position.count;
    proxy.geometry = g;
    ren.render(room, eye);
  }
  ren.setRenderTarget(held);
}
/** Для проверок: сколько больших моделей сейчас у видеокарты. */
export const loaded = () => pieces!.filter((p) => p.held.size).length + '/' + pieces!.length;
