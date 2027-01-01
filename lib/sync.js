import { update, load, GALLERY, MUSIC } from './store.js';
import { seal, open } from './auth.js';
import { isRun, fromStrava, toRun } from './runs.js';
import { songsDuring, unique } from './music.js';
const zone = () => process.env.TIME_ZONE || 'Asia/Kuala_Lumpur', DAY = 864e5;
const call = (u, o = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(15000) });

// The middle size (about 300 px) of an album's cover, only from Spotify's own image address.
const art = L => { const u = Array.isArray(L) ? (L.at(-2) || L.at(-1))?.url : null; return /^https:\/\/i\.scdn\.co\/image\/\w+$/.test(u || '') ? u : null; };

export async function spotifyToken(body) {
  const r = await call('https://accounts.spotify.com/api/token', { method: 'POST', body: new URLSearchParams(body), headers: { Authorization: 'Basic ' + Buffer.from(process.env.SPOTIFY_CLIENT_ID + ':' + process.env.SPOTIFY_CLIENT_SECRET).toString('base64') } });
  if (!r.ok) { const e = new Error(r.status === 400 ? 'Spotify needs connecting again.' : 'Spotify sign-in failed (' + r.status + ').'); throw e; }
  return r.json();
}
async function songs() {
  const m = await load(...MUSIC); if (!m.token) return { ok: false, note: null };
  try {
    const tok = await spotifyToken({ grant_type: 'refresh_token', refresh_token: open(m.token) });
    const r = await call('https://api.spotify.com/v1/me/player/recently-played?limit=50', { headers: { Authorization: 'Bearer ' + tok.access_token } });
    if (!r.ok) throw new Error(r.status === 403 ? 'Spotify refused. Check that this account has Premium and is added to your Spotify app.' : 'Spotify could not be read (' + r.status + ').');
    const got = (await r.json()).items.filter(i => i.track).map(i => ({ p: Date.parse(i.played_at), d: i.track.duration_ms, c: art(i.track.album?.images), u: i.track.id || null, t: i.track.name, by: (i.track.artists || []).map(a => a.name).join(', ') }));
    await update(...MUSIC, v => {
      const have = new Map(v.plays.map(p => [p.p + p.t, p])), fresh = got.filter(p => !have.has(p.p + p.t)); let filled = 0;
      for (const p of got) { const old = have.get(p.p + p.t); if (old && p.c && !old.c) { old.c = p.c; old.u = p.u; filled++; } } // plays saved before covers were kept
      if (!fresh.length && !filled && !tok.refresh_token && !v.error) return false;
      v.plays = [...v.plays, ...fresh].filter(p => p.p > Date.now() - 60 * DAY).sort((a, b) => a.p - b.p).slice(-8000); v.error = null; if (tok.refresh_token) v.token = seal(tok.refresh_token);
    });
    return { ok: true, note: null, covers: got.filter(p => p.c).length };
  } catch (e) { const note = e.name === 'TimeoutError' ? 'Spotify took too long to answer.' : e.message; await update(...MUSIC, v => { if (v.error === note) return false; v.error = note; }); return { ok: false, note }; }
}
// Says what Intervals.icu has when nothing new could be added, so a missing run can be traced.
const about = a => `${String(a.start_date_local || a.start_date || 'no date').slice(0, 10)}, ${((a.distance || 0) / 1000).toFixed(2)} km, marked ${a.type || 'with no type'}`;
export function seen(all, docs, gone, id) {
  const mine = all.filter(a => !fromStrava(a)).sort((a, b) => String(b.start_date_local).localeCompare(String(a.start_date_local))); if (!mine.length) return null;
  const other = mine.filter(a => !isRun(a)).slice(0, 3), empty = mine.filter(a => isRun(a) && !docs[id(a)] && !gone.includes(id(a))).slice(0, 3), out = mine.filter(a => isRun(a) && !docs[id(a)] && gone.includes(id(a))).slice(0, 3);
  return [`Newest in Intervals.icu: ${about(mine[0])}.`,
    other.length ? `Left out because they aren't marked as runs: ${other.map(about).join('; ')}. Change the type to Run in Intervals.icu to bring them in.` : '',
    empty.length ? `Left out because they have no distance or start time: ${empty.map(about).join('; ')}.` : '',
    out.length ? `Left out because you deleted them here or already added them by hand: ${out.map(about).join('; ')}.` : ''].filter(Boolean).join(' ');
}
async function runs() {
  const key = process.env.INTERVALS_API_KEY; if (!key) return { added: 0, note: 'Add INTERVALS_API_KEY in Vercel.' };
  const auth = { headers: { Authorization: 'Basic ' + Buffer.from('API_KEY:' + key).toString('base64') } }, base = 'https://intervals.icu/api/v1';
  const g = await load(...GALLERY), first = !Object.values(g.docs).some(d => d.auto), d = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  const r = await call(`${base}/athlete/0/activities?oldest=${d(first ? -3650 : -21)}&newest=${d(1)}`, auth);
  if (!r.ok) return { added: 0, note: r.status === 401 || r.status === 403 ? 'Intervals.icu refused the key. Check INTERVALS_API_KEY.' : 'Intervals.icu could not be read (' + r.status + ').' };
  const all = await r.json(), strava = all.filter(fromStrava).length, id = a => 'runs/i' + String(a.id).replace(/[^\w-]/g, '');
  const todo = all.filter(a => isRun(a) && !fromStrava(a) && a.start_date_local && !g.docs[id(a)] && !g.gone.includes(id(a))), made = {};
  for (const a of todo.slice(0, 20)) { // the rest come with the next check
    const s = await call(`${base}/activity/${encodeURIComponent(a.id)}/streams.json?types=time,distance,altitude,latlng`, auth);
    if (!s.ok && s.status !== 404 && s.status !== 422) break;
    const run = toRun(a, s.ok ? await s.json() : [], zone()); if (run.km > 0) made[id(a)] = run;
  }
  if (Object.keys(made).length) await update(...GALLERY, v => {
    for (const [k, run] of Object.entries(made)) { // skip a run already uploaded by hand
      const twin = Object.values(v.docs).some(x => x.start && Math.abs(Date.parse(x.start) - Date.parse(run.start)) < 12e4);
      if (!v.docs[k] && !v.gone.includes(k)) { if (twin) v.gone.push(k); else v.docs[k] = run; }
    }
  });
  return { added: Object.keys(made).length, more: Math.max(0, todo.length - 20), note: !all.length ? 'No activities in Intervals.icu yet.' : strava && strava === all.length ? 'These activities reached Intervals.icu through Strava, which it can’t pass on. Connect Suunto there instead.' : Object.keys(made).length ? null : seen(all, g.docs, g.gone, id) };
}
// Runs and songs can arrive in either order, so recent runs are matched again each time.
export async function match(days = 60) {
  const { plays } = await load(...MUSIC); if (!plays.length) return 0; let n = 0;
  await update(...GALLERY, g => {
    n = 0; for (const r of Object.values(g.docs)) {
      if (!r.start || !r.end || Date.parse(r.start) < Date.now() - days * DAY || r.songsBy === 'you' || (r.songsBy !== 'auto' && r.tracks?.length)) continue;
      const P = songsDuring(plays, Date.parse(r.start), Date.parse(r.end));
      if (P.length < (r.plays?.length || 0) || JSON.stringify(P) === JSON.stringify(r.plays || [])) continue;
      r.plays = P; r.tracks = unique(P); r.songsBy = 'auto'; n++;
    }
    return n ? undefined : false;
  });
  return n;
}
export async function sync() {
  let s, r;
  try { s = await songs(); } catch (e) { console.error('songs', e); s = { note: 'Your Spotify plays could not be saved this time.' }; }
  try { r = await runs(); } catch (e) { console.error('runs', e); r = { added: 0, note: e.name === 'TimeoutError' ? 'Intervals.icu took too long to answer.' : 'Intervals.icu could not be read.' }; }
  return { added: r.added, more: r.more || 0, matched: await match(), covers: s.covers || 0, notes: [r.note, s.note].filter(Boolean) };
}
