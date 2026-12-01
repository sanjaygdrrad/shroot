# Shroot API

The small server behind accounts (and, later, verified reports and institution workspaces).
Plain PHP 8.3 + MySQL, no framework and no dependencies, so it runs on ordinary shared hosting.
Live at `https://api.sanzay.com.np`. **No thesis text is ever sent to it or stored by it.**

```
server/
  public/          web root on the server (index.php + .htaccess only)
  src/             the API code (outside the web root)
  migrations/      database changes, applied in order, once each
  bin/migrate.php  applies new migrations (the deploy runs it)
  tests/run.php    tests against a MySQL/MariaDB test database
  config.example.php   template for the server's config.php (never committed)
```

## Endpoints
All POST bodies are JSON (`Content-Type: application/json`). Signed-in calls send `Authorization: Bearer <session>`.

| Method | Path | |
|---|---|---|
| GET | `/v1/health` | `{"ok": true, "database": "ok", …}` when the API can reach its database |
| POST | `/v1/auth/request` | `{email, lang}` → emails a one-time sign-in link (15 min). Same answer whether or not the account exists. Limits: 3 per email per hour, 10 per day, 20 per network per hour |
| POST | `/v1/auth/verify` | `{token}` from the link → `{session, user}`; the session lasts 30 days |
| POST | `/v1/auth/logout` | ends this session |
| GET | `/v1/me` | the signed-in user's profile |
| POST | `/v1/me` | update `name`, `university`, `level` (bachelor, master, mphil, phd, other), `lang` (en, ne) |
| GET | `/v1/reports` | the signed-in student's saved checks (newest first, up to 100 shown) |
| POST | `/v1/reports` | save one check's summary: `fingerprint` (SHA-256 of the text), `lang`, `shroot_version`, `words`, `similarity`, `quoted`, `sources_compared`, `references_total`, `reference_problems`, `citation_issues`, `style_suggestions`, `integrity_warnings`. Numbers only: no text and no file name. At most 200 kept per student |
| POST | `/v1/reports/delete` | `{id}`: delete one of your own saved checks |
| GET | `/v1/me/export` | download everything held about the signed-in student: profile, signed-in browsers, saved checks (JSON) |
| POST | `/v1/me/delete` | `{confirm_email}`: delete the account, its saved checks, every signed-in browser and any unused sign-in link. The email address must be typed to confirm. A short notice is emailed afterwards |

The emailed link opens the Shroot page (`…/shroot/#signin=…`), which posts the token to `/v1/auth/verify`.
Email scanners that open links to check them don't run the page's script, so they can't use the link up.
Tokens and session keys are stored only as HMAC hashes keyed with the server secret.

## One-time server setup
1. cPanel → Domains: `api.sanzay.com.np` with document root `api.sanzay.com.np/public`; AutoSSL for HTTPS.
2. cPanel → MySQL Databases: database and user `sanzaydot_shroot` with only SELECT, INSERT, UPDATE, DELETE,
   CREATE, ALTER, INDEX, REFERENCES.
3. Create `~/api.sanzay.com.np/config.php` from `config.example.php` (database password, a 64-hex-character
   secret, the `mail` block with the no-reply mailbox), permissions 0600. It sits above `public/`, so it can't be downloaded.
4. GitHub → Settings → Secrets → Actions: `SSH_PRIVATE_KEY` (the `sanzay_deploy` key).

After that, every push to `main` that touches `server/` is tested and deployed by `.github/workflows/server.yml`.

## Daily backup
`bin/backup.php` writes a gzipped SQL dump of the database to `~/shroot-backups/` (outside the website folder,
so it can't be downloaded and the deploy never touches it) and keeps 14 days, always at least the newest three.
It uses the app's own database user: no extra privileges are needed.

cPanel → **Cron Jobs** → Add New Cron Job: *Once Per Day*, at a quiet hour (for example minute `17`, hour `21`,
which is 03:02 Nepal time if the server runs on UTC), with the command
```bash
/usr/local/bin/ea-php83 ~/api.sanzay.com.np/bin/backup.php
```
(`ea-php83` is PHP 8.3, the version the API runs on; the plain `php` command may be an older one.)
Set the **Cron Email** at the top of that page to your address. The script prints one line when it works and
exits with an error when it doesn't, so cron emails you either way: check the first email, then you can add
`> /dev/null` to the command so that only failures are emailed.

To restore: phpMyAdmin → `sanzaydot_shroot` → Import → choose the `.sql.gz` file. Or, in Terminal:
`gunzip -c ~/shroot-backups/shroot-YYYYMMDD-HHMMSS.sql.gz | mysql -u sanzaydot_shroot -p sanzaydot_shroot`.

## Watching the live service
`.github/workflows/watch.yml` checks `/v1/health` and the website every 30 minutes, and the email DNS records
every Monday. GitHub emails you when a check fails. Start it by hand from GitHub → Actions → Watch → Run workflow.

If the email check fails, add the missing record in cPanel → **Email Deliverability** (it can install SPF and
DKIM with one click) and, for DMARC, in cPanel → **Zone Editor**: a TXT record named `_dmarc` with the value
`v=DMARC1; p=quarantine; rua=mailto:YOUR-ADDRESS`. Start with `p=none` for a week if other services also send
mail as `sanzay.com.np`.

## Run the tests locally
```bash
SHROOT_TEST_USER=shroot_test SHROOT_TEST_PASSWORD=… SHROOT_TEST_ADMIN_USER=… SHROOT_TEST_ADMIN_PASSWORD=… php server/tests/run.php
```
The app connects as a user with the same privileges as production (no DROP); the admin login is used only to
empty the test database first. The test database name must contain `test`.
