import { useCallback, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';

import { getActorRef } from '../../../../../project/selection/references';
import { useEditor, useProject } from '../../../../hooks';
import type { TreeContextMenuItems } from '../../../../../types/tree-node';
import { Tree } from '../tree';

import { parseTemplates } from './utils';

export const TemplatesTree: FC = () => {
  const { t } = useTranslation();
  const editor = useEditor();
  const project = useProject(
    (snapshot) => snapshot,
    (a, b) => a.templates.all === b.templates.all,
  );
  const treeData = useMemo(() => parseTemplates(project), [project]);

  const getContextMenuItems = useCallback<TreeContextMenuItems>(
    (node, refs) => {
      if (!node?.value || refs.length !== 1) {
        return [];
      }

      const entity = node.value;
      const parent = getActorRef(entity);
      if (!parent) {
        return [];
      }

      const items = [
        {
          key: 'child',
          label: t('explorer.templates.addChild'),
          onClick: (): void =>
            editor.execute((draft) => {
              draft
                .actors(parent.context)
                .create(
                  t('explorer.templates.actionBar.template.new.title'),
                  parent.id,
                );
            }),
        },
      ];
      if (entity.kind === 'template') {
        items.push({
          key: 'variant',
          label: t('explorer.templates.createVariant'),
          onClick: (): void =>
            editor.execute((draft) => {
              const { name } = draft.templates.get(entity.id);
              draft.templates.createVariant(
                entity.id,
                t('explorer.templates.variantName', { name }),
              );
            }),
        });
      }

      return items;
    },
    [editor, t],
  );

  return (
    <Tree
      getContextMenuItems={getContextMenuItems}
      treeData={treeData}
      persistentStorageKey="explorer.tab.templates"
      draggable
    />
  );
};
