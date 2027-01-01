import type { FC } from 'react';
import type { Field, SchemaSection } from 'dacha';

import type { Fields } from '../editor/widget-fields';
import type { IconName } from './icon-name';

export type { IconName };

/**
 * Props that Inspector passes to a custom widget on each render.
 *
 * @category Widgets & Editors
 */
export interface WidgetProps {
  /** The form with its schema, current values and edit actions. */
  fields: Fields;
}

/**
 * Describe a form for a nested object or list item. Use {@link useSchemas}
 * to look up the schema of a registered class.
 *
 * @category Fields & Project
 */
export interface WidgetSchema {
  /** Field definitions in display order. Use `data` for values you draw yourself. */
  fields?: Field[];
  /** Options for each named group of fields. */
  sections?: Record<string, SchemaSection>;
  /** The custom Inspector view, if the class has one. */
  view?: FC<WidgetProps>;
  /**
   * Use a [Gravity UI icon](https://gravity-ui.com/icons) name such as
   * `"Star"` or `"Pencil"`.
   */
  icon?: IconName;
}
