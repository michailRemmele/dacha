import React, { useLayoutEffect, useContext, FC, ReactElement } from 'react'

import { ROOT_SCOPE } from '../../../consts/scopes'

import { HotkeysContext } from './hotkeys-provider'

interface HotkeysScopeProps {
  name?: string
  children: ReactElement | ReactElement[]
}

export const HotkeysScopeContext = React.createContext<string>(ROOT_SCOPE)

export const HotkeysScopeProvider: FC<HotkeysScopeProps> = ({
  name = ROOT_SCOPE,
  children,
}): ReactElement => {
  const { setActiveScope } = useContext(HotkeysContext)

  useLayoutEffect(() => {
    setActiveScope(name)

    return (): void => {
      setActiveScope(ROOT_SCOPE)
    }
  }, [name, setActiveScope])

  return (
    <HotkeysScopeContext.Provider value={name}>
      {children}
    </HotkeysScopeContext.Provider>
  )
}
