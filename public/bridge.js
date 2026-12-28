// Connects the gallery page to this site's own storage.
{
  const docs = new Map(), subs = []; let ready = false, status = {};
  const api = async (url, o) => { const r = await fetch(url, o); if (r.status === 401) { location.replace('/login.html'); throw { code: 'revoked' }; } const j = await r.json().catch(() => ({})); if (!r.ok) throw { code: j.code || 'unavailable' }; return j; };
  const snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false } });
  const emit = () => { if (ready) for (const s of subs) s(); };
  const post = async (op, path, data) => { const { doc } = await api('/api/data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, path, data }) }); doc ? docs.set(path, doc) : docs.delete(path); emit(); };
  const doc = path => ({ id: path.split('/').pop(), set: d => post('set', path, d), update: d => post('update', path, d), delete: () => post('delete', path), onSnapshot(f) { subs.push(() => f(snap(path, docs.get(path)))); if (ready) f(snap(path, docs.get(path))); } });
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const db = { doc, collection: c => ({ doc: id => doc(c + '/' + (id || uid())), onSnapshot(f, bad) { const go = () => f({ docs: [...docs].filter(([k]) => k.startsWith(c + '/')).map(([k, d]) => snap(k.slice(c.length + 1), d)), metadata: { fromCache: false } }); subs.push(go); if (ready) go(); failed = bad; } }) };
  let failed, last = '';
  const pull = async () => { try { const j = await api('/api/data'); status = j.status; const s = JSON.stringify(j.docs); tell(); if (s === last && ready) return; last = s; docs.clear(); for (const [k, d] of Object.entries(j.docs)) docs.set(k, d); ready = true; emit(); } catch (e) { if (!ready) failed?.(e); } };
  const say = (t, link) => { const e = document.getElementById('state'); e.textContent = t + ' '; if (link) { const a = document.createElement('a'); a.href = '/api/spotify'; a.textContent = link; e.append(a); } };
  const tell = () => { if (status.missing?.length) say('Setup isn’t finished. Add these in Vercel, then redeploy: ' + status.missing.join(', ') + '.'); else if (!status.spotify) say('New runs arrive by themselves.', 'Connect Spotify for the songs'); else if (status.error) say(status.error, 'Reconnect Spotify'); else say('New runs and songs arrive by themselves, usually within half an hour of syncing your watch.'); };
  const assets = { upload: b => api('/api/photo', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: b }), delete: id => api('/api/photo?id=' + id, { method: 'DELETE' }) };
  const downloads = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } };
  window.savedRuns = () => docs;
  for (const src of ['/covers.js', '/gallery.js']) document.head.append(Object.assign(document.createElement('script'), { src }));
  window.claude = { use: async n => ({ db, assets, downloads, user: { canEdit: async () => true } })[n] || null };
  const b = document.getElementById('syncnow');
  b.onclick = async () => { b.disabled = true; b.textContent = 'Checking…'; try { const r = await api('/api/sync', { method: 'POST' }); await pull(); say([r.added ? `Added ${r.added} run${r.added > 1 ? 's' : ''}.` : 'No new runs.', r.matched ? `Songs matched for ${r.matched}.` : '', r.more ? `${r.more} more to come, press again.` : '', ...r.notes].filter(Boolean).join(' '), status.spotify ? '' : 'Connect Spotify'); } catch { say('Couldn’t check just now. Try again in a minute.'); } b.disabled = false; b.textContent = 'Check for new runs'; };
  document.getElementById('out').onclick = async () => { await fetch('/api/login', { method: 'DELETE' }); location.replace('/login.html'); };
  pull(); addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  const q = new URLSearchParams(location.search).get('spotify'); if (q) { history.replaceState(null, '', '/' + location.hash); if (q === 'no') setTimeout(() => say('Spotify wasn’t connected.', 'Try again'), 1500); }
}
