// KOTONOHA 2 · tests navigateur « Effacer à nouveau » et effacement. Lancement, depuis la racine du dépôt :
//   npx --no-install playwright test -c v2/playwright.effnouveau.config.mjs --output=<dossier hors projet>
// Serveur local en lecture seule (tools/serve.mjs) sur le port 8785. WebKit : WEBKIT=1.
import { defineConfig, devices } from '@playwright/test';

process.env.KX_ORIGINE ??= 'http://127.0.0.1:8785'; // les aides d'essai (tests/lib/app-aide.mjs) lisent l'origine ici

export default defineConfig({
  testDir: 'tests/e2e', testMatch: /[\/](app-effacement|app-effacer-nouveau|effacement|suppression-locale)\.spec\.mjs$/,
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8785', trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: 'node tools/serve.mjs 8785', cwd: '..', url: 'http://127.0.0.1:8785/v2/diagnostic.html', reuseExistingServer: false, stdout: 'ignore', stderr: 'pipe', timeout: 30_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ...(process.env.WEBKIT ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
});
