import { useSyncExternalStore, type ReactElement } from 'react';
import type { Field } from 'dacha';
import type { ActorRef, TransformValues } from '../../../../../project';
import { formatWidgetName } from '../../../../../utils/format-widget-name';
import { useStore } from '../../../../hooks/use-store';
import { FieldControl } from '../input-field';
import { fieldTypes } from '../widget/field-types';
import { fieldValueValidators } from '../widget/field-value-validators';

interface Props {
  actor: ActorRef;
  fields: Field[];
}

export function TransformForm({ actor, fields }: Props): ReactElement | null {
  const { editor } = useStore();
  const values = useSyncExternalStore(editor.subscribe, () =>
    editor.getSnapshot().findTransform(actor),
  );
  if (!values) {
    return null;
  }
  return (
    <div>
      {fields.map(({ name, type, ...properties }) => {
        if (type === 'data') {
          return null;
        }
        if (name !== 'offset' && name !== 'rotation' && name !== 'scale') {
          return null;
        }
        return (
          <FieldControl
            key={name}
            {...properties}
            label={formatWidgetName(name)}
            component={fieldTypes[type]}
            validate={fieldValueValidators[type]}
            initialValue={values[name]}
            commit={(value) =>
              editor.execute((project) =>
                project
                  .actor(actor)
                  .transform.set(name, value as TransformValues[typeof name]),
              )
            }
          />
        );
      })}
    </div>
  );
}
