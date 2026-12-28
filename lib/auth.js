import { createHmac, timingSafeEqual, createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
const env = k => process.env[k] || '';
const key = use => createHmac('sha256', env('CRON_SECRET') + '|' + env('SITE_PASSWORD')).update(use).digest();
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
export const configured = () => env('CRON_SECRET').length >= 16 && env('SITE_PASSWORD').length >= 8;
export const missing = () => ['SITE_PASSWORD', 'CRON_SECRET', 'INTERVALS_API_KEY', 'SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET'].filter(k => !env(k));
export const passwordOk = p => configured() && same(String(p), env('SITE_PASSWORD'));
export const cronOk = req => configured() && same(req.headers.get('authorization') || '', 'Bearer ' + env('CRON_SECRET'));

const sign = (v, use) => v + '.' + createHmac('sha256', key(use)).update(v).digest('base64url');
const check = (s, use) => { const i = String(s).lastIndexOf('.'); return i > 0 && same(s, sign(s.slice(0, i), use)) ? s.slice(0, i) : null; };
export const cookie = (req, name) => (req.headers.get('cookie') || '').split(/;\s*/).map(c => c.split('=')).find(c => c[0] === name)?.slice(1).join('=') || '';
export const setCookie = (name, v, age) => `${name}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
export const session = () => setCookie('run_session', sign(String(Date.now() + 90 * 864e5), 'session'), 90 * 86400);
export const signedIn = req => { if (!configured()) return false; const v = check(cookie(req, 'run_session'), 'session'); return !!v && Number(v) > Date.now(); };
export const newState = () => sign(randomBytes(18).toString('base64url'), 'state');
export const stateOk = (a, b) => !!a && a === b && !!check(a, 'state');
// Changes may only come from this site's own pages.
export const sameSite = req => { const o = req.headers.get('origin'); return !o || new URL(o).host === new URL(req.url).host || new URL(o).host === req.headers.get('host'); };

// The Spotify token depends on CRON_SECRET only, so changing the password keeps the connection.
const tokenKey = () => createHmac('sha256', env('CRON_SECRET')).update('spotify').digest();
export const seal = t => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', tokenKey(), iv), b = Buffer.concat([c.update(t, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64'); };
export const open = s => { const b = Buffer.from(s, 'base64'), d = createDecipheriv('aes-256-gcm', tokenKey(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'); };
export const json = (v, status = 200, headers = {}) => Response.json(v, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
