import { createContext, useContext } from 'react';

import type { Fields, WidgetField } from '../../../../../editor/widget-fields';
import { bindList, type ListActions } from '../../../../../project/fields/list';

interface WidgetFieldContextType {
  fields: Fields;
  field: WidgetField;
  name: string;
  description?: string;
  descriptionId?: string;
  initialValue?: unknown;
  list?: ListActions;
  data?: Readonly<Record<string, unknown>>;
}

export const WidgetFieldContext = createContext<WidgetFieldContextType>(
  {} as WidgetFieldContextType,
);
export const WidgetFieldProvider = WidgetFieldContext.Provider;

/** Custom input callbacks own the commit when a widget supplies them. */
export function useListActions<T>(
  value: T[],
  commit: (next: T[]) => void,
): ListActions {
  const { list } = useContext(WidgetFieldContext);
  return list ?? bindList(value, (change) => commit(change(value) as T[]));
}
