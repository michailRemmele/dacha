import { useState } from 'react';

import type { ExplorerRef, TransferAction } from '../../../../../project';
import type { ExplorerSection } from '../../../../../types/tree-node';
import { getRefKey } from '../../../../../project/selection/references';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';
import { useEditor } from '../../../../hooks';

interface Clipboard {
  refs: ExplorerRef[];
  action: 'copy' | 'move';
}

export interface ClipboardActions {
  cut(refs?: ExplorerRef[]): void;
  copy(refs?: ExplorerRef[]): void;
  paste(targets?: ExplorerRef[]): void;
  canPaste(targets: ExplorerRef[]): boolean;
}

/** A tab owns the clipboard for its selection. A move consumes it only after a successful transfer. */
export const useExplorerClipboard = (
  section: ExplorerSection,
  selection: ExplorerRef[],
  transfer: (
    action: TransferAction,
    refs: ExplorerRef[],
    target?: ExplorerRef,
  ) => boolean,
): ClipboardActions & { cutKeys?: string[] } => {
  const editor = useEditor();
  const [clipboard, setClipboard] = useState<Clipboard>();

  const setClipboardSources = (
    action: Clipboard['action'],
    selection: ExplorerRef[],
  ): void => {
    const refs = editor
      .getSnapshot()
      .resolveClipboardSources(selection, action);
    if (refs) {
      setClipboard({ refs, action });
    }
  };

  const cut = (refs = selection): void => {
    setClipboardSources('move', refs);
  };

  const copy = (refs = selection): void => {
    setClipboardSources('copy', refs);
  };

  const resolvePasteTarget = (
    targets: ExplorerRef[],
  ): ExplorerRef | undefined => {
    if (section === 'assets') {
      return;
    }

    if (targets.length) {
      return targets[0];
    }

    const id = getSavedSelectedSceneId(editor);
    if (
      section === 'scenes' &&
      id &&
      clipboard?.refs.every((item) => item.kind === 'actor')
    ) {
      return { kind: 'scene', id };
    }
  };

  const canPaste = (targets: ExplorerRef[]): boolean => {
    if (!clipboard) {
      return false;
    }

    const target = resolvePasteTarget(targets);
    return editor
      .getSnapshot()
      .canTransfer(clipboard.action, clipboard.refs, target);
  };

  const paste = (targets = selection): void => {
    if (!clipboard) {
      return;
    }

    const applied = transfer(
      clipboard.action,
      clipboard.refs,
      resolvePasteTarget(targets),
    );
    if (applied && clipboard.action === 'move') {
      setClipboard(undefined);
    }
  };

  return {
    cut,
    copy,
    paste,
    canPaste,
    cutKeys:
      clipboard?.action === 'move' ? clipboard.refs.map(getRefKey) : undefined,
  };
};
