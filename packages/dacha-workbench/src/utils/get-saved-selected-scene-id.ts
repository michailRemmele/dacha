import type { Editor } from '../editor'
import { persistentStorage } from '../persistent-storage'

export const getSavedSelectedSceneId = (editor: Editor): string | undefined => {
  const selectedSceneId = persistentStorage.get<string | undefined>('selectedScene')
  return selectedSceneId && editor.getSnapshot().game.scenes.some(scene=>scene.id===selectedSceneId)
    ? selectedSceneId
    : undefined
}
