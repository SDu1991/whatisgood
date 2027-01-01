import { Box, Button, Fade, Paper, Typography } from '@mui/material';
import { useUi } from '../game/store';
import { choose } from '../game/talk';

/** Разговор внизу экрана. Ответ можно выбрать мышью, пальцем или цифрой. */
export function TalkDialog() {
  const dialog = useUi((s) => s.dialog);
  const touch = useUi((s) => s.touch);
  if (!dialog) return null;
  const first = dialog.options.findIndex((o) => !o[3]);
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        overflow: 'auto',
        touchAction: 'pan-y',
        display: 'grid',
        alignItems: 'end',
        justifyItems: 'center',
        p: 1.5,
        pb: 'calc(16px + env(safe-area-inset-bottom))',
      }}
    >
      <Fade in key={dialog.id} timeout={180}>
        <Paper
          role="dialog"
          aria-modal="true"
          aria-labelledby="talk-who"
          sx={{
            width: 'min(740px, 100%)',
            borderRadius: 6,
            p: { xs: 2, sm: 2.75 },
            display: 'grid',
            gap: 1.25,
            boxShadow: '0 18px 50px rgba(90,110,150,.4)',
          }}
        >
          <Typography id="talk-who" variant="h2" sx={{ fontSize: 25, color: '#5a74b8' }}>
            {dialog.who}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line' }}>{dialog.text}</Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 0.85,
              gridTemplateColumns: dialog.options.length > 6 ? 'repeat(auto-fit, minmax(190px, 1fr))' : undefined,
            }}
          >
            {dialog.options.map(([label, , hint, disabled], i) => (
              <Button
                key={i}
                color="secondary"
                disabled={disabled}
                autoFocus={!touch && i === first}
                onClick={() => choose(i)}
                sx={{ justifyContent: 'space-between', textAlign: 'left', gap: 1.5, px: 2, fontWeight: 400 }}
              >
                {label}
                {hint && (
                  <Typography
                    component="small"
                    variant="body2"
                    color="text.secondary"
                    sx={{ flex: 'none', maxWidth: '45%', textAlign: 'right' }}
                  >
                    {hint}
                  </Typography>
                )}
              </Button>
            ))}
          </Box>
        </Paper>
      </Fade>
    </Box>
  );
}
