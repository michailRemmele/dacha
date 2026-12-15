import React, { useMemo, ReactElement } from 'react'

import { CommanderStore } from '../../../store'
import { Editor } from '../../../editor'

interface CommandProviderProps {
  children: ReactElement | ReactElement[]
}

interface CommandContextProps {
  store: CommanderStore
}

export const CommandContext = React.createContext<CommandContextProps>({} as CommandContextProps)

export const CommandProvider = ({
  children,
}: CommandProviderProps): ReactElement => {
  const store = useMemo(() => {
    const editor = new Editor(window.electron.getGameDefinition())
    return new CommanderStore(editor)
  }, [])

  const currentContext = useMemo(() => ({ store }), [store])

  return (
    <CommandContext.Provider value={currentContext}>
      {children}
    </CommandContext.Provider>
  )
}
