import { useState } from 'react';

import type { Fields } from '../../../../../../../../../editor/widget-fields';
import { arraysEqual } from '../../../../../../../../../utils/arrays-equal';
import { filterNestedPaths } from '../../../../../../../../../utils/filter-nested-paths';
import { getByPath } from '../../../../../../../../../utils/get-by-path';
import { useClipboardCommands } from '../../../../../../../../hooks/use-clipboard-commands';
import { editEntries } from '../../entries';
import type { InspectedEntity } from '../../selection';

export type Section = 'states' | 'transitions' | 'frames';

interface Clipboard {
  paths: string[][];
  kind: 'move' | 'copy';
}

export interface AnimationCommands {
  cutPaths: string[][];
  cut(section?: Section): void;
  copy(section?: Section): void;
  paste(section?: Section): void;
  delete(section?: Section): void;
}

const getSection = (path: string[]): Section => {
  const field = path.at(-2);
  if (field === 'frames' || field === 'transitions') {
    return field;
  }

  return 'states';
};

export const useAnimationCommands = (
  fields: Fields,
  selection: string[][],
  inspected: InspectedEntity | undefined,
  framesPath: string[] | undefined,
): AnimationCommands => {
  const [clipboard, setClipboard] = useState<Clipboard>();

  if (clipboard?.paths.some((path) => !getByPath(fields.values, path))) {
    setClipboard(undefined);
  }

  const getSources = (section?: Section): string[][] => {
    if (
      !selection.length ||
      (section && getSection(selection[0]) !== section)
    ) {
      return [];
    }

    return filterNestedPaths(selection);
  };

  const copy = (kind: Clipboard['kind'], section?: Section): void => {
    const paths = getSources(section);
    if (paths.length) {
      setClipboard({ paths, kind });
    }
  };

  const paste = (section?: Section): void => {
    if (!clipboard) {
      return;
    }

    const { paths, kind } = clipboard;
    const source = paths[0];
    if (section && getSection(source) !== section) {
      return;
    }

    let destination: string[] | undefined;
    switch (source.at(-2)) {
      case 'states':
        destination = ['states'];
        break;
      case 'substates':
        destination = inspected?.statePath.concat('substates');
        break;
      case 'transitions':
        destination = inspected?.statePath.concat('transitions');
        break;
      case 'frames':
        destination = framesPath;
        break;
    }

    if (!destination || !Array.isArray(getByPath(fields.values, destination))) {
      return;
    }

    if (kind === 'move') {
      if (paths.some((path) => arraysEqual(path.slice(0, -1), destination))) {
        return;
      }

      setClipboard(undefined);
    }

    editEntries(fields, paths, { kind, destination });
  };

  const commands: AnimationCommands = {
    cutPaths: clipboard?.kind === 'move' ? clipboard.paths : [],
    cut: (section) => copy('move', section),
    copy: (section) => copy('copy', section),
    paste,
    delete: (section) => {
      const paths = getSources(section);
      if (paths.length) {
        editEntries(fields, paths, { kind: 'remove' });
      }
    },
  };

  useClipboardCommands(commands);
  return commands;
};
