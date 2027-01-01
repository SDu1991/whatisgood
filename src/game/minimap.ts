/** Миникарта: рисуется прямо в холст, который даёт интерфейс. */
import { PI } from './core/math';
import { P } from './state';
import { quest } from './story/quests';
import { hurt, villagers } from './story/villagers';
import { HALF } from './world/layout';
import { mapC } from './world/ground';
import { view } from './hero';

/** Элементы, которые движутся каждый кадр мимо React. */
export const live = { mini: null as HTMLCanvasElement | null, marker: null as HTMLElement | null };

export function drawMini() {
  const x = live.mini?.getContext('2d');
  if (!x) return;
  const W = 220;
  x.save();
  x.clearRect(0, 0, W, W);
  x.translate(W / 2, W / 2);
  x.rotate(view.yaw - PI);
  x.scale(1.3, 1.3);
  x.drawImage(mapC, -(P.x + HALF) * 2, -(P.z + HALF) * 2);
  const dot = (X: number, Z: number, c: string, r: number) => {
    x.beginPath();
    x.arc((X - P.x) * 2, (Z - P.z) * 2, r, 0, 7);
    x.fillStyle = c;
    x.fill();
  };
  for (const n of villagers)
    if (n.model.visible)
      dot(n.x, n.z, hurt(n) ? '#a58cc4' : n.badge.visible ? '#ffcf4a' : '#fff', n.badge.visible ? 7 : 4);
  dot(0, -72, '#fff', 7);
  const q = quest();
  if (q.x !== undefined && q.z !== undefined) {
    let dx = q.x - P.x;
    let dz = q.z - P.z;
    const l = Math.hypot(dx, dz);
    if (l > 34) {
      dx *= 34 / l;
      dz *= 34 / l;
    }
    dot(P.x + dx, P.z + dz, '#ff7f6b', 8);
  }
  x.restore();
  x.fillStyle = '#e8697e';
  x.strokeStyle = '#fff';
  x.lineWidth = 3;
  x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(110, 95);
  x.lineTo(121, 122);
  x.lineTo(110, 116);
  x.lineTo(99, 122);
  x.closePath();
  x.fill();
  x.stroke();
}
