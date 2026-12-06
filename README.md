# Christ Worship And Healing Ministries — Cloudflare starter

This is a starter package for the church website. It is designed to be copied into
your existing GitHub repository, not to overwrite your existing project blindly.

## Included
- Public members website: welcome, daily verse, events, sermons/videos, gallery,
  WhatsApp question link, contact details.
- Admin page at `/admin.html`.
- Cloudflare Pages Functions API.
- D1 schema for events, verses, media and livestream settings.
- R2 bucket binding for uploaded media.
- Admin email allowlist checked by the API.

## Important security setup
1. Protect `/admin.html` and `/api/*` with **Cloudflare Access**. Create an Access
   application for your site and allow only the email addresses of authorised
   administrators. Add every authorised administrator to the Access policy.
2. In Pages project settings, add environment variable `ADMIN_EMAILS` with the
   comma-separated exact email addresses of admins, for example:
   `pastor@example.com,media@example.com`
3. Create a D1 database and apply `migrations/0001_init.sql`.
4. Create an R2 bucket and bind it as `MEDIA_BUCKET`.
5. Set `WHATSAPP_NUMBER` as a Pages environment variable, digits only with country
   code (Kenya example: `2547XXXXXXXX`). Update the same value in `public/config.js`
   if you want a client-side default.
6. Update the church contact details and branding in `public/config.js`.

Do not rely on hiding the admin link as security. Cloudflare Access plus the
server-side `ADMIN_EMAILS` allowlist are both required.

## Cloudflare Pages bindings
In your Pages project settings, add:
- D1 database binding: `DB` -> your D1 database
- R2 bucket binding: `MEDIA_BUCKET` -> your R2 bucket
- Environment variable: `ADMIN_EMAILS`
- Environment variable: `WHATSAPP_NUMBER`

You can also use the included `wrangler.toml` as a reference. Replace the
placeholder database and bucket names/IDs with your actual resources.

## Deploy
- Copy the contents of this package into your existing repository, preserving
  any existing assets you want to keep.
- Commit and push to GitHub.
- Deploy the repository through Cloudflare Pages.
- Run the SQL migration against your D1 database.
- Test public pages and admin access using an authorised and an unauthorised account.

## Upload notes
The sample upload endpoint accepts files up to 25 MB per request. This is a
conservative starter limit. For large videos, use a multipart/resumable upload
workflow or upload directly to R2 using a controlled presigned-upload design.
Never make the R2 bucket public just to enable uploads.

## WhatsApp questions
Member questions open WhatsApp directly. This starter does not save questions
to the website or D1 database.
