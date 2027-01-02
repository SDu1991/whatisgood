import { GRAVES } from '../game/world/layout';
import { useState } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import { tone } from '../game/audio';
import { PRAY, type Prayer } from '../game/data';
import { P, S } from '../game/state';
import { toast } from '../game/store';
import { good } from '../game/soul';
import { closePanel } from '../game/talk';
import { Grid, Info, Note } from './kit';

function PrayerText({ prayer, back }: { prayer: Prayer; back: () => void }) {
  const [opened] = useState(() => performance.now());
  const amen = () => {
    closePanel();
    tone(392, 1.4, 0.07);
    tone(494, 1.4, 0.06, 'sine', 0.2);
    if (performance.now() - opened < 2500) {
      toast('Слова пролетели мимо. Можно прочитать ещё раз, не торопясь.');
      return;
    }
    S.d.pray = (S.d.pray ?? 0) + 1;
    if (S.d.pray === 1) good('pray', 'Молитва от сердца', 3);
    else toast('Стало тише');
    if (prayer.id === 'dead' && Math.hypot(P.x - GRAVES.x, P.z - GRAVES.z) < 16)
      good('dead', 'Молитва за усопших на кладбище', 3);
  };
  return (
    <Stack sx={{ gap: 2, alignItems: 'flex-start' }}>
      <Typography variant="h2">{prayer.name}</Typography>
      <Typography sx={{ whiteSpace: 'pre-line', fontSize: 18 }}>{prayer.txt}</Typography>
      <Stack direction="row" sx={{ gap: 1.25 }}>
        <Button onClick={amen}>Аминь</Button>
        <Button color="secondary" onClick={back}>
          Назад
        </Button>
      </Stack>
    </Stack>
  );
}

export function Prayers({ first }: { first?: string }) {
  const [open, setOpen] = useState<Prayer | null>(() => PRAY.find((p) => p.id === first) ?? null);
  if (open) return <PrayerText key={open.id} prayer={open} back={() => setOpen(null)} />;
  return (
    <Grid>
      {PRAY.map((p) => (
        <Info key={p.id} title={p.name}>
          <Note>{p.note}</Note>
          <Button color="secondary" onClick={() => setOpen(p)} sx={{ bgcolor: 'secondary.dark' }}>
            Помолиться
          </Button>
        </Info>
      ))}
    </Grid>
  );
}
