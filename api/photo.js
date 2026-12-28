import { randomBytes } from 'node:crypto';
import { store } from '../lib/store.js';
import { signedIn, json, sameSite } from '../lib/auth.js';
export default { async fetch(req) {
  if (!signedIn(req)) return json({ error: 'Sign in' }, 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (req.method === 'POST' && sameSite(req)) {
    const b = Buffer.from(await req.arrayBuffer());
    if (b.length > 4e6) return json({ code: 'too_large' }, 413);
    if (b[0] !== 0xff || b[1] !== 0xd8) return json({ code: 'unsupported_type' }, 415);
    const n = randomBytes(16).toString('hex'); await store().putPhoto(n, b); return json({ id: n, url: '/_blob/' + n });
  }
  if (!/^[a-f0-9]{32}$/.test(id)) return json({ error: 'Not found' }, 404);
  if (req.method === 'DELETE' && sameSite(req)) { await store().delPhoto(id); return json({ deleted: true }); }
  const r = await store().photo(id); if (!r || r.statusCode !== 200) return json({ error: 'Not found' }, 404);
  return new Response(r.stream, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' } });
} };
