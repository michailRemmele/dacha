const menuActions = require('./menu-actions');

const CLIPBOARD_ACTIONS = {
  x: menuActions.cut,
  c: menuActions.copy,
  v: menuActions.paste,
};

const isMac = process.platform === 'darwin';

// Chromium can consume shortcuts before they reach the menu. The renderer
// decides whether a focused input is still editing or the project owns Undo.
module.exports = (win) => {
  win.webContents.on('before-input-event', (event, input) => {
    const modifier = isMac ? input.meta : input.control;
    if (input.type !== 'keyDown' || !modifier || input.alt) {
      return;
    }

    const key = input.key.toLowerCase();
    if (key === 'z') {
      event.preventDefault();
      const action = input.shift ? menuActions.redo : menuActions.undo;
      action(win);
      return;
    }

    // macOS handles clipboard shortcuts through the native menu.
    if (!isMac && !input.shift && CLIPBOARD_ACTIONS[key]) {
      event.preventDefault();
      CLIPBOARD_ACTIONS[key](win);
    }
  });
};
