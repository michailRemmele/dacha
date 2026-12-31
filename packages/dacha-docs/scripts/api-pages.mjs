import path from 'node:path';

export const requiredApiFiles = [
  'index.html',
  'modules.html',
  'modules/dacha-workbench.html',
  'assets/search.js',
];

const site = 'https://dachajs.org';

const isApi = (pathname) => pathname === '/api' || pathname.startsWith('/api/');

const resolves = (pages, url) => {
  const file = decodeURIComponent(url.pathname.slice(1));
  const page =
    pages.get(file) ?? pages.get(path.posix.join(file, 'index.html'));
  const id = decodeURIComponent(url.hash.slice(1));
  return page && (!id || page.ids.has(id));
};

export const validateLinks = (pages) => {
  const broken = [];
  let checked = 0;

  for (const [file, page] of pages) {
    const base = new URL(file, site);
    for (const href of page.links) {
      try {
        const target = new URL(href, base);
        if (
          target.origin !== site ||
          (!isApi(base.pathname) && !isApi(target.pathname))
        ) {
          continue;
        }

        checked++;
        if (!resolves(pages, target)) {
          broken.push(`${file} -> ${href}`);
        }
      } catch {
        broken.push(`${file} -> invalid URL: ${href}`);
      }
    }
  }

  return { checked, broken };
};

export const checkSearch = (pages, rows) => {
  const broken = [];
  const api = new URL('/api/', site);
  for (const row of rows) {
    const url = new URL(row.url, api);
    if (url.origin !== site || !isApi(url.pathname) || !resolves(pages, url)) {
      broken.push(`api/assets/search.js (${row.name}) -> ${row.url}`);
    }
  }

  // Both packages export Field. Check the targets and the package labels
  // used by the search UI even if no guide page links to these symbols.
  const fields = rows.filter((row) => row.name === 'Field');
  const engine = fields.find((row) => row.url === 'types/Field.html');
  const workbench = fields.find(
    (row) => row.url === 'functions/dacha-workbench.Field.html',
  );
  if (!engine?.classes?.split(' ').includes('dacha-engine') || engine.parent) {
    broken.push('api/assets/search.js -> expected dacha.Field');
  }
  if (
    workbench?.parent !== 'dacha-workbench' ||
    workbench.classes?.split(' ').includes('dacha-engine')
  ) {
    broken.push('api/assets/search.js -> expected dacha-workbench.Field');
  }
  return broken;
};
