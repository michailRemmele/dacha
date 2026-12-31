import type { FC } from 'react';
import type { Field, SchemaSection } from 'dacha';

import type { IconName } from './icon-name';

export type { IconName };

export interface WidgetProps {
  fields: import('../editor/widget-fields').Fields;
}

export interface WidgetSchema {
  fields?: Field[];
  sections?: Record<string, SchemaSection>;
  view?: FC<WidgetProps>;
  icon?: IconName;
}
