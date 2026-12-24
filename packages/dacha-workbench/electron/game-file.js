const fs = require('fs')
const crypto = require('crypto')

const { saveFile, readFile } = require('./file-system')
const getWorkbenchConfig = require('./get-workbench-config')

const { gameFile } = getWorkbenchConfig()

const PROJECT_UPDATE_HASH_PATH = '.dacha/hash'

const saveGameDefinition = (game) => {
  const data = JSON.stringify(game, null, 2)

  const hashSum = crypto.createHash('sha256')
  hashSum.update(Buffer.from(data))

  saveFile(PROJECT_UPDATE_HASH_PATH, hashSum.digest('hex'))

  fs.writeFileSync(gameFile, data)
}

const getGameDefinition = () => {
  const data = fs.readFileSync(gameFile)

  return JSON.parse(data)
}

const getLastUpdateHash = () => {
  const hash = readFile(PROJECT_UPDATE_HASH_PATH)

  return hash ? hash.toString('utf-8') : undefined
}

const getCurrentHash = () => {
  const fileBuffer = fs.readFileSync(gameFile)

  if (fileBuffer.length === 0) {
    throw new Error('Error while calculating game file hash. File is empty')
  }

  const hashSum = crypto.createHash('sha256')
  hashSum.update(fileBuffer)

  return hashSum.digest('hex')
}

module.exports = {
  saveGameDefinition,
  getGameDefinition,
  getLastUpdateHash,
  getCurrentHash,
}
