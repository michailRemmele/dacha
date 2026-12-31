import type { FC } from 'react';
import type { Field, SchemaSection } from 'dacha';

import type { Fields } from '../editor/widget-fields';
import type { IconName } from './icon-name';

export type { IconName };

/** The current form supplied to a custom widget on each render. */
export interface WidgetProps {
  fields: Fields;
}

/** Describe the fields and sections of a form and optionally provide its React view. */
export interface WidgetSchema {
  fields?: Field[];
  sections?: Record<string, SchemaSection>;
  view?: FC<WidgetProps>;
  icon?: IconName;
}
