import { useContext } from 'react';

import { getByPath } from '../../../../../../../../../utils/get-by-path';
import { AnimationEditorContext } from '../../providers';

/** Read the selected item by its path from the root of the animation machine. */
export const useAnimationValue = (path?: string[]): unknown => {
  const { fields } = useContext(AnimationEditorContext);
  return path && getByPath(fields.values, path);
};
