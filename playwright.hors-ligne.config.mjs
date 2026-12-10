// KOTONOHA 2 · tests du hors ligne sur un dossier PUBLIÉ. Lancement, depuis la racine du dépôt :
//   npx --no-install playwright test -c playwright.hors-ligne.config.mjs --output=<dossier hors projet>
// Le dossier publié est construit dans un dossier temporaire et servi par la suite elle-même (tools/serve-publie.mjs) sur le port
// KX_PORT_PUBLIE (8811 par défaut) : pas de webServer ici. Les service workers sont AUTORISÉS (contrairement aux autres configurations).
// WebKit n'est pas lancé (instable sous Windows) ; Firefox ne gère pas setOffline pour les service workers de la même façon : non prévu.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e', testMatch: /hors-ligne-publie\.spec\.mjs$/,
  timeout: 240_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { trace: 'retain-on-failure', serviceWorkers: 'allow' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    // HORS_LIGNE_TOUS=1 : aussi Firefox et WebKit (moteur de Safari, iPhone et iPad)
    ...(process.env.HORS_LIGNE_TOUS ? [
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'iphone', use: { ...devices['iPhone 14'] } },
    ] : []),
  ],
});
