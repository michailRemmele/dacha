import type { ReactElement } from 'react';

import { useEditor, useProject } from '../../../hooks';
import { useActor } from '../hooks/use-actor';
import { FieldControl } from '../components/input-field';
import { LabelledTextInput } from '../components';

export function ActorName({ label }: { label: string }): ReactElement | null {
  const actor = useActor();
  const editor = useEditor();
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
