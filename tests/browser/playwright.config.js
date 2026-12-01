// Browser tests of the Shroot web app. Run from this folder:  npm ci && npx playwright install chromium && npx playwright test
// The page is built from web/ + src/shroot (scripts/build_web.py) and served on http://localhost:8765.
// Outside services (Crossref, OpenAlex, Wikipedia, Europe PMC) are replaced by fixed answers (fixtures.js),
// so the tests never depend on the network. The account tests also need the PHP API: see README.md.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './specs',
  timeout: 120000,
  expect: { timeout: 30000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8765',
    trace: 'off',
    // a preinstalled Chromium elsewhere (e.g. a dev container) can be used with PW_CHROMIUM_PATH
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'python3 ../../scripts/build_web.py && python3 -m http.server 8765 --directory ../../_site',
    url: 'http://localhost:8765/',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
