import type { ReactElement } from 'react';

import { useStore, useProject } from '../../../hooks';
import { useInspectorConfig } from '../../../hooks/use-inspector-config';
import { FieldControl } from '../components/input-field';
import { LabelledTextInput } from '../components';

export function ActorName({ label }: { label: string }): ReactElement | null {
  const { actor } = useInspectorConfig();
  const { editor } = useStore();
  const name = useProject(
    (project) =>
      actor && project.findActors(actor.context)?.find(actor.id)?.actor.name,
  );
  if (!actor) {
    return null;
  }

  return (
    <FieldControl
      initialValue={name}
      component={LabelledTextInput}
      label={label}
      commit={(value) =>
        editor.execute((draft) =>
          draft.actors(actor.context).rename(actor.id, value as string),
        )
      }
    />
  );
}
