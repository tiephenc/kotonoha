// KOTONOHA 2 · tests navigateur sur un port choisi (travaux en parallèle). Depuis v2/ :
//   PORT=8811 KX_ORIGINE=http://127.0.0.1:8811 npx --no-install playwright test -c playwright.agent.config.mjs tests/e2e/app-esp-vocab.spec.mjs --project=chromium --output=<dossier hors projet>
import { defineConfig, devices } from '@playwright/test';
const PORT = Number(process.env.PORT || 8811);
export default defineConfig({
  testDir: 'tests/e2e', testMatch: /[\/](app-[^\/]*|focus[^\/]*).spec.mjs$/,
  timeout: 120_000, fullyParallel: false, workers: 1, reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure', serviceWorkers: 'block' },
  webServer: { command: `node tools/serve.mjs ${PORT}`, cwd: '..', url: `http://127.0.0.1:${PORT}/v2/index.html`, reuseExistingServer: true, stdout: 'ignore', stderr: 'pipe', timeout: 30_000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
