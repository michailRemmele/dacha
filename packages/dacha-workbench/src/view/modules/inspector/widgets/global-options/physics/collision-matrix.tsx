import { useMemo, useCallback, FC } from 'react';
import type { CSSProperties } from 'react';
import { Checkbox } from 'antd';
import type { CheckboxChangeEvent } from 'antd/lib/checkbox';

import { useProject, useStore } from '../../../../../hooks';
import type { CollisionLayer, CollisionMatrix } from 'dacha/physics';

import { cx } from '../../../../../../utils/cx';

import * as styles from './physics.module.css';
import { DEFAULT_LAYER } from './consts';

export interface CollisionMatrixProps {
  layers?: readonly CollisionLayer[];
}

export const CollisionMatrixField: FC<CollisionMatrixProps> = ({ layers }) => {
  const { editor } = useStore();

  const matrix = useProject(
    (project) => project.settings.find('physics')?.options.collisionMatrix,
  ) as CollisionMatrix | undefined;

  const formattedLayers = useMemo(
    () => [DEFAULT_LAYER, ...(layers ?? [])],
    [layers],
  );
  const columnLayers = useMemo(
    () => [...formattedLayers].reverse(),
    [formattedLayers],
  );

  const handleChange = useCallback(
    (rowId: string, columnId: string, checked: boolean) => {
      editor.execute((project) =>
        project.settings.physics.setCollision(rowId, columnId, checked),
      );
    },
    [editor],
  );

  return (
    <div
      className={styles.matrix}
      style={{ '--matrix-size': formattedLayers.length } as CSSProperties}
    >
      <div className={styles.matrixRow}>
        <div className={styles.matrixLabel} />
        {columnLayers.map((layer) => (
          <div
            className={cx(styles.matrixLabel, styles.matrixHeaderLabel)}
            key={layer.id}
          >
            {layer.name}
          </div>
        ))}
      </div>

      {formattedLayers.map((rowLayer, rowIndex) => (
        <div className={styles.matrixRow} key={rowLayer.id}>
          <div className={styles.matrixLabel}>{rowLayer.name}</div>
          {columnLayers
            .slice(0, formattedLayers.length - rowIndex)
            .map((columnLayer) => (
              <div className={styles.matrixCell} key={columnLayer.id}>
                <Checkbox
                  title={`${rowLayer.name} ✕ ${columnLayer.name}`}
                  checked={matrix?.[rowLayer.id]?.[columnLayer.id] ?? true}
                  onChange={(event: CheckboxChangeEvent) =>
                    handleChange(
                      rowLayer.id,
                      columnLayer.id,
                      event.target.checked,
                    )
                  }
                />
              </div>
            ))}
          {columnLayers
            .slice(formattedLayers.length - rowIndex)
            .map((columnLayer) => (
              <div className={styles.matrixSpacerCell} key={columnLayer.id} />
            ))}
        </div>
      ))}
    </div>
  );
};
