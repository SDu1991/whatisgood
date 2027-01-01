import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { PI } from '../game/core/math';
import { SAINTS } from '../game/data';
import { gift, P, S } from '../game/state';
import { quest } from '../game/story/quests';
import { mapC } from '../game/world/ground';
import { HALF } from '../game/world/layout';
import { Hs } from '../game/world/villages';

const SIZE = 900;
const PLACES: [string, number, number, number?][] = [
  ['Липовка', 0, -22],
  ['Храм', 0, -86],
  ['Заречье', 150, -32],
  ['Рыбачье', -14, 82],
  ['Озеро', 5, 178],
  ['Тёмный лес', -140, 100],
  ['Хижина брата Луки', -168, -56, 27],
  ['Мельница', 56, -44, 27],
  ['Поле', 64, 40],
  ['Часовня', 64, 92, 27],
  ['Узкие врата', 0, -208],
  ['Широкие врата', 188, -160],
];

function draw(x: CanvasRenderingContext2D) {
  const at = (X: number, Z: number) => [((X + HALF) / (HALF * 2)) * SIZE, ((Z + HALF) / (HALF * 2)) * SIZE] as const;
  const dot = (X: number, Z: number, c: string, r = 8) => {
    x.beginPath();
    x.arc(...at(X, Z), r, 0, 7);
    x.fillStyle = c;
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#fffbf3';
    x.stroke();
  };
  // карта мира сделана с мелким шумом: размываем её до мягкой акварели
  const small = document.createElement('canvas');
  small.width = small.height = 260;
  const y = small.getContext('2d')!;
  y.imageSmoothingQuality = 'high';
  y.drawImage(mapC, 0, 0, 260, 260);
  x.imageSmoothingQuality = 'high';
  x.drawImage(small, 0, 0, SIZE, SIZE);
  x.textAlign = 'center';
  x.lineJoin = 'round';
  Hs.forEach((h) => dot(h[0], h[1], '#d9775c', 7));
  dot(0, -72, '#6f9fc4', 12);
  for (const [t, X, Z, size = 36] of PLACES) {
    x.font = `700 ${size}px Philosopher, serif`;
    const half = x.measureText(t).width / 2 + 14;
    const [px, py] = at(X, Z);
    const left = Math.min(Math.max(px, half), SIZE - half);
    x.lineWidth = 8;
    x.strokeStyle = '#fffbf3';
    x.strokeText(t, left, py);
    x.fillStyle = '#38405f';
    x.fillText(t, left, py);
  }
  for (const s of SAINTS) if (S.saints[s.id]) dot(s.x, s.z, '#ffcf5c', 8);
  if (gift('ant')) S.lost?.forEach((l) => !l.g && dot(l.x, l.z, '#6fd3f2', 9));
  const q = quest();
  if (q.x !== undefined && q.z !== undefined) dot(q.x, q.z, '#ff7f6b', 12);
  x.save();
  x.translate(...at(P.x, P.z));
  x.rotate(PI - P.yaw);
  x.beginPath();
  x.moveTo(0, -20);
  x.lineTo(14, 15);
  x.lineTo(0, 8);
  x.lineTo(-14, 15);
  x.closePath();
  x.fillStyle = '#e8697e';
  x.fill();
  x.lineWidth = 4;
  x.strokeStyle = '#fff';
  x.stroke();
  x.restore();
}

export function MapView() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => draw(ref.current!.getContext('2d')!), []);
  return (
    <Box sx={{ textAlign: 'center' }}>
      <canvas
        ref={ref}
        width={SIZE}
        height={SIZE}
        style={{ width: '100%', maxWidth: 'min(620px, 72vh)', margin: 'auto', borderRadius: 18 }}
      />
      <Typography variant="body2" sx={{ mt: 1.25 }}>
        Красная точка: текущее дело. Золотые: найденные святые.{gift('ant') && ' Голубые: потерянное.'}
      </Typography>
    </Box>
  );
}
