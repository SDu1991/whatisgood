/** Всё тяжёлое готовим заранее: шейдеры до первого кадра, модели понемногу, пока игрок в меню. */
import * as T from 'three';
import { target } from './post';
import { cam, ren, sc } from './render';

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
let list: T.BufferGeometry[] | null = null;
/** Передать видеокарте несколько моделей, которых ещё не было в кадре: потом поворот камеры не дёрнется. */
export function warmTick() {
  if (!list) {
    const all = new Set<T.BufferGeometry>();
    sc.traverse((m) => {
      if (m instanceof T.Mesh && !(m instanceof T.InstancedMesh)) all.add(m.geometry as T.BufferGeometry);
    });
    list = [...all].sort((a, b) => a.attributes.position.count - b.attributes.position.count);
  }
  if (!list.length) return;
  const held = ren.getRenderTarget();
  ren.setRenderTarget(tiny);
  for (let n = 0; n < 40000 && list.length;) {
    const g = list.pop()!;
    n += g.attributes.position.count;
    proxy.geometry = g;
    ren.render(room, eye);
  }
  ren.setRenderTarget(held);
}
