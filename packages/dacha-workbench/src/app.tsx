import './vendor';

import { createRoot } from 'react-dom/client';
import { use } from 'i18next';
import { initReactI18next } from 'react-i18next';
import 'antd/dist/reset.css';
import './view/global.css';

import { App } from './view';
import {
  EngineProvider,
  EntityExplorerProvider,
  ThemeProvider,
  NeedsReloadProvider,
  EditorProvider,
  HistoryScopeProvider,
  HotkeysProvider,
  HotkeysScopeProvider,
  SchemasProvider,
} from './view/providers';
import { APP_ROOT } from './consts/root-nodes';
import { ROOT_SCOPE } from './consts/scopes';

import en from './view/locales/en.json';
import './export';

void use(initReactI18next).init({
  lng: 'en',
  resources: {
    en: {
      translation: en,
    },
  },
});

document.body.classList.toggle(
  'editor-platform_win32',
  window.electron.getPlatform() === 'win32',
);

const root = createRoot(document.getElementById(APP_ROOT) as HTMLElement);

root.render(
  <ThemeProvider>
    <EditorProvider>
      <HotkeysProvider>
        <HotkeysScopeProvider name={ROOT_SCOPE}>
          <HistoryScopeProvider>
            <EngineProvider>
              <EntityExplorerProvider>
                <NeedsReloadProvider>
                  <SchemasProvider>
                    <App />
                  </SchemasProvider>
                </NeedsReloadProvider>
              </EntityExplorerProvider>
            </EngineProvider>
          </HistoryScopeProvider>
        </HotkeysScopeProvider>
      </HotkeysProvider>
    </EditorProvider>
  </ThemeProvider>,
);
