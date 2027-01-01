import { Box, Button, Typography } from '@mui/material';
import { g } from '../game/state';
import { FIN, leaveEnding } from '../game/story/endings';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

const COLUMN = { good: 1, bad: 2, fixed: 3 } as const;

export function Ending({ kind }: { kind: 'narrow' | 'wide' }) {
  const s = useSave();
  const narrow = kind === 'narrow';
  const cards = Object.keys(FIN).flatMap((k) => {
    const how = s.r[k];
    return how ? [{ k, title: FIN[k][0], text: FIN[k][COLUMN[how]] }] : [];
  });
  if (s.ch.s > 3)
    cards.push({
      k: 'chapel',
      title: s.ch.name,
      text: 'Дверь там не запирают. Каждый, кто заходит, узнаёт в стене свой камень.',
    });
  if (s.feasts)
    cards.push({
      k: 'home',
      title: 'Дом у площади',
      text: 'За большим столом всегда ставят одну лишнюю тарелку. Она ни разу не осталась пустой.',
    });
  const people = cards.length > 0 && (
    <Grid>
      {cards.map((c) => (
        <Info key={c.k} title={c.title} tone={narrow ? 'plain' : 'sin'}>
          <Note>{c.text}</Note>
        </Info>
      ))}
    </Grid>
  );
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        overflow: 'auto',
        touchAction: 'pan-y',
        background: narrow ? 'linear-gradient(#fff8e2,#ffeec4)' : 'linear-gradient(#e9dcf0,#d5c2e0)',
      }}
    >
      <Box
        sx={{
          maxWidth: 900,
          mx: 'auto',
          px: 2.5,
          pt: 'max(30px, 7vh)',
          pb: 6,
          display: 'grid',
          gap: 2.25,
          justifyItems: 'start',
          '& > *': { maxWidth: '100%' },
        }}
      >
        <Typography variant="h1" sx={{ fontSize: 'clamp(36px, 7vw, 60px)' }}>
          {narrow ? 'Свет по ту сторону' : 'Город Довольства'}
        </Typography>
        {narrow ? (
          <>
            <Typography>
              {s.name} проходит боком, задевая плечом камень, и выходит в сад. Здесь никто не спрашивает, сколько монет
              ты {g('принёс', 'принесла')}. Спрашивают, кого.
            </Typography>
            {people || <Typography>Имён пока немного. Долина внизу ещё ждёт.</Typography>}
            <Typography>
              Дней в пути: {s.day}. Добрых дел: {s.good}. Падений: {s.sins}. Исповедей: {s.conf}.{' '}
              {s.sins > 0 && 'Камни остались внизу, и никто здесь о них не вспоминает.'}
            </Typography>
            <Typography>Никто не заставлял тебя. Что из сделанного было труднее всего выбрать?</Typography>
          </>
        ) : (
          <>
            <Typography>
              Первый день весело. Второй день тоже весело. На сотый {s.name} замечает, что все вокруг улыбаются
              одинаково и никто не смотрит в глаза. Мешок никто не просит снять. Он просто становится тяжелее.
            </Typography>
            <Typography>Издалека, из-за реки, слышен колокол. Он звонит не громко, но слышно.</Typography>
            {people}
            <Typography>Ворота за спиной не заперты. Они и не запирались.</Typography>
          </>
        )}
        <Button size="large" onClick={leaveEnding}>
          {narrow ? 'Вернуться в долину' : 'Встать и пойти домой'}
        </Button>
      </Box>
    </Box>
  );
}
