# Anxiety Relief Challenge — Cloudflare R2 media upload version

React/Vite + Netlify app for The Journal Tapping Method™ 8-Week Anxiety Relief Challenge.

## What this version includes

The private Content Manager can upload files directly for:

- Spoken lesson audio shown at the top as **Listen to this lesson**
- Videos shown after lesson/section text
- Extra audio shown after the text for meditations, tapping sessions, somatic practices and frequency music

You can also paste YouTube, Vimeo or direct media URLs.

## Media storage

Uploaded files are stored in the private Cloudflare R2 bucket. The browser uploads directly to R2 using short-lived signed upload links created by a password-protected Netlify Function. Playback uses short-lived signed R2 links, so the R2 bucket does not need to be made public and no custom domain is required.

## Required Netlify environment variables

Keep the existing `ADMIN_PASSWORD` and add:

- `R2_ACCESS_KEY_ID` — secret, production
- `R2_SECRET_ACCESS_KEY` — secret, production
- `R2_BUCKET_NAME` — `anxiety-relief-challenge-media`
- `R2_ENDPOINT` — the Default R2 S3 API endpoint ending in `.r2.cloudflarestorage.com`

The Cloudflare API token should have **Object Read & Write** access only to the `anxiety-relief-challenge-media` bucket.

## Deploying over the existing app

Replace the files in the existing GitHub repository with the contents of this folder and commit to `main`. Netlify should redeploy automatically.

Build settings remain:

- Build command: `npm run build`
- Publish directory: `dist`

## Content storage

Lesson text and the saved media references continue to use Netlify Blobs. Audio and video files are stored in Cloudflare R2.
