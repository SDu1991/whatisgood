import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { pace } from '../game/core/pace';
import { useSettings } from '../game/settings';

/** Счётчик кадров в углу, если игрок его включил. */
export function Fps() {
  const on = useSettings((s) => s.fps);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setN(pace.fps), 500);
    return () => clearInterval(id);
  }, [on]);
  if (!on || !n) return null;
  return (
    <Box
      sx={{
        position: 'fixed',
        right: 'calc(10px + env(safe-area-inset-right))',
        bottom: 'calc(4px + env(safe-area-inset-bottom))',
        px: 1,
        borderRadius: 2,
        bgcolor: 'glass',
        fontSize: 13,
        fontWeight: 600,
        pointerEvents: 'none',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {n} FPS
    </Box>
  );
}
