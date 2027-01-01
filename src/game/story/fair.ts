/** Широкие врата и Город Довольства за ними: вопрос у входа, толпа и музыка вдали. */
import { tone } from '../audio';
import { sc } from '../core/render';
import { ss } from '../core/math';
import { view } from '../hero';
import { P, RT, S, soul } from '../state';
import { ui } from '../store';
import { good } from '../soul';
import { say } from '../talk';
import { person, raise, walkAnim, wave, type Look, type Model, type Rig } from '../world/creatures';
import { BALLOONS, BOOTHS, fairAnim, GY, STAGE, SWING, TENT, WHEEL } from '../world/fair';
import { FAIR, gy, push } from '../world/layout';
import { skyU } from '../world/sky';
import { ending } from './endings';
import { it } from './spots';

const [FX, FZ] = FAIR;
/** Врата стоят поперёк дороги. За эту черту без ответа не пройти. */
const GATE = { x: 190, z: -146, half: 9 };
const RIM = 78;
/** Вопрос уже задан: снова спросим, когда герой отойдёт от врат. */
let asked = false;
function askGate() {
  asked = true;
  P.mv = 0;
  say(
    'Широкие врата',
    'Музыка, огни, запах карамели. Привратник улыбается: «С мешком? Конечно, с мешком! У нас все с мешками. Ничего менять не надо. Никогда».\n\nВойти?',
    [
      ['Войти', () => ending('wide')],
      [
        'Повернуть назад',
        () => {
          P.yaw = view.yaw = 0;
          if (S.stones.length && S.d.turn === undefined) {
            S.d.turn = 1;
            good('turn', 'Шаг назад от широких врат', 4);
          }
        },
      ],
    ],
  );
}
it(183.6, -140.6, 3.4, () => 'Широкие врата', askGate);
/** Город Довольства виден с дороги, но внутрь ведёт только ответ у врат. */
function gateTick() {
  const d = Math.hypot(P.x - FX, P.z - FZ);
  const z = GATE.z + 3.4;
  const atGate = Math.abs(P.x - GATE.x) < GATE.half + 4 && P.z < z && P.z > GATE.z - 30;
  if (!atGate && d > RIM) {
    if (P.z > GATE.z + 6.5 || Math.hypot(P.x - GATE.x, P.z - GATE.z) > 15) asked = false;
    return;
  }
  if (atGate || d < RIM - 12) {
    // сохранение могло остаться внутри города
    if (!atGate) P.x = GATE.x;
    P.z = z;
  } else {
    P.x = FX + ((P.x - FX) / d) * RIM;
    P.z = FZ + ((P.z - FZ) / d) * RIM;
  }
  P.y = Math.max(gy(P.x, P.z), P.y);
  if (!asked && !ui().dialog && !P.lock) askGate();
}

/* ---------- толпа ---------- */
interface Guest {
  m: Model<Rig>;
  kind: 'walk' | 'dance' | 'stand' | 'sit';
  x: number;
  z: number;
  ry: number;
  r: number;
  a: number;
  v: number;
  ph: number;
}
const crowd: Guest[] = [];
const CLOTH = [0xd8443c, 0xe8b23c, 0x2f9c9a, 0xe86a96, 0x3f6fc4, 0x7fb84a, 0x7a4a9c, 0xf08a3c, 0xf2ead8];
const HAIR = [0x6a4a36, 0xb5703a, 0x3a302c, 0xd9b070, 0x8a5a3a, 0xc9c2b8];
const SKIN = [0xf7d5b8, 0xeec3a0, 0xd9a47c, 0xa87450];
const guest = (i: number, o: Partial<Guest> & { kind: Guest['kind'] }, look: Look = {}) => {
  const m = person({
    c: CLOTH[(i * 5) % 9],
    c2: CLOTH[(i * 7 + 3) % 9],
    hair: HAIR[i % 6],
    skin: SKIN[i % 4],
    long: i % 2,
    hat: i % 5 === 0 ? CLOTH[(i + 4) % 9] : undefined,
    s: i % 6 === 4 ? 0.68 : 0.92 + (i % 3) * 0.05,
    ...look,
  });
  m.visible = false;
  sc.add(m);
  crowd.push({ m, x: 0, z: 0, ry: 0, r: 0, a: 0, v: 0, ph: i * 1.7, ...o });
};
// гуляют по двум кругам, танцуют парами у помоста, стоят в очередях, торгуют
for (let i = 0; i < 9; i++)
  guest(i, { kind: 'walk', r: i % 2 ? 13.5 : 19.5, a: i * 0.7, v: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.25) });
for (let i = 0; i < 4; i++)
  for (const s of [0, 1])
    guest(
      20 + i * 2 + s,
      { kind: 'dance', x: -29 + (i % 2) * 5, z: 24 + Math.floor(i / 2) * 5 - (i % 2) * 2, a: s * Math.PI, r: 0.55 },
      { long: s },
    );
(
  [
    [WHEEL.x + 3.4, WHEEL.z + 7.6, Math.PI],
    [WHEEL.x + 4.8, WHEEL.z + 8, Math.PI],
    [SWING.x - 3.2, SWING.z + 6.4, 2.6],
    [25, 24.4, 1.57],
    [3, 7.9, 3.1],
    [BOOTHS.rings[0] - 2.6, BOOTHS.rings[1] - 2.2, 0.5],
    [-28.6, 11.4, 2.9],
  ] as [number, number, number][]
).forEach(([x, z, ry], i) => guest(40 + i, { kind: 'stand', x, z, ry }));
const seller = (b: number[], i: number, look: Look) =>
  guest(i, { kind: 'stand', x: b[0] - Math.sin(b[2]) * 0.55, z: b[1] - Math.cos(b[2]) * 0.55, ry: b[2] }, look);
seller(BOOTHS.sweet, 60, { c: 0xfff3dc, apron: 0xe86a96, hat: 0xfff3dc });
seller(BOOTHS.rings, 61, { c: 0x2f9c9a, beard: 0x6a4a36, hat: 0x3a4a86 });
seller(BOOTHS.luck, 62, { c: 0x7a4a9c, hat: 0x2a2430, beard: 0x2a2430 });
seller(BOOTHS.toys, 63, { c: 0x3f6fc4, hair: 0xd8d2c6, beard: 0xd8d2c6 });
guest(64, { kind: 'stand', x: BALLOONS[0], z: BALLOONS[1], ry: 0.4 }, { c: 0xe8b23c, hat: 0xd8443c });
guest(
  65,
  { kind: 'stand', x: TENT.x + 2.2, z: TENT.z + 12.4, ry: 0 },
  { c: 0xe8b23c, c2: 0x7a2f3c, hat: 0x7a2f3c, beard: 0x3a302c },
);
guest(
  66,
  { kind: 'stand', x: 182.4 - FX, z: -141.6 - FZ, ry: 0.5 },
  { c: 0x7a2f3c, c2: 0xe8b23c, hat: 0xe8b23c, beard: 0xb5703a },
);
for (let i = 0; i < 3; i++) {
  // музыканты на помосте
  const u = (i - 1) * 2.1,
    ry = 2.2;
  guest(
    70 + i,
    {
      kind: 'stand',
      x: STAGE.x + Math.cos(ry) * u + Math.sin(ry) * 0.4,
      z: STAGE.z - Math.sin(ry) * u + Math.cos(ry) * 0.4,
      ry,
      r: 0.86,
    },
    { c: 0x3a4a86, c2: 0xe8b23c, hat: 0xd8443c, s: 1 },
  );
}
const band = crowd.slice(-3);

const WALTZ = [
  392, 494, 587, 587, 0, 784, 784, 0, 587, 587, 0, 494, 440, 494, 523, 494, 440, 392, 330, 392, 440, 392, 0, 0,
];
let beat = 0;
let beatIn = 0;
const p = { x: 0, z: 0 };
export function fairTick(dt: number) {
  if (RT.playing) gateTick();
  const d = Math.hypot(P.x - FX, P.z - FZ);
  const near = d < 290;
  const dark = skyU.n.value;
  fairAnim(RT.time, dt, near, dark);
  for (const n of crowd) {
    const close = d < 130;
    n.m.visible = close;
    if (!close) continue;
    let x = n.x,
      z = n.z,
      y = 0,
      ry = n.ry,
      k = 0;
    if (n.kind === 'walk') {
      n.a += (n.v * dt) / n.r;
      x = Math.cos(n.a) * n.r;
      z = Math.sin(n.a) * n.r;
      ry = -n.a + (n.v < 0 ? Math.PI : 0);
      n.ph += Math.abs(n.v) * dt * 2.4;
      k = 0.8;
    } else if (n.kind === 'dance') {
      const t = RT.time * 1.7 + n.x;
      x += Math.cos(t + n.a) * n.r;
      z += Math.sin(t + n.a) * n.r;
      ry = -(t + n.a) - Math.PI / 2;
      y = Math.abs(Math.sin(RT.time * 3.9 + n.x)) * 0.09;
      n.ph += dt * 6;
      k = 0.35;
    } else if (n.r) y = n.r;
    p.x = FX + x;
    p.z = FZ + z;
    if (n.kind === 'walk') push(p, 0.3);
    const toHero = Math.hypot(P.x - p.x, P.z - p.z);
    if (n.kind === 'stand' && toHero < 5 && !band.includes(n)) ry = Math.atan2(P.x - p.x, P.z - p.z);
    n.m.position.set(p.x, GY + y, p.z);
    n.m.rotation.y = ry;
    walkAnim(n.m, n.ph, k);
    const { body } = n.m.parts;
    if (n.kind === 'dance') {
      raise(n.m, 'L', -1.15, -0.45);
      raise(n.m, 'R', -1.15, -0.45);
    } else if (band.includes(n)) {
      raise(n.m, 'L', -0.75, -1.35);
      raise(n.m, 'R', -0.45, -1.25 + Math.sin(RT.time * 7 + n.ph) * 0.35);
      body.rotation.z = Math.sin(RT.time * 3.9) * 0.05;
    } else if (n.kind === 'stand') {
      body.rotation.z = Math.sin(RT.time * 1.2 + n.ph) * 0.02;
      if (toHero < 9) wave(n.m, RT.time * 6 + n.ph);
    }
  }
  // вальс слышен ещё с дороги
  if (d < 150 && RT.playing) {
    beatIn -= dt;
    if (beatIn < 0) {
      beatIn = 0.27;
      const v = 0.045 * ss(150, 30, d) * (soul() < -30 ? 0.7 : 1);
      const note = WALTZ[beat % WALTZ.length];
      if (note) tone(note, 0.34, v, 'triangle');
      if (beat % 3 === 0) tone([196, 147, 165, 147][Math.floor(beat / 6) % 4], 0.3, v * 1.1, 'sine');
      else tone([494, 440, 494, 440][Math.floor(beat / 6) % 4], 0.12, v * 0.35, 'triangle');
      beat++;
    }
  }
}
