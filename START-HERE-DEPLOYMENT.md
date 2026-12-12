# START HERE — Christ Worship and Healing Ministries

This package is a repaired Cloudflare Worker + static website + D1 upgrade candidate for the existing project. It includes the public site, username-based admin portal, Worker APIs, Cloudinary upload integration, and additive D1 migration.

## Important: protect the existing live site and database

1. Back up the GitHub repository and export/backup the Cloudflare D1 database before replacing or deploying anything.
2. This ZIP does not contain a copy of your live D1 records or the original church logo binary. Keep your current `public/images/church-logo.png` (and other original media) and copy them into this package's `public/images/` before deployment.
3. The new application reads its `cw_`-prefixed tables. Existing legacy rows are not automatically imported. Do not delete legacy tables or assume old content has been migrated.
4. You previously reported manually creating `cw_admin_sessions`. Before applying the migration, inspect its schema in D1:

   ```sql
   PRAGMA table_info(cw_admin_sessions);
   ```

   The migration expects `session_id`, `expires_at`, and `created_at`. If your manually created table differs, stop and reconcile it before applying the migration. Do not drop it blindly.

## Admin credentials

The configured username is `CHRISTWORSHIPMALINDI`. The password is intentionally not included in this ZIP. Set a strong password privately as a Cloudflare Worker secret. Also set `ADMIN_SESSION_SECRET` to a cryptographically random value of at least 32 bytes.

Required Worker secrets:

- `ADMIN_USERNAME` = `CHRISTWORSHIPMALINDI`
- `ADMIN_PASSWORD` = your private strong password (not included here)
- `ADMIN_SESSION_SECRET` = random secret (not included here)
- `CLOUDINARY_URL` = your complete Cloudinary API URL (not included here)

Never put any of these secrets in GitHub or frontend files. Set them in the Production environment and separately in Preview if you use previews.

## Deploy after the checks above

From the extracted `church-repair` folder:

```bash
npm install
npx wrangler login
npm run check
npm test
```

After backing up D1 and confirming the migration is compatible:

```bash
npx wrangler d1 migrations apply church-ministry-db --remote
npm run deploy
```

## First tests after deployment

- Open `/admin.html` and sign in with the configured username and your private password.
- Confirm `/api/admin/me` is protected when signed out.
- Create an event and announcement; verify they appear publicly.
- Submit a prayer request and membership application; verify they appear only in the admin dashboard.
- Upload a small image and video; verify they appear in the public gallery.
- Test logout and confirm the session is revoked.

## Verification status

The included local smoke tests pass in the package. They use D1-shaped mocks and do not prove that your live Cloudflare Worker, remote D1 schema, Cloudinary account, or production secrets are configured correctly. Production deployment and live upload testing still need to be completed in your Cloudflare account.
