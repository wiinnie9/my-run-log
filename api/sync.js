import { signedIn, cronOk, json, sameSite } from '../lib/auth.js';
import { sync } from '../lib/sync.js';
export default { async fetch(req) {
  if (!(req.method === 'GET' && cronOk(req)) && !(req.method === 'POST' && signedIn(req) && sameSite(req))) return json({ error: 'Not allowed' }, 401);
  const r = await sync(); console.log('sync', JSON.stringify(r));
  return json(r);
} };
