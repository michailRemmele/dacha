import React, {
  useContext,
  useState,
  useMemo,
  useEffect,
  FC,
  ReactElement,
} from 'react';
import type { UIContext, LoadUIFn } from 'dacha';
import {
  Engine,
  MouseInputSystem,
  MouseControlSystem,
  CameraSystem,
  UIBridge,
  Renderer,
  Transform,
  Camera,
  MouseControl,
  Shape,
  Sprite,
  BitmapText,
  PixiView,
  Mesh,
  Texture,
  Audio,
  BitmapFont,
} from 'dacha';

import { HotkeysContext } from '../hotkeys-provider';
import { useEditor } from '../../hooks/use-editor';
import { createEditorGameDefinition } from '../../../engine/config';
import {
  ProjectLoader,
  SceneViewer,
  ToolManager,
  ZoomToolSystem,
  HandToolSystem,
  PointerToolSystem,
  TemplateToolSystem,
  GridSystem,
  SettingsSystem,
  DebugVisualizer,
  Tool,
  ToolController,
  Settings,
  Frame,
  Technical,
} from '../../../engine';

interface EngineProviderProps {
  children: ReactElement | ReactElement[];
}

/**
 * Read the editor engine's UI context with React's `useContext`.
 * Use its world for editor tools. For the game data that a widget displays,
 * use {@link useProject}.
 *
 * @category Extension & Context
 */
export const EngineContext = React.createContext<UIContext>({} as UIContext);

export const EngineProvider: FC<EngineProviderProps> = ({
  children,
}): ReactElement => {
  const editor = useEditor();
  const { blockUndoRedo } = useContext(HotkeysContext);

  const [context, setContext] = useState<UIContext>();

  const editorEngine = useMemo(
    () =>
      new Engine({
        game: createEditorGameDefinition(editor.getSnapshot()),
        systems: [
          MouseInputSystem,
          MouseControlSystem,
          CameraSystem,
          UIBridge.with({
            loadUI: (): ReturnType<LoadUIFn> =>
              Promise.resolve({
                onInit: (uiContext: UIContext): void => setContext(uiContext),
                onDestroy: (): void => setContext(void 0),
              }),
          }),
          Renderer,
          ProjectLoader.with({ editor }),
          SceneViewer,
          ToolManager,
          ZoomToolSystem,
          HandToolSystem,
          PointerToolSystem.with({ blockUndoRedo }),
          TemplateToolSystem,
          GridSystem,
          SettingsSystem,
          DebugVisualizer,
        ],
        components: [
          Transform,
          Camera,
          MouseControl,
          Tool,
          ToolController,
          Shape,
          Sprite,
          BitmapText,
          Mesh,
          PixiView,
          Settings,
          Frame,
          Technical,
        ],
        assets: [Texture, Audio, BitmapFont],
      }),
    [editor, blockUndoRedo],
  );

  useEffect(() => {
    void editorEngine.play();
    return (): void => editorEngine.stop();
  }, [editorEngine]);

  return (
    <EngineContext.Provider value={context as UIContext}>
      {children}
    </EngineContext.Provider>
  );
};
