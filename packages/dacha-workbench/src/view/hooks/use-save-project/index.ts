import { useCallback } from 'react'

import { useStore } from '../use-store'

interface UseSaveProjectReturn {
  save: () => void
}

export const useSaveProject = (): UseSaveProjectReturn => {
  const store = useStore()

  const save = useCallback(() => {
    const game = store.editor.getSnapshot().game
    window.electron.saveGameDefinition(game)
  }, [store])

  return { save }
}
