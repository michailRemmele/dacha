const { saveFile } = require('../file-system')

const createSystem = (workbenchConfig) => (name, path) => {
  const template = workbenchConfig.templates.system(name)
  saveFile(path, template)
}

module.exports = createSystem
