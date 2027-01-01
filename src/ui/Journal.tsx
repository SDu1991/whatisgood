import { Button, Stack, Typography } from '@mui/material';
import { SAINTS, VICE } from '../game/data';
import { callDonkey } from '../game/hero';
import { stonesText } from '../game/state';
import { standings } from '../game/story/memory';
import { questList } from '../game/story/quests';
import { masked, STRANGERS } from '../game/story/strangers';
import { closePanel } from '../game/talk';
import { zoneOf } from '../game/world/layout';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

export function Deeds() {
  const s = useSave();
  return (
    <>
      <Grid>
        {questList().map((q, i) => (
          <Info key={i} title={q.n} tone={q.done ? 'dim' : 'plain'}>
            <Note>{q.t}</Note>
          </Info>
        ))}
      </Grid>
      {!!s.up.donkey && (
        <Button
          color="secondary"
          sx={{ mt: 2 }}
          onClick={() => {
            closePanel();
            callDonkey();
          }}
        >
          Позвать ослика
        </Button>
      )}
    </>
  );
}

const heft = (w: number) => (w < 8 ? 'лёгкий камень' : w < 12 ? 'тяжёлый камень' : 'очень тяжёлый камень');
export function Conscience() {
  const s = useSave();
  const log = s.log.slice(-14).reverse();
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography>
        {s.stones.length
          ? `В мешке ${stonesText(s.stones.length)}. Снять их можно на исповеди в храме.`
          : 'Мешок пуст. Идётся легко.'}
      </Typography>
      <Grid>
        {s.stones.map((x) => (
          <Info key={x.i} title={VICE[x.k]} tone="sin">
            <Note>{x.t}</Note>
            <Note>
              День {x.d}, {heft(x.w)}
              {x.hid ? '. Утаён на исповеди, стал тяжелее' : ''}
            </Note>
          </Info>
        ))}
        {s.pen && (
          <Info title="Епитимья">
            <Note>{s.pen.t}</Note>
          </Info>
        )}
      </Grid>
      {Object.keys(s.masks).length > 0 && (
        <div>
          <Typography variant="h3" sx={{ mb: 0.75 }}>
            Узнаны под маской: {7 - masked().length} из 7
          </Typography>
          {STRANGERS.filter((t) => t.vice && s.masks[t.id]).map((t) => (
            <Note key={t.id}>
              <b>{VICE[t.vice!]}</b>, {t.name}. {t.end}
            </Note>
          ))}
        </div>
      )}
      {log.length > 0 && (
        <div>
          <Typography variant="h3" sx={{ mb: 0.75 }}>
            Последние поступки
          </Typography>
          {log.map((l, i) => (
            <Note key={i}>
              День {l.d}. {l.t}
            </Note>
          ))}
        </div>
      )}
      <Typography variant="body2" color="text.secondary">
        Шкала — это правило игры. Настоящую душу видит только Бог.
      </Typography>
    </Stack>
  );
}

export function Saints() {
  const s = useSave();
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography>
        По миру стоят пятнадцать образов, найдено: {SAINTS.filter((x) => s.saints[x.id]).length}. Остановись у каждого.
        Помощь святых действует, пока на душе не темно.
      </Typography>
      <Grid>
        {[...SAINTS]
          .sort((a, b) => (s.saints[b.id] ?? 0) - (s.saints[a.id] ?? 0))
          .map((x) =>
            s.saints[x.id] ? (
              <Info key={x.id} title={x.name}>
                <Note>{x.txt}</Note>
                <Note>
                  <b>{x.gift}</b>
                </Note>
                <Note>
                  <b>Храмы.</b> {x.church}
                </Note>
                <Note>
                  <b>{x.id === 'mic' ? 'След на земле.' : 'Мощи.'}</b> {x.relic}
                </Note>
              </Info>
            ) : (
              <Info key={x.id} title="Ещё не найден" tone="dim">
                <Note>Ищи образ: {zoneOf(x.x, x.z).toLowerCase()}.</Note>
              </Info>
            ),
          )}
      </Grid>
    </Stack>
  );
}

export function People() {
  useSave();
  const list = standings();
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography>
        Жители помнят, как ты с ними поступаешь. Друзья приходят помочь. Обиженные закрывают дверь, пока не попросишь
        прощения.
      </Typography>
      <Grid>
        {list.map((p) => (
          <Info key={p.id} title={p.name} tone={p.value < 0 ? 'sin' : 'plain'}>
            <Note>
              <b>{p.label}</b>
            </Note>
            <Note>{p.text}</Note>
          </Info>
        ))}
      </Grid>
    </Stack>
  );
}

export function Thoughts() {
  const s = useSave();
  if (!s.th.length)
    return <Typography>Здесь останутся ответы на вечерние вопросы. Их задаёт тишина перед сном.</Typography>;
  return (
    <Grid>
      {s.th
        .slice()
        .reverse()
        .map((t, i) => (
          <Info key={i} title={t.a}>
            <Note>{t.q}</Note>
            <Note>День {t.d}</Note>
          </Info>
        ))}
    </Grid>
  );
}
