import type { ReactNode } from 'react';
import { Box, Button, MenuItem, Select, Slider, Stack, Switch, Typography } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { coarse } from '../game/core/render';
import { change, current, tune, useSettings, type Look, type Mode } from '../game/settings';
import { useUi } from '../game/store';

const MODES: [Mode, string][] = [
  ['auto', 'Сама подстраивается'],
  ['min', 'Самая лёгкая'],
  ['low', 'Низкая'],
  ['mid', 'Средняя'],
  ['high', 'Высокая'],
];

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.1fr)', gap: 2, alignItems: 'center' }}>
    <Typography variant="body2">{name}</Typography>
    {children}
  </Box>
);
interface PickProps<V extends string | number> {
  name: string;
  value: V;
  options: [V, string][];
  set: (v: V) => void;
}
function Pick<V extends string | number>({ name, value, options, set }: PickProps<V>) {
  return (
    <Row name={name}>
      <Select
        size="small"
        value={value}
        onChange={(e) => set(e.target.value as V)}
        inputProps={{ 'aria-label': name }}
        sx={{ height: 42, width: '100%' }}
      >
        {options.map(([v, label]) => (
          <MenuItem key={v} value={v}>
            {label}
          </MenuItem>
        ))}
      </Select>
    </Row>
  );
}
interface SlideProps {
  name: string;
  value: number;
  min: number;
  max?: number;
  set: (v: number) => void;
}
const Slide = ({ name, value, min, max = 100, set }: SlideProps) => (
  <Row name={name}>
    <Stack direction="row" sx={{ gap: 2, alignItems: 'center', pl: 1 }}>
      <Slider
        value={value}
        min={min}
        max={max}
        step={5}
        onChange={(_, v) => set(v as number)}
        aria-label={name}
        sx={{ color: 'primary.dark', touchAction: 'pan-y' }}
      />
      <Typography variant="body2" sx={{ width: 46, textAlign: 'right', flexShrink: 0 }}>
        {value}%
      </Typography>
    </Stack>
  </Row>
);
const Flag = ({ name, value, set }: { name: string; value: boolean; set: (v: boolean) => void }) => (
  <Row name={name}>
    <Switch
      checked={value}
      onChange={(_, v) => set(v)}
      slotProps={{ input: { 'aria-label': name } }}
      sx={{
        justifySelf: 'start',
        '& .Mui-checked': { color: 'primary.dark' },
        '& .Mui-checked + .MuiSwitch-track': { bgcolor: 'primary.main' },
      }}
    />
  </Row>
);

/** Настройки графики и мыши. Мир за окном меняется сразу, поэтому видно, что даёт каждая. */
export function Settings({ back }: { back: () => void }) {
  const s = useSettings();
  const touch = useUi((u) => u.touch);
  const k: Look = current();
  return (
    <>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h2">Настройки</Typography>
        <Button color="secondary" onClick={back} startIcon={<ArrowBack />}>
          Назад
        </Button>
      </Stack>
      <Typography variant="h3">Графика</Typography>
      <Pick
        name="Качество картинки"
        value={s.mode}
        options={s.mode === 'own' ? [...MODES, ['own', 'Своя настройка']] : MODES}
        set={(mode) => change({ mode })}
      />
      <Typography variant="body2" color="text.secondary">
        {s.mode === 'auto'
          ? 'Игра сама выбирает картинку, чтобы шло плавно.'
          : 'Картинка не меняется сама. Если игра идёт рывками, выбери качество ниже.'}
      </Typography>
      <Slide name="Чёткость" value={k.sharp} min={40} set={(sharp) => tune({ sharp })} />
      <Slide name="Густота травы" value={k.grass} min={0} set={(grass) => tune({ grass })} />
      <Slide name="Дальность подробностей" value={k.far} min={20} set={(far) => tune({ far })} />
      <Pick
        name="Тени"
        value={k.shadows}
        options={[
          [1, 'Простые'],
          [2, 'Средние'],
          [3, 'Подробные'],
        ]}
        set={(shadows) => tune({ shadows })}
      />
      <Flag name="Подробный свет и фактура" value={k.light} set={(light) => tune({ light })} />
      {/* на телефоне кадр рисуется сразу на экран, и этих эффектов там нет */}
      {!coarse && (
        <>
          <Pick
            name="Сглаживание краёв"
            value={k.edges}
            options={[
              [0, 'Выключено'],
              [2, '2×'],
              [4, '4×'],
            ]}
            set={(edges) => tune({ edges })}
          />
          <Flag name="Мягкие тени в углах" value={k.ao} set={(ao) => tune({ ao })} />
          <Flag name="Лучи солнца" value={k.rays} set={(rays) => tune({ rays })} />
          <Flag name="Сияние яркого света" value={k.bloom} set={(bloom) => tune({ bloom })} />
        </>
      )}
      <Flag name="Показывать FPS" value={s.fps} set={(fps) => change({ fps })} />
      {!touch && (
        <>
          <Typography variant="h3">Мышь</Typography>
          <Flag name="Осматриваться без нажатия" value={s.free} set={(free) => change({ free })} />
          <Slide
            name="Скорость мыши"
            value={Math.round(s.speed * 100)}
            min={30}
            max={250}
            set={(v) => change({ speed: v / 100 })}
          />
        </>
      )}
    </>
  );
}
