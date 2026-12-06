import { useMemo, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetFieldOptionsFn } from 'dacha';

import { useInspectorConfig } from '../../../../../../hooks/use-inspector-config';
import { useConfig } from '../../../../../../hooks/use-config';
import { LabelledMultiSelect } from '../../../multi-select';
import type {
  MultiSelectProps,
  SelectOption,
} from '../../../../../../../types/inputs';
import type { LabelledProps } from '../../../labelled';
import { WidgetFieldContext } from '../../widget-field-context';
import { NAMESPACE_EDITOR } from '../../../../../../providers/schemas-provider/consts';

type MultiSelectFieldProps = {
  options: SelectOption[] | string[] | GetFieldOptionsFn;
} & Omit<MultiSelectProps, 'options'> &
  Omit<LabelledProps, 'children'>;

export const MultiSelectField: FC<MultiSelectFieldProps> = ({
  options,
  value,
  ...props
}) => {
  const { t } = useTranslation();
  const { get: getConfig } = useInspectorConfig();
  const context = useContext(WidgetFieldContext);

  const projectConfig = useConfig([]);

  const formattedOptions = useMemo(() => {
    const list =
      typeof options === 'function' ? options(getConfig, context) : options;

    return list.map((option) =>
      typeof option !== 'object'
        ? { title: String(option), value: option }
        : { title: t(option.title), value: option.value },
    );
  }, [getConfig, context, options, projectConfig]);

  const formattedValue = useMemo(() => {
    return value.map((entry, index) => {
      const option = formattedOptions.find((opt) => opt.value === entry);
      return option
        ? entry
        : `${t('inspector.components.select.option.none.title', { ns: NAMESPACE_EDITOR })} ${index + 1}`;
    });
  }, [value, formattedOptions]);

  return (
    <LabelledMultiSelect
      options={formattedOptions}
      value={formattedValue}
      {...props}
    />
  );
};
