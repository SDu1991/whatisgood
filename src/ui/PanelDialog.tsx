import { useState, type ReactNode } from 'react';
import { Box, Dialog, IconButton, Tab, Tabs, Typography } from '@mui/material';
import Close from '@mui/icons-material/Close';
import { useUi, type Panel } from '../game/store';
import { closePanel } from '../game/talk';
import { ChapelWork } from './ChapelWork';
import { Furnish, PaintHome } from './HomeYard';
import { Conscience, Deeds, People, Saints, Thoughts } from './Journal';
import { MapView } from './MapView';
import { Buy, Sell } from './Market';
import { Prayers } from './Prayers';
import { Rosary } from './Rosary';
import { Tales } from './Tales';

function content(p: Panel): { title: string; tab: number; tabs: [string, ReactNode][] } {
  switch (p.kind) {
    case 'journal':
      return {
        title: 'Журнал',
        tab: p.tab,
        tabs: [
          ['Дела', <Deeds />],
          ['Люди', <People />],
          ['Совесть', <Conscience />],
          ['Святые', <Saints />],
          ['Истории', <Tales />],
          ['Мысли', <Thoughts />],
        ],
      };
    case 'prayers':
      return {
        title: 'Молитва',
        tab: p.tab,
        tabs: [
          ['Молитвы', <Prayers first={p.prayer} />],
          ['Розарий', <Rosary />],
        ],
      };
    case 'market':
      return {
        title: p.title,
        tab: 0,
        tabs: [
          ['Продать', <Sell rate={p.rate} />],
          ['Купить', <Buy />],
        ],
      };
    case 'home':
      return {
        title: 'Дом и сад',
        tab: p.tab,
        tabs: [
          ['Обустроить', <Furnish />],
          ['Покрасить', <PaintHome />],
        ],
      };
    case 'chapel':
      return { title: 'Часовня на лугу', tab: 0, tabs: [['Стройка', <ChapelWork />]] };
    case 'tales':
      return { title: 'Истории', tab: 0, tabs: [['Истории', <Tales />]] };
    case 'map':
      return { title: 'Карта', tab: 0, tabs: [['Карта', <MapView />]] };
  }
}

function PanelBody({ panel }: { panel: Panel }) {
  const { title, tab, tabs } = content(panel);
  const [open, setOpen] = useState(tab);
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, pt: 2, pb: 0.5 }}>
        <Typography id="panel-title" variant="h2" sx={{ flex: 1 }}>
          {title}
        </Typography>
        <IconButton onClick={closePanel} aria-label="Закрыть" sx={{ bgcolor: 'secondary.main' }}>
          <Close />
        </IconButton>
      </Box>
      {tabs.length > 1 && (
        <Tabs
          value={open}
          onChange={(_, v: number) => setOpen(v)}
          variant="scrollable"
          sx={{ px: 1.5, '& .MuiTabs-indicator': { height: 4, borderRadius: 2 } }}
          textColor="inherit"
        >
          {tabs.map(([name]) => (
            <Tab key={name} label={name} />
          ))}
        </Tabs>
      )}
      <Box key={open} sx={{ overflowY: 'auto', touchAction: 'pan-y', px: 2.5, pt: 1.5, pb: 2.75 }}>
        {tabs[open][1]}
      </Box>
    </>
  );
}

export function PanelDialog() {
  const panel = useUi((s) => s.panel);
  if (!panel) return null;
  return (
    <Dialog
      open
      onClose={closePanel}
      maxWidth="md"
      fullWidth
      aria-labelledby="panel-title"
      slotProps={{
        paper: { sx: { borderRadius: 6, m: 1.25, maxHeight: 'calc(100% - 20px)', width: 'calc(100% - 20px)' } },
        backdrop: { sx: { bgcolor: 'rgba(90,110,150,.38)' } },
      }}
    >
      {/* у каждого окна свои вкладки, поэтому состояние не переносим */}
      <PanelBody key={JSON.stringify(panel)} panel={panel} />
    </Dialog>
  );
}
