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

## Architecture

```mermaid
flowchart TB
  subgraph rec["Recording a run"]
    direction LR
    watch["Xiaomi watch"] --> mi["Mi Fitness"] --> suunto["Suunto app"] --> icu["Intervals.icu"]
  end
  phone["Spotify app"] --> spot["Spotify Web API"]

  subgraph vercel["Vercel"]
    cron["Schedule<br/>every 30 minutes"] -->|CRON_SECRET| sync["/api/sync<br/>fetch, then match by time"]
    api["/api/data, /api/photo<br/>read and edit"]
    auth["/api/login, /api/spotify<br/>sign in, connect Spotify"]
    subgraph blob["Private Blob storage"]
      direction LR
      gallery[("gallery.json<br/>runs and their songs")]
      music[("music.json<br/>recent plays, encrypted token")]
      photos[("photos/")]
    end
    site["Web pages<br/>HTML, CSS and JavaScript"]
  end

  icu -->|"runs, API key"| sync
  spot -->|"last 50 plays, OAuth"| sync
  sync <--> gallery
  sync <--> music
  api <--> gallery
  api -->|"reads status"| music
  api <--> photos
  auth -->|"saves token"| music

  browser["Your browser<br/>Runs, Progress, Songs"]
  site --> browser
  browser <-->|"signed cookie"| api
  browser -->|"password"| auth
  browser -->|"Check for new runs"| sync
  cdn["Spotify image server"] -->|"album covers"| browser

  repo["GitHub, main branch"] -->|"each push deploys"| vercel

  classDef out fill:#ffe3bd,stroke:#b9762b,color:#2c1f1a
  classDef fn fill:#cfe8ea,stroke:#2f7480,color:#0b2027
  classDef data fill:#f6d3cb,stroke:#b0523f,color:#2c1f1a
  style rec fill:none,stroke:#8a9a9e
  style vercel fill:none,stroke:#8a9a9e
  style blob fill:none,stroke:#8a9a9e,stroke-dasharray:4
  class watch,mi,suunto,icu,phone,spot,cdn,repo out
  class cron,sync,api,auth,site,browser fn
  class gallery,music,photos data
```

### Why so many steps for a run?

No single app does the whole job: the watch only talks to its own app, and that app doesn't offer a simple way for a personal website to read runs. Each step covers a gap left by the one before it.

| Step | Why it's there |
|---|---|
| Xiaomi watch | Records the run: time, distance, height and route |
| Mi Fitness | The app the watch syncs to. It has no simple public way for a personal site to read runs, but it can share them with other apps |
| Suunto app | The bridge. Mi Fitness can send runs to it, and it can send them on to Intervals.icu. No Suunto watch is needed |
| Intervals.icu | The door this site can open. It's free, and gives each person an API key to read their own runs, including the second-by-second detail needed for pace during each song |
| Spotify | Kept separate, because none of the running apps record what was playing. Songs are matched to a run by time |

Shorter routes that were ruled out:

- **Strava directly:** its API needs a paid subscription.
- **Strava through Intervals.icu:** Intervals.icu can't pass on activities that came from Strava.
- **Apple Health:** a website can't read it. It would need an iPhone app.
- **Uploading each run by hand:** it works, and is still there for older runs, but it's a chore after every run.

**The trade-off:** more steps means more places for a run to get stuck. After the first setup it all happens by itself, and nothing is lost if one step is slow, because the site looks back over the last three weeks at each check. If a run is missing, look for it in Mi Fitness, then Suunto, then Intervals.icu. The first one without it is where it stopped.

### What happens at each check

```mermaid
sequenceDiagram
  participant C as Schedule
  participant S as /api/sync
  participant P as Spotify
  participant I as Intervals.icu
  participant B as Private storage
  C->>S: Every 30 minutes, with CRON_SECRET
  S->>P: Swap the saved token for a short-lived one
  S->>P: Get the last 50 plays
  S->>B: Add new plays to music.json (kept 60 days)
  S->>I: List recent activities
  loop Each new run, up to 20
    S->>I: Get time, distance, height and route
  end
  S->>B: Add runs to gallery.json (route shape only)
  S->>S: Match plays to each run's start and end
  S->>B: Save the songs on each run
```

If Spotify fails, runs still arrive. If two saves collide, the later one starts again from the newest copy instead of overwriting it.

| Folder | What's in it |
|---|---|
| `api/` | The addresses the browser and the schedule call |
| `lib/` | Sign-in and encryption, storage, the sync, run details and song matching |
| `public/` | The pages: `app.js` is the gallery, `covers.js` the hanging playlist, `gallery.js` the Songs tab, `bridge.js` links them to the API |
| `test/` | Tests that use stand-ins for Spotify, Intervals.icu and storage |

## How it works

- The page checks for new runs each time you open it or come back to it, and every 5 minutes while it's open. With the page closed, `vercel.json` runs `/api/sync` every 30 minutes. It saves your latest Spotify plays, adds new runs and matches the two.
- Spotify only gives the last 50 plays, so songs are matched from the day you connect it.
- Only the drawn shape of a route is stored, not its coordinates.
- A run you delete stays deleted. Songs you edit by hand are not replaced.
- If you change `CRON_SECRET`, connect Spotify again.

Run the tests with `npm install && npm test`. MIT licence.

## Making changes

Connect this repository to your Vercel project under **Settings > Git**. Every push to `main` then updates the site by itself.
