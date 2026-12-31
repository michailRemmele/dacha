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

/** @inline */
interface SchemasData extends CollectedSchemas {
  /** True when the editor world is available. */
  isReady: boolean;
  /** Find references using the current class definitions. */
  walker: ReferenceWalker;
}

interface SchemasProviderProps {
  children: ReactElement | ReactElement[];
}

const initial = new ProjectSchemas();

/**
 * Read all schema groups with React's `useContext`. Each entry includes
 * the registered name, schema, translation namespace and class.
 * The provider replaces the groups when Workbench reloads the extension.
 * Use {@link useSchemas} for a single group indexed by name.
 *
 * @category Extension & Context
 */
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
