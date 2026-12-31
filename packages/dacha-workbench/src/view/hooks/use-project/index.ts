import { useMemo, useSyncExternalStore } from 'react';
import {
  widgetProject,
  type WidgetProject,
} from '../../../project/widget-project';
import type { Project } from '../../../project';
import { useEditor } from '../use-editor';

/** Memoize each selection for the lifetime of a published revision. */
export function useProject<T>(
  select: (project: Project) => T,
  equal: (left: T, right: T) => boolean = Object.is,
): T {
  const editor = useEditor();
  const snapshot = useMemo(() => {
    let previous: Project | undefined;
    let result: T;
    return (): T => {
      const project = editor.getSnapshot();
      if (previous !== project) {
        const next = select(project);
        if (!previous || !equal(result, next)) {
          result = next;
        }
        previous = project;
      }
      return result;
    };
  }, [editor, select, equal]);
  return useSyncExternalStore(editor.subscribe, snapshot);
}

/**
 * Select read-only project data in a widget or editor. Workbench runs
 * the selector on each new snapshot and compares results with `Object.is`.
 * Select the smallest value you need. Use {@link Fields} for edits.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { useProject } from 'dacha-workbench';
 *
 * const StartScene = () => {
 *   const name = useProject((project) => {
 *     const id = project.startSceneId;
 *     return id === null ? undefined : project.scenes.find(id)?.name;
 *   });
 *   return <span>{name ?? 'No start scene'}</span>;
 * };
 * ```
 *
 * @category Fields & Project
 */
export function useWidgetProject<T>(select: (project: WidgetProject) => T): T {
  return useProject((project) => select(widgetProject(project)));
}
