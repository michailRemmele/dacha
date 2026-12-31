const fs = require('node:fs');
const path = require('node:path');
const icons = require('@gravity-ui/icons');

// Publish this build's icon names without requiring the game to install Gravity UI.
const generateIconNames = () => {
  const names = Object.keys(icons).map((name) => JSON.stringify(name));
  const target = path.join(__dirname, '../../esm/types/icon-name.d.ts');

  fs.writeFileSync(target, `export type IconName = ${names.join(' | ')};\n`);
};

module.exports = generateIconNames;
