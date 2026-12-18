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

/** Select from the same published revision that supplies the widget fields. */
export function useWidgetProject<T>(select: (project: WidgetProject) => T): T {
  return useProject((project) => select(widgetProject(project)));
}
