import { useState } from 'react';
import { Box, ButtonBase, Button, Stack, Typography } from '@mui/material';
import { coins } from '../game/state';
import { buildItem, HOME, PAINT_PRICE, paintHome, ROOFS, SHUTTERS, type HomeItem } from '../game/story/home';
import { Hs } from '../game/world/villages';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

const price = (o: HomeItem) => [o.wood && o.wood + ' дров', o.coin && coins(o.coin)].filter(Boolean).join(' и ');

export function Furnish() {
  const s = useSave();
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography>
        У тебя {coins(s.money)} и дров: {s.inv.wood ?? 0}. Дрова рубят из сухих деревьев в лесу.
      </Typography>
      <Grid>
        {HOME.map((o) => {
          const have = !!s.house[o.id];
          const can = s.money >= (o.coin ?? 0) && (s.inv.wood ?? 0) >= (o.wood ?? 0);
          return (
            <Info key={o.id} title={o.name} tone={have ? 'dim' : 'plain'}>
              <Note>{o.txt}</Note>
              {have ? (
                <Note>
                  <b>Построено</b>
                </Note>
              ) : (
                <Button disabled={!can} onClick={() => buildItem(o)}>
                  {price(o)}
                </Button>
              )}
            </Info>
          );
        })}
      </Grid>
    </Stack>
  );
}

const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
interface SwatchesProps {
  title: string;
  names: string[];
  colors: number[];
  value: number;
  pick: (c: number) => void;
}
function Swatches({ title, names, colors, value, pick }: SwatchesProps) {
  return (
    <div role="radiogroup" aria-label={title}>
      <Typography variant="h3" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Stack direction="row" useFlexGap sx={{ gap: 1.25, flexWrap: 'wrap' }}>
        {colors.map((c, i) => (
          <ButtonBase
            key={c}
            role="radio"
            aria-checked={c === value}
            aria-label={names[i]}
            onClick={() => pick(c)}
            sx={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              bgcolor: css(c),
              border: '4px solid #fffbf3',
              boxShadow: c === value ? '0 0 0 3px #38405f' : '0 0 0 1px #c9c2b4',
              '&.Mui-focusVisible': { outline: '3px solid #8fa9e6', outlineOffset: 5 },
            }}
          />
        ))}
      </Stack>
    </div>
  );
}
export function PaintHome() {
  const s = useSave();
  const now = s.paint ?? [Hs[0][3].r!, Hs[0][3].s!];
  const [roof, setRoof] = useState(now[0]);
  const [shutters, setShutters] = useState(now[1]);
  const same = roof === now[0] && shutters === now[1];
  return (
    <Stack sx={{ gap: 2.5, alignItems: 'flex-start' }}>
      <Swatches
        title="Крыша"
        names={['Бирюзовая', 'Рыжая', 'Лиловая', 'Зелёная', 'Янтарная', 'Синяя']}
        colors={ROOFS}
        value={roof}
        pick={setRoof}
      />
      <Swatches
        title="Ставни"
        names={['Розовые', 'Бирюзовые', 'Жёлтые', 'Зелёные', 'Лиловые', 'Белые']}
        colors={SHUTTERS}
        value={shutters}
        pick={setShutters}
      />
      <Box>
        <Button disabled={same || s.money < PAINT_PRICE} onClick={() => paintHome(roof, shutters)}>
          Покрасить за {coins(PAINT_PRICE)}
        </Button>
      </Box>
    </Stack>
  );
}
