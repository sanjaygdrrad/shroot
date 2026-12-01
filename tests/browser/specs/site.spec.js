// The page itself: language rules, dark mode, icons, privacy page, installable app, and a long thesis.
const { test, expect, openShroot, checkExamplePaper } = require('../fixtures');

test.describe('language', () => {
  test.use({ locale: 'ne-NP' });
  test('English by default, even for a browser set to Nepali', async ({ page }) => {
    await openShroot(page, '');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('input[name=mode]:checked')).toHaveValue('en');
  });
  test('#ne opens Nepali; the choice stays on reload but is not remembered for a new visit', async ({ page, context }) => {
    await openShroot(page, '');
    await page.click('text=नेपाली पेपर');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
    expect(page.url()).toMatch(/#ne$/);
    await page.reload(); await page.waitForSelector('html[data-ready="1"]');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
    const fresh = await context.newPage();
    await openShroot(fresh, '');
    await expect(fresh.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('dark mode: switch, remember, and always print on white', async ({ page }) => {
  await openShroot(page, 'en');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe('rgb(255, 255, 255)');
  await page.click('#theme-toggle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#theme-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(await bg()).not.toBe('rgb(255, 255, 255)');
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await checkExamplePaper(page, { openSearch: false });
  await page.emulateMedia({ media: 'print' });
  expect(await bg()).toBe('rgb(255, 255, 255)');
});

test('icons: every icon on the page draws something, in light and dark', async ({ page }) => {
  await openShroot(page, 'en');
  await checkExamplePaper(page, { openSearch: false });            // the report has most of the icons
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.click('#theme-toggle');
    const broken = await page.$$eval('svg.ico', (icons) => icons.filter((s) => {
      const r = s.getBoundingClientRect();
      return r.width > 0 && (!s.innerHTML.trim() || getComputedStyle(s).stroke === 'none' && getComputedStyle(s).color === 'rgba(0, 0, 0, 0)');
    }).length);
    expect(broken, theme).toBe(0);
    expect(await page.locator('svg.ico:visible').count()).toBeGreaterThan(20);
  }
});

test('privacy and terms page, in English and Nepali, linked from the page', async ({ page }) => {
  await openShroot(page, 'en');
  await expect(page.locator('.foot-links a')).toHaveAttribute('href', 'privacy.html');
  await page.click('text=नेपाली पेपर');
  await expect(page.locator('.foot-links a')).toHaveAttribute('href', 'privacy.html#ne');
  await expect(page.locator('.foot-links a')).toHaveText('गोपनीयता र सर्तहरू');
  await page.goto('/privacy.html');
  await expect(page.locator('#doc-en h1')).toHaveText('Privacy and terms');
  await expect(page.locator('#doc-ne')).toBeHidden();
  await page.click('#to-ne');
  await expect(page.locator('#doc-ne h1')).toHaveText('गोपनीयता र सर्तहरू');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('installable: manifest and offline support', async ({ page }) => {
  await openShroot(page, 'en');
  const manifest = await (await page.request.get('/manifest.json')).json();
  expect(manifest.name).toContain('Shroot');
  expect(manifest.icons.some((i) => i.sizes === '512x512')).toBe(true);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
});

test('a long thesis (about 60,000 words) is checked without freezing the page', async ({ page }) => {
  test.setTimeout(240000);
  await openShroot(page, 'en');
  await page.uncheck('#open-search');
  await page.click('#paper-example');
  const words = await page.evaluate(() => {
    const ta = document.querySelector('#paper-text'); const v = ta.value; const i = v.search(/\nReferences/);
    const body = v.slice(0, i).replace(/\(.*?\)/g, '');
    ta.value = Array.from({ length: 450 }, (_, k) => 'Chapter ' + (k + 1) + '\n' + body + ' Extra sentence ' + k + ' about rivers and roads in district ' + k + '.').join('\n') + v.slice(i);
    return ta.value.split(/\s+/).length;
  });
  expect(words).toBeGreaterThan(55000);
  // a timer on the page: while the check runs in the background thread, it must keep ticking
  await page.evaluate(() => { window.gaps = []; let last = performance.now();
    window.tick = setInterval(() => { const n = performance.now(); window.gaps.push(n - last); last = n; }, 50); });
  await page.click('#paper-run');
  await page.waitForSelector('#paper-out .sheet', { timeout: 200000 });
  const longest = await page.evaluate(() => { clearInterval(window.tick); return Math.max(...window.gaps); });
  expect(longest, 'longest pause of the page (ms)').toBeLessThan(1000);       // the old way froze it for seconds
});
