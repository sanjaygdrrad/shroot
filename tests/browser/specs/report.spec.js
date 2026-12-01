// The whole-paper report: the one-page summary sheet and the sections after it.
const fs = require('fs');
const path = require('path');
const { test, expect, openShroot, checkExamplePaper, summaryRows, ABSTRACT } = require('../fixtures');

const VERSION = fs.readFileSync(path.join(__dirname, '../../../src/shroot/__init__.py'), 'utf8').match(/__version__ = "([^"]+)"/)[1];
const row = (rows, label) => rows.find((r) => r.startsWith(label + ' |')) || '';

test('English example: summary sheet', async ({ page }) => {
  await openShroot(page, 'en');
  await checkExamplePaper(page, { openSearch: false });
  // similarity index with the Turnitin-style breakdown by source type
  await expect(page.locator('.index-num')).toHaveText(/^\d+(\.\d)?%$/);
  await expect(page.locator('.index-break')).toContainText(/Publications \d+(\.\d)?%/);
  await expect(page.locator('.index-break')).toContainText('Internet');
  await expect(page.locator('.index-break')).toContainText('Your sources');
  // document details: words and characters, and the version that made the report
  await expect(page.locator('.kv')).toContainText(/Words checked\s*\d+ · [\d,]+ characters without spaces/);
  await expect(page.locator('.kv')).toContainText('Shroot v' + VERSION);
  await expect(page.locator('.kv td.fp')).toHaveText(/^[0-9a-f]{64}$/);
  const rows = await summaryRows(page);
  expect(row(rows, 'Matched with cited works (abstracts and open full texts)')).toMatch(/\| [1-9]\d*(\.\d)?% \| Review$/);
  expect(row(rows, 'Short matches ignored')).toBe('Short matches ignored | none | —');
  expect(row(rows, 'References in the list')).toMatch(/\| 5 \|/);
  expect(row(rows, 'DOI not registered')).toMatch(/\| 1 \| Fix$/);
  expect(row(rows, 'Cited, but not in the reference list')).toMatch(/\| 1 \| Fix$/);          // (Khadka, 2020)
  expect(row(rows, 'Citation style')).toContain('Author–year');
  // the source that matched, and an English plural for one work ("1 work", not "1 works")
  await expect(page.locator('.top-src tbody tr').first()).toContainText('LeCun 2015');
  await expect(page.locator('.top-src tbody tr').first()).toContainText('Abstract of a cited work');
  await expect(page.locator('#paper-out')).toContainText('Compared with the abstracts of 1 work you cite');
});

test('Nepali example: Nepali labels and digits', async ({ page }) => {
  await openShroot(page, 'ne');
  await checkExamplePaper(page, { openSearch: false });
  await expect(page.locator('.index-num')).toHaveText(/^[०-९]+(\.[०-९])?%$/);
  await expect(page.locator('.index-break')).toContainText('प्रकाशन');
  await expect(page.locator('.metrics caption')).not.toHaveText('');
  const rows = await summaryRows(page);
  expect(rows.some((r) => r.startsWith('सूचीमा भएका सन्दर्भ |'))).toBe(true);
});

test('the summary fits on one A4 page, even in the worst case', async ({ page }) => {
  for (const lang of ['en', 'ne']) {
    await openShroot(page, lang);
    await checkExamplePaper(page, { openSearch: false });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.body.classList.add('print-summary'));
    // worst case: 3 more result rows and 5 top sources
    const h = await page.evaluate(() => {
      const tb = document.querySelector('.metrics tbody'), tt = document.querySelector('.top-src tbody');
      const add = []; for (let i = 0; i < 3; i++) add.push(tb.appendChild(tb.rows[1].cloneNode(true)));
      for (let i = tt.rows.length; i < 5; i++) add.push(tt.appendChild(tt.rows[0].cloneNode(true)));
      const v = document.querySelector('.sheet').getBoundingClientRect().height; add.forEach((x) => x.remove()); return v;
    });
    expect(h, lang + ' sheet height (px) on an A4 page of about 1031 px').toBeLessThan(1031);
    await page.emulateMedia({ media: 'screen' });
  }
});

test('the "ignore matches shorter than" choice is used and stated', async ({ page }) => {
  await openShroot(page, 'en');
  await page.click('#paper-example');
  await page.selectOption('#min-match', '20');
  await checkExamplePaper(page, { openSearch: false });
  expect(row(await summaryRows(page), 'Short matches ignored')).toBe('Short matches ignored | under 20 words | —');
});

test.describe('open-access full text from Europe PMC', () => {
  const INSIDE = 'Convolutional networks with rectified units trained on very large labelled image sets now beat earlier hand engineered features';
  const FILL = Array.from({ length: 40 }, (_, i) => 'Filler sentence number ' + i + ' about representation learning in many layers.').join(' ');
  const JATS = '<?xml version="1.0"?><article><front><article-meta><abstract><p>' + ABSTRACT + '</p></abstract></article-meta></front><body><sec><title>Introduction</title><p>'
    + FILL + ' <xref ref-type="bibr" rid="b1">1</xref></p><p>' + INSIDE + '.</p><table-wrap><table><tr><td>secret table words</td></tr></table></table-wrap><p>' + FILL
    + '</p></sec></body><back><ref-list><ref>Some reference</ref></ref-list></back></article>';
  const edit = (s) => { const ta = document.querySelector('#paper-text'); ta.value = s + ' (LeCun et al., 2015).\n\n' + ta.value; };
  const search = { json: { hitCount: 1, resultList: { result: [{ pmcid: 'PMC4999', doi: '10.1038/nature14539', isOpenAccess: 'Y' }] } } };

  test.describe('when the full text is available', () => {
    test.use({ answers: { europepmc: (u) => (u.pathname.endsWith('/search') ? search : { xml: JATS }) } });
    test('the whole article is compared, not just the abstract', async ({ page }) => {
      await openShroot(page, 'en');
      await page.uncheck('#open-search');
      await page.click('#paper-example');
      await page.evaluate(edit, INSIDE);
      await page.click('#paper-run'); await page.waitForSelector('#paper-out .sheet');
      await expect(page.locator('.top-src tbody tr').first()).toContainText('Full text of a cited work (open access)');
      await expect(page.locator('#paper-out')).toContainText('the whole open-access article from Europe PMC was used');
    });
  });

  test.describe('when Europe PMC fails', () => {
    test.use({ answers: { europepmc: (u) => (u.pathname.endsWith('/search') ? search : { status: 500, json: { status: 500 } }) } });
    test('the abstract is used instead, quietly', async ({ page }) => {
      await openShroot(page, 'en');
      await page.uncheck('#open-search');
      await page.click('#paper-example');
      await page.evaluate(edit, INSIDE);
      await page.click('#paper-run'); await page.waitForSelector('#paper-out .sheet');
      await expect(page.locator('.top-src tbody tr').first()).toContainText('Abstract of a cited work');
      await expect(page.locator('#paper-out')).not.toContainText('Europe PMC was used');
    });
  });
});

test('a numbered (Vancouver) paper: superscript citations, no APA advice', async ({ page }) => {
  const paper = ['Introduction',
    'Floods are the most frequent disaster in the lowlands of Nepal. 1   Early warning reduces deaths when people trust the message. 2,3',
    'Community radio reaches remote villages before the water does. 4   Mobile phone alerts are spreading quickly in the region. 5',
    'Methods', 'We interviewed 40 households in two wards of Bardiya in 2021.',
    'Discussion', 'These findings agree with earlier surveys in South Asia. 3,5',
    'r efer ences',
    '1.   Sharma R, Gurung P. Floods in the Tarai. Example J Nepal 2021;2:5-9.',
    '2.   Thapa B, Rai K. Early warning and trust. Example J 2019;4:11-19.',
    '3.   Gurung P. Early warning in Nepal: a review. Example J 2020;3:1-12.',
    '4.   Wagle T. Radio in rural Nepal. Example J 2017;1:3-8.',
    '5.   Karki S. Mobile alerts in South Asia. Example J 2022;7:20-29.',
    '6.   Nobody A. Never cited in the text. Example J 2020;3:4-5.'].join('\n');
  await openShroot(page, 'en');
  await page.uncheck('#open-search');
  await page.evaluate((t) => { const ta = document.querySelector('#paper-text'); ta.value = t; ta.dispatchEvent(new Event('input')); }, paper);
  await page.click('#paper-run'); await page.waitForSelector('#paper-out .sheet');
  const rows = await summaryRows(page);
  expect(row(rows, 'References in the list')).toMatch(/\| 6 \|/);
  expect(row(rows, 'Citation style')).toMatch(/Numbered/i);
  expect(row(rows, 'In the list, but never cited')).toMatch(/\| 1 \|/);                         // reference 6
  expect(row(rows, 'APA 7 style suggestions')).toBe('APA 7 style suggestions | not applicable (numbered style) | —');
  await expect(page.locator('#paper-out')).toContainText('numbered citation style (Vancouver or IEEE)');
});

test('hidden characters and look-alike letters are found, and cleaned text can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openShroot(page, 'en');
  await checkExamplePaper(page, { openSearch: false,
    edit: () => { const t = document.querySelector('#paper-text'); t.value = t.value.replace('trusted channel', 'trus​ted chаnnel'); } });
  const rows = await summaryRows(page);
  expect(row(rows, 'Invisible characters')).toMatch(/\| 1 \| Fix$/);
  expect(row(rows, 'Words with look-alike letters')).toMatch(/\| 1 \| Fix$/);
  await page.click('#integ-copy');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip.includes('​')).toBe(false);                    // invisible character removed
  expect(clip).toContain('trusted');
});
