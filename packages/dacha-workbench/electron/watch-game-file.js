const fs = require('fs')

const { getCurrentHash, getLastUpdateHash } = require('./game-file')

const watchGameFile = (path, window) => {
  fs.watch(path, (eventType) => {
    if (eventType !== 'change') {
      return
    }

    try {
      if (getCurrentHash() !== getLastUpdateHash()) {
        window.webContents.reload()
      }
    } catch (error) {
      console.warn(error)
    }
  })
}

module.exports = watchGameFile
