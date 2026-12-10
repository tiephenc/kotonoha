// KOTONOHA 2 · tests navigateur de la V2 (PH-1). Lancement, depuis la racine du dépôt :
//   npx --no-install playwright test -c playwright.config.mjs --output=<dossier hors projet>
// Serveur local en lecture seule (tools/serve.mjs) sur le port 8766, distinct de celui de la V1.
// WebKit sous Windows est instable (voir KOTONOHA_TESTS.md) : WEBKIT=1 pour l'ajouter.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e', testIgnore: /hors-ligne-publie\.spec\.mjs$/, // service workers autorisés : playwright.hors-ligne.config.mjs
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8766', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: 'node tools/serve.mjs 8766', url: 'http://127.0.0.1:8766/diagnostic.html', reuseExistingServer: false, stdout: 'ignore', stderr: 'pipe', timeout: 30_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ...(process.env.WEBKIT ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
});
