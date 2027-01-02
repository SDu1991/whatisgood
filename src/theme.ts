/** Оформление: светлые пастельные панели, мёд для действий, слива для греха. */
import { alpha, createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    sin: Palette['primary'];
    glass: string;
  }
  interface PaletteOptions {
    sin: PaletteOptions['primary'];
    glass: string;
  }
}

const ink = '#38405f';
const heading = 'var(--head-font, "Philosopher"), Georgia, serif';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#ffd06a', light: '#ffe6ad', dark: '#f5bd48', contrastText: '#4a3510' },
    secondary: { main: '#dfe8fb', light: '#eef3fd', dark: '#cbd9f6', contrastText: ink },
    sin: { main: '#efe0f3', light: '#f7eff9', dark: '#8a5f98', contrastText: '#5b3a68' },
    background: { default: '#cfe8f7', paper: '#fffbf3' },
    text: { primary: ink, secondary: '#626a88' },
    glass: alpha('#fffbf3', 0.9),
  },
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: 'var(--body-font, "Golos Text"), system-ui, sans-serif',
    h1: { fontFamily: heading, fontWeight: 700, lineHeight: 1.05 },
    h2: { fontFamily: heading, fontWeight: 700, fontSize: 28, lineHeight: 1.1 },
    h3: { fontFamily: heading, fontWeight: 700, fontSize: 20, lineHeight: 1.2 },
    body1: { fontSize: 17, lineHeight: 1.5 },
    body2: { fontSize: 15, lineHeight: 1.45 },
    button: { textTransform: 'none', fontWeight: 600, fontSize: 16 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': { height: '100%' },
        // в Golos Text нет вьетнамских букв
        'html:lang(lv), html:lang(ltg), html:lang(pl), html:lang(hr)': {
          '--head-font': '"Alegreya"',
          fontVariantNumeric: 'lining-nums',
        },
        'html:lang(vi)': { '--body-font': 'system-ui' },
        body: {
          overflow: 'hidden',
          overscrollBehavior: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: 'none',
          WebkitTapHighlightColor: 'transparent',
        },
        canvas: { display: 'block' },
        '@media (prefers-reduced-motion: reduce)': {
          '*': { animation: 'none !important', transition: 'none !important' },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, variant: 'contained', disableFocusRipple: true },
      styleOverrides: {
        root: {
          minHeight: 46,
          borderRadius: 14,
          paddingInline: 20,
          '&.Mui-focusVisible': { outline: '3px solid #8fa9e6', outlineOffset: 2 },
        },
      },
    },
    MuiIconButton: { styleOverrides: { root: { width: 46, height: 46 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: { styleOverrides: { root: { borderRadius: 18 } } },
    MuiTab: { styleOverrides: { root: { minHeight: 46, fontSize: 16 } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiToggleButtonGroup: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: '#ffe6ad', color: '#4a3510' },
          minHeight: 46,
          paddingInline: 18,
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
  },
});
