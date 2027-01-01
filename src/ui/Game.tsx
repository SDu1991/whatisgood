import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { mount } from '../game/engine';
import { useUi } from '../game/store';
import { Curtain } from './Curtain';
import { Ending } from './Ending';
import { Hud } from './Hud';
import { MainMenu } from './MainMenu';
import { PanelDialog } from './PanelDialog';
import { TalkDialog } from './TalkDialog';
import { useControls } from './useControls';

if (import.meta.env.DEV) void import('../debug');

export default function Game() {
  const host = useRef<HTMLDivElement>(null);
  const screen = useUi((s) => s.screen);
  const ending = useUi((s) => s.ending);
  useEffect(() => mount(host.current!), []);
  useControls(host);
  return (
    <>
      <Box
        ref={host}
        sx={{ position: 'fixed', inset: 0, touchAction: 'none', '& canvas': { width: '100%', height: '100%' } }}
      />
      {screen === 'menu' && <MainMenu />}
      {screen === 'play' && !ending && <Hud />}
      <TalkDialog />
      <PanelDialog />
      <Curtain />
      {ending && <Ending kind={ending} />}
    </>
  );
}
