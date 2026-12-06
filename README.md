# Christ Worship and Healing Ministries

Free-plan Cloudflare Worker + D1 website package. It includes the public church website, membership applications, administrator approval with sequential 4N numbers, events, announcements, prayer requests and private administrator replies.

## Free-plan storage choice
This version does not use Cloudflare R2 and does not support direct photo/video uploads. Church videos are linked through the official YouTube channel: https://www.youtube.com/@Jkitsao. Keep the existing `images/church-logo.png` in `public/images/church-logo.png` (copy it from your current GitHub repository).

## Cloudflare setup
- `wrangler.jsonc` already contains the D1 database ID for `church-ministry-db`.
- The D1 binding is named `DB`; static assets binding is `ASSETS`. No R2 binding is needed.
- Create Worker secrets `ADMIN_EMAIL` and `ADMIN_PASSWORD` in Cloudflare. Use your own email and a unique password of at least 12 characters. Never put the password in GitHub or send it in chat.
- The SQL tables have already been created in the D1 database. Do not run the migration again unless needed.
- Deploy this Worker project using Wrangler (`npm install` then `npm run deploy`) or configure a Git-connected build with the same project files.

## Important
The package is not live until deployed and tested. Test the public forms and `/admin.html` after deployment. Admin replies are stored in the dashboard and are not sent automatically by SMS/email. The site does not provide member logins or a public member directory. Add a privacy notice and collect only necessary personal data.

Church YouTube: https://www.youtube.com/@Jkitsao
Pastor WhatsApp: https://wa.me/254743410685
Sunday service: 8:00 AM–1:00 PM
