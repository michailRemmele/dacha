import { useCallback, useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { TriangleExclamation } from '@gravity-ui/icons';

import type { SelectOption } from '../../../../../types/inputs';
import { Icon } from '../../../../components/icon';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { Select } from '../select';

import * as styles from './reference-select.module.css';

/** @inline */
export interface ReferenceSelectProps {
  /** IDs of elements that describe this choice. */
  'aria-describedby'?: string;
  /** Selected ID, or null for no selection. */
  value: string | null;
  /** Use a name as the title and a stable ID as the value. */
  options: readonly SelectOption<string>[];
  /** Set to false to disable the control. Defaults to true. */
  available?: boolean;
  /** Receive the selected ID or null when cleared. */
  onChange: (value: string | null) => void;
  /** Called after a selection change. */
  onAccept?: () => void;
  /** CSS class for the dropdown control. */
  className?: string;
}

/**
 * Search for a reference by name. Unknown IDs appear as missing.
 * An empty ID shows no selection. Clearing the selection returns null.
 * Declare links to scenes, templates and actors as
 * [reference fields](/game-code/inspector-fields/#referring-to-scenes-templates-and-actors)
 * so the engine can find them.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { ReferenceSelect, useProject, type WidgetProps } from 'dacha-workbench';
 *
 * const ScenePicker = ({ fields }: WidgetProps) => {
 *   const scenes = useProject((project) => project.scenes.all);
 *   const scene = fields.get('nextScene');
 *   const id = scene.value;
 *
 *   return (
 *     <ReferenceSelect
 *       value={typeof id === 'string' ? id : null}
 *       options={scenes.map((s) => ({ title: s.name, value: s.id }))}
 *       onChange={(next) => scene.set(next ?? '')}
 *     />
 *   );
 * };
 * ```
 *
 * @function
 * @category Inputs & Layout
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
