import type { DraftScenes } from '../collections/draft-scenes';
import type { Project } from '../project';
import type { Draft } from '../../store/store';
import { filterNestedEntries } from '../../utils/filter-nested-paths';
import { includesArray } from '../../utils/includes-array';

import {
  resolveSelectionRoots,
  getRefKey,
  type ExplorerRef,
} from './references';
import {
  collectTemplateDependents,
  type TemplateDependent,
} from './template-dependencies';

/**
 * Preview for the confirmation dialog. Changes to scenes or templates
 * invalidate the preview.
 */
export interface RemovalPreview {
  refs: ExplorerRef[];
  /**
   * Present when confirmation is required. Counts only dependent removals
   * outside branches already being deleted. Explicitly selected templates
   * never count as dependent variants.
   */
  counts?: { variants: number; sceneInstances: number; nested: number };
  isCurrent(project: Project): boolean;
  matchesSelection(selection: ExplorerRef[]): boolean;
}

/**
 * Applies local hiding and cascading deletions together. Rebuild it from the
 * draft after confirmation.
 */
interface RemovalPlan extends RemovalPreview {
  apply(draft: Draft, sceneEdits: DraftScenes): void;
}

type RemovalEntry =
  | { kind: 'scene'; id: string; path: string[] }
  | { kind: 'declaration'; path: string[] }
  | TemplateDependent;

function countDependents(entries: RemovalEntry[]): RemovalPreview['counts'] {
  const counts = { variants: 0, sceneInstances: 0, nested: 0 };

  for (const entry of entries) {
    switch (entry.kind) {
      case 'variant':
        counts.variants++;
        break;
      case 'sceneInstance':
        counts.sceneInstances++;
        break;
      case 'nested':
        counts.nested++;
        break;
    }
  }

  if (counts.variants || counts.sceneInstances || counts.nested) {
    return counts;
  }
}

export function planRemoval(
  project: Project,
  refs: ExplorerRef[],
): RemovalPlan | undefined {
  const roots = resolveSelectionRoots(project, refs);
  if (!roots) {
    return;
  }

  const templates: string[] = [];
  const entries: RemovalEntry[] = [];
  const hidden: string[][] = [];

  for (const root of roots) {
    if (root.kind === 'actor') {
      const { context, id } = root.ref;
      const { owner } = project.actors(context).get(id);
      if (owner.target) {
        hidden.push(owner.savedPath.concat('overrides', owner.target));
      } else {
        entries.push({ kind: 'declaration', path: [...owner.savedPath] });
      }
      continue;
    }

    const path = [root.kind + 's', 'id:' + root.id];
    if (root.kind === 'scene') {
      entries.push({ kind: 'scene', id: root.id, path });
      continue;
    }

    if (root.kind === 'template') {
      templates.push(root.id);
    }
    entries.push({ kind: 'declaration', path });
  }

  if (templates.length) {
    entries.push(...collectTemplateDependents(project.game, templates));
  }

  const removals = filterNestedEntries(entries, (entry) => entry.path);
  const keys = refs.map(getRefKey);
  const { scenes, templates: definitions } = project.game;

  return {
    refs: refs.slice(),
    counts: countDependents(removals),

    isCurrent(project: Project): boolean {
      return (
        scenes === project.game.scenes && definitions === project.game.templates
      );
    },

    matchesSelection(selection: ExplorerRef[]): boolean {
      return (
        selection.length === keys.length &&
        keys.every((key, index) => key === getRefKey(selection[index]))
      );
    },

    apply(draft: Draft, sceneEdits: DraftScenes): void {
      for (const path of hidden) {
        if (removals.some((parent) => includesArray(path, parent.path))) {
          continue;
        }

        draft.ensure(path, {});
        draft.set(path.concat('removed'), true);
      }

      for (const entry of removals) {
        if (entry.kind === 'scene') {
          sceneEdits.remove(entry.id);
        } else {
          draft.remove(entry.path);
        }
      }
    },
  };
}
