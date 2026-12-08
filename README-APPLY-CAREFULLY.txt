# Church Ministry Wrangler configuration update

This is a configuration-only patch for the existing repository:
jmaitha633/christ-worship-healing-ministries

## Included
- wrangler.jsonc
- wrangler.toml

Both files now identify the existing Worker and the confirmed D1 database:
- Worker: christ-worship-healing-ministries
- D1 binding: DB
- D1 database: church-ministry-db
- D1 database ID: a8cd6180-bf70-4524-86c1-4f7f82245861
- Assets binding: ASSETS

## Important R2 check
The configuration retains the R2 bucket name `church-ministry-media` from the repository's
existing wrangler.jsonc. The bucket's existence and the Worker binding still need to be
verified in Cloudflare before deploying. The code expects the R2 binding name `MEDIA`
according to the inspected Worker backend.

## Apply safely
1. Back up the current repository files.
2. Replace the repository's wrangler.jsonc and wrangler.toml with these versions.
3. Do not run database migrations; the existing database already contains seven application tables.
4. Confirm in Cloudflare that the R2 bucket `church-ministry-media` exists and that the Worker has
   an R2 binding named `MEDIA` pointing to it.
5. Only then consider deploying. Do not deploy while Cloudflare still reports a failed build or
   while the R2 binding is unverified.

This ZIP contains configuration files only. It is not a complete website source-code archive.
