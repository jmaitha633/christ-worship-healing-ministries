# Cloudinary integration update (safe starter patch)

This ZIP is **not a complete replacement for your church website**. The only source file received in this conversation was `package.json`; the existing public pages, admin authentication, API routes, and D1 migrations were not available to inspect. Replacing those files blindly could break your site or expose uploads.

## What this patch provides

- A Wrangler Worker configuration with the missing R2 binding removed.
- The existing D1 database binding `DB` retained.
- A server-side Cloudinary signature helper using `CLOUDINARY_URL`.
- An upload example for images and videos.
- An optional D1 media metadata migration.
- A fail-closed admin signing endpoint.

## Important before deployment

1. Merge these files into a backup/branch of your existing repository; do not blindly overwrite the entire repository.
2. The `src/index.js` asset fallback expects your static website files in `public/`.
3. **Connect `isAuthorizedChurchAdmin()` to the authentication/session check already used by your existing admin portal.** It currently denies every request intentionally. Do not change it to allow all requests.
4. Check your existing `wrangler.jsonc` and migrations before replacing/adding them. Preserve any other bindings, compatibility flags, routes, and database migrations your application needs.
5. Apply `migrations/0002_media_assets.sql` only if you do not already have an equivalent media table.
6. In Cloudflare Worker Production secrets, configure `CLOUDINARY_URL` with the complete Cloudinary URL. Keep it secret and never commit it to GitHub.
7. The existing `MEDIA` R2 binding is intentionally absent from this patch. Remove R2 references from existing code only after migrating those call sites to Cloudinary.

## Cloudinary upload flow

The admin browser calls `/api/admin/cloudinary-signature`; the Worker must first validate the existing administrator session. The browser then uploads directly to Cloudinary using the returned short-lived signature. Store the returned `public_id` and `secure_url` in D1.

## Deploy

After merging and completing the authentication integration:

```bash
npm install
npx wrangler deploy
```

Test the public website, administrator login, photo upload, video upload, media listing, and deletion before considering the migration complete.
