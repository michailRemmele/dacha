const { saveFile } = require('../file-system')

const createComponent = (workbenchConfig) => (name, path) => {
  const template = workbenchConfig.templates.component(name)
  saveFile(path, template)
}

module.exports = createComponent
