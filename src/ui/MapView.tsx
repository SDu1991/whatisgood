import { useEffect, useRef, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { PI } from '../game/core/math';
import { headFont, tr } from '../i18n';
import { SAINTS } from '../game/data';
import { gift, P, S } from '../game/state';
import { quest } from '../game/story/quests';
import { mapC } from '../game/world/ground';
import { HAMLET_HOUSES } from '../game/world/hamlets';
import { HALF, HAMLETS } from '../game/world/layout';
import { Hs } from '../game/world/villages';

const SIZE = 900;
const PLACES: [string, number, number, number?][] = [
  ['Липовка', -6, -24],
  ['Костёл', -2, -94, 36],
  ['Заречье', 168, -30],
  ['Рыбачье', -4, 108],
  ['Озеро', 5, 180],
  ['Тёмный лес', -150, 168],
  ['Глухая чаща', -280, 200, 32],
  ['Хижина брата Луки', -214, -58, 30],
  ['Мельница', 70, -56, 26],
  ['Пшеница', -66, 50, 26],
  ['Часовня', 84, 84, 26],
  ['Узкие врата', 0, -214, 36],
  ['Широкие врата', 232, -146, 30],
  ['Город Довольства', 200, -240, 36],
  ['Восточные холмы', 290, 130, 30],
  ['Южные луга', 210, 306, 32],
  ...HAMLETS.map((v): [string, number, number, number] => [v.name, v.x, v.z - 34, 30]),
];

/** near: крупно вокруг героя, иначе вся долина. */
function draw(x: CanvasRenderingContext2D, near: boolean) {
  const half = near ? 150 : HALF;
  const mid = (v: number) => (near ? Math.max(half - HALF, Math.min(HALF - half, v)) : 0);
  const [cx, cz] = [mid(P.x), mid(P.z)];
  const at = (X: number, Z: number) =>
    [((X - cx + half) / (half * 2)) * SIZE, ((Z - cz + half) / (half * 2)) * SIZE] as const;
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
  small.width = small.height = 420;
  const y = small.getContext('2d')!;
  y.imageSmoothingQuality = 'high';
  const px = mapC.width / (HALF * 2);
  y.filter = 'brightness(1.5) saturate(1.1)';
  y.drawImage(mapC, (cx - half + HALF) * px, (cz - half + HALF) * px, half * 2 * px, half * 2 * px, 0, 0, 420, 420);
  x.imageSmoothingQuality = 'high';
  x.drawImage(small, 0, 0, SIZE, SIZE);
  x.textAlign = 'center';
  x.lineJoin = 'round';
  Hs.forEach((h) => dot(h[0], h[1], '#d9775c', 7));
  HAMLET_HOUSES.forEach(([X, Z]) => dot(X, Z, '#d9775c', 6));
  dot(0, -72, '#6f9fc4', 12);
  for (const [name, X, Z, size = 42] of PLACES) {
    const t = tr(name);
    x.font = `700 ${size}px ${headFont()}, serif`;
    const pad = x.measureText(t).width / 2 + 14;
    const [px, py] = at(X, Z);
    if (px < 0 || py < 0 || px > SIZE || py > SIZE) continue;
    const left = Math.min(Math.max(px, pad), SIZE - pad);
    x.lineWidth = 8;
    x.strokeStyle = '#fffbf3';
    x.strokeText(t, left, py);
    x.fillStyle = '#38405f';
    x.fillText(t, left, py);
  }
  for (const s of SAINTS) dot(s.x, s.z, S.saints[s.id] ? '#ffcf5c' : '#b9b3c4', S.saints[s.id] ? 9 : 5);
  if (gift('ant')) S.lost?.forEach((l) => !l.g && dot(l.x, l.z, '#6fd3f2', 9));
  const q = quest();
  if (q.x !== undefined && q.z !== undefined) dot(q.x, q.z, '#ff7f6b', 12);
  x.save();
  x.translate(...at(P.x, P.z));
  x.scale(1.3, 1.3);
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
  const [near, setNear] = useState(false);
  useEffect(() => draw(ref.current!.getContext('2d')!, near), [near]);
  return (
    <Box sx={{ textAlign: 'center' }}>
      <canvas
        ref={ref}
        width={SIZE}
        height={SIZE}
        style={{ width: '100%', maxWidth: 'min(680px, 66vh)', margin: 'auto', borderRadius: 18 }}
      />
      <Button color="secondary" onClick={() => setNear(!near)} sx={{ mt: 1.25 }}>
        {near ? 'Вся долина' : 'Рядом со мной'}
      </Button>
      <Typography variant="body2" sx={{ mt: 1.25 }}>
        Красная точка: текущее дело. Золотые: найденные святые, серые: ещё не найденные.
        {gift('ant') && ' Голубые: потерянное.'}
      </Typography>
    </Box>
  );
}
