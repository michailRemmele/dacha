import { useCallback, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from 'antd';
import type { PhysicsSettings } from 'dacha/physics';

import type { Published } from '../../../../../../project/types';
import { uuid } from '../../../../../../utils/uuid';

import type { WidgetProps } from '../../../../../../types/widget-schema';
import { Section } from '../../../components/section';
import { useEditor } from '../../../../../hooks';
import { getUniqueName } from '../../../../../../utils/get-unique-name';

import { CollisionLayerField } from './collision-layer';
import { CollisionMatrixField } from './collision-matrix';
import * as styles from './physics.module.css';

export const PhysicsWidget: FC<WidgetProps> = ({ fields }) => {
  const { t } = useTranslation();
  const editor = useEditor();

  const settings = fields.values as Published<PhysicsSettings>;

  const handleAddNewLayer = useCallback(() => {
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
        description="Assign a layer to each Collider to control which groups of objects can collide."
        defaultOpen
      >
        {settings.collisionLayers.length ? (
          <div className={styles.layers}>
            {settings.collisionLayers.map((layer, index) => (
              <CollisionLayerField
                fields={fields.get('collisionLayers').item(layer.id)}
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
        description="Check a box to allow collisions between the two layers. Clear it to ignore collisions between them."
        defaultOpen
      >
        <CollisionMatrixField layers={settings.collisionLayers} />
      </Section>
    </>
  );
};
