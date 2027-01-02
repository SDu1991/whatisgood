/** Искры добрых дел, дождь и цветы на следах. */
import * as T from 'three';
import { rr } from './core/math';
import { matW } from './core/paint';
import { coarse, sc } from './core/render';
import { M4 } from './core/shapes';
import { P, RT } from './state';
import { hAt, inNave, WY } from './world/layout';
import { gF, NONE } from './world/nature';

const COUNT = 90;
const pos = new Float32Array(COUNT * 3);
const vel = Array.from({ length: COUNT }, () => [0, 0, 0, 0]);
for (let i = 0; i < COUNT; i++) pos[i * 3 + 1] = -99;
const sparkG = new T.BufferGeometry();
sparkG.setAttribute('position', new T.BufferAttribute(pos, 3));
const dot = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, '#fff');
  f.addColorStop(0.3, '#ffeaa8');
  f.addColorStop(1, 'rgba(255,214,120,0)');
  x.fillStyle = f;
  x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
})();
const sparks = new T.Points(
  sparkG,
  new T.PointsMaterial({ map: dot, size: 0.34, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
);
sparks.frustumCulled = false;
sc.add(sparks);
let next = 0;
export function sparkle(n = 26) {
  for (let i = 0; i < n; i++) {
    next = (next + 1) % COUNT;
    const a = Math.random() * 7;
    const r = rr(0.2, 0.9);
    pos.set([P.x + Math.cos(a) * r, P.y + rr(0.1, 1.4), P.z + Math.sin(a) * r], next * 3);
    vel[next] = [Math.cos(a) * 0.5, rr(0.8, 2), Math.sin(a) * 0.5, rr(1, 2)];
  }
}

/** Круги на воде. */
const RINGS = 14;
const ringG = new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2);
const rings = Array.from({ length: RINGS }, () => {
  const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  m.visible = false;
  m.userData.moves = true;
  m.renderOrder = 4;
  sc.add(m);
  return { m, age: 9 };
});
let ring = 0;
export function ripple(n = 1) {
  for (let i = 0; i < n; i++) {
    const r = rings[(ring = (ring + 1) % RINGS)];
    r.age = -i * 0.16;
    r.m.position.set(P.x, WY + 0.05, P.z);
  }
}
function ringsTick(dt: number) {
  for (const r of rings) {
    if (r.age > 1.6) continue;
    r.age += dt;
    r.m.visible = r.age > 0 && r.age < 1.6;
    r.m.scale.setScalar(0.25 + Math.max(0, r.age) * 0.75);
    (r.m.material as T.MeshBasicMaterial).opacity = 0.26 * Math.max(0, 1 - r.age / 1.6);
  }
}

const DROPS = coarse ? 350 : 700;
const drops = new Float32Array(DROPS * 6);
for (let i = 0; i < DROPS; i++) {
  const x = rr(-16, 16);
  const y = rr(0, 14);
  const z = rr(-16, 16);
  drops.set([x, y, z, x + 0.06, y + 0.5, z], i * 6);
}
const rainG = new T.BufferGeometry();
rainG.setAttribute('position', new T.BufferAttribute(drops, 3));
const rain = new T.LineSegments(rainG, new T.LineBasicMaterial({ color: 0xdcecff, transparent: true, opacity: 0.5 }));
rain.frustumCulled = false;
rain.visible = false;
sc.add(rain);

const flakes = new T.BufferAttribute(
  new Float32Array(Array.from({ length: coarse ? 900 : 1500 }, (_, i) => (i % 3 === 1 ? rr(0, 12) : rr(-15, 15)))),
  3,
);
const snow = new T.Points(
  new T.BufferGeometry().setAttribute('position', flakes),
  new T.PointsMaterial({ map: dot, size: 0.2, transparent: true, depthWrite: false, color: 0xffffff }),
);
snow.frustumCulled = false;
snow.visible = false;
sc.add(snow);

const PRINTS = 70;
const prints = new T.InstancedMesh(gF, matW, PRINTS);
prints.frustumCulled = false;
for (let i = 0; i < PRINTS; i++) prints.setMatrixAt(i, NONE);
// не рисуем цветы, которых ещё нет
prints.count = 0;
sc.add(prints);
let print = 0;
/** Когда на душе светло, за героем распускаются цветы. */
export function flowerPrint() {
  print = (print + 1) % PRINTS;
  prints.setMatrixAt(
    print,
    M4(P.x + rr(-0.4, 0.4), hAt(P.x, P.z) - 0.02, P.z + rr(-0.4, 0.4), 0, rr(0, 6), 0, rr(0.8, 1.3)),
  );
  prints.count = Math.max(prints.count, print + 1);
  prints.instanceMatrix.needsUpdate = true;
}

export function effectsTick(dt: number) {
  ringsTick(dt);
  vel.forEach((v, i) => {
    if (v[3] <= 0) return;
    v[3] -= dt;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += v[k] * dt;
    if (v[3] <= 0) pos[i * 3 + 1] = -99;
  });
  sparkG.attributes.position.needsUpdate = true;
  const falls = RT.stage ? RT.stage.rain : RT.rain;
  snow.visible = falls === 3;
  if (snow.visible) {
    snow.position.set(P.x, P.y, P.z);
    const a = flakes.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] += Math.sin(RT.time + i) * dt * 0.4;
      a[i + 1] -= dt * 1.6;
      if (a[i + 1] < 0) a[i + 1] += 12;
    }
    flakes.needsUpdate = true;
  }
  rain.visible = falls === 2 && !inNave(P.x, P.z);
  if (!rain.visible) return;
  rain.position.set(P.x, P.y, P.z);
  for (let i = 0; i < DROPS; i++) {
    let y = drops[i * 6 + 1] - dt * 17;
    if (y < 0) y += 14;
    drops[i * 6 + 1] = y;
    drops[i * 6 + 4] = y + 0.5;
  }
  rainG.attributes.position.needsUpdate = true;
}
