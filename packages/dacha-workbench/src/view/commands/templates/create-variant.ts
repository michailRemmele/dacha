import { t } from 'i18next';
import type { TemplateConfig } from 'dacha';

import { buildActorConfig } from '../../../utils/build-actor-config';
import { getUniqueName } from '../../../utils/get-unique-name';
import { addValue } from '..';
import type { ThunkFn } from '../../hooks/use-commander';

export const createVariant =
  (sourcePath: string[]): ThunkFn =>
  (dispatch, getState) => {
    const source = getState(sourcePath) as TemplateConfig | undefined;
    if (!source || sourcePath.length !== 2 || sourcePath[0] !== 'templates') {
      return;
    }
    const templates = getState(['templates']) as TemplateConfig[];
    dispatch(
      addValue<TemplateConfig>(['templates'], {
        ...buildActorConfig(source),
        name: getUniqueName(
          t('explorer.templates.variantName', { name: source.name }),
          templates,
        ),
      }),
    );
  };
