import { test } from 'node:test'; import assert from 'node:assert/strict';
import { files, world, T0, play, install } from './fake.js'; install();
const H = Object.fromEntries(await Promise.all(['login', 'data', 'sync', 'photo', 'spotify'].map(async n => [n, (await import(`../api/${n}.js`)).default.fetch])));
const { zoned } = await import('../lib/runs.js'), { songsDuring } = await import('../lib/music.js');
const rq = (p, o = {}) => new Request('https://runs.example/api/' + p, o); let C = '';
const body = (o, c = C) => ({ method: 'POST', headers: { cookie: c, 'content-type': 'application/json', origin: 'https://runs.example' }, body: JSON.stringify(o) });
const docs = async () => (await (await H.data(rq('data', { headers: { cookie: C } }))).json()).docs;
test('everything is locked without signing in', async () => {
  for (const [n, o] of [['data', {}], ['sync', {}], ['sync', { method: 'POST' }], ['photo', {}], ['data', { headers: { cookie: 'run_session=99999999999999.bad' } }], ['sync', { headers: { authorization: 'Bearer nope' } }]]) assert.equal((await H[n](rq(n, o))).status, 401);
  assert.equal((await H.login(rq('login', body({ password: 'wrong' })))).status, 401);
  const r = await H.login(rq('login', body({ password: 'long-test-pass' }))); assert.equal(r.status, 200); C = r.headers.get('set-cookie').split(';')[0]; assert.match(r.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await H.data(rq('data', { ...body({ op: 'delete', path: 'runs/x' }), headers: { cookie: C, origin: 'https://evil.example' } }))).status, 405);
});
test('a run arrives before Spotify is connected', async () => {
  const r = await (await H.sync(rq('sync', { headers: { authorization: 'Bearer ' + 'x'.repeat(24) } }))).json(); assert.equal(r.added, 1);
  const d = (await docs())['runs/ii1']; assert.equal(d.km, 5.4); assert.equal(Date.parse(d.start), T0); assert.equal(d.det.splits.length, 5); assert.equal(d.det.splits[0], 333); assert.equal(d.det.gain, 31); assert.ok(d.route.length > 100); assert.ok(!JSON.stringify(d).includes('101.6'));
});
test('Spotify connects, and songs match', async () => {
  play(); const a = await H.spotify(rq('spotify', { headers: { cookie: C } })), st = a.headers.get('set-cookie').split(';')[0], state = new URL(a.headers.get('location')).searchParams.get('state');
  assert.match((await H.spotify(rq('spotify?code=1&state=forged', { headers: { cookie: C + '; ' + st } }))).headers.get('location'), /no/);
  assert.match((await H.spotify(rq('spotify?code=1&state=' + encodeURIComponent(state), { headers: { cookie: C + '; ' + st } }))).headers.get('location'), /yes/);
  assert.ok(!files.get('music.json').body.includes('"r1"'));
  const d = (await docs())['runs/ii1']; assert.deepEqual(d.tracks.map(t => t.split(' ')[0]), ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Late']); assert.equal(d.plays[1].s, 150); assert.equal(d.plays[1].c, 'https://i.scdn.co/image/Two300'); assert.equal(d.plays[1].u, 'idTwo');
});
test('checking again changes nothing', async () => { const e = files.get('gallery.json').etag, m = files.get('music.json').etag; await H.sync(rq('sync', body({}))); assert.equal(files.get('gallery.json').etag, e); assert.equal(files.get('music.json').etag, m); });
test('start-time plays give the same songs', () => { let t = T0 - 60e3; const P = [210, 240, 180, 260].map((d, i) => { const p = { p: t, d: d * 1000, t: 'S' + i }; t += d * 1000; return p; }); assert.deepEqual(songsDuring(P, T0, T0 + 3e5).map(x => x.t), ['S0', 'S1']); });
test('my own edits survive', async () => {
  let d = (await docs())['runs/ii1']; await H.data(rq('data', body({ op: 'set', path: 'runs/ii1', data: { ...d, title: 'Mine', tracks: d.tracks.slice(0, 2), plays: d.plays.slice(0, 2) } }))); await H.sync(rq('sync', body({})));
  d = (await docs())['runs/ii1']; assert.equal(d.title, 'Mine'); assert.equal(d.tracks.length, 2);
  await H.data(rq('data', body({ op: 'delete', path: 'runs/ii1' }))); await H.sync(rq('sync', body({}))); assert.equal((await docs())['runs/ii1'], undefined);
});
test('two saves at once both stick', async () => { await Promise.all([1, 2, 3].map(i => H.data(rq('data', body({ op: 'set', path: 'runs/m' + i, data: { km: i, tracks: [] } }))))); assert.ok(['1', '2', '3'].every(async i => (await docs())['runs/m' + i])); assert.equal(Object.keys(await docs()).length, 3); });
test('Strava-only accounts get an explanation', async () => { const a = world.acts; world.acts = [a[2]]; const r = await (await H.sync(rq('sync', body({})))).json(); world.acts = a; assert.match(r.notes[0], /through Strava/); });
test('time zones', () => { assert.equal(new Date(zoned('2026-12-27T06:30:00', 'Asia/Kuala_Lumpur')).toISOString(), '2026-12-26T22:30:00.000Z'); assert.equal(new Date(zoned('2026-07-01T06:30:00', 'Europe/London')).toISOString(), '2026-07-01T05:30:00.000Z'); });
test('photos', async () => { const r = await (await H.photo(rq('photo', { method: 'POST', headers: { cookie: C }, body: new Uint8Array([255, 216, 1]) }))).json(); assert.equal((await H.photo(rq('photo?id=' + r.id, { headers: { cookie: C } }))).status, 200); assert.equal((await H.photo(rq('photo?id=' + r.id))).status, 401); });
test('covers are added to plays saved without them', async () => {
  const f = files.get('music.json'), m = JSON.parse(f.body); for (const p of m.plays) { delete p.c; delete p.u; } files.set('music.json', { body: JSON.stringify(m), etag: f.etag });
  await H.sync(rq('sync', body({}))); assert.ok(JSON.parse(files.get('music.json').body).plays.every(p => p.c));
});

test('a check that adds nothing says what was left out and why', async () => {
  const { seen } = await import('../lib/sync.js'), id = a => 'runs/i' + a.id, A = (i, type, distance, day) => ({ id: i, type, distance, start_date_local: day + 'T07:00:00' });
  const n = seen([A(1, 'Run', 3000, '2026-12-28'), A(2, 'Walk', 1010, '2026-12-31'), A(3, 'Run', 0, '2026-12-30'), A(4, 'Run', 1500, '2026-12-29')], { 'runs/i1': {} }, ['runs/i4'], id);
  assert.match(n, /Newest in Intervals.icu: 2026-12-31, 1.01 km, marked Walk/); assert.match(n, /aren't marked as runs: 2026-12-31/); assert.match(n, /no distance or start time: 2026-12-30/); assert.match(n, /by hand: 2026-12-29/);
  assert.equal(seen([], {}, [], id), null);
});
