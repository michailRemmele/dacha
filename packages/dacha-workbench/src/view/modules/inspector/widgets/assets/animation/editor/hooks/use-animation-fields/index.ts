import { useContext } from 'react';

import type { Fields } from '../../../../../../../../../editor/widget-fields';
import { AnimationEditorContext } from '../../providers';

/** Bind the inspector to the fields of the animation item at this path. */
export const useAnimationFields = (path: string[]): Fields => {
  let { fields } = useContext(AnimationEditorContext);

  for (let i = 0; i < path.length; i++) {
    const field = fields.get(path[i]);
    if (path[i + 1]?.startsWith('id:')) {
      i += 1;
      fields = field.item(path[i].slice(3));
    } else {
      fields = field.object();
    }
  }

  return fields;
};
