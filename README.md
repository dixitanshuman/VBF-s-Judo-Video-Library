# VBF x Judo Video Library

Private, login-only match library: Next.js on Vercel, Postgres on Neon, video files in a private Cloudflare R2 bucket.

## Releasing

`main` is the live site (Vercel project `vbf-judo-library`, Neon branch `main`). Pushing does not deploy by itself: create a production deployment of `main` afterwards. `/api/storage` reports whether the site can reach the bucket.

## Adding clips

Copy `tools/` into the folder that holds the clips and list them in `clips.csv` (see `clips.example.csv`). `Upload clips.bat` compresses and uploads the ones the library doesn't have. Leave `file` blank for a match that only plays from YouTube. Don't commit `clips.csv`.

## Judoka

The opening page shows one tile per athlete with `current = true`. Name, state, gender, level and weight come from the active judo athletes in the sportswise roster. Use the same athlete name and state in `clips.csv`, or the match won't appear under that tile.

Photos are WebP files with a transparent background, 480 x 480 px, named by roster ID (`JD001.webp`). Put them in a `photos` folder beside `upload_clips.py`; the next run uploads new and changed ones. They are kept in the private bucket and shown only to signed-in people. Athletes without one get a drawn figure. Never commit photos.

## Languages and themes

Each person picks a language, a theme and a brightness on `/settings`; the choice is saved in `users`. All text is in `lib/words.ts`, one list per language, and the build fails if a list misses an entry. Add new text there, never in a page. New rounds, levels or events also need an entry there, or they show as recorded. Athletes' names, state codes and match notes are not translated. Theme colours are at the top of `app/globals.css`, theme names in `lib/theme.ts`.

## Environment settings

Set in Vercel, then redeploy: `DATABASE_URL`, `R2_BUCKET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. `R2_ENDPOINT` overrides the storage address, for testing or a jurisdiction-specific bucket. `db/schema.sql` creates an empty database.
