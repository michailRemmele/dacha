import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { useEditor, useProject } from '../../../../../../hooks';
import { useActor } from '../../../../hooks/use-actor';
import { FieldControl } from '../../../../components/input-field';
import { FieldRow } from '../../../../components/field-row';
import { TextInput } from '../../../../components/text-input';

export const ActorName: FC = () => {
  const { t } = useTranslation();
  const actor = useActor();
  const editor = useEditor();
  const binding = useProject(
    (project) => actor && project.findActors(actor.context)?.find(actor.id),
    (a, b) =>
      a?.actor.name === b?.actor.name &&
      a?.isNameOverridden === b?.isNameOverridden,
  );

  if (!actor || !binding) {
    return null;
  }

  const handleRevert = (): void =>
    editor.execute((draft) => draft.actors(actor.context).revertName(actor.id));

  return (
    <FieldRow
      label={t('inspector.actorForm.field.name.label')}
      onRevert={binding.isNameOverridden ? handleRevert : undefined}
    >
      <FieldControl
        initialValue={binding.actor.name}
        component={TextInput}
        commit={(value) =>
          editor.execute((draft) =>
            draft.actors(actor.context).rename(actor.id, value as string),
          )
        }
      />
    </FieldRow>
  );
};
