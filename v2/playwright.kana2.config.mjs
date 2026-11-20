// KOTONOHA 2 · tests navigateur de l'écriture interactive des kana. Lancement, depuis la racine du dépôt :
//   npx --no-install playwright test -c v2/playwright.kana.config.mjs --output=<dossier hors projet>
// Serveur local en lecture seule (tools/serve.mjs) sur le port 8793 ; KX_ORIGINE (utilisé par tests/lib/app-aide.mjs) est aligné.
import { defineConfig, devices } from '@playwright/test';

process.env.KX_ORIGINE ??= 'http://127.0.0.1:8793';

export default defineConfig({
  testDir: 'tests/e2e', testMatch: /[\/](app-[^\/]*|focus[^\/]*).spec.mjs$/,
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8793', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: 'node tools/serve.mjs 8793', cwd: '..', url: 'http://127.0.0.1:8793/v2/index.html', reuseExistingServer: false, stdout: 'ignore', stderr: 'pipe', timeout: 30_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
