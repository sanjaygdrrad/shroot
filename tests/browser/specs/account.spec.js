// Accounts, against the real PHP API and a MySQL/MariaDB database (see README.md). Skipped when
// SHROOT_API_LOCAL (the local API address) and SHROOT_OUTBOX (where the API writes emails) aren't set.
const fs = require('fs');
const path = require('path');
const { test, expect, openShroot, checkExamplePaper } = require('../fixtures');

const API = process.env.SHROOT_API_LOCAL, OUTBOX = process.env.SHROOT_OUTBOX;
test.skip(!API || !OUTBOX, 'needs the local API: set SHROOT_API_LOCAL and SHROOT_OUTBOX');

const unique = (name) => name + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '@example.org';

/** The newest sign-in link emailed to this address (the API writes .eml files to the outbox). */
async function linkFor(email) {
  for (let i = 0; i < 50; i++) {
    const files = fs.existsSync(OUTBOX) ? fs.readdirSync(OUTBOX).filter((f) => f.endsWith('.eml')).sort().reverse() : [];
    for (const f of files) {
      const raw = fs.readFileSync(path.join(OUTBOX, f), 'latin1').replace(/=\r?\n/g, '')
        .replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      if (raw.includes('To: <' + email + '>')) {
        const m = raw.match(/https?:\/\/[^\s"<]+#signin=[A-Za-z0-9_-]{43}(&lang=ne)?/);
        if (m) return m[0];
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('no sign-in email for ' + email);
}

async function signIn(page, email, lang = 'en') {
  await openShroot(page, lang);
  await page.click('#acct-btn');
  await page.fill('#signin-email', email);
  await page.click('#signin-send');
  await expect(page.locator('#signin-msg')).toContainText(email);
  const link = (await linkFor(email)).replace(/^https?:\/\/[^/#]+\/?/, '/');     // the same page, wherever the API thinks it lives
  await page.goto(link);
  await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('#acct-btn')).toContainText(email.split('@')[0].slice(0, 6));
  return link;
}

test('sign in by email link; the code is taken out of the address bar', async ({ page }) => {
  const email = unique('asha');
  const link = await signIn(page, email);
  expect(link).toMatch(/#signin=/);
  expect(page.url()).not.toContain('signin=');
  await expect(page.locator('#toast')).toContainText(email);
});

test('a Nepali sign-in link opens the page in Nepali', async ({ page }) => {
  const email = unique('bina');
  const link = await signIn(page, email, 'ne');
  expect(link).toMatch(/&lang=ne$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
  expect(page.url()).toMatch(/#ne$/);
});

test('signed in: each check is saved to My reports (numbers only), and can be deleted', async ({ page }) => {
  await signIn(page, unique('chandra'));
  await checkExamplePaper(page, { openSearch: false });
  await expect(page.locator('#save-note')).toBeVisible();
  const fp = (await page.textContent('.kv td.fp')).trim();
  const sim = (await page.textContent('.index-num')).trim();
  await checkExamplePaper(page, { openSearch: false });
  await page.click('#acct-btn'); await page.click('#acct-reports');
  await expect(page.locator('#reports-list tbody tr')).toHaveCount(2);
  const first = page.locator('#reports-list tbody tr').first();
  await expect(first).toContainText(sim);
  await expect(first).toContainText(fp.slice(0, 8));
  await expect(page.locator('#reports-list')).not.toContainText('Tarai');           // no text of the paper
  page.once('dialog', (d) => d.accept());                                            // "Delete this report?"
  await page.locator('#reports-list [data-del]').first().click();
  await expect(page.locator('#reports-list tbody tr')).toHaveCount(1);
});

test('when the server is down, the report still works and says it was not saved', async ({ page, api }) => {
  await signIn(page, unique('devi'));
  api.down = true;
  await checkExamplePaper(page, { openSearch: false });
  await expect(page.locator('#save-note')).toContainText("Couldn't save to My reports");
  await expect(page.locator('.sheet')).toBeVisible();
});

test('profile, download my data, and delete my account', async ({ page }) => {
  const email = unique('esha');
  await signIn(page, email);
  await page.click('#acct-btn'); await page.click('#acct-profile');
  await page.fill('#p-name', 'Esha Test'); await page.selectOption('#p-level', 'master');
  await page.click('#profile-save');
  await expect(page.locator('#acct-btn')).toContainText('Esha Test');
  await checkExamplePaper(page, { openSearch: false });
  await expect(page.locator('#save-note')).toBeVisible();
  await page.click('#acct-btn'); await page.click('#acct-profile');
  // download
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#data-export')]);
  const data = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(data.account.email).toBe(email);
  expect(data.account.name).toBe('Esha Test');
  expect(data.reports).toHaveLength(1);
  await expect(page.locator('#data-msg')).toContainText('1 saved report.');          // singular
  // delete: only after typing the account's own email
  await page.click('#data-delete');
  await expect(page.locator('#del-go')).toBeDisabled();
  await page.fill('#del-email', 'someone-else@example.org');
  await expect(page.locator('#del-go')).toBeDisabled();
  await page.fill('#del-email', ' ' + email.toUpperCase() + ' ');
  await expect(page.locator('#del-go')).toBeEnabled();
  const session = await page.evaluate(() => localStorage.getItem('shroot-session'));
  expect(session).toMatch(/^[A-Za-z0-9_-]{43}$/);
  await page.click('#del-go');
  await expect(page.locator('#toast')).toContainText('deleted');
  await expect(page.locator('#acct-btn')).toContainText('Sign in');
  expect(await page.evaluate(() => localStorage.getItem('shroot-session'))).toBeNull();
  // the server agrees: the session from before no longer works
  const gone = await page.request.get(API + '/v1/me/export', { headers: { Authorization: 'Bearer ' + session } });
  expect(gone.status()).toBe(401);
});
