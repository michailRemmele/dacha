import { useMemo, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetFieldOptionsFn } from 'dacha';

import { useInspectorConfig } from '../../../../../../hooks/use-inspector-config';
import { useConfig } from '../../../../../../hooks/use-config';
import { LabelledSelect } from '../../../select';
import type {
  SelectProps,
  SelectOption,
} from '../../../../../../../types/inputs';
import type { LabelledProps } from '../../../labelled';
import { WidgetFieldContext } from '../../widget-field-context';
import { NAMESPACE_EDITOR } from '../../../../../../providers/schemas-provider/consts';

type SelectFieldProps = {
  options: SelectOption[] | string[] | GetFieldOptionsFn;
} & Omit<SelectProps, 'options'> &
  Omit<LabelledProps, 'children'>;

export const SelectField: FC<SelectFieldProps> = ({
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
    const option = formattedOptions.find((opt) => opt.value === value);
    return option
      ? value
      : t('inspector.components.select.option.none.title', {
          ns: NAMESPACE_EDITOR,
        });
  }, [value, formattedOptions]);

  return (
    <LabelledSelect
      options={formattedOptions}
      value={formattedValue}
      {...props}
    />
  );
};
