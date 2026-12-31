/** Мелкие детали окон. */
import type { ReactNode } from 'react';
import { Box, Card, Typography } from '@mui/material';

export const Grid = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(255px, 100%), 1fr))', gap: 1.4 }}>
    {children}
  </Box>
);
interface InfoProps {
  title: string;
  children?: ReactNode;
  tone?: 'plain' | 'dim' | 'sin';
}
export const Info = ({ title, children, tone = 'plain' }: InfoProps) => (
  <Card
    sx={{
      bgcolor: tone === 'sin' ? 'sin.main' : 'secondary.light',
      color: tone === 'sin' ? 'sin.contrastText' : undefined,
      opacity: tone === 'dim' ? 0.72 : 1,
      p: 1.9,
      display: 'grid',
      gap: 0.9,
      alignContent: 'start',
      justifyItems: 'start',
    }}
  >
    <Typography variant="h3">{title}</Typography>
    {children}
  </Card>
);
export const Note = ({ children }: { children: ReactNode }) => (
  <Typography variant="body2" component="div">
    {children}
  </Typography>
);
