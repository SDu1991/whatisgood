import { Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import {
  bring,
  bringForgiven,
  buildStage,
  callHelper,
  helpers,
  missing,
  ready,
  stage,
  STAGES,
  STUFF,
  type Stuff,
} from '../game/story/chapel';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

export function ChapelWork() {
  const s = useSave();
  const now = stage();
  if (!now) return <Typography>{s.ch.name} построена.</Typography>;
  const friends = helpers();
  const have = (k: Stuff) => (k === 'coin' ? s.money : (s.inv[k] ?? 0));
  return (
    <Stack sx={{ gap: 2 }}>
      <div>
        <Typography variant="h3">
          {s.ch.s + 1} из {STAGES.length}. {now.name}
        </Typography>
        <Typography sx={{ mt: 0.5 }}>{now.txt}</Typography>
      </div>
      {(Object.entries(now.need) as [Stuff, number][]).map(([k, n]) => {
        const done = Math.min(n, s.ch[k]);
        const give = Math.min(have(k), missing(k), k === 'coin' ? 10 : 99);
        return (
          <Box
            key={k}
            sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 1.5, alignItems: 'center' }}
          >
            <div>
              <Typography variant="body2" id={'need-' + k} sx={{ mb: 0.5 }}>
                {STUFF[k]}: {done} из {n}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={(done / n) * 100}
                aria-labelledby={'need-' + k}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  bgcolor: 'secondary.main',
                  '& .MuiLinearProgress-bar': { borderRadius: 6 },
                }}
              />
            </div>
            {missing(k) > 0 && (
              <Button disabled={!give} onClick={() => bring(k)}>
                {give ? 'Отдать ' + give : 'Пока нет'}
              </Button>
            )}
          </Box>
        );
      })}
      {s.ch.free > 0 && missing('stone') > 0 && (
        <Info title={'Прощённые камни: ' + s.ch.free}>
          <Note>Их сняли на исповеди. Отец Пётр сложил их у храма: для стены годятся.</Note>
          <Button color="secondary" sx={{ bgcolor: 'secondary.dark' }} onClick={bringForgiven}>
            Уложить в стену
          </Button>
        </Info>
      )}
      <div>
        <Button size="large" disabled={!ready()} onClick={buildStage}>
          {s.ch.s === 3 ? 'Позвать отца Петра' : 'Построить: ' + now.name.toLowerCase()}
        </Button>
      </div>
      <div>
        <Typography variant="h3" sx={{ mb: 1 }}>
          Кто может помочь
        </Typography>
        {friends.length ? (
          <Grid>
            {friends.map((f) => (
              <Info key={f.id} title={f.name} tone={f.useful ? 'plain' : 'dim'}>
                <Note>{f.what}</Note>
                {f.useful ? (
                  <Button onClick={() => callHelper(f.id)}>Позвать</Button>
                ) : (
                  <Note>Пригодится на другом этапе</Note>
                )}
              </Info>
            ))}
          </Grid>
        ) : (
          <Typography variant="body2">
            Пока звать некого. Помогай людям в деревнях, и они придут. Можно строить и без помощников, только дольше.
          </Typography>
        )}
      </div>
    </Stack>
  );
}
