// Two private JSON files: the gallery's runs, and the Spotify log.
import { get, head, put, del, BlobPreconditionFailedError, BlobNotFoundError } from '@vercel/blob';

const real = {
  async read(name) {
    // The version tag must come from head(): the one on a download is altered on the way and never matches when saving.
    // It is read first, so if the file changes in between, saving fails and update() tries again.
    let etag; try { etag = (await head(name)).etag; } catch (e) { if (e instanceof BlobNotFoundError) return { data: null, etag: null }; throw e; }
    const r = await get(name, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) throw new Error('Saved data could not be read');
    return { data: await new Response(r.stream).text(), etag };
  },
  async write(name, body, etag) {
    await put(name, body, { access: 'private', contentType: 'application/json', ...(etag ? { ifMatch: etag, allowOverwrite: true } : {}) });
  },
  async photo(id) { return get('photos/' + id, { access: 'private' }); },
  async putPhoto(id, body) { await put('photos/' + id, body, { access: 'private', contentType: 'image/jpeg' }); },
  async delPhoto(id) { await del('photos/' + id); },
  conflict: e => e instanceof BlobPreconditionFailedError || /already exists/i.test(e?.message || ''),
};
export const store = () => globalThis.__testStore || real;

export async function load(name, empty) {
  const { data } = await store().read(name);
  return data ? JSON.parse(data) : structuredClone(empty);
}
// Reads, changes and saves; starts again if something else saved in between.
// fn returns false when there is nothing to save.
export async function update(name, empty, fn) {
  for (let i = 0; ; i++) {
    const { data, etag } = await store().read(name);
    const v = data ? JSON.parse(data) : structuredClone(empty);
    if (await fn(v) === false) return v;
    try { await store().write(name, JSON.stringify(v), etag); return v; }
    catch (e) { if (i >= 4 || !store().conflict(e)) throw e; await new Promise(r => setTimeout(r, 80 * (i + 1))); }
  }
}
export const GALLERY = ['gallery.json', { docs: {}, gone: [] }];
export const MUSIC = ['music.json', { plays: [], token: null, checked: null, error: null }];
