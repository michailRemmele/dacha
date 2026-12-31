// Only the main process can set up Playwright. Preload reads this config too.
if (process.type === 'browser') {
  const { app } = require('electron');
  const path = require('node:path');
  app.setPath('userData', path.join(__dirname, 'profile'));
  app.commandLine.appendSwitch('remote-debugging-port', '0');
}

module.exports = require('./dacha-workbench.config.cjs');
