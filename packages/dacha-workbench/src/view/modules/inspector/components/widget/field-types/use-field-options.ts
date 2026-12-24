import { useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetFieldOptionsFn } from 'dacha';
import type { SelectOption } from '../../../../../../types/inputs';
import { useProject } from '../../../../../hooks/use-project';
import { WidgetFieldContext } from '../widget-field-context';

export type FieldOptions =
  SelectOption[] | string[] | number[] | GetFieldOptionsFn;

export function useFieldOptions(options: FieldOptions): SelectOption[] {
  const { t } = useTranslation();
  const { fields } = useContext(WidgetFieldContext);
  const settings = useProject((project) => project.settings.all);
  return useMemo(() => {
    const list =
      typeof options === 'function'
        ? options({
            values: fields.values,
            globalOptions: Object.freeze(
              Object.fromEntries(
                settings.map((group) => [group.name, group.options]),
              ),
            ),
          })
        : options;
    return list.map((item) =>
      typeof item === 'object'
        ? { ...item, title: t(item.title) }
        : { title: String(item), value: item },
    );
  }, [fields, options, settings, t]);
}
