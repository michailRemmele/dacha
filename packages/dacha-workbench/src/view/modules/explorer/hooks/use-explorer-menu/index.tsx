import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ExplorerRef, Project } from '../../../../../project';
import { useEditor } from '../../../../hooks';
import {
  useTreeContextMenu,
  type TreeContextMenu,
} from '../../../../components';
import {
  ContextPopup,
  type MenuAnchor,
} from '../../../../components/context-popup';
import { TemplatePicker } from '../../components/template-picker';
import { getExplorerMenuItems } from '../../menu';
import type { ExplorerActions } from '../use-explorer-actions';

interface Picker {
  anchor: MenuAnchor;
  target: ExplorerRef;
  templates: Project['templates']['all'];
}

export const useExplorerMenu = (
  actions: ExplorerActions,
): TreeContextMenu<ExplorerRef> => {
  const { t } = useTranslation();
  const editor = useEditor();
  const [picker, setPicker] = useState<Picker>();

  const commands = useTreeContextMenu<ExplorerRef>((node, selection, anchor) =>
    getExplorerMenuItems(
      {
        project: editor.getSnapshot(),
        actions,
        t,
        openPicker: (target, templates) =>
          setPicker({ anchor, target, templates }),
      },
      node,
      selection,
    ),
  );

  const closePicker = useCallback(() => {
    setPicker(undefined);
    picker?.anchor.returnFocus();
  }, [picker]);

  // A menu or picker belongs to the revision in which it was opened.
  const dismiss = picker ? closePicker : commands.dismiss;
  useEffect(() => {
    if (dismiss) {
      return editor.subscribe(dismiss);
    }
  }, [editor, dismiss]);

  if (!picker) {
    return commands;
  }

  return {
    onContextMenu: commands.onContextMenu,
    dismiss,
    menu: (
      <ContextPopup
        anchor={picker.anchor}
        onClose={() => setPicker(undefined)}
        popupRender={() => (
          <TemplatePicker
            templates={picker.templates}
            onClose={closePicker}
            onSelect={(id) =>
              actions.transfer(
                'drop',
                [{ kind: 'template', id }],
                picker.target,
              )
            }
          />
        )}
      />
    ),
  };
};
