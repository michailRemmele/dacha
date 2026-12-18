import { useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Input, Button, Space, ConfigProvider } from 'antd';
import { ArrowRight } from '@gravity-ui/icons';

import { Icon } from '../../../../components';
import { Labelled } from '../../components';
import { useProject } from '../../../../hooks';
import { EngineContext } from '../../../../providers';
import { EventType } from '../../../../../events';

import * as styles from './actor-form.module.css';

const BUTTON_THEME = {
  components: {
    Button: { defaultColor: 'var(--ant-color-text-secondary)' },
  },
};

interface TemplateFieldProps {
  templateId: string;
}

export const TemplateField: FC<TemplateFieldProps> = ({ templateId }) => {
  const { t } = useTranslation();

  const { world } = useContext(EngineContext);

  const name = useProject((project) =>
    templateId ? project.templates.find(templateId)?.name : undefined,
  );
  const handleTemplateInspect = useCallback(() => {
    if (!templateId) {
      return;
    }
    const entity = { kind: 'template', id: templateId } as const;
    world.dispatchEvent(EventType.SelectEntities, { entities: [entity] });
    world.dispatchEvent(EventType.InspectEntity, { entity });
  }, [templateId, world]);

  return (
    <Labelled label={t('inspector.actorForm.field.templateName.label')}>
      <Space.Compact className={styles.spaceCompact}>
        <Input value={name} disabled />
        <ConfigProvider theme={BUTTON_THEME}>
          <Button
            icon={<Icon icon={<ArrowRight />} />}
            onClick={handleTemplateInspect}
          />
        </ConfigProvider>
      </Space.Compact>
    </Labelled>
  );
};
