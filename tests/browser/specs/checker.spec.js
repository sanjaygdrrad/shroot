// The two single checks: references, and comparing a draft with the student's own sources.
const JSZip = require('jszip');
const { test, expect, openShroot } = require('../fixtures');

const statuses = (page) => page.$$eval('#refs-out .ref', (els) => els.map((e) => e.className.replace('ref s-', '')));

test('references: every status is found (English)', async ({ page }) => {
  await openShroot(page, 'en');
  await page.click('#tab-refs'); await page.click('#refs-example'); await page.click('#refs-run');
  await page.waitForSelector('#refs-out .ref');
  // LeCun is real; Smith borrows LeCun's DOI; Doe's DOI doesn't exist; Adhikari is a book that isn't online
  expect(await statuses(page)).toEqual(['verified', 'doi_mismatch', 'doi_not_found', 'not_found_online']);
  await expect(page.locator('#refs-out .ref').nth(1)).toContainText('Deep learning');
});

test('references: Nepali example, Bikram Sambat years and Devanagari names', async ({ page }) => {
  await openShroot(page, 'ne');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ne');
  await page.click('#tab-refs'); await page.click('#refs-example'); await page.click('#refs-run');
  await page.waitForSelector('#refs-out .ref');
  const s = await statuses(page);
  expect(s[0]).toBe('verified');                                   // लेकुन (२०७२) = LeCun (2015)
  expect(s).toContain('doi_not_found');
  await expect(page.locator('#refs-out .ref .badge').first()).toContainText('प्रमाणित');
});

test('compare with my sources: passages, quotes and advice (English)', async ({ page }) => {
  await openShroot(page, 'en');
  await page.click('#tab-sim'); await page.click('#sim-example'); await page.click('#sim-run');
  await page.waitForSelector('#sim-out .verdict');
  await expect(page.locator('#sim-out .verdict .big')).toHaveText(/^\d+(\.\d)?%$/);
  expect(await page.locator('#sim-out .passage').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('#sim-out .passage.quoted')).toHaveCount(1);          // the quotation with a citation
});

test('compare with my sources: Nepali text', async ({ page }) => {
  await openShroot(page, 'ne');
  await page.click('#tab-sim'); await page.click('#sim-example'); await page.click('#sim-run');
  await page.waitForSelector('#sim-out .verdict');
  await expect(page.locator('#sim-out .verdict .big')).toHaveText(/^[०-९]+(\.[०-९])?%$/);   // Nepali digits
  expect(await page.locator('#sim-out .passage').count()).toBeGreaterThanOrEqual(2);
});

test('a Word file can be opened as the draft', async ({ page }) => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + '<w:p><w:r><w:t>Community radio remains the most trusted channel in rural Nepal, especially during the monsoon.</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t>Second paragraph of my own words.</w:t></w:r></w:p></w:body></w:document>');
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  await openShroot(page, 'en');
  await page.click('#tab-sim'); await page.click('#sim-example');
  await page.setInputFiles('#draft-file', { name: 'chapter.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer });
  await expect(page.locator('#draft')).toHaveValue(/Community radio remains the most trusted channel in rural Nepal, especially during the monsoon\.\n+Second paragraph/);
  await page.click('#sim-run');
  await expect(page.locator('#sim-out .verdict .big')).toHaveText(/%/);
});

test('phone width: nothing sticks out sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openShroot(page, 'ne');
  await page.click('#tab-refs'); await page.click('#refs-example'); await page.click('#refs-run');
  await page.waitForSelector('#refs-out .ref');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
