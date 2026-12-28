// Stand-ins for storage, Intervals.icu and Spotify.
export const files = new Map(); let v = 0;
globalThis.__testStore = {
  async read(n) { const f = files.get(n); return f ? { data: f.body, etag: f.etag } : { data: null, etag: null }; },
  async write(n, body, etag) { const f = files.get(n); if ((f?.etag ?? null) !== etag) throw new Error('conflict'); files.set(n, { body, etag: 'e' + ++v }); },
  async putPhoto(id, b) { files.set('p' + id, b); }, async delPhoto(id) { files.delete('p' + id); },
  async photo(id) { const b = files.get('p' + id); return b && { statusCode: 200, stream: b }; }, conflict: e => e.message === 'conflict' };
Object.assign(process.env, { SITE_PASSWORD: 'long-test-pass', CRON_SECRET: 'x'.repeat(24), INTERVALS_API_KEY: 'k', SPOTIFY_CLIENT_ID: 'c', SPOTIFY_CLIENT_SECRET: 's', VERCEL_PROJECT_PRODUCTION_URL: 'runs.example' });
export const T0 = Math.floor((Date.now() - 3 * 36e5) / 1000) * 1000; // run began three hours ago
const N = 1800, local = new Date(T0 + 8 * 36e5).toISOString().slice(0, 19);
export const world = { acts: [{ id: 'i1', type: 'Run', name: 'Evening Run', start_date_local: local, distance: 5400, moving_time: 1790, elapsed_time: 1800, average_heartrate: 151, max_heartrate: 172, total_elevation_gain: 31, source: 'SUUNTO' }, { id: 'i2', type: 'Ride', start_date_local: local, source: 'SUUNTO' }, { id: 'i3', source: 'STRAVA', _note: 'not available' }], items: [], calls: [] };
const seq = f => Array.from({ length: N + 1 }, (_, i) => f(i));
const songs = [['Before', 200], ['One', 210], ['Two', 240], ['Three', 180], ['Four', 260], ['Five', 230], ['Six', 220], ['Seven', 250], ['Eight', 240], ['Late', 200]];
export function play(start = T0 - 260e3) { let t = start; world.items = songs.map(([n, d]) => { t += d * 1000; return { played_at: new Date(t).toISOString(), track: { name: n, id: 'id' + n, album: { images: [640, 300, 64].map(w => ({ url: 'https://i.scdn.co/image/' + n + w })) }, duration_ms: d * 1000, artists: [{ name: 'Band' }] } }; }).reverse(); }
const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
export function install() { const real = globalThis.fetch; globalThis.fetch = async (u, o) => { u = String(u); if (/^http:\/\/(localhost|127)/.test(u)) return real(u, o); world.calls.push(u);
  if (u.includes('streams.json')) return J([{ type: 'time', data: seq(i => i) }, { type: 'distance', data: seq(i => i * 3) }, { type: 'altitude', data: seq(i => 20 + 5 * Math.sin(i / 90)) }, { type: 'latlng', data: seq(i => 3.07 + .004 * Math.sin(i / 200)), data2: seq(i => 101.6 + .006 * Math.cos(i / 260)) }]);
  if (u.includes('/activities?')) return J(world.acts);
  if (u.includes('api/token')) return J({ access_token: 'a', refresh_token: String(o.body).includes('authorization_code') ? 'r1' : undefined });
  if (u.includes('recently-played')) return J({ items: world.items }); throw new Error('unexpected ' + u); }; }
