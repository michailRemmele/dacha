import { useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Input, Button, Space, ConfigProvider } from 'antd';
import { ArrowRight } from '@gravity-ui/icons';

import { Icon } from '../../../../../../components';
import { Labelled } from '../../../../components/labelled';
import { useProject } from '../../../../../../hooks';
import {
  EngineContext,
  InspectedEntityContext,
} from '../../../../../../providers';
import { EventType } from '../../../../../../../events';
import { getActorRef } from '../../../../../../../project/selection/references';

import * as styles from './template-field.module.css';

const BUTTON_THEME = {
  components: {
    Button: {
      defaultColor: 'var(--ant-color-text-secondary)',
      colorPrimaryBorder: 'var(--ant-color-primary)',
      lineWidthFocus: 2,
    },
  },
};

export const TemplateField: FC = () => {
  const { t } = useTranslation();
  const { world } = useContext(EngineContext);
  const inspected = useContext(InspectedEntityContext);
  const actor = getActorRef(inspected);

  const template = useProject((project) => {
    const templateId =
      actor &&
      project.findActors(actor.context)?.find(actor.id)?.actor.templateId;

    return templateId ? project.templates.find(templateId) : undefined;
  });

  const handleTemplateInspect = useCallback(() => {
    if (!template) {
      return;
    }

    const entity = { kind: 'template', id: template.id } as const;
    world.dispatchEvent(EventType.SelectEntities, { entities: [entity] });
    world.dispatchEvent(EventType.InspectEntity, { entity });
  }, [template, world]);

  if (!template) {
    return null;
  }

  const label =
    inspected?.kind === 'template'
      ? t('inspector.actorForm.field.baseTemplate.label')
      : t('inspector.actorForm.field.templateName.label');
  const title = t('inspector.openTemplate', { name: template.name });

  return (
    <Labelled label={label}>
      <Space.Compact className={styles.spaceCompact}>
        <Input
          aria-label={label}
          value={template.name}
          readOnly
          tabIndex={-1}
        />
        <ConfigProvider theme={BUTTON_THEME}>
          <Button
            aria-label={title}
            title={title}
            icon={<Icon icon={<ArrowRight />} />}
            onClick={handleTemplateInspect}
          />
        </ConfigProvider>
      </Space.Compact>
    </Labelled>
  );
};
