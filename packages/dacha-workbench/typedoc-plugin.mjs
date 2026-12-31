// @ts-check

import { Application } from 'typedoc';

/** @param {import('typedoc').Application} app */
export const load = (app) => {
  // Inlining the asset collection copies AssetDefinition.id from dacha.
  // Its link points outside the standalone Workbench project.
  app.converter.addUnknownSymbolResolver((_reference, owner, part) => {
    if (
      part?.text === 'Assets.get' &&
      owner.name === 'id' &&
      owner.getFullName().startsWith('WidgetProject.assets.')
    ) {
      return '/api/classes/Assets.html#get';
    }
  });

  // TypeDoc accepts comments containing only tags. React components can
  // carry their description on the call signature after @function.
  app.on(Application.EVENT_VALIDATE_PROJECT, (project) => {
    const categories = app.options.getValue('categoryOrder');
    const categorized = new Set(
      project.categories
        ?.filter(({ title }) => categories.includes(title))
        .flatMap(({ children }) => children),
    );

    for (const item of project.children ?? []) {
      if (!categorized.has(item)) {
        app.logger.warn(
          `Missing or unknown Workbench category for ${item.name}`,
        );
      }

      const declarations = [item, ...(item.signatures ?? [])];
      const described = declarations.some((entry) =>
        entry.comment?.summary.some((part) => part.text.trim()),
      );
      if (!described) {
        app.logger.warn(`Missing Workbench description for ${item.name}`);
      }
    }
  });
};
