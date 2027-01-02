import { useState } from 'react';
import {
  Box,
  Button,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import Translate from '@mui/icons-material/Translate';
import Tune from '@mui/icons-material/Tune';
import VolumeOff from '@mui/icons-material/VolumeOff';
import VolumeUp from '@mui/icons-material/VolumeUp';
import { wakeAudio } from '../game/audio';
import { start } from '../game/engine';
import { leaveStage } from '../game/scene/director';
import { useSettings } from '../game/settings';
import { wipe } from '../game/state';
import { hud, useUi } from '../game/store';
import { noCard } from '../game/core/pace';
import { LANGS, setLang, tr, useLang, type Lang } from '../i18n';
import { Settings } from './Settings';
import { useSave } from './useSave';

const KEYS = (free: boolean): [string, string][] => [
  ['WASD', 'ходить'],
  [free ? 'мышь' : 'мышь с зажатой кнопкой', 'осмотреться'],
  [free ? 'E или щелчок' : 'E', 'действие'],
  ['Shift', 'бег'],
  ['пробел', 'прыжок'],
  ['F', 'поесть'],
  ['O', 'ослик'],
  ['P', 'молитва'],
  ['J', 'журнал'],
  ['M', 'карта'],
  ['Esc', 'меню'],
];

/** Каждый язык назван сам на себе, чтобы его нашёл и тот, кто не читает текущий. */
function LangPick() {
  const lang = useLang((s) => s.lang);
  return (
    <Select
      value={lang}
      size="small"
      onChange={(e) => void setLang(e.target.value as Lang)}
      startAdornment={<Translate sx={{ mr: 1, fontSize: 20, color: 'text.secondary' }} />}
      inputProps={{ 'aria-label': 'Язык' }}
      sx={{ justifySelf: 'start', height: 42, minWidth: 176 }}
      MenuProps={{ slotProps: { paper: { sx: { maxHeight: 420 } } } }}
    >
      {LANGS.map(([code, name]) => (
        <MenuItem key={code} value={code} lang={code}>
          {name}
        </MenuItem>
      ))}
    </Select>
  );
}

export function MainMenu() {
  const s = useSave();
  const touch = useUi((u) => u.touch);
  const stage = useUi((u) => u.stage);
  const keys = KEYS(useSettings((u) => u.free));
  const [tuning, setTuning] = useState(false);
  useLang((l) => l.lang);
  const [typed, setName] = useState<string | null>(null);
  const name = typed ?? tr(s.sex === 'f' ? 'Вера' : 'Марк');
  const [sure, setSure] = useState(false);

  const pickSex = (sex: 'm' | 'f' | null) => {
    if (!sex) return;
    s.sex = sex;
    hud();
  };
  const toggleSound = () => {
    s.mute = s.mute ? 0 : 1;
    if (!s.mute) wakeAudio();
    hud();
  };
  const leave = () => {
    start(name);
    void leaveStage();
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
        {tuning ? (
          <Settings back={() => setTuning(false)} />
        ) : (
          <>
            <LangPick />
            <Typography variant="h1" sx={{ fontSize: 'clamp(40px, 9vw, 76px)' }}>
              Узкий путь
            </Typography>
            <Typography>
              Восемь деревень, поле, лес и церковь на холме. Здесь можно помочь и можно обмануть, и никто не решит за
              тебя.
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
              <Button color="secondary" onClick={() => setTuning(true)} startIcon={<Tune />}>
                Настройки
              </Button>
              {stage && (
                <Button color="secondary" onClick={leave}>
                  Выйти из истории
                </Button>
              )}
              {!!s.on && (
                <Button color="secondary" onClick={restart} onBlur={() => setSure(false)}>
                  {sure ? 'Точно? Всё сотрётся' : 'Начать заново'}
                </Button>
              )}
            </Stack>
            {noCard && (
              <Typography variant="body2" sx={{ bgcolor: '#fff1cf', borderRadius: 3, px: 2, py: 1.25 }}>
                <span>Браузер рисует без видеокарты, поэтому игра идёт медленнее.</span>{' '}
                <span>Открой настройки браузера, включи аппаратное ускорение и перезапусти браузер.</span>
              </Typography>
            )}
            {!touch && (
              <Typography variant="body2" color="text.secondary">
                {keys.map(([k, t], i) => (
                  <span key={k}>
                    <b>{k}</b> {t}
                    {i < keys.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </Typography>
            )}
          </>
        )}
      </Paper>
    </Box>
  );
}
