import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FC,
} from 'react';
import { useTranslation } from 'react-i18next';
import type { StateConfig } from 'dacha/animation';
import { Tree } from 'dacha-workbench';

import { editEntries } from '../../entries';
import { pathKey } from '../../selection';
import { AnimationEditorContext } from '../../providers';
import { parseStates, getSelectedPaths } from './utils';

import * as editorStyles from '../../editor.module.css';

export const List: FC = () => {
  const { t } = useTranslation();
  const {
    fields,
    inspectedEntity,
    inspectEntity,
    selectEntities,
    selectedPaths,
    commands,
  } = useContext(AnimationEditorContext);

  const statePath = inspectedEntity?.statePath;
  const substatePath = inspectedEntity?.substatePath;

  const initialState = fields.values.initialState as string;

  const states = fields.values.states as StateConfig[];

  const treeData = useMemo(
    () =>
      parseStates(
        states,
        initialState,
        t('assets.animation.editor.state.initial.title'),
      ),
    [states, initialState, t],
  );

  const handleClickOutside = useCallback(() => {
    if (
      inspectedEntity?.type === 'state' ||
      inspectedEntity?.type === 'substate'
    ) {
      selectEntities([]);
      inspectEntity(undefined);
    }
  }, [inspectedEntity, inspectEntity, selectEntities]);

  const active = substatePath ?? statePath;
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);

  // Two consecutive frames can share the same active substate.
  useEffect(() => {
    if (substatePath && statePath) {
      const group = pathKey(statePath);
      setExpandedKeys((keys) =>
        keys.includes(group) ? keys : [...keys, group],
      );
    }
  }, [substatePath, statePath]);

  const inactive =
    inspectedEntity?.type === 'frame' || inspectedEntity?.type === 'transition';

  return (
    <Tree
      className={inactive ? editorStyles.inactiveTree : undefined}
      treeData={treeData}
      itemKey={pathKey}
      activeKey={active && pathKey(active)}
      expandedKeys={expandedKeys}
      onExpand={setExpandedKeys}
      cutKeys={commands.cutPaths.map(pathKey)}
      selection={getSelectedPaths(selectedPaths, inspectedEntity)}
      onInspect={inspectEntity}
      onSelect={selectEntities}
      onClickOutside={handleClickOutside}
      draggable
      onDrop={(paths, target) => {
        if (
          target.at(-2) !== 'states' ||
          paths.some(
            (path) => path.at(-2) !== 'substates' || path[1] === target[1],
          )
        ) {
          return;
        }

        editEntries(fields, paths, {
          kind: 'move',
          destination: target.concat('substates'),
        });
      }}
    />
  );
};
