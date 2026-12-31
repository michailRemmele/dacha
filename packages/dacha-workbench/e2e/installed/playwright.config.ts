import { defineConfig } from '@playwright/test';

export default defineConfig({
  outputDir: '../../test-results/installed',
  webServer: {
    cwd: process.env.DACHA_INSTALLED_GAME,
    command: 'npm run editor -- --config workbench.cjs',
    wait: { stderr: /DevTools listening on (?<WORKBENCH_ENDPOINT>ws:\/\/\S+)/ },
  },
});
