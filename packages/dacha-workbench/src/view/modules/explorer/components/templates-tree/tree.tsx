import { useCallback, useContext, useMemo, FC } from 'react';
import type { TemplateDefinition } from 'dacha';

import {
  InspectedEntityContext,
  EntitySelectionContext,
} from '../../../../providers';
import { useTranslation } from 'react-i18next';
import { addTemplate, createVariant } from '../../../../commands/templates';
import { useCommander, useConfig } from '../../../../hooks';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { Tree } from '../tree';
import { CHILDREN_FIELD_MAP } from '../../consts';

import { parseTemplates, getInspectedKey, getSelectedPaths } from './utils';

export const TemplatesTree: FC = () => {
  const { path: inspectedEntityPath } = useContext(InspectedEntityContext);
  const { paths: selectedEntitiesPaths } = useContext(EntitySelectionContext);

  const { t } = useTranslation();
  const { dispatch } = useCommander();
  const templates = useConfig('templates') as TemplateDefinition[];
  const treeData = useMemo(() => parseTemplates(templates), [templates]);

  const getContextMenuItems = useCallback<TreeContextMenuItems>(
    (node, paths) => {
      if (!node || paths.length !== 1) {
        return [];
      }
      const items = [
        {
          key: 'child',
          label: t('explorer.templates.addChild'),
          onClick: (): void => dispatch(addTemplate(node.path)),
        },
      ];
      if (node.path.length === 2) {
        items.push({
          key: 'variant',
          label: t('explorer.templates.createVariant'),
          onClick: (): void => dispatch(createVariant(node.path)),
        });
      }
      return items;
    },
    [dispatch, t],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      treeData={treeData}
      inspectedKey={getInspectedKey(inspectedEntityPath)}
      selectedPaths={getSelectedPaths(selectedEntitiesPaths)}
      persistentStorageKey="explorer.tab.templates"
      draggable
      childrenFieldMap={CHILDREN_FIELD_MAP}
    />
  );
};
