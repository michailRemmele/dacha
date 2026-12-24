import React from 'react';
import {
  defineWidget,
  useProject,
  Widget,
  type WidgetProps,
} from 'dacha-workbench';

function WobbleWidget({ fields }: WidgetProps): React.ReactElement {
  const count = useProject((project) => project.scenes.all.length);
  return (
    <>
      <button
        type="button"
        data-testid="wobble-preset"
        onClick={() => fields.get('amplitude').set(count + 10)}
      >
        {count}
      </button>
      <Widget fields={fields} />
    </>
  );
}

defineWidget('Wobble')(WobbleWidget);
