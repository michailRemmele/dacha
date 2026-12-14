import { useCallback, useContext, useMemo, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Select } from 'antd';
import type { TemplateDefinition } from 'dacha';

import { FeatureLabel } from '../../../feature-label';
import { ToolFeature } from '../../../tool-feature';
import { EngineContext } from '../../../../../../providers';
import { useConfig } from '../../../../../../hooks';
import { TEMPLATE_FEATURE_NAME } from '../../consts';
import { EventType } from '../../../../../../../events';

import * as styles from './template-feature.module.css';

interface TemplateFeatureProps {
  value: string;
}

export const TemplateFeature: FC<TemplateFeatureProps> = ({ value }) => {
  const { t } = useTranslation();
  const { world } = useContext(EngineContext);

  const templates = useConfig('templates') as TemplateDefinition[];

  const options = useMemo(
    () =>
      templates.map((template) => ({
        label: template.name,
        value: template.id,
      })),
    [templates],
  );

  const handleChange = useCallback(
    (selectedValue: string) => {
      world.dispatchEvent(EventType.SetToolFeatureValue, {
        name: TEMPLATE_FEATURE_NAME,
        value: selectedValue,
      });
    },
    [world],
  );

  return (
    <ToolFeature>
      <FeatureLabel title={t('toolbar.template.features.template.title')}>
        <Select
          data-testid="template-tool-select"
          className={styles.select}
          options={options}
          onChange={handleChange}
          value={value}
          disabled={templates.length === 0}
          showSearch={{ optionFilterProp: 'label' }}
        />
      </FeatureLabel>
    </ToolFeature>
  );
};
