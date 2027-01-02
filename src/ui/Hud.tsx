import { useEffect, useRef, type ReactNode } from 'react';
import { Box, Button, IconButton, Paper, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import AutoStories from '@mui/icons-material/AutoStories';
import Meal from '@mui/icons-material/Restaurant';
import Bedtime from '@mui/icons-material/Bedtime';
import Backpack from '@mui/icons-material/Backpack';
import Church from '@mui/icons-material/Church';
import Pause from '@mui/icons-material/Pause';
import { clamp } from '../game/core/math';
import { GOODS, type Good } from '../game/data';
import { eat } from '../game/needs';
import { AIM } from '../game/target';
import { leaveStage } from '../game/scene/director';
import { act, pause } from '../game/engine';
import { live } from '../game/minimap';
import { cap, coins, filled, RT, soul, stonesText } from '../game/state';
import { useUi, type Tone } from '../game/store';
import { quest } from '../game/story/quests';
import { bigMap, journal, prayers } from '../game/talk';
import { TouchControls } from './TouchControls';
import { useSave } from './useSave';

const Pane = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => (
  <Paper
    sx={[
      { bgcolor: 'glass', borderRadius: 3.5, px: 1.5, py: 0.6, boxShadow: '0 4px 14px rgba(90,110,150,.18)' },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    {children}
  </Paper>
);

function SoulBar() {
  const s = useSave();
  const value = soul();
  const n = s.stones.length;
  return (
    <Stack sx={{ alignItems: 'center', gap: 0.75 }}>
      <Pane sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', py: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Грех
        </Typography>
        <Box
          role="img"
          aria-label={`Состояние души: ${value} от −100 до 100`}
          sx={{
            position: 'relative',
            flex: 1,
            height: 14,
            borderRadius: 7,
            background: 'linear-gradient(90deg,#8a6a9c,#c79bbf 26%,#c9d4ec 50%,#ffdc8c 76%,#fff6d4)',
            boxShadow: 'inset 0 1px 3px rgba(80,80,120,.3)',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: `${50 + value * 0.47}%`,
              width: 24,
              height: 24,
              m: '-12px',
              borderRadius: '50%',
              bgcolor: '#fff',
              border: '5px solid',
              borderColor: value < 0 ? '#a57fb6' : '#ffcf5c',
              boxShadow: '0 2px 6px rgba(80,80,120,.35)',
              transition: 'left .7s cubic-bezier(.3,1.4,.5,1), border-color .7s',
            }}
          />
        </Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Святость
        </Typography>
      </Pane>
      {n > 0 && (
        <Pane sx={{ display: 'flex', gap: 0.75, alignItems: 'center', bgcolor: 'sin.main', color: 'sin.contrastText' }}>
          <Backpack fontSize="small" />
          <Typography variant="body2">{stonesText(n)} в мешке</Typography>
        </Pane>
      )}
    </Stack>
  );
}

const Meter = ({ icon, name, value, color }: { icon: ReactNode; name: string; value: number; color: string }) => (
  <Box
    role="img"
    aria-label={`${name}: ${Math.round(value)} из 100`}
    sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}
  >
    {icon}
    <Box sx={{ width: 54, height: 8, borderRadius: 4, bgcolor: 'rgba(90,110,150,.2)', overflow: 'hidden' }}>
      <Box
        sx={{
          width: `${value}%`,
          height: '100%',
          borderRadius: 4,
          bgcolor: value < 25 ? '#d8604f' : color,
          transition: 'width .6s, background-color .6s',
        }}
      />
    </Box>
  </Box>
);
/** Сытость и бодрость. Нажатие: поесть из корзины. */
function Needs() {
  const s = useSave();
  return (
    <Box
      component="button"
      onClick={eat}
      aria-label="Поесть из корзины"
      sx={{
        position: 'relative',
        display: 'flex',
        gap: 1.5,
        border: 0,
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        pointerEvents: 'auto',
        bgcolor: 'glass',
        borderRadius: 3.5,
        px: 1.5,
        py: 0.9,
        boxShadow: '0 4px 14px rgba(90,110,150,.18)',
      }}
    >
      <Meter icon={<Meal sx={{ fontSize: 17, color: '#b5761f' }} />} name="Сытость" value={s.food} color="#f0b24a" />
      <Meter
        icon={<Bedtime sx={{ fontSize: 17, color: '#6d78b5' }} />}
        name="Бодрость"
        value={s.rest}
        color="#8f9be0"
      />
      <Key name="F" />
    </Box>
  );
}
/** Указатель посреди экрана, пока курсор спрятан. Золотой, когда рядом есть дело. */
function Pointer() {
  const aim = useUi((s) => s.aim);
  const hot = useUi((s) => !!s.prompt);
  const calm = useUi((s) => !s.dialog && !s.panel && s.curtain === null);
  if (!aim || !calm) return null;
  return (
    <Box
      aria-hidden
      data-aim
      sx={{
        position: 'absolute',
        left: '50%',
        top: `${50 - AIM * 50}%`,
        width: hot ? 26 : 18,
        height: hot ? 26 : 18,
        transform: 'translate(-50%, -50%)',
        borderRadius: '50%',
        border: '2px solid',
        borderColor: hot ? '#ffd25a' : 'rgba(255,255,255,.9)',
        boxShadow: '0 0 0 1px rgba(40,40,60,.45), inset 0 0 0 1px rgba(40,40,60,.35)',
        transition: 'width .15s, height .15s, border-color .15s',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          m: 'auto',
          width: 4,
          height: 4,
          borderRadius: '50%',
          bgcolor: hot ? '#ffd25a' : '#fff',
          boxShadow: '0 0 0 1px rgba(40,40,60,.5)',
        },
      }}
    />
  );
}

function Pocket() {
  const s = useSave();
  const items = (Object.entries(s.inv) as [Good, number][])
    .filter(([, n]) => n > 0)
    .map(([k, n]) => GOODS[k][0].toLowerCase() + ' ' + n)
    .join(', ');
  const q = quest();
  return (
    <Stack sx={{ alignItems: 'flex-start', gap: 0.75 }}>
      <Pane>
        <Typography variant="h3" component="p" sx={{ fontSize: 22, color: '#a8741a' }}>
          {coins(s.money)}
        </Typography>
      </Pane>
      <Pane>
        <Typography variant="body2">
          Корзина {filled()}/{cap()}
          {items && ': ' + items}
        </Typography>
      </Pane>
      <Needs />
      <Pane sx={{ py: 1, '@media (max-height:480px)': { display: 'none' } }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {q.n}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {q.t}
        </Typography>
      </Pane>
    </Stack>
  );
}

/** Внутри истории: кто ты и что делать. */
function Role() {
  const stage = RT.stage;
  if (!stage) return null;
  return (
    <Stack sx={{ alignItems: 'flex-start', gap: 0.75 }}>
      <Pane>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {stage.role}
        </Typography>
      </Pane>
      {stage.task.text && (
        <Pane sx={{ py: 1 }}>
          <Typography variant="body2">{stage.task.text}</Typography>
        </Pane>
      )}
    </Stack>
  );
}
function StageMenu() {
  const zone = useUi((s) => s.zone);
  return (
    <Stack sx={{ alignItems: 'flex-end', gap: 0.75, pointerEvents: 'auto' }}>
      <Pane sx={{ maxWidth: 260 }}>
        <Typography variant="h3" component="p" sx={{ textAlign: 'center' }}>
          {zone}
        </Typography>
      </Pane>
      <Button color="secondary" size="small" onClick={() => void leaveStage()}>
        Выйти из истории
      </Button>
      <IconButton
        sx={{ bgcolor: 'glass', '&:hover': { bgcolor: 'background.paper' } }}
        onClick={pause}
        aria-label="Пауза"
      >
        <Pause />
        <Key name="Esc" />
      </IconButton>
    </Stack>
  );
}

/** Клавиша на кнопке: пока курсор спрятан, нажимают её. */
const Key = ({ name }: { name: string }) => {
  const touch = useUi((s) => s.touch);
  if (touch) return null;
  return (
    <Box
      component="kbd"
      aria-hidden
      sx={{
        position: 'absolute',
        right: -3,
        bottom: -3,
        px: 0.7,
        borderRadius: 1.5,
        bgcolor: 'primary.light',
        color: 'primary.contrastText',
        font: 'inherit',
        fontSize: 11,
        fontWeight: 600,
        lineHeight: 1.5,
      }}
    >
      {name}
    </Box>
  );
};

function MiniMap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const zone = useUi((s) => s.zone);
  const touch = useUi((s) => s.touch);
  useEffect(() => {
    live.mini = ref.current;
    return () => {
      live.mini = null;
    };
  }, []);
  const button = {
    bgcolor: 'glass',
    '&:hover': { bgcolor: 'background.paper' },
    boxShadow: '0 4px 14px rgba(90,110,150,.18)',
  };
  return (
    <Stack sx={{ alignItems: 'flex-end', gap: 0.75, pointerEvents: 'auto' }}>
      <Box
        component="button"
        onClick={bigMap}
        aria-label="Открыть карту"
        sx={{
          p: 0,
          border: '5px solid #fffbf3',
          borderRadius: '50%',
          overflow: 'hidden',
          width: { xs: 94, md: 120 },
          height: { xs: 94, md: 120 },
          bgcolor: '#a9cf8c',
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(90,110,150,.28)',
        }}
      >
        <canvas ref={ref} width={220} height={220} style={{ width: '100%', height: '100%' }} />
      </Box>
      <Pane sx={{ py: 0.3, maxWidth: 160 }}>
        <Typography variant="body2" sx={{ fontSize: 13, textAlign: 'center' }}>
          {zone}
        </Typography>
      </Pane>
      <Stack direction={touch ? 'column' : 'row'} sx={{ gap: 0.75 }}>
        <IconButton sx={button} onClick={() => prayers()} aria-label="Молитва">
          <Church />
          <Key name="P" />
        </IconButton>
        <IconButton sx={button} onClick={() => journal()} aria-label="Журнал">
          <AutoStories />
          <Key name="J" />
        </IconButton>
        <IconButton sx={button} onClick={pause} aria-label="Пауза">
          <Pause />
          <Key name="Esc" />
        </IconButton>
      </Stack>
    </Stack>
  );
}

const TOAST: Record<Tone, SxProps<Theme>> = {
  info: { bgcolor: 'glass' },
  good: { bgcolor: 'primary.light', color: 'primary.contrastText' },
  sin: { bgcolor: 'sin.main', color: 'sin.contrastText' },
};
function Toasts() {
  const toasts = useUi((s) => s.toasts);
  return (
    <Stack
      aria-live="polite"
      sx={{
        position: 'absolute',
        left: '50%',
        top: { xs: '36%', md: '20%' },
        transform: 'translateX(-50%)',
        alignItems: 'center',
        gap: 0.75,
        width: 'min(90vw, 480px)',
      }}
    >
      {toasts.map((t) => (
        <Paper
          key={t.id}
          sx={[
            {
              px: 2,
              py: 1,
              borderRadius: 3.5,
              textAlign: 'center',
              boxShadow: '0 6px 18px rgba(90,110,150,.24)',
              animation: 'pop .28s ease-out',
              '@keyframes pop': { from: { transform: 'translateY(12px)', opacity: 0 } },
            },
            TOAST[t.tone] as object,
          ]}
        >
          <Typography variant="body2">{t.text}</Typography>
        </Paper>
      ))}
    </Stack>
  );
}

function ActButton() {
  const prompt = useUi((s) => s.prompt);
  const touch = useUi((s) => s.touch);
  if (!prompt) return null;
  return (
    <Button
      onClick={act}
      sx={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: touch ? 'calc(170px + env(safe-area-inset-bottom))' : { xs: 108, md: 34 },
        maxWidth: 'min(80vw, 430px)',
        pointerEvents: 'auto',
        boxShadow: '0 6px 18px rgba(150,110,30,.3)',
        '@media (max-height:480px)': { bottom: 18, maxWidth: '40vw' },
      }}
    >
      {!touch && (
        <Box component="kbd" sx={{ font: 'inherit', bgcolor: 'rgba(120,80,0,.14)', borderRadius: 1.5, px: 1, mr: 1 }}>
          E
        </Box>
      )}
      {prompt}
    </Button>
  );
}

export function Hud() {
  useSave();
  const touch = useUi((s) => s.touch);
  const stage = useUi((s) => s.stage);
  const marker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    live.marker = marker.current;
    return () => {
      live.marker = null;
    };
  }, []);
  const side = 'calc(12px + env(safe-area-inset-left))';
  const top = 'calc(12px + env(safe-area-inset-top))';
  return (
    <Box sx={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
      {/* когда на душе тяжело, края мира темнеют */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(transparent 40%, #4b3a63)',
          opacity: stage ? 0 : clamp(-soul() / 110, 0, 0.7),
          transition: 'opacity 1.5s',
        }}
      />
      <Paper
        ref={marker}
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          visibility: 'hidden',
          bgcolor: 'primary.main',
          px: 1.25,
          py: 0.25,
          borderRadius: 2.5,
          fontSize: 13,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      />
      <Box
        sx={
          touch
            ? { position: 'absolute', top, left: side, width: 'min(400px, calc(100vw - 140px))' }
            : {
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                width: { xs: 'min(320px, 80vw)', md: 'min(400px, 36vw)' },
                top: { xs: 'auto', md: 12 },
                bottom: { xs: 12, md: 'auto' },
              }
        }
      >
        {!stage && <SoulBar />}
      </Box>
      <Box
        sx={{
          position: 'absolute',
          left: side,
          top: touch && !stage ? 'calc(100px + env(safe-area-inset-top))' : top,
          width: { xs: 'min(230px, 52vw)', md: 'min(290px, 30vw)' },
        }}
      >
        {stage ? <Role /> : <Pocket />}
      </Box>
      <Box sx={{ position: 'absolute', right: 'calc(12px + env(safe-area-inset-right))', top }}>
        {stage ? <StageMenu /> : <MiniMap />}
      </Box>
      <Pointer />
      <Toasts />
      <ActButton />
      {touch && <TouchControls />}
    </Box>
  );
}
