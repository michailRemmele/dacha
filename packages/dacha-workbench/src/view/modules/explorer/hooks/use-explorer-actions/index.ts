import { useContext, type ReactElement } from 'react';
import { message } from 'antd';
import { useTranslation } from 'react-i18next';

import { useEditor, useClipboardCommands } from '../../../../hooks';
import {
  EngineContext,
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
import type { ExplorerSection } from '../../../../../types/tree-node';
import { SCHEMA_GROUPS } from '../../../../../schema/collect-schemas';
import { EventType } from '../../../../../events';

import {
  useExplorerClipboard,
  type ClipboardActions,
} from '../use-explorer-clipboard';

export interface ExplorerActions extends ClipboardActions {
  addActor(context: ActorContext, name: string, parentId?: string): void;
  createTemplate(target: ExplorerRef): void;
  restore(target: ExplorerRef, ids: string[]): void;
  addAsset(kind: string): void;
  createVariant(id: string): void;
  remove(refs?: ExplorerRef[]): void;
  transfer(
    action: TransferAction,
    refs: ExplorerRef[],
    target?: ExplorerRef,
  ): boolean;
}

interface ExplorerActionsResult {
  actions: ExplorerActions;
  selection: ExplorerRef[];
  cutKeys?: string[];
  notifications: ReactElement;
}

export const useExplorerActions = (
  section: ExplorerSection,
  inspected: ExplorerRef | undefined,
  confirm: (plan: RemovalPreview) => void,
  expand: (key: string) => void,
): ExplorerActionsResult => {
  const editor = useEditor();
  const { t } = useTranslation();
  const [messages, notifications] = message.useMessage();
  const { world } = useContext(EngineContext);
  const schemas = useContext(SchemasContext);
  const { walker } = schemas;

  const selection = useContext(EntitySelectionContext).filter((item) => {
    const context = item.kind === 'actor' ? item.ref.context : item;
    return context.kind + 's' === section;
  });

  const addAsset = (kind: string): void => {
    const asset = schemas.assets.find((entry) => entry.name === kind);
    if (asset) {
      editor.execute((draft) =>
        draft.assets.create(kind, asset.schema.fields ?? []),
      );
    }
  };

  const createVariant = (id: string): void => {
    editor.execute((draft) => {
      const { name } = draft.templates.get(id);
      draft.templates.createVariant(
        id,
        t('explorer.templates.variantName', { name }),
      );
    });
  };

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

  const createTemplate = (target: ExplorerRef): void => {
    try {
      editor.execute((draft) => {
        draft.templates.createFromActor([target], {
          walker,
          lookup: (kind, name) =>
            schemas[SCHEMA_GROUPS[kind]].find((entry) => entry.name === name)
              ?.schema.fields,
        });
      });
    } catch {
      messages.error(t('explorer.scenes.createTemplate.error'));
    }
  };

  const restore = (target: ExplorerRef, ids: string[]): void => {
    const parent = getActorRef(target);
    if (!parent) {
      return;
    }

    try {
      editor.execute((draft) => {
        draft.actors(parent.context).restore(parent.id, ids);
      });
      expand(getRefKey(target));
    } catch {
      messages.error(
        t('explorer.actor.restoreChild.error', { count: ids.length }),
      );
    }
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

  const { cutKeys, ...clipboard } = useExplorerClipboard(
    section,
    selection,
    transfer,
  );
  const { cut, copy, paste } = clipboard;
  useClipboardCommands({ cut, copy, paste, delete: remove });

  return {
    actions: {
      ...clipboard,
      addActor,
      addAsset,
      createVariant,
      createTemplate,
      restore,
      remove,
      transfer,
    },
    selection,
    cutKeys,
    notifications,
  };
};
