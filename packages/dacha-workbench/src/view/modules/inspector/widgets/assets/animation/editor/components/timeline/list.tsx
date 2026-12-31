import { useContext, useRef, useLayoutEffect } from 'react';
import type { FC, MouseEvent } from 'react';
import type { FrameConfig } from 'dacha/animation';

import { useAnimationValue } from '../../hooks';

import { isInList } from '../../selection';
import { AnimationEditorContext } from '../../providers';

import { Frame } from './frame';
import * as styles from './timeline.module.css';

export const List: FC<{ framesPath: string[] }> = ({ framesPath }) => {
  const {
    inspectedEntity,
    inspectEntity,
    selectedPaths,
    commands,
    selectEntities,
  } = useContext(AnimationEditorContext);

  const lastSelectedKey = useRef<string | undefined>(undefined);
  const lastSelectedKeys = useRef<string[]>([]);

  const frameIds = (paths: string[][]): string[] =>
    paths
      .filter((path) => isInList(path, framesPath))
      .map((path) => path.at(-1)!.slice(3));

  const selectedIds = frameIds(selectedPaths);
  const cutIds = frameIds(commands.cutPaths);

  const frames = useAnimationValue(framesPath) as FrameConfig[] | undefined;

  useLayoutEffect(() => {
    if (!selectedIds.includes(lastSelectedKey.current ?? '')) {
      lastSelectedKey.current = undefined;
    }
    lastSelectedKeys.current = lastSelectedKeys.current.filter((id) =>
      selectedIds.includes(id),
    );
  }, [selectedPaths]);

  const handleSelect = (key: string, event: MouseEvent): void => {
    if (!frames) {
      return;
    }

    const ctrlPick = event.ctrlKey || event?.metaKey;
    const shiftPick = event?.shiftKey;

    const keys = frames.map((frame) => frame.id);
    const selectedKeysSet = new Set(selectedIds);

    if (ctrlPick) {
      if (selectedKeysSet.has(key)) {
        selectedKeysSet.delete(key);
      } else {
        selectedKeysSet.add(key);
      }

      lastSelectedKeys.current = Array.from(selectedKeysSet);
      lastSelectedKey.current = key;
    } else if (shiftPick && lastSelectedKey.current) {
      selectedKeysSet.clear();

      const startIndex = keys.indexOf(lastSelectedKey.current);
      const endIndex = keys.indexOf(key);

      const newSelectedKeys = [
        ...lastSelectedKeys.current,
        ...keys.slice(
          Math.min(startIndex, endIndex),
          Math.max(startIndex, endIndex) + 1,
        ),
      ];
      newSelectedKeys.forEach((id) => selectedKeysSet.add(id));
    } else {
      selectedKeysSet.clear();
      selectedKeysSet.add(key);

      lastSelectedKeys.current = Array.from(selectedKeysSet);
      lastSelectedKey.current = key;
    }

    const newSelectedPaths = Array.from(selectedKeysSet).map((id) =>
      framesPath.concat(`id:${id}`),
    );

    selectEntities(newSelectedPaths);
    inspectEntity(newSelectedPaths[0]);
  };

  const handleClick = (event: React.MouseEvent<HTMLUListElement>): void => {
    if (
      event.target === event.currentTarget &&
      inspectedEntity?.type === 'frame'
    ) {
      selectEntities([]);
      inspectEntity(undefined);
    }
  };

  return (
    <ul className={styles.list} onClick={handleClick}>
      {frames?.map(({ id }, index) => (
        <li className={styles.listItem} key={id}>
          <Frame
            id={id}
            title={String(index)}
            onSelect={handleSelect}
            isSelected={selectedIds.includes(id)}
            isCut={cutIds.includes(id)}
          />
        </li>
      ))}
    </ul>
  );
};
