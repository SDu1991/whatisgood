import { useState } from 'react';
import { Box, Button, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import VolumeOff from '@mui/icons-material/VolumeOff';
import VolumeUp from '@mui/icons-material/VolumeUp';
import { wakeAudio } from '../game/audio';
import { start } from '../game/engine';
import { wipe } from '../game/state';
import { hud, useUi } from '../game/store';
import { useSave } from './useSave';

const KEYS: [string, string][] = [
  ['WASD', 'ходить'],
  ['мышь с зажатой кнопкой', 'осмотреться'],
  ['E', 'действие'],
  ['Shift', 'бег'],
  ['пробел', 'прыжок'],
  ['O', 'ослик'],
  ['P', 'молитва'],
  ['J', 'журнал'],
  ['M', 'карта'],
];

export function MainMenu() {
  const s = useSave();
  const touch = useUi((u) => u.touch);
  const [name, setName] = useState('Марк');
  const [sure, setSure] = useState(false);

  const pickSex = (sex: 'm' | 'f' | null) => {
    if (!sex) return;
    s.sex = sex;
    if (name === 'Марк' && sex === 'f') setName('Вера');
    if (name === 'Вера' && sex === 'm') setName('Марк');
    hud();
  };
  const toggleSound = () => {
    s.mute = s.mute ? 0 : 1;
    if (!s.mute) wakeAudio();
    hud();
  };
  const restart = () => {
    if (!sure) return setSure(true);
    wipe();
    setSure(false);
    hud();
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        overflow: 'auto',
        touchAction: 'pan-y',
        display: 'grid',
        alignItems: 'end',
        justifyItems: 'start',
        p: { xs: 1.5, sm: 4 },
        pb: { xs: 'calc(12px + env(safe-area-inset-bottom))', sm: 4 },
      }}
    >
      <Paper
        sx={{
          bgcolor: 'glass',
          borderRadius: 7,
          p: { xs: 2.5, sm: 4 },
          width: 'min(600px, 100%)',
          display: 'grid',
          gap: 2,
          boxShadow: '0 18px 50px rgba(90,110,150,.28)',
        }}
      >
        <Typography variant="h1" sx={{ fontSize: 'clamp(44px, 9vw, 76px)' }}>
          Узкий путь
        </Typography>
        <Typography>
          Восемь деревень, поле, лес и церковь на холме. Здесь можно помочь и можно обмануть, и никто не решит за тебя.
        </Typography>
        {!s.on && (
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5, alignItems: 'center' }}>
            <TextField
              label="Имя"
              size="small"
              value={name}
              onChange={(e) => setName(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 14, autoComplete: 'off' } }}
              sx={{ width: 170, '& .MuiInputBase-root': { height: 46 } }}
            />
            <ToggleButtonGroup exclusive value={s.sex} onChange={(_, v) => pickSex(v)} aria-label="Герой">
              <ToggleButton value="m">Мальчик</ToggleButton>
              <ToggleButton value="f">Девочка</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        )}
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.25 }}>
          <Button size="large" onClick={() => start(name)} sx={{ px: 4, fontSize: 18 }}>
            {s.on ? 'Продолжить' : 'Играть'}
          </Button>
          <Button color="secondary" onClick={toggleSound} startIcon={s.mute ? <VolumeOff /> : <VolumeUp />}>
            Звук: {s.mute ? 'выкл' : 'вкл'}
          </Button>
          {!!s.on && (
            <Button color="secondary" onClick={restart} onBlur={() => setSure(false)}>
              {sure ? 'Точно? Всё сотрётся' : 'Начать заново'}
            </Button>
          )}
        </Stack>
        {!touch && (
          <Typography variant="body2" color="text.secondary">
            {KEYS.map(([k, t], i) => (
              <span key={k}>
                <b>{k}</b> {t}
                {i < KEYS.length - 1 ? ', ' : ''}
              </span>
            ))}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
