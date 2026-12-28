// Start (no code) and finish (with code) of connecting Spotify.
import { signedIn, newState, stateOk, cookie, setCookie, seal, json } from '../lib/auth.js';
import { update, MUSIC } from '../lib/store.js';
import { spotifyToken, sync } from '../lib/sync.js';
const back = () => `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/api/spotify`;
const go = (to, c) => new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'no-store', ...(c ? { 'Set-Cookie': c } : {}) } });
export default { async fetch(req) {
  if (req.method !== 'GET') return json({ error: 'Not allowed' }, 405);
  if (!signedIn(req)) return go('/login.html');
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET) return go('/?spotify=setup');
  const q = new URL(req.url).searchParams;
  if (!q.has('code') && !q.has('error')) { const state = newState(); return go('https://accounts.spotify.com/authorize?' + new URLSearchParams({ response_type: 'code', client_id: process.env.SPOTIFY_CLIENT_ID, scope: 'user-read-recently-played', redirect_uri: back(), state }), setCookie('sp_state', state, 600)); }
  const clear = setCookie('sp_state', '', 0);
  if (q.has('error') || !stateOk(q.get('state'), cookie(req, 'sp_state'))) return go('/?spotify=no', clear);
  try { const t = await spotifyToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: back() }); await update(...MUSIC, v => { v.token = seal(t.refresh_token); v.error = null; }); } catch { return go('/?spotify=no', clear); }
  try { await sync(); } catch {}
  return go('/?spotify=yes', clear);
} };
