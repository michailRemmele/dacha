import type { ReactElement } from 'react';

import { Tree as TreeView } from './index';
import type { TreeProps } from './types';

/**
 * A tree of expandable groups and items that users can select and drag together.
 * Use activeKey to reveal an item, or control expansion with expandedKeys and onExpand.
 */
export const Tree: <T>(props: TreeProps<T>) => ReactElement = TreeView;
