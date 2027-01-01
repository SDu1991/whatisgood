import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useUi } from '../game/store';

/** Светлый занавес между сценами. */
export function Curtain() {
  const text = useUi((s) => s.curtain);
  // слова держим, пока занавес уходит
  const [last, setLast] = useState('');
  useEffect(() => {
    if (text !== null) setLast(text);
  }, [text]);
  const on = text !== null;
  return (
    <Box
      aria-live="polite"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 1250,
        display: 'grid',
        placeItems: 'center',
        p: 3,
        background: 'radial-gradient(#fffdf6, #fdeccb 70%, #f8d9c0)',
        opacity: on ? 1 : 0,
        pointerEvents: on ? 'auto' : 'none',
        transition: 'opacity .45s ease',
      }}
    >
      <Typography variant="h2" component="p" sx={{ textAlign: 'center', maxWidth: 620, textWrap: 'balance' }}>
        {text ?? last}
      </Typography>
    </Box>
  );
}
