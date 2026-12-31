import {
  defineRouteMiddleware,
  type StarlightRouteData,
} from '@astrojs/starlight/route-data';

type Entry = StarlightRouteData['sidebar'][number];

// Starlight strips .html from internal links. The API lives in static files,
// so keep the extension in both the sidebar and the next-page link.
const restoreExtension = (entry: Entry | undefined): void => {
  if (!entry) {
    return;
  }

  if (entry.type === 'group') {
    entry.entries.forEach(restoreExtension);
    return;
  }

  const [file] = entry.href.split(/[?#]/);
  if (
    file.startsWith('/api/') &&
    !file.endsWith('/') &&
    !file.endsWith('.html')
  ) {
    entry.href = file + '.html' + entry.href.slice(file.length);
  }
};

export const onRequest = defineRouteMiddleware(({ locals }) => {
  const { sidebar, pagination } = locals.starlightRoute;
  sidebar.forEach(restoreExtension);
  restoreExtension(pagination.next);
  restoreExtension(pagination.prev);
});
