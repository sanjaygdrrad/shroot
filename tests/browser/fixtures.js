// Shared set-up for every browser test:
//  - Pyodide and JSZip are served from node_modules (same versions as the page loads from its CDNs),
//  - Crossref, OpenAlex, Wikipedia and Europe PMC give fixed answers (see `answers` below),
//  - the Shroot API (api.sanzay.com.np) is forwarded to a local PHP server when SHROOT_API_LOCAL is set,
//    and otherwise refuses connections, like an unreachable server,
//  - any error on the page or in its console fails the test.
const base = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const NM = path.join(__dirname, 'node_modules');

// The abstract of LeCun et al. (2015), the one real paper in the built-in examples.
const ABSTRACT = 'Deep learning allows computational models that are composed of multiple processing layers to learn representations of data with multiple levels of abstraction. These methods have dramatically improved the state-of-the-art in speech recognition, visual object recognition, object detection and many other domains such as drug discovery and genomics.';
const invertedIndex = (text) => { const inv = {}; text.split(' ').forEach((w, i) => (inv[w] = inv[w] || []).push(i)); return inv; };
const LECUN = { DOI: '10.1038/nature14539', title: ['Deep learning'], issued: { 'date-parts': [[2015]] },
  author: [{ family: 'LeCun' }, { family: 'Bengio' }, { family: 'Hinton' }], 'container-title': ['Nature'] };

/** Default answers; a test can replace any of them with test.use({ answers: {...} }). */
const defaultAnswers = {
  crossrefWork: (doi) => (doi === '10.1038/nature14539' ? { message: LECUN } : null),       // null → 404
  crossrefSearch: () => ({ message: { items: [] } }),
  openalex: (url) => {
    const f = url.searchParams.get('filter') || '';
    if (f.includes('10.1038/nature14539')) return { results: [{ doi: 'https://doi.org/10.1038/nature14539', abstract_inverted_index: invertedIndex(ABSTRACT) }] };
    return { results: [] };
  },
  wikipedia: () => ({ query: { search: [] }, batchcomplete: '' }),
  europepmc: () => ({ status: 200, json: { hitCount: 0, resultList: { result: [] } } }),        // no open full texts
};

const test = base.test.extend({
  answers: [{}, { option: true }],
  errors: async ({}, use) => { const list = []; await use(list); },
  api: async ({}, use) => { await use({ down: false }); },          // set api.down = true to make the server unreachable
  context: async ({ context, answers, api }, use) => {
    const a = { ...defaultAnswers, ...answers };
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
      const h = url.hostname;
      if (h === 'localhost' || h === '127.0.0.1') return route.continue();
      if (h === 'cdn.jsdelivr.net' && url.pathname.startsWith('/pyodide/v0.26.4/full/')) {
        const f = path.join(NM, 'pyodide', url.pathname.split('/full/')[1]);
        return fs.existsSync(f) ? route.fulfill({ path: f, headers: { 'Access-Control-Allow-Origin': '*' } }) : route.fulfill({ status: 404 });
      }
      if (h === 'cdnjs.cloudflare.com' && url.pathname.includes('jszip')) return route.fulfill({ path: path.join(NM, 'jszip/dist/jszip.min.js') });
      if (h === 'api.crossref.org') {
        if (url.pathname.startsWith('/works/')) {
          const doi = decodeURIComponent(url.pathname.slice('/works/'.length));
          const r = a.crossrefWork(doi);
          return r ? json(r) : json({}, 404);
        }
        return json(a.crossrefSearch(url));
      }
      if (h === 'api.openalex.org') return json(a.openalex(url));
      if (h.endsWith('wikipedia.org')) return json(a.wikipedia(url));
      if (h === 'www.ebi.ac.uk') {
        const r = a.europepmc(url);
        return route.fulfill({ status: r.status || 200, contentType: r.xml ? 'application/xml' : 'application/json',
          headers: { 'Access-Control-Allow-Origin': '*' }, body: r.xml || JSON.stringify(r.json || {}) });
      }
      if (h === 'api.sanzay.com.np') {
        const local = process.env.SHROOT_API_LOCAL;
        if (!local || api.down) return route.abort('connectionrefused');
        return route.fulfill({ response: await route.fetch({ url: local + url.pathname + url.search }) });
      }
      if (h === 'fonts.googleapis.com' || h === 'fonts.gstatic.com') return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
      return route.abort();
    });
    await use(context);
  },
  page: async ({ page, errors }, use) => {
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
      // "Failed to load resource" is the browser noting a 404 or a refused request the test set up on purpose
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text());
    });
    await use(page);
    base.expect(errors, 'errors on the page').toEqual([]);
  },
});

/** Open Shroot (#en or #ne) and wait until the checker is ready. */
async function openShroot(page, lang = 'en') {
  await page.goto('/#' + lang);
  await page.waitForSelector('html[data-ready="1"]', { timeout: 90000 });
}

/** Run the whole-paper check on the built-in example (optionally changed first) and wait for the report. */
async function checkExamplePaper(page, { edit, openSearch } = {}) {
  await page.click('#tab-paper');
  await page.click('#paper-example');
  if (edit) await page.evaluate(edit);
  if (openSearch === false) await page.uncheck('#open-search');
  await page.click('#paper-run');
  await page.waitForSelector('#paper-out .sheet', { timeout: 120000 });
}

/** The rows of the one-page summary table, as "Check | Result | Status" strings. */
const summaryRows = (page) => page.$$eval('.metrics tbody tr', (rs) => rs.map((r) => r.innerText.replace(/\t/g, ' | ').replace(/\s*\n\s*/g, ' ').trim()));

module.exports = { test, expect: base.expect, openShroot, checkExamplePaper, summaryRows, ABSTRACT, invertedIndex, LECUN };
