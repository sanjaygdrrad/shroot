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
| Method | Path | |
|---|---|---|
| GET | `/v1/health` | `{"ok": true, "database": "ok", …}` when the API can reach its database |

## One-time server setup
1. cPanel → Domains: `api.sanzay.com.np` with document root `api.sanzay.com.np/public`; AutoSSL for HTTPS.
2. cPanel → MySQL Databases: database and user `sanzaydot_shroot` with only SELECT, INSERT, UPDATE, DELETE,
   CREATE, ALTER, INDEX, REFERENCES.
3. Create `~/api.sanzay.com.np/config.php` from `config.example.php` (database password, a 64-hex-character
   secret), permissions 0600. It sits above `public/`, so it can't be downloaded.
4. GitHub → Settings → Secrets → Actions: `SSH_PRIVATE_KEY` (the `sanzay_deploy` key).

After that, every push to `main` that touches `server/` is tested and deployed by `.github/workflows/server.yml`.

## Run the tests locally
```bash
SHROOT_TEST_USER=shroot_test SHROOT_TEST_PASSWORD=… SHROOT_TEST_ADMIN_USER=… SHROOT_TEST_ADMIN_PASSWORD=… php server/tests/run.php
```
The app connects as a user with the same privileges as production (no DROP); the admin login is used only to
empty the test database first. The test database name must contain `test`.
