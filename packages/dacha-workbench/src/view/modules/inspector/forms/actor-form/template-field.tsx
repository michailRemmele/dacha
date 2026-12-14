import { useMemo, useCallback, useContext, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Input, Button, Space, ConfigProvider } from 'antd';
import { ArrowRight } from '@gravity-ui/icons';
import { Icon } from '../../../../components';
import type { ActorDefinition, TemplateDefinition } from 'dacha';

import { Labelled } from '../../components';
import { useConfig } from '../../../../hooks';
import { EngineContext } from '../../../../providers';
import { EventType } from '../../../../../events';

import * as styles from './actor-form.module.css';

const BUTTON_THEME = {
  components: {
    Button: { defaultColor: 'var(--ant-color-text-secondary)' },
  },
};

interface TemplateFieldProps {
  path: string[];
}

export const TemplateField: FC<TemplateFieldProps> = ({ path }) => {
  const { t } = useTranslation();
  const { templateId } = useConfig(path) as ActorDefinition;

  const { world } = useContext(EngineContext);

  const templatePath = useMemo(() => ['templates', `id:${templateId}`], [templateId]);
  const { name } = useConfig(templatePath) as TemplateDefinition;

  const handleTemplateInspect = useCallback(() => {
    world.dispatchEvent(EventType.SelectEntities, { paths: [templatePath] });
    world.dispatchEvent(EventType.InspectEntity, { path: templatePath });
  }, [templatePath, world]);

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
