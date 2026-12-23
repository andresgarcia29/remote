import type { RemotePlugin } from '@divergedev/remote-core';
import { DivergeRunLinkSlot } from './components/DivergeRunLinkSlot';
import DivergeHubScreen from './screens/DivergeHubScreen';

export const divergePlugin: RemotePlugin = {
  id: 'diverge',
  name: 'Diverge',
  plane: 'diverge',
  tabs: [
    {
      id: 'diverge',
      label: 'Diverge',
      href: '/p/diverge/hub',
      match: '/p/diverge',
      order: 60,
      isVisible: ({ pairedCells }) =>
        pairedCells.some((c) => (c.plane ?? 'converge').trim().toLowerCase() === 'diverge'),
    },
  ],
  routes: [
    {
      pattern: 'hub',
      title: 'Diverge',
      component: DivergeHubScreen,
    },
  ],
  slots: [
    {
      id: 'diverge-run-links',
      slot: 'run.detail.links',
      order: 10,
      component: DivergeRunLinkSlot,
    },
    {
      id: 'diverge-mission-links',
      slot: 'mission.detail.links',
      order: 10,
      component: DivergeRunLinkSlot,
    },
  ],
};
