# Browser tests

End-to-end tests of the Shroot page in a real browser (Chromium, with [Playwright](https://playwright.dev)).
GitHub runs them on every pull request, and before every publish of the website (`.github/workflows/browser.yml`,
called from `pages.yml`). If a test fails, the site is not published.

| File | What it checks |
|---|---|
| `specs/checker.spec.js` | Reference checker and "compare with my sources", in English and Nepali; opening a Word file; phone width |
| `specs/report.spec.js` | The whole-paper report: summary sheet, Nepali digits, one A4 page, short-match setting, Europe PMC full text (and its fallback), numbered (Vancouver) papers, hidden characters |
| `specs/site.spec.js` | Language rules, dark mode and printing, icons, privacy page, installable app, a 60,000-word thesis without freezing |
| `specs/account.spec.js` | Sign-in by email link (English and Nepali), My reports, server down, profile, download and delete my data. Needs the API (below) |

Crossref, OpenAlex, Wikipedia and Europe PMC are never contacted: `fixtures.js` gives them fixed answers, so a
test fails only because of a change in Shroot, not because a database is slow.

## Run them on your computer

Needs Node.js 20+ and Python 3. From this folder:

```bash
npm ci
npx playwright install chromium
npx playwright test
```

The page is built and served on http://localhost:8765 automatically. Add `--ui` to watch the tests run, or
`-g "summary"` to run only tests whose name matches.

The account tests are skipped unless the API is running locally with a test database (see `server/README.md`)
and these are set:

- `SHROOT_API_LOCAL`: the local API, for example `http://127.0.0.1:8099`
- `SHROOT_OUTBOX`: the folder its config writes emails to

The API's config must allow `http://localhost:8765` and use it as `app_url`. Sign-in emails are limited to 20 an
hour per network, so empty the test database between many runs.
