# Christ Worship & Healing Ministries — New Website

A fresh Cloudflare-ready church website with two portals:
- Public website: `public/index.html`
- Private administration portal: `public/admin.html`

## Upload to GitHub
1. Create a new **public** or **private** repository, for example `christ-worship-healing-ministries-new`.
2. Extract this ZIP on your computer.
3. Upload the **contents** of this folder (not the ZIP itself) to the repository root, or use GitHub Desktop.
4. Commit the files to the `main` branch.

## Deploy with Cloudflare
This project is designed for Cloudflare Workers + D1 + R2.

1. Create a Cloudflare D1 database, then copy its database ID.
2. Create an R2 bucket named `church-ministry-media`.
3. Edit `wrangler.jsonc`: replace `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
4. Install Node.js, then in this folder run:
   ```bash
   npm install
   npx wrangler login
   npx wrangler d1 migrations apply church-ministry-db --remote
   npx wrangler secret put ADMIN_EMAIL
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler deploy
   ```
   Use your own admin email and a strong password of at least 12 characters. Do not put secrets in GitHub.
5. In Cloudflare, ensure the D1 binding is named `DB` and the R2 binding is named `MEDIA`.
6. Open the deployed website URL. The admin portal is at `/admin.html`.

## Important setup notes
- The YouTube channel link is a placeholder-ready channel link. To embed a live service, set the current YouTube live video ID in the admin/content configuration or update `YOUTUBE_LIVE_VIDEO_ID` in `public/site.js`.
- WhatsApp contact is configured for `+254743410685`; change it in `public/site.js` if needed.
- This ZIP is a working starter project, not a claim that your Cloudflare resources are already configured or deployed.
- The admin API uses a secure session cookie and password hashing. Configure secrets before deployment.
- Uploaded media is stored in R2; metadata is stored in D1.
- Test admin login, upload, event publishing and public display after deployment.

## Local preview
For a simple static preview, open `public/index.html` in a browser. API-backed features require deployment to Cloudflare.
