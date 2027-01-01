import { Button, Stack, Typography } from '@mui/material';
import { SAINTS } from '../game/data';
import { played, playScene, type Scene } from '../game/scene/director';
import { LIVES, PARABLES } from '../game/scene';
import { zoneOf } from '../game/world/layout';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

const Entry = ({ scene, name }: { scene: Scene; name: string }) => (
  <Info title={name}>
    <Note>
      {scene.role}. {scene.ref}
    </Note>
    <Button size="small" onClick={() => void playScene(scene)}>
      {played(scene.id) ? 'Войти ещё раз' : 'Войти в историю'}
    </Button>
  </Info>
);

/** Притчи и жизни святых, в которые можно войти самому. */
export function Tales() {
  const s = useSave();
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography>
        В эти истории можно войти и прожить их самому. Что бы ты ни выбрал внутри, камней в мешке не прибавится.
      </Typography>
      <Typography variant="h3">Притчи</Typography>
      <Grid>
        {PARABLES.map((p) => (
          <Entry key={p.id} scene={p} name={p.title} />
        ))}
      </Grid>
      <Typography variant="h3">Жизни святых</Typography>
      <Grid>
        {SAINTS.filter((x) => LIVES[x.id]).map((x) =>
          s.saints[x.id] ? (
            <Entry key={x.id} scene={LIVES[x.id]} name={x.name + ': ' + LIVES[x.id].title} />
          ) : (
            <Info key={x.id} title="Ещё не найден" tone="dim">
              <Note>Найди образ, и он расскажет о себе: {zoneOf(x.x, x.z).toLowerCase()}.</Note>
            </Info>
          ),
        )}
      </Grid>
    </Stack>
  );
}
