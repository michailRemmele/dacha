import { t } from 'i18next';
import type { TemplateDefinition } from 'dacha';

import { buildActorConfig } from '../../../utils/build-actor-config';
import { getUniqueName } from '../../../utils/get-unique-name';
import { addValue } from '..';
import type { ThunkFn } from '../../hooks/use-commander';

export const createVariant =
  (sourcePath: string[]): ThunkFn =>
  (dispatch, getState) => {
    const source = getState(sourcePath) as TemplateDefinition | undefined;
    if (!source || sourcePath.length !== 2 || sourcePath[0] !== 'templates') {
      return;
    }
    const templates = getState(['templates']) as TemplateDefinition[];
    dispatch(
      addValue<TemplateDefinition>(['templates'], {
        ...buildActorConfig(source),
        name: getUniqueName(
          t('explorer.templates.variantName', { name: source.name }),
          templates,
        ),
      }),
    );
  };
