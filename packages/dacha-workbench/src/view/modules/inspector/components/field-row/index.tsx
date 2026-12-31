import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRotateLeft } from '@gravity-ui/icons';

import { IconButton } from '../../../../components/icon-button';
import { NAMESPACE_EDITOR } from '../../../../providers/schemas-provider/consts';
import { Labelled, type LabelledProps } from '../labelled';

/** @inline */
interface FieldRowProps extends LabelledProps {
  /** Help text to show when the pointer rests on the label. */
  description?: string;
  /** Give this ID to the control as `aria-describedby` to link the help text. */
  descriptionId?: string;
  /** Show a Revert button that calls this handler. Omit it when the value is inherited. */
  onRevert?: () => void;
}

/**
 * Give your own control an Inspector label, help text and a Revert button.
 * Use {@link InputField} to bind the control to a field.
 *
 * If you import controls directly from `antd`, add a compatible version to
 * your game's `devDependencies` for TypeScript. Workbench supplies Ant Design
 * and its theme at runtime.
 *
 * @example
 * ```tsx
 * import React, { useId } from 'react';
 * import { FieldRow, InputField, NumberInput, type WidgetProps } from 'dacha-workbench';
 *
 * const DamageRow = ({ fields }: WidgetProps) => {
 *   const field = fields.get('damage');
 *   const id = useId();
 *   return (
 *     <FieldRow
 *       label="Damage"
 *       description="Damage per shot"
 *       descriptionId={id}
 *       onRevert={field.isOverridden ? field.revert : undefined}
 *     >
 *       <InputField
 *         field={field}
 *         component={NumberInput}
 *         validate={Number.isFinite}
 *         aria-describedby={id}
 *       />
 *     </FieldRow>
 *   );
 * };
 * ```
 *
 * @function
 * @category Inputs & Layout
 */
export const FieldRow: FC<FieldRowProps> = ({
  descriptionId,
  description,
  onRevert,
  ...props
}) => {
  const { t } = useTranslation(NAMESPACE_EDITOR);

  let action;
  if (onRevert) {
    const title = t('inspector.revert', { label: props.label });
    action = (
      <IconButton
        aria-label={title}
        title={title}
        icon={<ArrowRotateLeft />}
        onClick={onRevert}
      />
    );
  }

  return (
    <>
      <Labelled
        {...props}
        description={description}
        highlighted={!!onRevert}
        action={action}
      />
      {description && (
        <span hidden id={descriptionId}>
          {description}
        </span>
      )}
    </>
  );
};
