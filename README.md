# Christ Worship and Healing Ministries — repaired Cloudflare Worker project

This package upgrades the existing `jmaitha633/christ-worship-healing-ministries` project while retaining its navy/gold visual direction and the existing Cloudflare D1 database identity. The deployment uses a single Worker entry point (`src/index.js`) and static assets in `public/`. It uses Cloudinary for media and does not configure R2.

## What is included

- Responsive public church website: events, announcements, daily verse, live stream, photo/video galleries, prayer requests and membership enquiries.
- Username/password administrator portal at `/admin.html`.
- Signed, expiring HMAC-SHA256 session cookie backed by revocable D1 session records; HttpOnly, Secure and SameSite=Strict; logout revokes the D1 record and clears the cookie.
- Authenticated administrator APIs for dashboard, events, announcements, Bible verse, live-stream URL, Cloudinary signing, media registration, updates and deletion.
- Cloudinary signed direct browser uploads with signed allowed-format restrictions and server-side asset verification against Cloudinary's Admin API; the API secret remains in the Worker secret `CLOUDINARY_URL`.
- Additive D1 schema in `migrations-v2/`. New tables use `cw_` prefixes so the old schema is not dropped or overwritten.

## Required Cloudflare secrets

Set these from the project directory (never commit values):

```sh
npx wrangler secret put ADMIN_USERNAME
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ADMIN_SESSION_SECRET
npx wrangler secret put CLOUDINARY_URL
```

Use `CHRISTWORSHIPMALINDI` for `ADMIN_USERNAME`. Choose a unique password of at least 16 characters. Generate `ADMIN_SESSION_SECRET` from a cryptographically secure random value of at least 32 bytes, for example `openssl rand -hex 32`. `CLOUDINARY_URL` must be the existing Cloudinary API URL in the format `cloudinary://API_KEY:API_SECRET@e2vgqurg`; enter it only at the secret prompt. Do not paste it into GitHub, this README, frontend code, or logs.

The browser receives only the Cloudinary cloud name, API key, timestamp, upload folder, public ID and one-time signature. It never receives the API secret.

## D1 migration

The existing repository contained two different files both named `0001` and conflicting Wrangler files. To avoid replaying or rewriting uncertain legacy migrations, this package uses `migrations-v2/` with independent, additive `cw_` tables. The existing D1 database ID and binding are preserved.

```sh
npx wrangler d1 migrations apply church-ministry-db --remote
```

This creates new content tables without deleting the original `events`, `media`, `settings`, `admins`, `sessions`, `prayer_requests` or `members` tables. Existing rows in those legacy tables are preserved but are not automatically copied into the new `cw_` tables; inspect and migrate them separately if you want old content displayed in the new dashboard.

## Local development and deployment

1. Install Node.js LTS.
2. Extract this ZIP.
3. Run `npm install`.
4. Run `npx wrangler login`.
5. Confirm the `DB` database binding and database ID in `wrangler.jsonc`.
6. Apply the migration and set the four secrets above.
7. Run `npm run check` and `npm run dev`.
8. Test the site locally with the configured remote D1 binding only if you intentionally use `--remote`; otherwise configure a local D1 database.
9. Deploy using `npm run deploy`.

## GitHub replacement

Back up the repository first. Upload the extracted contents to the root of `jmaitha633/christ-worship-healing-ministries` on the `main` branch. This package deliberately has one Wrangler config (`wrangler.jsonc`) to avoid the previous TOML/JSONC conflict. The Worker serves assets from `public/` and routes API calls through `src/index.js`.

## Important configuration and limitations

- The original repository logo exists in the old `images/` and `public/images/` paths. The binary artwork is not embedded in this ZIP; retain the existing logo when replacing repository files and copy it to `public/images/church-logo.png` if you want it displayed in the upgraded site. The current design does not depend on that file.

- Existing Cloudinary account is configured by secret, and the expected cloud name is `e2vgqurg`.
- Cloudinary signed upload flow is implemented for images and videos. The administrator interface restricts images to 10 MB and videos to 100 MB; your Cloudinary plan and account upload limits may be lower.
- The WhatsApp number and YouTube channel URL are the values already present in the existing public site/config. Verify them before publishing.
- Church address, leadership names, ministry history, Facebook URL and other details not supplied in the repository remain intentionally uninvented and can be added to the public content when confirmed.
- The new tables are additive, but legacy records are not auto-imported. This avoids assuming which of the conflicting `0001` schemas has already been applied in production.
- Cloudflare secrets are environment-specific. Set them in Production and Preview separately if you use both.

## Test checklist

- [ ] `npm run check` passes.
- [ ] D1 migration applies successfully to the target database.
- [ ] Worker deploy completes and static assets load.
- [ ] Correct username/password login succeeds.
- [ ] Incorrect credentials are rejected.
- [ ] `/api/admin/me` returns 401 when signed out and authenticated when signed in.
- [ ] Admin APIs reject unauthenticated requests.
- [ ] Logout clears the session cookie.
- [ ] Create an event and verify it on the public page.
- [ ] Create an announcement and verify it on the public page.
- [ ] Publish a daily verse and verify it on the public page.
- [ ] Save a YouTube live URL and verify the live section.
- [ ] Upload an image and a video and verify both public galleries.
- [ ] Delete a media item and verify Cloudinary and D1 are updated.
- [ ] Submit prayer and membership forms and verify records appear in the admin dashboard.
- [ ] Check layout on desktop and mobile.

## Changes from the inspected repository

- Replaced email/Cloudflare Access header authentication with username/password login and signed session cookies.
- Added missing login, logout, session-check and dashboard APIs.
- Replaced R2 upload code with signed Cloudinary uploads and Cloudinary asset deletion.
- Removed the R2 binding from the deployment configuration.
- Chose a single Wrangler JSONC config and an isolated additive migration directory to avoid duplicate `0001` migrations.
- Unified public website API calls and content field names.
- Added admin content controls and record lists.
- Added input length checks, same-origin write checks, secure cookies and safe error responses.
