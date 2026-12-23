import { useContext, useState, type FC } from 'react';
import type { TreeProps as AntTreeProps } from 'antd';

import type { RemovalPreview } from '../../../../../project';
import { getRefKey } from '../../../../../project/selection/references';
import type {
  ExplorerDataNode,
  GetMenuItemsFn,
} from '../../../../../types/tree-node';
import { EventType } from '../../../../../events';
import { useEditor } from '../../../../hooks';
import { EngineContext, InspectedEntityContext } from '../../../../providers';
import { Tree as BaseTree, useTreeKeys } from '../../../../components';

import { useExplorerActions, type Section } from './use-explorer-actions';
import { useExplorerMenu } from './use-explorer-menu';
import { RemovalConfirmation } from './removal-confirmation';

interface TreeProps {
  getContextMenuItems?: GetMenuItemsFn;
  className?: string;
  treeData: ExplorerDataNode[];
  section: Section;
  draggable?: boolean;
}

export const Tree: FC<TreeProps> = ({
  getContextMenuItems,
  className,
  treeData,
  section,
  draggable,
}) => {
  const editor = useEditor();
  const { world } = useContext(EngineContext);
  const inspected = useContext(InspectedEntityContext);
  const [pending, setPending] = useState<RemovalPreview>();

  const { expandedKeys, setExpandedKeys, expand } = useTreeKeys(
    treeData,
    inspected && getRefKey(inspected),
    `explorer.tab.${section}.expandedKeys`,
  );

  const actions = useExplorerActions(section, inspected, setPending, expand);
  const { selection, cutKeys, transfer } = actions;
  const { menu, onContextMenu } = useExplorerMenu(actions, getContextMenuItems);

  const allowDrop: AntTreeProps<ExplorerDataNode>['allowDrop'] = ({
    dragNode,
    dropNode,
    dropPosition,
  }) => {
    if (dropPosition !== 0 || !dragNode.value || !dropNode.value) {
      return false;
    }

    const refs = selection.some((item) => getRefKey(item) === dragNode.key)
      ? selection
      : [dragNode.value];

    return editor.getSnapshot().canTransfer('drop', refs, dropNode.value);
  };

  return (
    <>
      {menu}
      {pending?.counts && (
        <RemovalConfirmation
          pending={pending}
          onClose={() => setPending(undefined)}
        />
      )}
      <BaseTree
        onContextMenu={onContextMenu}
        className={className}
        expandedKeys={expandedKeys}
        onExpand={setExpandedKeys}
        selection={selection}
        cutKeys={cutKeys}
        onSelect={(entities) =>
          world.dispatchEvent(EventType.SelectEntities, { entities })
        }
        onInspect={(entity) =>
          world.dispatchEvent(EventType.InspectEntity, { entity })
        }
        allowDrop={draggable ? allowDrop : undefined}
        onDrop={(refs, target) => transfer('drop', refs, target)}
        onClickOutside={() => {
          world.dispatchEvent(EventType.SelectEntities, { entities: [] });
          world.dispatchEvent(EventType.InspectEntity, { entity: undefined });
        }}
        itemKey={getRefKey}
        treeData={treeData}
        draggable={draggable}
      />
    </>
  );
};
