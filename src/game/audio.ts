/** Звук: всё синтезируется на лету, файлов нет. */
import { rr } from './core/math';
import { S, soul } from './state';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Браузер разрешает звук только после первого действия игрока. */
export function wakeAudio() {
  if (ctx || S.mute) return;
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}
export function tone(f: number, d = 0.3, v = 0.12, type: OscillatorType = 'sine', at = 0, to?: number) {
  if (!ctx || !master || S.mute) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const a = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(v, t + 0.012);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a);
  a.connect(master);
  o.start(t);
  o.stop(t + d + 0.05);
}
const chord = (notes: number[], d: number, v: number, step: number) =>
  notes.forEach((f, i) => tone(f, d, v, 'sine', i * step));
export const SFX = {
  coin() {
    tone(990, 0.12, 0.09, 'triangle');
    tone(1480, 0.22, 0.09, 'triangle', 0.07);
  },
  good: () => chord([523, 659, 784, 1046], 0.7, 0.08, 0.09),
  sin() {
    tone(120, 0.9, 0.3, 'sine', 0, 48);
    tone(233, 0.8, 0.05, 'sawtooth', 0.02, 196);
  },
  pick: () => tone(620, 0.09, 0.09, 'triangle', 0, 880),
  chop: () => tone(190, 0.12, 0.25, 'square', 0, 70),
  step: () => tone(110 + Math.random() * 30, 0.05, 0.05, 'triangle'),
  splash: (n = 1) => tone(rr(300, 380), 0.16 * n, 0.035 * n, 'triangle', 0, 120),
  bell(n = 3) {
    const loud = [0.16, 0.1, 0.06, 0.05, 0.03];
    for (let i = 0; i < n; i++) [196, 392, 494, 588, 784].forEach((f, k) => tone(f, 3.2, loud[k], 'sine', i * 1.5));
  },
  bead: (k: number) => tone([392, 440, 494, 587, 659][k % 5], 0.6, 0.06),
  no: () => tone(180, 0.18, 0.08, 'triangle', 0, 130),
  caw() {
    tone(520, 0.2, 0.08, 'sawtooth', 0, 330);
    tone(500, 0.24, 0.08, 'sawtooth', 0.28, 300);
  },
  free: () => chord([262, 330, 392, 523, 659, 784, 1046], 1.8, 0.07, 0.12),
};
let wait = 0;
/** Тихий фон: аккорды зависят от того, что на душе. */
export function ambience(dt: number) {
  wait -= dt;
  if (wait > 0 || !ctx) return;
  wait = 6.5;
  const s = soul();
  const set =
    s >= -10
      ? [
          [196, 247, 294],
          [262, 330, 392],
          [220, 262, 330],
          [294, 370, 440],
        ]
      : [
          [196, 233, 277],
          [175, 208, 262],
        ];
  set[Math.floor(Math.random() * set.length)].forEach((f, i) => tone(f * (s > 45 ? 2 : 1), 6, 0.018, 'sine', i * 0.5));
  if (S.t > 0.25 && S.t < 0.75 && s > -30)
    for (let i = 0; i < 4; i++) tone(rr(2100, 3300), 0.12, 0.012, 'sine', rr(0, 5), rr(2500, 3800));
}
