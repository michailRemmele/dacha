import { useEffect, useCallback, useRef, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';
import { arrayMove } from '@dnd-kit/sortable';
import { type SortingLayer } from 'dacha/renderer';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { LabelledSelect } from '../../../components';
import { Field } from '../../../components/field';
import { useProject, useStore } from '../../../../../hooks';
import { getUniqueName } from '../../../../../../utils/get-unique-name';
import { NeedsReloadContext } from '../../../../../providers';

import * as styles from './sorting.module.css';
import { DraggableSortingLayers } from './draggable-sorting-layers';
import { SORTING_SETTINGS_PATH, ORDER_OPTIONS } from './consts';

export const SortingWidget: FC<WidgetProps> = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const { setNeedsReload } = useContext(NeedsReloadContext);

  const layers = useProject(
    (project) => project.settings.find('sorting')?.options.layers,
  ) as readonly SortingLayer[] | undefined;

  const prevLayers = useRef(layers);

  useEffect(() => {
    if (layers === prevLayers.current) {
      return;
    }

    setNeedsReload(true);
    prevLayers.current = layers;
  }, [layers]);

  const handleAddNewLayer = useCallback(() => {
    if (!layers) {
      return;
    }

    editor.execute((project) =>
      project.settings.update('sorting', {
        layers: [
          ...layers,
          { id: uuid(), name: getUniqueName('layer', layers) },
        ],
      }),
    );
  }, [editor, layers]);

  const handleDragEntity = useCallback(
    (from: number, to: number) => {
      if (!layers) {
        return;
      }

      editor.execute((project) =>
        project.settings.update('sorting', {
          layers: arrayMove([...layers], from, to),
        }),
      );
    },
    [layers, editor],
  );

  return (
    <>
      <Field
        name="order"
        component={LabelledSelect}
        options={ORDER_OPTIONS}
        path={SORTING_SETTINGS_PATH}
      />
      <span className={styles.sectionHeader}>
        {t('globalOptions.sorting.layers.title')}
      </span>
      <div className={styles.layers}>
        {layers ? (
          <DraggableSortingLayers
            sortingLayers={layers}
            onDragEntity={handleDragEntity}
          />
        ) : null}
      </div>
      <Button className={styles.button} onClick={handleAddNewLayer}>
        {t('globalOptions.sorting.layers.addNew.title')}
      </Button>
    </>
  );
};
