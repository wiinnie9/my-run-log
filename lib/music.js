// Spotify gives one time per play and doesn't say whether it is the start or the end.
// Neighbouring songs settle it: the gap matches either the earlier or the later song's length.
export function marksEnd(plays) {
  let end = 0, start = 0;
  for (let i = 1; i < plays.length; i++) { const g = plays[i].p - plays[i - 1].p; if (g > 0 && g < 6e5) { end += Math.min(6e4, Math.abs(g - plays[i].d)); start += Math.min(6e4, Math.abs(g - plays[i - 1].d)); } }
  return end <= start;
}
export function songsDuring(plays, from, to) {
  const P = [...plays].sort((a, b) => a.p - b.p), near = P.filter(p => p.p > from - 36e5 && p.p < to + 36e5), byEnd = marksEnd(near);
  return near.map((p, i) => byEnd ? { ...p, a: Math.max(p.p - p.d, near[i - 1]?.p ?? 0), b: p.p } : { ...p, a: p.p, b: Math.min(p.p + p.d, near[i + 1]?.p ?? Infinity) })
    .filter(p => Math.min(to, p.b) - Math.max(from, p.a) >= 20000)
    .map(p => ({ t: p.t + (p.by ? ' - ' + p.by : ''), s: Math.round(Math.max(0, p.a - from) / 1000), e: Math.round((Math.min(to, p.b) - from) / 1000), ...(p.c ? { c: p.c, u: p.u } : {}) }));
}
export const unique = plays => [...new Set(plays.map(p => p.t))];
