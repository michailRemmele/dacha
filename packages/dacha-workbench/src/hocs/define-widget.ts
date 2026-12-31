import type { FC } from 'react'

import type { WidgetProps } from '../types/widget-schema'

import { widgetRegistry } from './widget-registry'

/**
 * Register an Inspector view when your extension loads. Use the name from
 * the class decorator. Workbench uses its built-in view when one exists
 * for that kind and name. The registration returns your component.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { defineWidget, Widget, type WidgetProps } from 'dacha-workbench';
 *
 * const WeaponWidget = ({ fields }: WidgetProps) => (
 *   <>
 *     <p>Damage per shot: {String(fields.get('damage').value)}</p>
 *     <Widget fields={fields} />
 *   </>
 * );
 *
 * defineWidget('Weapon')(WeaponWidget);
 * ```
 *
 * @category Widgets & Editors
 */
export const defineWidget = (
  name: string,
) => <T extends React.ComponentType<WidgetProps>>(Component: T): T => {
  widgetRegistry.addWidget(name, Component as FC<WidgetProps>)
  return Component
}
