import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';

const readPage = (file) => {
  const ids = new Set();
  const links = new Set();

  const visit = (node) => {
    for (const { name, value } of node.attrs ?? []) {
      if (name === 'id') {
        ids.add(value);
      }
      if (node.tagName === 'a' && name === 'href') {
        links.add(value);
      }
    }

    for (const child of node.childNodes ?? []) {
      visit(child);
    }
  };

  visit(parse(readFileSync(file, 'utf8')));
  return { ids, links };
};

export const readPages = (directory) => {
  const pages = new Map();
  for (const file of readdirSync(directory, { recursive: true })) {
    if (file.endsWith('.html')) {
      const url = file.split(path.sep).join('/');
      pages.set(url, readPage(path.join(directory, file)));
    }
  }
  return pages;
};

export const checkEnginePages = (baseline, output) => {
  const engine = readPages(baseline);
  const merged = readPages(output);
  const missing = [];

  for (const [file, page] of engine) {
    const current = merged.get(file);
    if (!current) {
      missing.push(file);
      continue;
    }
    for (const id of page.ids) {
      if (!current.ids.has(id)) {
        missing.push(`${file}#${id}`);
      }
    }
  }

  if (missing.length) {
    throw new Error(`The API merge lost engine URLs:\n${missing.join('\n')}`);
  }
  console.log(`Kept ${engine.size} engine pages and all their anchors.`);
};
