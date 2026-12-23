import { useContext, useEffect, useState } from 'react';

import { useEditor } from '../../../../hooks';
import {
  EngineContext,
  HotkeysContext,
  HotkeysScopeContext,
  EntitySelectionContext,
  SchemasContext,
} from '../../../../providers';
import type {
  ActorContext,
  ExplorerRef,
  Relocation,
  RemovalPreview,
  TransferAction,
} from '../../../../../project';
import {
  getActorRef,
  getRefKey,
  relocateSelection,
} from '../../../../../project/selection/references';
import { getSavedSelectedSceneId } from '../../../../../utils/get-saved-selected-scene-id';
import { EventType } from '../../../../../events';

export type Section = 'scenes' | 'templates' | 'assets';

interface Clipboard {
  refs: ExplorerRef[];
  action: 'copy' | 'move';
}

export interface ExplorerActions {
  selection: ExplorerRef[];
  cutKeys?: string[];
  addActor(context: ActorContext, name: string, parentId?: string): void;
  restore(target: ExplorerRef, ids: string[]): void;
  cut(refs?: ExplorerRef[]): void;
  copy(refs?: ExplorerRef[]): void;
  paste(targets?: ExplorerRef[]): void;
  remove(refs?: ExplorerRef[]): void;
  canPaste(targets: ExplorerRef[]): boolean;
  canRun(action: 'delete' | 'copy' | 'cut', refs: ExplorerRef[]): boolean;
  transfer(
    action: TransferAction,
    refs: ExplorerRef[],
    target?: ExplorerRef,
  ): boolean;
}

export const useExplorerActions = (
  section: Section,
  inspected: ExplorerRef | undefined,
  confirm: (plan: RemovalPreview) => void,
  expand: (key: string) => void,
): ExplorerActions => {
  const editor = useEditor();
  const { world } = useContext(EngineContext);
  const { walker } = useContext(SchemasContext);

  const selection = useContext(EntitySelectionContext).filter((item) => {
    const context = item.kind === 'actor' ? item.ref.context : item;
    return context.kind + 's' === section;
  });

  const [clipboard, setClipboard] = useState<Clipboard>();

  const scope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } =
    useContext(HotkeysContext);

  const addActor = (
    context: ActorContext,
    name: string,
    parentId?: string,
  ): void => {
    let entity: ExplorerRef | undefined;
    editor.execute((draft) => {
      const id = draft.actors(context).create(name, parentId);
      entity = { kind: 'actor', ref: { context, id } };
    });

    if (entity) {
      world.dispatchEvent(EventType.SelectEntities, { entities: [entity] });
      world.dispatchEvent(EventType.InspectEntity, { entity });
    }
  };

  const restore = (target: ExplorerRef, ids: string[]): void => {
    const parent = getActorRef(target);
    if (!parent) {
      return;
    }

    editor.execute((draft) => {
      draft.actors(parent.context).restore(parent.id, ids);
    });

    expand(getRefKey(target));
  };

  const canRun = (
    action: 'delete' | 'copy' | 'cut',
    refs: ExplorerRef[],
  ): boolean => {
    const project = editor.getSnapshot();
    if (action === 'delete') {
      return !!project.planRemoval(refs);
    }

    return !!project.resolveClipboardSources(
      refs,
      action === 'cut' ? 'move' : 'copy',
    );
  };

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

  const remove = (refs = selection): void => {
    const plan = editor.getSnapshot().planRemoval(refs);
    if (!plan) {
      return;
    }

    if (plan.counts) {
      confirm(plan);
      return;
    }

    editor.execute((draft) => draft.remove(refs));
  };

  const transfer = (
    action: TransferAction,
    refs: ExplorerRef[],
    target?: ExplorerRef,
  ): boolean => {
    if (!editor.getSnapshot().canTransfer(action, refs, target)) {
      return false;
    }

    let changes: Relocation[] = [];
    editor.execute((draft) => {
      changes = draft.transfer(action, refs, target, walker);
    });

    if (target) {
      expand(getRefKey(target));
    }

    if (changes.length) {
      const { entities, entity } = relocateSelection(changes, refs, inspected);

      world.dispatchEvent(EventType.SelectEntities, { entities });
      world.dispatchEvent(EventType.InspectEntity, { entity });
    }

    return true;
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

  useEffect(() => {
    const handlers = { cut, copy, paste, delete: remove };
    const keys = ['cut', 'copy', 'paste', 'delete'] as const;

    for (const key of keys) {
      addHotkeyListener(scope, key, handlers[key]);
    }

    return (): void => {
      for (const key of keys) {
        removeHotkeyListener(scope, key, handlers[key]);
      }
    };
  });

  return {
    selection,
    addActor,
    restore,
    cut,
    copy,
    remove,
    paste,
    canPaste,
    canRun,
    transfer,
    cutKeys:
      clipboard?.action === 'move' ? clipboard.refs.map(getRefKey) : undefined,
  };
};
