# VBF Judo Library

Private, login-only match library: Next.js on Vercel, Postgres on Neon, video files in a private Cloudflare R2 bucket.

## Staging and live

| | Staging | Live |
|---|---|---|
| Branch | `staging` | `main` |
| Vercel project | `vbf-judo-library-staging` | `vbf-judo-library` |
| Database | Neon branch `staging` | Neon branch `main` |
| Accounts | Its own | Its own |

Both sites read the same private R2 bucket. Uploads never overwrite a file, so staging cannot change a clip that is live.

Every change, code or data, goes to staging first. At go-live:
1. Merge `staging` into `main` and deploy `main` to the live project.
2. Run `db/go-live-export.sql` on staging and `db/go-live-import.sql` on live. Clips are not uploaded again.

Pushing does not deploy by itself, so nothing reaches the live site by accident.

## Adding clips

Copy `tools/` into the folder that holds the clips and list them in `clips.csv` (see `clips.example.csv`). `Upload clips.bat` compresses and uploads the ones staging doesn't have. Leave `file` blank for a match that only plays from YouTube. Don't commit `clips.csv`.

## Settings

Set in Vercel for each project, then redeploy: `DATABASE_URL`, `R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. `SITE_NOTICE` shows a strip at the top (used on staging). `R2_ENDPOINT` overrides the storage address, for testing or a jurisdiction-specific bucket. `db/schema.sql` creates an empty database.
