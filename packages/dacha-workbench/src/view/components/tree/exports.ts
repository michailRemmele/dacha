import type { ReactElement } from 'react';

import { Tree as TreeView } from './index';
import type { TreeProps } from './types';

/**
 * Show groups of items that users can select and drag together.
 * Each {@link TreeNode} holds an optional game value of type `T`.
 * The tree passes those values to `onSelect`.
 *
 * By default the tree remembers open groups while it stays mounted.
 * To manage them yourself, pass both `expandedKeys` and `onExpand`.
 *
 * @example
 * ```tsx
 * import React, { useState } from 'react';
 * import { Tree, type TreeNode } from 'dacha-workbench';
 *
 * type Preset = { id: string; speed: number };
 *
 * const nodes: TreeNode<Preset>[] = [{
 *   key: 'movement',
 *   title: 'Movement',
 *   children: [
 *     { key: 'walk', title: 'Walk', value: { id: 'walk', speed: 60 } },
 *     { key: 'run', title: 'Run', value: { id: 'run', speed: 120 } },
 *   ],
 * }];
 *
 * const Presets = () => {
 *   const [selection, setSelection] = useState<Preset[]>([]);
 *   return (
 *     <Tree
 *       treeData={nodes}
 *       itemKey={(preset) => preset.id}
 *       selection={selection}
 *       onSelect={(presets) => setSelection(presets)}
 *     />
 *   );
 * };
 * ```
 *
 * @typeParam T - The game value stored in a node. In this example, each value is a Preset.
 * @function
 * @category Lists & Trees
 */
export const Tree: <T>(props: TreeProps<T>) => ReactElement = TreeView;
