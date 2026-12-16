import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useContext,
  createContext,
  ReactElement,
  type ReactNode,
} from 'react';

import { filterNestedPaths } from '../../../utils/filter-nested-paths';
import { arraysEqual } from '../../../utils/arrays-equal';

import { HotkeysContext } from './hotkeys-provider';
import { HotkeysScopeContext } from './hotkeys-scope';

interface HotkeysSectionProviderProps {
  childrenFieldMap: Record<string, string | undefined>;
  rootPath?: string[];

  selectedPaths: string[][];
  onMoveTo?: (sourcePaths: string[][], destinationPath: string[]) => void;
  onCopyTo: (sourcePaths: string[][], destinationPath: string[]) => void;
  onRemove: (paths: string[][]) => void;
  children: ReactNode;
}

interface HotkeysSectionContextProps {
  clipboard: string[][] | undefined;
  isCut: boolean;
  cut: (paths?: string[][]) => void;
  copy: (paths?: string[][]) => void;
  paste: (paths?: string[][]) => void;
  remove: (paths?: string[][]) => void;
}

export const HotkeysSectionContext = createContext<HotkeysSectionContextProps>({
  clipboard: undefined,
  isCut: false,
  cut: () => {},
  copy: () => {},
  paste: () => {},
  remove: () => {},
});

export const HotkeysSectionProvider = ({
  childrenFieldMap,
  rootPath,
  selectedPaths,
  onMoveTo,
  onCopyTo,
  onRemove,
  children,
}: HotkeysSectionProviderProps): ReactElement => {
  const scope = useContext(HotkeysScopeContext);
  const { addHotkeyListener, removeHotkeyListener } =
    useContext(HotkeysContext);

  const [clipboard, setClipboard] = useState<string[][] | undefined>();
  const [isCut, setIsCut] = useState(false);

  const handleCut = useCallback(
    (selection = selectedPaths): void => {
      if (!onMoveTo) {
        return;
      }
      const paths = filterNestedPaths(selection);
      setClipboard(paths.length ? paths : undefined);
      setIsCut(true);
    },
    [selectedPaths, onMoveTo],
  );

  const handleCopy = useCallback(
    (selection = selectedPaths): void => {
      const paths = filterNestedPaths(selection);
      setClipboard(paths.length ? paths : undefined);
      setIsCut(false);
    },
    [selectedPaths],
  );

  const getPastePath = useCallback(
    (selection: string[][]): string[] | undefined => {
      if (!clipboard) {
        return;
      }

      let destinationPath = rootPath;

      if (selection.length) {
        const shortestPath = selection.reduce((acc, path) => {
          if (path.length < acc.length) {
            return path;
          }
          return acc;
        });
        const childrenField = childrenFieldMap[shortestPath.at(-2) as string];

        destinationPath = childrenField
          ? shortestPath.concat(childrenField)
          : rootPath;
      }

      return destinationPath;
    },
    [clipboard, isCut, childrenFieldMap, rootPath],
  );

  const handlePaste = useCallback(
    (selection = selectedPaths): void => {
      const destinationPath = getPastePath(selection);
      if (!clipboard || !destinationPath) {
        return;
      }
      if (isCut) {
        if (
          clipboard.every(
            (path) => !arraysEqual(path.slice(0, -1), destinationPath),
          )
        ) {
          onMoveTo?.(clipboard, destinationPath);
        }
        setClipboard(undefined);
        setIsCut(false);
      } else {
        onCopyTo(clipboard, destinationPath);
      }
    },
    [clipboard, isCut, selectedPaths, getPastePath, onMoveTo, onCopyTo],
  );

  const handleDelete = useCallback(
    (selection = selectedPaths): void => {
      if (!selection.length) {
        return;
      }

      onRemove(filterNestedPaths(selection));
    },
    [selectedPaths, onRemove],
  );

  useEffect(() => {
    addHotkeyListener(scope, 'cut', handleCut);
    addHotkeyListener(scope, 'copy', handleCopy);
    addHotkeyListener(scope, 'paste', handlePaste);
    addHotkeyListener(scope, 'delete', handleDelete);

    return (): void => {
      removeHotkeyListener(scope, 'cut', handleCut);
      removeHotkeyListener(scope, 'copy', handleCopy);
      removeHotkeyListener(scope, 'paste', handlePaste);
      removeHotkeyListener(scope, 'delete', handleDelete);
    };
  }, [
    scope,
    addHotkeyListener,
    removeHotkeyListener,
    handleCut,
    handleCopy,
    handlePaste,
    handleDelete,
  ]);

  const currentContext = useMemo(
    () => ({
      clipboard,
      isCut,
      cut: handleCut,
      copy: handleCopy,
      paste: handlePaste,
      remove: handleDelete,
    }),
    [clipboard, isCut, handleCut, handleCopy, handlePaste, handleDelete],
  );

  return (
    <HotkeysSectionContext.Provider value={currentContext}>
      {children}
    </HotkeysSectionContext.Provider>
  );
};
