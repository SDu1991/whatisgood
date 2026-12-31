import { useRef, useState, type PointerEvent } from 'react';
import { Box, Fab } from '@mui/material';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import PanTool from '@mui/icons-material/PanTool';
import { wakeAudio } from '../game/audio';
import { act } from '../game/engine';
import { input } from '../game/hero';

const bottom = (px: number) => `calc(${px}px + env(safe-area-inset-bottom))`;

/** Экранный джойстик и кнопки для телефона. */
export function TouchControls() {
  const finger = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const set = (x: number, y: number) => {
    input.joyX = x;
    input.joyY = y;
    setKnob({ x, y });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (finger.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width * 0.4);
    const y = (e.clientY - r.top - r.height / 2) / (r.height * 0.4);
    const l = Math.max(1, Math.hypot(x, y));
    set(x / l, y / l);
  };
  const end = () => {
    finger.current = null;
    set(0, 0);
  };
  return (
    <>
      <Box
        onPointerDown={(e) => {
          wakeAudio();
          finger.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        sx={{
          position: 'absolute',
          left: 'calc(22px + env(safe-area-inset-left))',
          bottom: bottom(30),
          width: 124,
          height: 124,
          borderRadius: '50%',
          bgcolor: 'rgba(255,251,243,.4)',
          border: '3px solid rgba(255,251,243,.85)',
          touchAction: 'none',
          pointerEvents: 'auto',
          '@media (max-height:480px)': { width: 104, height: 104, bottom: bottom(14) },
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 56,
            height: 56,
            m: '-28px',
            borderRadius: '50%',
            bgcolor: 'background.paper',
            boxShadow: '0 4px 12px rgba(80,90,130,.35)',
          }}
          style={{ transform: `translate(${knob.x * 36}px, ${knob.y * 36}px)` }}
        />
      </Box>
      <Fab
        color="secondary"
        aria-label="Прыжок"
        onClick={() => (input.jump = true)}
        sx={{
          position: 'absolute',
          right: 'calc(122px + env(safe-area-inset-right))',
          bottom: bottom(32),
          pointerEvents: 'auto',
        }}
      >
        <ArrowUpward />
      </Fab>
      <Fab
        color="primary"
        aria-label="Действие"
        onClick={act}
        sx={{
          position: 'absolute',
          right: 'calc(20px + env(safe-area-inset-right))',
          bottom: bottom(34),
          width: 90,
          height: 90,
          pointerEvents: 'auto',
        }}
      >
        <PanTool sx={{ fontSize: 38 }} />
      </Fab>
    </>
  );
}
