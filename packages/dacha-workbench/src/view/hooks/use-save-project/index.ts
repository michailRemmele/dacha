import { useCallback } from 'react'
import type { GameDefinition } from 'dacha'

import { useStore } from '../use-store'

interface UseSaveProjectReturn {
  save: () => void
}

export const useSaveProject = (): UseSaveProjectReturn => {
  const store = useStore()

  const save = useCallback(() => {
    const game = store.get([]) as GameDefinition
    window.electron.saveGameDefinition(game)
  }, [store])

  return { save }
}
