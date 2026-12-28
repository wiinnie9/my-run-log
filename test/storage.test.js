// Runs the real storage library against a stand-in server that behaves like Vercel's:
// downloads carry a weakened tag, and saves need the exact one.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
const db = new Map(); let n = 0; export const seen = [];
const srv = http.createServer(async (q, s) => { const b = []; for await (const c of q) b.push(c); const u = new URL(q.url, 'http://x'), J = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
  const name = (u.searchParams.get('pathname') || u.searchParams.get('url') || u.pathname.slice(1)).split('/').pop(), f = db.get(name); seen.push(q.method + ' ' + q.url);
  if (q.method === 'PUT') { const m = q.headers['x-if-match']; if (f && m !== f.etag) return J(m ? 412 : 400, { error: { code: m ? 'precondition_failed' : 'bad_request', message: m ? 'mismatch' : 'This blob already exists' } }); db.set(name, { body: Buffer.concat(b).toString(), etag: `"${++n}"` }); return J(200, { url: 'https://abc.private.blob.vercel-storage.com/' + name, pathname: name, etag: db.get(name).etag }); }
  if (u.searchParams.has('url')) return f ? J(200, { url: 'x', pathname: name, size: 1, uploadedAt: new Date(), etag: f.etag }) : J(404, { error: { code: 'not_found', message: 'no' } });
  if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { etag: 'W/' + f.etag, 'content-type': 'application/json' }); s.end(f.body); });
await new Promise(r => srv.listen(0, r)); const at = 'http://127.0.0.1:' + srv.address().port;
process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_abc_secret'; process.env.VERCEL_BLOB_API_URL = at; process.env.VERCEL_BLOB_RETRIES = '0';
const real = globalThis.fetch;
globalThis.fetch = (u, o) => real(String(u).replace(/^https:\/\/abc\.private\.blob\.vercel-storage\.com/, at), o);
const { update, load } = await import('../lib/store.js');
test('saving again and again works', async () => { for (let i = 1; i <= 3; i++) await update('t.json', { n: 0 }, v => { v.n++; }); assert.equal((await load('t.json', {})).n, 3); });
test('saves at the same moment all count', async () => { await Promise.all([1, 2, 3].map(() => update('t.json', { n: 0 }, v => { v.n++; }))); assert.equal((await load('t.json', {})).n, 6); srv.close(); srv.closeAllConnections(); });
