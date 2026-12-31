import { useCallback, useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { TriangleExclamation } from '@gravity-ui/icons';

import type { SelectOption } from '../../../../../types/inputs';
import { Icon } from '../../../../components/icon';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { Select } from '../select';

import * as styles from './reference-select.module.css';

export interface ReferenceSelectProps {
  'aria-describedby'?: string;
  value: string | null;
  options: readonly SelectOption<string>[];
  available?: boolean;
  onChange: (value: string | null) => void;
  onAccept?: () => void;
  className?: string;
}

/**
 * A searchable dropdown for choosing a reference by name.
 * Unknown IDs appear as missing.
 * An empty ID shows no selection. Clearing the selection returns null.
 */
export const ReferenceSelect: FC<ReferenceSelectProps> = ({
  'aria-describedby': describedBy,
  value,
  options,
  available = true,
  onChange,
  onAccept,
  className,
}) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);

  const isMissing =
    !!value && !options.some((option) => option.value === value);

  const selectOptions = useMemo(
    () =>
      isMissing
        ? [
            ...options,
            {
              title: t('inspector.reference.missing'),
              value: value as string,
              disabled: true,
            },
          ]
        : options,
    [options, isMissing, value, t],
  );

  const renderMissing = useCallback(
    () => (
      <span className={styles.missing} data-testid="reference-missing">
        <Icon icon={<TriangleExclamation />} size={12} />
        {t('inspector.reference.missing')}
      </span>
    ),
    [t],
  );

  return (
    <Select
      aria-describedby={describedBy}
      className={className}
      options={selectOptions}
      value={value || null}
      onChange={onChange}
      onAccept={onAccept}
      allowEmpty={available}
      searchable
      disabled={!available}
      placeholder={t('inspector.reference.noValues')}
      labelRender={isMissing ? renderMissing : undefined}
    />
  );
};
