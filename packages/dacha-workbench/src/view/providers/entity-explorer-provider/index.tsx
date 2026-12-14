import { hasEntity } from '../../../utils/entity-paths/has-entity'
import { getActorRootPath } from '../../../utils/entity-paths/actor-path'
import React, { useEffect, useContext, useState, useRef, FC, ReactElement } from 'react'
import type { SceneDefinition, UIContext } from 'dacha'

import { EngineContext } from '../engine-provider'
import { useStore, useConfig } from '../../hooks'
import { includesArray } from '../../../utils/includes-array'
import { getSavedSelectedSceneId } from '../../../utils/get-saved-selected-scene-id'
import { getSavedInspectedEntity } from '../../../utils/get-saved-inspected-entity'
import { getSavedEntitySelection } from '../../../utils/get-saved-entity-selection'
import { EventType } from '../../../events'
import { persistentStorage } from '../../../persistent-storage'
import type { InspectEntityEvent, SelectEntitiesEvent } from '../../../events'

import { getEntityType, EntityType } from './get-entity-type'
import { getSceneIdByPath } from '../../../utils/entity-paths/get-scene-id-by-path'

export interface InspectedEntity {
  path?: string[]
  type?: EntityType
}

interface EntityExplorerProviderProps {
  children: ReactElement | ReactElement[]
}

export const InspectedEntityContext = React.createContext<InspectedEntity>({})

export interface EntitySelection {
  paths: string[][]
}

export const EntitySelectionContext = React.createContext<EntitySelection>({ paths: [] })

// Provider to store selected entity details and sync selection update to avoid issues
// when entity was deleted but state has not updated yet
export const EntityExplorerProvider: FC<EntityExplorerProviderProps> = ({
  children,
}): ReactElement => {
  const { world } = useContext(EngineContext) as UIContext | undefined ?? {}
  const store = useStore()

  const [entityData, setEntityData] = useState<InspectedEntity>(() => ({
    path: getSavedInspectedEntity(store),
    type: getEntityType(getSavedInspectedEntity(store)),
  }))
  const selectedSceneRef = useRef<string | undefined>(getSavedSelectedSceneId(store))

  const [entitySelection, setEntitySelection] = useState<EntitySelection>(() => ({
    paths: getSavedEntitySelection(store),
  }))

  const scenes = useConfig('scenes') as SceneDefinition[] | undefined

  useEffect(() => {
    if (world === undefined || scenes === undefined) {
      return
    }

    const isDeleted = scenes.every((scene) => scene.id !== selectedSceneRef.current)
    if (isDeleted) {
      world.dispatchEvent(EventType.SelectScene, { sceneId: undefined })
      selectedSceneRef.current = undefined
      persistentStorage.set('selectedScene', undefined)
    }
  }, [world, scenes])

  useEffect(() => {
    if (!world) {
      return (): void => {}
    }

    const handleInspectEntity = (event: InspectEntityEvent): void => {
      const { path } = event

      const sceneId = getSceneIdByPath(path)
      if (sceneId !== undefined && sceneId !== selectedSceneRef.current) {
        world.dispatchEvent(EventType.SelectScene, { sceneId })
        selectedSceneRef.current = sceneId
        persistentStorage.set('selectedScene', sceneId)
      }

      setEntityData({ path, type: getEntityType(path) })
      world.dispatchEvent(EventType.InspectedEntityChange, { path })

      persistentStorage.set('inspectedEntity', path)
    }

    world.addEventListener(EventType.InspectEntity, handleInspectEntity)

    return (): void => {
      world.removeEventListener(EventType.InspectEntity, handleInspectEntity)
    }
  }, [world])

  useEffect(() => {
    if (!world) {
      return (): void => {}
    }

    const handleSelectEntities = (event: SelectEntitiesEvent): void => {
      setEntitySelection({ paths: event.paths })
      persistentStorage.set('entitySelection', event.paths)

      world.dispatchEvent(EventType.SelectEntitiesChange, { paths: event.paths })
    }

    world.addEventListener(EventType.SelectEntities, handleSelectEntities)

    return (): void => {
      world.removeEventListener(EventType.SelectEntities, handleSelectEntities)
    }
  }, [world])

  useEffect(() => {
    if (world === undefined) {
      return (): void => {}
    }

    const unsubscribe = store.subscribe((updatedPath) => {
      const isPathAffected = (path: string[]): boolean => {
        const actorRoot = getActorRootPath(path)
        // A displayed descendant can change through its root's overrides or a source template.
        const source = actorRoot ?? path
        return (actorRoot !== undefined && updatedPath[0] === 'templates') ||
          includesArray(source, updatedPath) || includesArray(updatedPath, source)
      }
      const newSelection = entitySelection.paths.filter((path) => {
        if (!isPathAffected(path)) {
          return true
        }
        return hasEntity(store, path)
      })

      if (entitySelection.paths.length !== newSelection.length) {
        setEntitySelection({ paths: newSelection })
        world.dispatchEvent(EventType.SelectEntitiesChange, { paths: newSelection })
        persistentStorage.set('entitySelection', newSelection)
      }

      const { path } = entityData
      if (!path || !isPathAffected(path)) {
        return
      }

      if (!hasEntity(store, path)) {
        const newPath = newSelection.at(-1)
        setEntityData({ path: newPath, type: getEntityType(newPath) })
        world.dispatchEvent(EventType.InspectedEntityChange, { path: newPath })
        persistentStorage.set('inspectedEntity', newPath)
      }
    })

    return (): void => {
      unsubscribe()
    }
  }, [world, store, entitySelection, entityData.path])

  return (
    <EntitySelectionContext.Provider value={entitySelection}>
      <InspectedEntityContext.Provider value={entityData}>
        {children}
      </InspectedEntityContext.Provider>
    </EntitySelectionContext.Provider>
  )
}
