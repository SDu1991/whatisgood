import { Box, LinearProgress, Typography } from '@mui/material';

export function Loading() {
  return (
    <Box sx={{ position: 'fixed', inset: 0, display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 2 }}>
      <Typography variant="h1" sx={{ fontSize: 48 }}>
        Узкий путь
      </Typography>
      <Typography>Строим деревни…</Typography>
      <LinearProgress sx={{ width: 220, height: 8, borderRadius: 4 }} />
    </Box>
  );
}
