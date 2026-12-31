import { useRef, useState } from 'react';
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { SFX } from '../game/audio';
import { PI } from '../game/core/math';
import { MYST, PRAY } from '../game/data';
import { S } from '../game/state';
import { toast } from '../game/store';
import { good } from '../game/soul';

/** Шагов в десятке: Отче наш, десять «Радуйся», Слава Отцу. */
const STEPS = 12;
/** Начатый розарий остаётся на месте, если закрыть окно. */
const saved = { set: -1, step: 0 };

function Beads({ step, decade, k, done }: { step: number; decade: number; k: number; done: boolean }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 300 300"
      aria-hidden
      sx={{ width: '100%', maxWidth: { xs: 140, sm: 300 }, mx: 'auto' }}
    >
      <circle cx="150" cy="150" r="118" fill="none" stroke="#e4d9c4" strokeWidth="2" />
      {Array.from({ length: 55 }, (_, i) => {
        const d = Math.floor(i / 11);
        const n = i % 11;
        const a = (i / 55) * 2 * PI - PI / 2 + 0.06;
        const said = d * STEPS + n < step;
        const now = !done && d === decade && n === Math.min(k, 10);
        return (
          <circle
            key={i}
            cx={150 + Math.cos(a) * 118}
            cy={150 + Math.sin(a) * 118}
            r={(n ? 5 : 8) + (now ? 3 : 0)}
            fill={now ? '#e8697e' : said ? '#ffcf5c' : '#c3d0ec'}
          />
        );
      })}
      <path d="M145 128h10v14h13v9h-13v28h-10v-28h-13v-9h13z" fill="#ffcf5c" />
      <text x="150" y="212" fill="#38405f" fontSize="17" textAnchor="middle">
        {done ? 5 : decade} из 5
      </text>
    </Box>
  );
}

export function Rosary() {
  const today = new Date().getDay();
  const usual = MYST.findIndex((m) => m.d.includes(today));
  if (saved.set < 0) saved.set = usual;
  const [, redraw] = useState(0);
  const pressed = useRef(0);
  const { set, step } = saved;
  const mysteries = MYST[set];
  const decade = Math.min(4, Math.floor(step / STEPS));
  const k = step % STEPS;
  const done = step >= 5 * STEPS;
  const prayer = k === 0 ? PRAY[0] : k === 11 ? PRAY[2] : PRAY[1];
  const update = (next: Partial<typeof saved>) => {
    Object.assign(saved, next);
    redraw((n) => n + 1);
  };
  const bead = () => {
    if (done) return update({ step: 0 });
    if (performance.now() - pressed.current < 350) return;
    pressed.current = performance.now();
    SFX.bead(k);
    if ((step + 1) % STEPS === 0) {
      S.ros++;
      const n = (S.d.dec = (S.d.dec ?? 0) + 1);
      good('decade', 'Десяток розария: ' + mysteries.m[decade][0], n > 5 ? 0 : 5);
      if (step + 1 === 5 * STEPS) SFX.free();
    }
    update({ step: step + 1 });
  };
  const pick = (i: number | null) => {
    if (i === null || i === set) return;
    if (k === 0) update({ set: i, step: 0 });
    else toast('Сначала закончи начатый десяток');
  };
  return (
    <Stack sx={{ gap: 2 }}>
      <ToggleButtonGroup exclusive fullWidth value={set} onChange={(_, v: number | null) => pick(v)}>
        {MYST.map((m, i) => (
          <ToggleButton key={m.n} value={i} sx={{ px: 0.5, fontSize: { xs: 13.5, sm: 16 } }}>
            {m.n}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '300px 1fr' }, gap: 2.5, alignItems: 'center' }}
      >
        <Beads step={step} decade={decade} k={k} done={done} />
        <Stack sx={{ gap: 1.25 }}>
          {done ? (
            <>
              <Typography variant="h3">Весь розарий</Typography>
              <Typography>Пять десятков прочитаны. Тихо и хорошо.</Typography>
            </>
          ) : (
            <>
              <Typography variant="h3">
                {decade + 1}. {mysteries.m[decade][0]}
              </Typography>
              <Typography variant="body2">{mysteries.m[decade][1]}</Typography>
              <Typography sx={{ fontWeight: 600 }}>
                {prayer.name}
                {k > 0 && k < 11 ? `, ${k} из 10` : ''}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                {prayer.txt}
              </Typography>
            </>
          )}
          <Button
            size="large"
            autoFocus
            onClick={bead}
            sx={{ minHeight: 58, position: 'sticky', bottom: 0, boxShadow: '0 0 0 12px #fffbf3' }}
          >
            {done ? 'Начать снова' : 'Следующая бусина'}
          </Button>
        </Stack>
      </Box>
      <Typography variant="body2" color="text.secondary">
        Сегодня по обычаю читают {MYST[usual].n.toLowerCase()} тайны. Можно остановиться после любого десятка.
      </Typography>
    </Stack>
  );
}
