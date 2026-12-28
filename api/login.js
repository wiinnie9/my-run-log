import { passwordOk, session, setCookie, configured, json, sameSite } from '../lib/auth.js';
export default { async fetch(req) {
  if (req.method === 'DELETE') return json({ ok: true }, 200, { 'Set-Cookie': setCookie('run_session', '', 0) });
  if (req.method !== 'POST' || !sameSite(req)) return json({ error: 'Not allowed' }, 405);
  if (!configured()) return json({ error: 'Set SITE_PASSWORD (8 or more characters) and CRON_SECRET (16 or more) in Vercel first.' }, 503);
  const { password = '' } = await req.json().catch(() => ({}));
  if (!passwordOk(password)) { await new Promise(r => setTimeout(r, 1500)); return json({ error: 'That password isn’t right.' }, 401); }
  return json({ ok: true }, 200, { 'Set-Cookie': session() });
} };
