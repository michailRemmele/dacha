import type { Published } from '../../../../../../project/types';
import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { Section } from '../../../components/section';
import { useProject, useStore } from '../../../../../hooks';
import { getUniqueName } from '../../../../../../utils/get-unique-name';
import type { PhysicsSettings } from 'dacha/physics';

import { CollisionLayerField } from './collision-layer';
import { CollisionMatrixField } from './collision-matrix';
import * as styles from './physics.module.css';

export const PhysicsWidget: FC<WidgetProps> = () => {
  const { t } = useTranslation();
  const { editor } = useStore();

  const settings = useProject(
    (project) => project.settings.find('physics')?.options,
  ) as Published<PhysicsSettings> | undefined;

  const handleAddNewLayer = useCallback(() => {
    if (!settings) {
      return;
    }

    const { collisionLayers } = settings;

    const newLayers = [
      ...collisionLayers,
      {
        id: uuid(),
        name: getUniqueName('layer', collisionLayers),
      },
    ];

    editor.execute((project) =>
      project.settings.physics.setCollisionLayers(newLayers),
    );
  }, [editor, settings]);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      if (!settings) {
        return;
      }

      const { collisionLayers } = settings;

      const newLayers = collisionLayers.filter((layer) => layer.id !== id);

      editor.execute((project) =>
        project.settings.physics.setCollisionLayers(newLayers),
      );
    },
    [editor, settings],
  );

  return (
    <>
      <Section
        title={t('globalOptions.physics.collisionLayers.title')}
        defaultOpen
      >
        {settings?.collisionLayers.length ? (
          <div className={styles.layers}>
            {settings?.collisionLayers.map((layer, index) => (
              <CollisionLayerField
                key={layer.id}
                id={layer.id}
                index={index}
                onDelete={handleDeleteLayer}
              />
            ))}
          </div>
        ) : (
          <div className={styles.emptyPlaceholder}>
            {t('globalOptions.physics.collisionLayers.empty.placeholder')}
          </div>
        )}

        <Button className={styles.button} onClick={handleAddNewLayer}>
          {t('globalOptions.physics.collisionLayers.addNew.title')}
        </Button>
      </Section>

      <Section
        title={t('globalOptions.physics.collisionMatrix.title')}
        defaultOpen
      >
        <CollisionMatrixField layers={settings?.collisionLayers} />
      </Section>
    </>
  );
};
