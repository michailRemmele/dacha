const fs = require('node:fs');
const path = require('node:path');
const enginePackage = require('../../dacha/package.json');

// Mirror tsc's src -> build mapping so every runtime import uses the same classes.
module.exports = (sourceRoot) => {
  const aliases = {};

  for (const [entry, target] of Object.entries(enginePackage.exports)) {
    const file =
      typeof target === 'string' ? target : (target.import ?? target.require);
    if (!file && target.types) {
      continue;
    }

    const name = entry.replace(/^\./, enginePackage.name);
    const match = file?.match(/^\.\/build\/(.+)\.js$/);
    if (!match) {
      throw new Error(`Expected a ./build/*.js export for ${name}`);
    }

    const source = path.join(sourceRoot, match[1] + '.ts');
    if (!fs.existsSync(source)) {
      throw new Error(`Missing engine source for ${name} at ${source}`);
    }
    aliases[name + '$'] = source;
  }

  return aliases;
};
