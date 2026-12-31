import { useState } from 'react';
import { useEditorCommands, type Fields } from 'dacha-workbench';

import { filterNestedPaths } from '../../../../../../../../../utils/filter-nested-paths';
import { getByPath } from '../../../../../../../../../utils/get-by-path';
import { editEntries } from '../../entries';
import { isInList, type InspectedEntity } from '../../selection';

export type Section = 'states' | 'transitions' | 'frames';

interface Clipboard {
  paths: string[][];
  kind: 'move' | 'copy';
}

export interface AnimationCommands {
  cutPaths: string[][];
  cut(section?: Section): void;
  copy(section?: Section): void;
  pasteSection?: Section;
  paste?(): void;
  delete(section?: Section): void;
}

const getSection = (path: string[]): Section => {
  const field = path.at(-2);
  if (field === 'frames' || field === 'transitions') {
    return field;
  }

  return 'states';
};

const getDestination = (
  source: string[],
  inspected?: InspectedEntity,
  framesPath?: string[],
): string[] | undefined => {
  const list = source.at(-2);
  switch (list) {
    case 'states':
      return ['states'];
    case 'substates':
    case 'transitions':
      return inspected?.statePath.concat(list);
    case 'frames':
      return framesPath;
  }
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

  const commands: AnimationCommands = {
    cutPaths: clipboard?.kind === 'move' ? clipboard.paths : [],
    cut: (section) => copy('move', section),
    copy: (section) => copy('copy', section),
    delete: (section) => {
      const paths = getSources(section);
      if (paths.length) {
        editEntries(fields, paths, { kind: 'remove' });
      }
    },
  };

  if (clipboard) {
    const { paths, kind } = clipboard;
    const destination = getDestination(paths[0], inspected, framesPath);
    if (
      destination &&
      Array.isArray(getByPath(fields.values, destination)) &&
      (kind === 'copy' || paths.every((path) => !isInList(path, destination)))
    ) {
      commands.pasteSection = getSection(paths[0]);
      commands.paste = (): void => {
        editEntries(fields, paths, { kind, destination });
        if (kind === 'move') {
          setClipboard(undefined);
        }
      };
    }
  }

  useEditorCommands(commands);
  return commands;
};
