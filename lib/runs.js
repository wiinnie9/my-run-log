// Turns an Intervals.icu activity and its recorded streams into a gallery run.
const RUNS = new Set(['Run', 'TrailRun', 'VirtualRun']);
export const isRun = a => RUNS.has(a.type);
export const fromStrava = a => String(a.source).toUpperCase() === 'STRAVA';
const ok = Number.isFinite;

// "2026-12-27T06:30:00" on a wall clock in a time zone, as a UTC time.
export function zoned(local, zone) {
  const guess = Date.parse(local.slice(0, 19) + 'Z');
  const shown = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(t).map(x => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
  let t = guess - (shown(guess) - guess); return guess - (shown(t) - t);
}
export function startOf(a, zone) {
  if (/(Z|[+-]\d\d:?\d\d)$/.test(a.start_date || '')) return Date.parse(a.start_date);
  let z = zone; try { new Intl.DateTimeFormat('en', { timeZone: a.timezone }); if (a.timezone) z = a.timezone; } catch {}
  return zoned(a.start_date_local, z);
}
export function detail(T) {
  if (T.length < 3 || !(T.at(-1).t > T[0].t) || !(T.at(-1).d > T[0].d)) return null;
  const t0 = T[0].t, d0 = T[0].d, dur = T.at(-1).t - t0;
  const at = (k, v, o) => { let lo = 1, hi = T.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m][k] < v) lo = m + 1; else hi = m; } const a = T[lo - 1], b = T[lo], f = b[k] === a[k] ? 0 : Math.max(0, Math.min(1, (v - a[k]) / (b[k] - a[k]))); return a[o] + f * (b[o] - a[o]); };
  const cum = Array.from({ length: 81 }, (_, i) => Math.round(at('t', t0 + dur * i / 80, 'd') - d0)), splits = [];
  let prev = t0; for (let k = 1; k <= (T.at(-1).d - d0) / 1000 && k <= 200; k++) { const t = at('d', d0 + k * 1000, 't'); splits.push(Math.round(t - prev)); prev = t; }
  let gain = 0, ref = null; for (const p of T) if (ok(p.e)) { if (ref === null || p.e < ref) ref = p.e; else if (p.e - ref >= 3) { gain += p.e - ref; ref = p.e; } }
  return { dur: Math.round(dur), cum, splits, gain: ref === null ? null : Math.round(gain), hr: null, hrMax: null };
}
// Only the drawn shape is kept, scaled to 0-100. No coordinates are stored.
export function shape(P) {
  if (P.length < 4) return null;
  const c = Math.cos(P[0][0] * Math.PI / 180), step = Math.max(1, Math.ceil(P.length / 220)), S = P.filter((_, i) => i % step === 0 || i === P.length - 1), X = S.map(p => p[1] * c), Y = S.map(p => -p[0]);
  const x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, s = 100 / (Math.max(w, h) || 1);
  return S.flatMap((_, i) => [+((X[i] - x0) * s + (100 - w * s) / 2).toFixed(1), +((Y[i] - y0) * s + (100 - h * s) / 2).toFixed(1)]);
}
export function toRun(a, streams, zone) {
  const S = Object.fromEntries((Array.isArray(streams) ? streams : []).map(s => [s.type, s])), col = k => S[k]?.data || [];
  const start = startOf(a, zone), time = col('time'), dist = col('distance'), alt = col('altitude'), T = [];
  for (let i = 0; i < time.length; i++) if (ok(time[i]) && ok(dist[i]) && (!T.length || (time[i] > T.at(-1).t && dist[i] >= T.at(-1).d))) T.push({ t: time[i], d: dist[i], e: alt[i] ?? NaN });
  // Positions come either as pairs or as two parallel lists.
  const L = S.latlng, P = (L?.data || []).map((v, i) => Array.isArray(v) ? v : [v, L.data2?.[i]]).filter(p => ok(p[0]) && ok(p[1]) && (p[0] || p[1]));
  const det = detail(T), hr = Math.round(a.average_heartrate || 0) || null, hrMax = Math.round(a.max_heartrate || 0) || null;
  if (det) { det.hr = hr; det.hrMax = hrMax; if (ok(a.total_elevation_gain)) det.gain = Math.round(a.total_elevation_gain); }
  const span = Math.max(a.elapsed_time || 0, a.moving_time || 0, det?.dur || 0), km = Math.round((a.distance || T.at(-1)?.d || 0) / 10) / 100;
  return { title: String(a.name || 'Run').slice(0, 120), date: a.start_date_local.slice(0, 10), start: new Date(start).toISOString(), end: new Date(start + span * 1000).toISOString(),
    type: a.type === 'TrailRun' ? 'Trail' : a.type === 'VirtualRun' || a.trainer ? 'Treadmill' : 'Easy', km, sec: Math.round(a.moving_time || span), route: shape(P), det,
    place: '', feel: '', mix: '', link: '', tracks: [], plays: [], note: '', photo: null, auto: true, songsBy: 'auto' };
}
