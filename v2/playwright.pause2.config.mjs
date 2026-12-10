// KOTONOHA 2 · tests navigateur de l’écran de pause (focus-pause, non-régression focus* et app-focus). Port 8794. Lancement depuis la racine :
//   npx --no-install playwright test -c v2/playwright.pause.config.mjs --output=<dossier hors projet>
// Serveur local en lecture seule (tools/serve.mjs) sur le port 8794, distinct de celui de la V1.
// WebKit sous Windows est instable (voir KOTONOHA_TESTS.md) : WEBKIT=1 pour l'ajouter.
process.env.KX_ORIGINE = 'http://127.0.0.1:8794';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e', testMatch: /[/](app-focus|focus[^/]*).spec.mjs$/,
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8794', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: 'node tools/serve.mjs 8794', cwd: '..', url: 'http://127.0.0.1:8794/v2/index.html', reuseExistingServer: false, stdout: 'ignore', stderr: 'pipe', timeout: 30_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ...(process.env.WEBKIT ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
});
