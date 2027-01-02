import { useRef, useState } from 'react';
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { SFX } from '../game/audio';
import { FATIMA, MYST, PRAY, SIGN } from '../game/data';
import { S } from '../game/state';
import { toast } from '../game/store';
import { good } from '../game/soul';
import { DECADE, Dot, INTRO, LAST, LEGEND, RosaryBeads } from './RosaryBeads';

/** Начатый розарий остаётся на месте, если закрыть окно. */
const saved = { set: -1, step: 0 };
const text = (id: string) => PRAY.find((p) => p.id === id)!;
/** О чём просят на трёх бусинах у креста. */
const ASKING = ['Просим о вере.', 'Просим о надежде.', 'Просим о любви.'];

interface Page {
  title: string;
  /** Размышление или просьба. */
  note?: string;
  name: string;
  count?: string;
  texts: string[];
}
/** Что читают на этом шаге. */
function page(step: number, tales: string[][]): Page {
  const [our, hail, glory] = ['otche', 'ave', 'gloria'].map(text);
  if (step === 0)
    return {
      title: 'Начало розария',
      note: 'Возьми в руку крест.',
      name: 'Символ веры',
      texts: [SIGN, text('credo').txt],
    };
  if (step === LAST)
    return {
      title: 'Завершение',
      note: 'Возьми в руку медальон.',
      name: 'Славься, Царица',
      texts: [text('salve').txt, SIGN],
    };
  if (step < INTRO) {
    const title = 'Начало розария';
    if (step === 1) return { title, name: our.name, texts: [our.txt] };
    if (step === 5) return { title, name: glory.name, texts: [glory.txt] };
    return { title, note: ASKING[step - 2], name: hail.name, count: `${step - 1} из 3`, texts: [hail.txt] };
  }
  const d = Math.floor((step - INTRO) / DECADE);
  const k = (step - INTRO) % DECADE;
  const about = { title: `${d + 1}. ${tales[d][0]}`, note: tales[d][1] };
  if (k === 0) return { ...about, name: our.name, texts: [our.txt] };
  if (k === 11) return { ...about, name: glory.name, texts: [glory.txt, FATIMA] };
  return { ...about, name: hail.name, count: `${k} из 10`, texts: [hail.txt] };
}

export function Rosary() {
  const today = new Date().getDay();
  const usual = MYST.findIndex((m) => m.d.includes(today));
  if (saved.set < 0) saved.set = usual;
  const [, redraw] = useState(0);
  const pressed = useRef(0);
  const { set, step } = saved;
  const mysteries = MYST[set];
  const done = step > LAST;
  const inDecade = step >= INTRO && step < LAST;
  const decade = inDecade ? Math.floor((step - INTRO) / DECADE) : 0;
  const k = inDecade ? (step - INTRO) % DECADE : 0;
  const now = done ? null : page(step, mysteries.m);
  const update = (next: Partial<typeof saved>) => {
    Object.assign(saved, next);
    redraw((n) => n + 1);
  };
  const bead = () => {
    if (done) return update({ step: 0 });
    if (performance.now() - pressed.current < 350) return;
    pressed.current = performance.now();
    SFX.bead(k || step % 5);
    if (k === DECADE - 1) {
      S.ros++;
      const n = (S.d.dec = (S.d.dec ?? 0) + 1);
      good('decade', 'Десяток розария: ' + mysteries.m[decade][0], n > 5 ? 0 : 5);
    }
    if (step === LAST) SFX.free();
    update({ step: step + 1 });
  };
  const pick = (i: number | null) => {
    if (i === null || i === set) return;
    if (k) toast('Сначала закончи начатый десяток');
    else update({ set: i, step: step < INTRO ? step : inDecade ? INTRO : 0 });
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
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '320px 1fr' }, gap: 2.5, alignItems: 'center' }}
      >
        <RosaryBeads
          step={step}
          label={done || step === LAST ? '5 из 5' : inDecade ? `${decade + 1} из 5` : ''}
          onClick={bead}
        />
        <Stack sx={{ gap: 1.25 }}>
          {!now ? (
            <>
              <Typography variant="h3">Весь розарий</Typography>
              <Typography>Пять десятков прочитаны. Тихо и хорошо.</Typography>
            </>
          ) : (
            <>
              <Typography variant="h3">{now.title}</Typography>
              {now.note && <Typography variant="body2">{now.note}</Typography>}
              <Typography sx={{ fontWeight: 600 }}>
                <span>{now.name}</span>
                {now.count && (
                  <>
                    , <span>{now.count}</span>
                  </>
                )}
              </Typography>
              {now.texts.map((t) => (
                <Typography key={t} variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                  {t}
                </Typography>
              ))}
            </>
          )}
          <Stack
            direction="row"
            sx={{ gap: 1, position: 'sticky', bottom: 0, bgcolor: 'background.paper', boxShadow: '0 0 0 12px #fffbf3' }}
          >
            <Button size="large" autoFocus onClick={bead} sx={{ minHeight: 58, flex: 1 }}>
              {done ? 'Начать снова' : 'Следующая бусина'}
            </Button>
            {step < INTRO && (
              <Button color="secondary" onClick={() => update({ step: INTRO })}>
                Сразу к тайнам
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.5 }}>
        {LEGEND.map(([kind, name]) => (
          <Stack key={kind} direction="row" sx={{ alignItems: 'center', gap: 0.9 }}>
            <Dot kind={kind} />
            <Typography variant="body2">{name}</Typography>
          </Stack>
        ))}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Сегодня по обычаю читают {MYST[usual].n.toLowerCase()} тайны. Можно остановиться после любого десятка.
      </Typography>
    </Stack>
  );
}
