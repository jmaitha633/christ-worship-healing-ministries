# Christ Worship & Healing Ministries — repair update pack

This ZIP contains **replacement files only**, not a full copy of the repository.

## Included updates
- `public/config.js` — defines the Cloudflare Worker URL and redirects the old GitHub Pages website to the Worker.
- `public/site.js` — explicitly connects public content and form submissions to the Worker API; displays clearer per-section errors.
- `public/admin.js` — sends the admin portal to the Worker origin so secure same-origin session cookies and API calls work.
- `database/READ-ONLY-CHECKS.sql` — safe D1 inspection queries. They do not insert, update, delete, drop or alter anything.

## Apply the files
In your GitHub repository `jmaitha633/christ-worship-healing-ministries`, replace these three existing files with the matching files in this ZIP:
1. `public/config.js`
2. `public/site.js`
3. `public/admin.js`

Do not delete or replace your migrations or existing database tables. The current `public/admin.html` already loads `admin.js`; if you want the GitHub Pages admin URL to redirect too, add this script tag immediately before the existing `admin.js` script tag:
`<script src="/config.js"></script>`

The preferred website and admin addresses are:
- https://christ-worship-healing-ministries.jmaitha633.workers.dev/
- https://christ-worship-healing-ministries.jmaitha633.workers.dev/admin.html

## Important deployment note
These files do not deploy themselves. After replacing them in GitHub, deploy the repository to the existing Cloudflare Worker. The Worker must have the existing D1 binding named `DB`. Do not create a new database.

## Database safety
The included SQL only reads `sqlite_master`, `PRAGMA table_info`, and row counts. Review the output before deciding whether any migration is missing. Do not run `DROP`, `DELETE`, `UPDATE`, or database reset commands as part of this inspection.

## Testing
After deployment:
1. Open the public Worker URL and confirm events, announcements, verse, photos and videos load (or show the correct empty-state messages).
2. Submit a clearly labelled test prayer request and test membership enquiry.
3. Sign in at `/admin.html` and confirm both test entries appear.
4. Remove test entries only after confirming they are test records and you explicitly want them removed.
5. Publish a test event/announcement/verse only if you are happy for it to appear publicly.
