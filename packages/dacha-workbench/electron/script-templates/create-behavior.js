const { saveFile } = require('../file-system');

const createBehavior = (workbenchConfig) => (name, path, type) => {
  const template = type
    ? workbenchConfig.templates[type](name)
    : workbenchConfig.templates.behavior(name);
  saveFile(path, template);
};

module.exports = createBehavior;
