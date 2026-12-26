import {
  DEFAULT_FIXED_UPDATE_RATE,
  DEFAULT_MAX_FRAME_DELTA,
  DEFAULT_MAX_FIXED_UPDATES_PER_FRAME,
} from 'dacha';

import type { WidgetSchema } from '../../../../../../types/widget-schema';

export const performance: WidgetSchema = {
  icon: 'Tachometer',
  fields: [
    {
      name: 'maxFPS',
      description:
        'Limits how many frames the game runs per second. Set to 0 to use the browser’s frame rate.',
      type: 'number',
      initialValue: 0,
    },
    {
      name: 'fixedUpdateRate',
      description:
        'Fixed updates per second. A higher rate gives physics smaller time steps but uses more CPU.',
      type: 'number',
      initialValue: DEFAULT_FIXED_UPDATE_RATE,
    },
    {
      name: 'maxFrameDelta',
      description:
        'Caps the elapsed time per frame in milliseconds. A lower limit reduces sudden jumps after a pause.',
      type: 'number',
      initialValue: DEFAULT_MAX_FRAME_DELTA,
    },
    {
      name: 'maxFixedUpdatesPerFrame',
      description:
        'Limits how many fixed updates can run in one frame. At the limit, the game drops any remaining backlog.',
      type: 'number',
      initialValue: DEFAULT_MAX_FIXED_UPDATES_PER_FRAME,
    },
  ],
};
