import { load, update, GALLERY, MUSIC } from '../lib/store.js';
import { signedIn, missing, json, sameSite } from '../lib/auth.js';
const PATH = /^(runs\/[\w-]{1,80}|settings\/goal)$/;
export default { async fetch(req) {
  if (!signedIn(req)) return json({ error: 'Sign in' }, 401);
  if (req.method === 'GET') {
    const [g, m] = await Promise.all([load(...GALLERY), load(...MUSIC)]);
    return json({ docs: g.docs, status: { spotify: !!m.token, error: m.error, missing: missing() } });
  }
  if (req.method !== 'POST' || !sameSite(req)) return json({ error: 'Not allowed' }, 405);
  const { op, path, data } = await req.json().catch(() => ({}));
  if (!PATH.test(path || '') || !['set', 'update', 'delete'].includes(op) || (op !== 'delete' && (!data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 2e5))) return json({ code: 'invalid_argument' }, 400);
  let bad = false;
  const g = await update(...GALLERY, v => {
    const old = v.docs[path];
    if (op === 'delete') { if (!old) return false; if (old.auto) v.gone = [...new Set([...v.gone, path])]; delete v.docs[path]; return; }
    if (op === 'update' && !old) { bad = true; return false; }
    const next = op === 'update' ? { ...old, ...data } : { ...data };
    if (path.startsWith('runs/')) {
      if (old?.auto) next.auto = true;
      // Songs changed by hand are yours; the automatic match leaves them alone.
      next.songsBy = JSON.stringify(next.tracks || []) !== JSON.stringify(old?.tracks || []) ? 'you' : old?.songsBy || (next.tracks?.length ? 'you' : 'auto');
      v.gone = v.gone.filter(x => x !== path);
    }
    v.docs[path] = next;
  });
  return bad ? json({ code: 'invalid_argument' }, 400) : json({ doc: g.docs[path] || null });
} };
