import { lazy, Suspense } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import { Loading } from './ui/Loading';
import { NoGraphics } from './ui/NoGraphics';

// Мир строится при загрузке модуля, поэтому сначала показываем заставку.
const Game = lazy(async () => {
  await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)));
  // без видеокарты некоторые браузеры совсем не дают рисовать: объясняем, что включить
  if (!document.createElement('canvas').getContext('webgl2')) return { default: NoGraphics };
  return import('./ui/Game');
});

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Suspense fallback={<Loading />}>
        <Game />
      </Suspense>
    </ThemeProvider>
  );
}
