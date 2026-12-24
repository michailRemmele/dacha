import { useEffect, useCallback, useRef, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';
import { type SortingLayer } from 'dacha/renderer';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { LabelledSelect } from '../../../components';
import { Field } from '../../../components/field';

import { getUniqueName } from '../../../../../../utils/get-unique-name';
import { NeedsReloadContext } from '../../../../../providers';

import * as styles from './sorting.module.css';
import { DraggableSortingLayers } from './draggable-sorting-layers';
import { ORDER_OPTIONS } from './consts';

export const SortingWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();
  const list = fields.get('layers');

  const { setNeedsReload } = useContext(NeedsReloadContext);

  const layers = fields.values.layers as readonly SortingLayer[] | undefined;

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

    list.append({ id: uuid(), name: getUniqueName('layer', layers) });
  }, [list, layers]);

  return (
    <>
      <Field
        name="order"
        component={LabelledSelect}
        options={ORDER_OPTIONS}
        fields={fields}
      />
      <span className={styles.sectionHeader}>
        {t('globalOptions.sorting.layers.title')}
      </span>
      <div className={styles.layers}>
        {layers ? (
          <DraggableSortingLayers
            layers={list}
            sortingLayers={layers}
          />
        ) : null}
      </div>
      <Button className={styles.button} onClick={handleAddNewLayer}>
        {t('globalOptions.sorting.layers.addNew.title')}
      </Button>
    </>
  );
};
