import { Box, Typography } from '@mui/material';

/** Браузер не дал рисовать трёхмерный мир. */
export function NoGraphics() {
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeContent: 'center',
        gap: 2,
        p: 3,
        maxWidth: 620,
        mx: 'auto',
      }}
    >
      <Typography variant="h2">Не получилось включить графику</Typography>
      <Typography>Открой настройки браузера, включи аппаратное ускорение и перезапусти браузер.</Typography>
      <Typography>Если не поможет, обнови браузер или попробуй другой.</Typography>
    </Box>
  );
}
