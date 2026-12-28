# My run log

A private gallery of your runs and the Spotify songs you ran to. New runs and songs arrive by themselves.

Xiaomi watch > Mi Fitness > Suunto app > Intervals.icu > this site, with songs from Spotify matched by time.

## What you get

- **Runs:** a gallery of your runs. Open one for its stats, pace chart and playlist, hung as prints on a string.
- **Progress:** how your running changes over time.
- **Songs:** an art gallery of album covers, ranked by most played, fastest, longest distance or latest.

Your runs, songs, password and keys are never in this code. They live in your own Vercel project.

## Set up

1. **Hosting.** Create a Vercel project from this folder. Add a **private** Blob store and connect it to the project.
2. **Intervals.icu.** Connect Suunto in Settings. Do not connect Strava: Intervals.icu can't pass those runs on. Create an API key under Developer Settings.
3. **Spotify.** In the Spotify developer dashboard, create an app with the Web API. Set its redirect address to `https://YOUR-SITE.vercel.app/api/spotify`. The account that owns the app needs Premium.
4. **Vercel environment variables**, then redeploy:

| Name | Value |
|---|---|
| `SITE_PASSWORD` | A password for the gallery, 8 or more characters. Use a long one |
| `CRON_SECRET` | A random text of 16 or more characters. Used by the automatic check |
| `INTERVALS_API_KEY` | From Intervals.icu |
| `SPOTIFY_CLIENT_ID` | From your Spotify app |
| `SPOTIFY_CLIENT_SECRET` | From your Spotify app |
| `TIME_ZONE` | Optional. Asia/Kuala_Lumpur unless you set another |

5. Open the site, sign in and press **Connect Spotify**.

## How it works

- `vercel.json` runs `/api/sync` every 30 minutes. It saves your latest Spotify plays, adds new runs and matches the two.
- Spotify only gives the last 50 plays, so songs are matched from the day you connect it.
- Only the drawn shape of a route is stored, not its coordinates.
- A run you delete stays deleted. Songs you edit by hand are not replaced.
- If you change `CRON_SECRET`, connect Spotify again.

Run the tests with `npm install && npm test`. MIT licence.

## Making changes

Connect this repository to your Vercel project under **Settings > Git**. Every push to `main` then updates the site by itself.
