import React, { useContext, useMemo, FC, ReactElement } from 'react';
import i18next from 'i18next';
import type { ReferenceWalker } from 'dacha';

import { useExtension, useProject } from '../../hooks';
import { EngineContext } from '../engine-provider';
import {
  ProjectSchemas,
  type CollectedSchemas,
  type SchemaEntry,
} from '../../../schema/project-schemas';

import { NAMESPACE_EXTENSION } from './consts';

export type SchemasDataEntry = SchemaEntry;

interface SchemasData extends CollectedSchemas {
  isReady: boolean;
  walker: ReferenceWalker;
}

interface SchemasProviderProps {
  children: ReactElement | ReactElement[];
}

const initial = new ProjectSchemas();

export const SchemasContext = React.createContext<SchemasData>({
  ...initial.entries,
  isReady: false,
  walker: initial.walker,
});

export const SchemasProvider: FC<SchemasProviderProps> = ({
  children,
}): ReactElement => {
  const world = useContext(EngineContext)?.world;
  const extension = useExtension();

  const schemas = useProject((project) => project.schemas);

  useMemo(() => {
    if (!extension) {
      return;
    }

    Object.keys(extension.locales).forEach((lng) => {
      if (i18next.hasResourceBundle(lng, NAMESPACE_EXTENSION)) {
        i18next.removeResourceBundle(lng, NAMESPACE_EXTENSION);
      }
      i18next.addResourceBundle(
        lng,
        NAMESPACE_EXTENSION,
        extension.locales[lng],
      );
    });
  }, [extension]);

  const context = useMemo(
    () => ({ ...schemas.entries, isReady: !!world, walker: schemas.walker }),
    [schemas, world],
  );

  return (
    <SchemasContext.Provider value={context}>
      {children}
    </SchemasContext.Provider>
  );
};
