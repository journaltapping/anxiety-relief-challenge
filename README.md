# 8-Week Anxiety Relief Challenge

A mobile-first React + Netlify web app for The Journal Tapping Method™.

## What is included

- Public 8-week challenge dashboard
- Parent and child/teen lesson sections
- Somatic exercise, evergreen tapping, meditation+tapping, frequency music and weekly action areas
- Progress tracking on each member's device
- Private `/admin` Content Manager
- Edit lesson text without editing code
- Add YouTube/Vimeo/video links
- Add direct MP3/M4A/audio links
- Content stored in Netlify Blobs
- JTM brand colours and typography

## Deploy to GitHub + Netlify

1. Create a NEW GitHub repository, for example `anxiety-relief-challenge`.
2. Upload all files from this project to that repository.
3. In Netlify choose **Add new site > Import an existing project** and select the new GitHub repo.
4. Netlify should detect:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. In Netlify go to **Site configuration > Environment variables**.
6. Create:
   - `ADMIN_PASSWORD` = a private password only you know.
7. Deploy the site.
8. Visit:
   - `/` for the public challenge
   - `/admin` for your private Content Manager

## Editing content yourself

Open `/admin`, enter your `ADMIN_PASSWORD`, choose a week and edit:

- Week title and description
- Parent learning text
- Parent reflection/action
- Child/teen learning
- Somatic exercise
- Evergreen Journal Tapping session
- Meditation + tapping
- Frequency music
- Weekly small step
- Video URLs
- Audio URLs

Click **Save changes** and the public app updates without you editing GitHub files.

## Adding videos

You can paste:
- YouTube URL
- Vimeo URL
- Other video URL (will open as a link)

YouTube and Vimeo are embedded automatically.

## Adding audio

Paste a direct URL to an audio file such as `.mp3` or `.m4a`.

For easiest management, host audio somewhere that provides a direct public file URL. If later you want true upload-from-the-admin-page functionality, add a media storage service (for example Cloudinary or Supabase Storage) and connect its upload API.

## Progress tracking

Week completion is currently stored in the member's browser using `localStorage`. This means:
- no login is required;
- progress remains on that browser/device;
- progress does not sync across devices.

A future version can add member accounts and cloud-synced progress.

## Important

The `/admin` password is checked server-side through a Netlify Function. Do not put the password into the source code. Set it only as a Netlify Environment Variable.
