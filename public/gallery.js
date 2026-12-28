// The Songs tab as an art gallery: framed covers, ranked four ways.
{
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#songs>.meta,#songs>.song{display:none}
.salon{border-radius:22px;overflow:hidden;background:#24505a;color:#fff}.salon .head{padding:clamp(20px,4vw,38px) clamp(16px,4vw,38px) 0;display:flex;flex-wrap:wrap;gap:16px 28px;align-items:end;justify-content:space-between}
.salon h2{font-size:clamp(32px,4.6vw,46px)}.salon .head p{color:#cfe2e2;margin-top:6px;max-width:46ch}.ranks{display:flex;flex-wrap:wrap;gap:8px}.ranks button{border-color:#ffffff4d;min-height:44px;padding:7px 16px}.ranks button[aria-pressed=true]{background:var(--vest);color:var(--night);border-color:var(--vest)}
.room{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) minmax(0,1fr);gap:clamp(16px,4vw,52px);align-items:center;padding:clamp(34px,5vw,58px) clamp(16px,5vw,64px) 120px;background:linear-gradient(#0000 calc(100% - 78px),#f3e6d6 0 calc(100% - 66px),#a9683f 0,#7d4527)}
.room::after{content:"";position:absolute;left:50%;bottom:20px;width:min(300px,44%);height:44px;translate:-50%;background:linear-gradient(#5b2f1c 0 13px,#0000 0),linear-gradient(90deg,#43200f 0 9px,#0000 0 calc(100% - 9px),#43200f 0);background-origin:content-box;padding:0 6px;border-radius:5px 5px 0 0;box-shadow:0 -1px 0 #8a5133}
.room .work:nth-child(1){order:2}.room .work:nth-child(2){order:1}.room .work:nth-child(3){order:3}
.halls{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(44%,168px),1fr));gap:38px clamp(16px,3vw,34px);padding:clamp(30px,4vw,48px) clamp(16px,4vw,46px) 46px;background:#1d434c;align-items:start}
.work,.work:hover{position:relative;display:block;width:100%;padding:0;border:0;border-radius:0;background:none;text-align:center;font-weight:400;color:inherit}.work::before{content:"";position:absolute;left:-14%;right:-14%;top:-46px;bottom:18%;background:radial-gradient(closest-side,#ffe9b859,#ffe9b800);pointer-events:none}
.halls .work::before{opacity:.45}.frame{position:relative;display:block;padding:7.5%;background:#fbf6ee;border:clamp(7px,1vw,13px) solid #c99a4b;border-top-color:#e6bf74;border-left-color:#d9ad60;border-bottom-color:#a87a33;box-shadow:0 16px 26px #0007,inset 0 2px 6px #0004;transition:translate .25s,box-shadow .25s}
.work:nth-child(4n+2) .frame{border-color:#4a2a1b #3d2115 #2e180e #55331f}.work:nth-child(4n+3) .frame{border-color:#f7f1e8 #e9e0d3 #d5cabb #fffaf2;padding:0}.work:nth-child(4n) .frame{border-color:#1b1b1d #242427 #101012 #2c2c30}
.work:hover .frame,.work:focus-visible .frame{translate:0 -5px;box-shadow:0 24px 34px #0008,inset 0 2px 6px #0004}.work .art,#piece .art{width:100%;height:auto;aspect-ratio:1;border-radius:0}
.plaque{position:relative;display:inline-block;max-width:100%;margin-top:18px;padding:9px 14px 10px;background:#fbf6ee;color:#2c1f1a;box-shadow:0 2px 5px #0005;line-height:1.25;text-align:left}.plaque b{display:block;font:700 18px/1.15 Gabarito,sans-serif;overflow-wrap:anywhere}.plaque span{display:block;font-size:14px;color:#6b564c;overflow-wrap:anywhere}.plaque .why{color:#8f2f18;font-weight:600}
.room .work:first-child .plaque b{font-size:23px}.salon .more{display:block;margin:0 auto 34px}.salon .bottom{background:#1d434c}
#piece{width:min(800px,calc(100vw - 24px))}#piece .big{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:clamp(20px,4vw,38px);align-items:center;margin-bottom:22px}#piece h2{margin:0 0 4px}#piece dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;margin:18px 0 0}#piece dt{font-size:14px;color:var(--soft)}#piece dd{margin:0;font:700 23px/1.1 Gabarito,sans-serif}#piece h3{font-size:24px;margin:4px 0}#piece li{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-top:1px solid var(--line)}#piece ul{list-style:none;padding:0;margin:8px 0 22px}
@media(max-width:620px){.room{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;row-gap:44px}.room .work:nth-child(1){order:0;grid-column:1/-1;width:min(100%,250px);margin:auto}#piece .big{grid-template-columns:minmax(0,1fr)}#piece .frame{max-width:230px}}` }));
  const el = (t, o, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; }, box = document.getElementById('songs');
  const good = c => /^https:\/\/i\.scdn\.co\/image\/\w+$/.test(c || ''), key = t => String(t).trim().toLowerCase();
  const pic = (c, name) => { const blank = () => el('span', { className: 'art none', textContent: '♪' }); if (!good(c)) return blank(); const i = el('img', { className: 'art', alt: name ? 'Cover of ' + name : '', src: c }); i.onerror = () => i.replaceWith(blank()); return i; };
  const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times', runsOn = n => n + (n === 1 ? ' run' : ' runs');
  const day = s => { const [y, m, d] = String(s).split('-').map(Number), x = new Date(y, m - 1, d); return isNaN(x) ? '' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

  // One entry per song, from every saved run.
  const collect = () => {
    const M = new Map();
    for (const [k, d] of window.savedRuns()) {
      if (!k.startsWith('runs/')) continue;
      const D = d.det?.cum?.length === 81 && d.det.dur ? d.det : null, dist = t => { const x = Math.max(0, Math.min(80, t / D.dur * 80)), n = Math.min(79, Math.floor(x)); return D.cum[n] + (x - n) * (D.cum[n + 1] - D.cum[n]); };
      const P = (Array.isArray(d.plays) ? d.plays : []).filter(p => p?.t && p.e > p.s), had = new Set(P.map(p => key(p.t)));
      for (const p of [...P, ...(Array.isArray(d.tracks) ? d.tracks : []).filter(t => t && !had.has(key(t))).map(t => ({ t: String(t) }))]) {
        const i = p.t.lastIndexOf(' - '), o = M.get(key(p.t)) || { t: p.t, name: i > 0 ? p.t.slice(0, i) : p.t, by: i > 0 ? p.t.slice(i + 3) : '', n: 0, sec: 0, m: 0, paced: 0, runs: new Map(), last: '' };
        o.n++; const r = o.runs.get(k) || { date: String(d.date || ''), title: d.title || 'Run', sec: 0, m: 0 }; o.runs.set(k, r); if (r.date > o.last) o.last = r.date;
        if (good(p.c)) { o.c = p.c; o.u = p.u; }
        if (p.e > p.s) { o.sec += p.e - p.s; if (D) { const m = dist(p.e) - dist(p.s); o.m += m; o.paced += p.e - p.s; r.m += m; r.sec += p.e - p.s; } }
        M.set(key(p.t), o);
      }
    }
    for (const o of M.values()) o.pace = o.paced >= 60 && o.m > 100 ? o.paced / o.m * 1000 : Infinity;
    return [...M.values()];
  };
  const most = (a, b) => b.n - a.n || b.runs.size - a.runs.size || b.sec - a.sec || a.name.localeCompare(b.name);
  const RANK = {
    most: ['Most played', 'The songs you put on again and again. Ties go to the one you listened to longer.', most, o => `Played ${times(o.n)}` + (o.runs.size > 1 ? ` on ${runsOn(o.runs.size)}` : '')],
    fast: ['Fastest', 'The songs that make you run quickest, by your average pace while they play.', (a, b) => (a.pace === b.pace ? 0 : a.pace - b.pace) || most(a, b), o => isFinite(o.pace) ? mmss(o.pace) + ' /km' : 'No pace yet'],
    far: ['Longest distance', 'The songs that have carried you furthest, all runs added up.', (a, b) => b.m - a.m || most(a, b), o => o.m ? (o.m / 1000).toFixed(2) + ' km together' : 'No distance yet'],
    late: ['Latest', 'What you’ve been running to most recently.', (a, b) => b.last.localeCompare(a.last) || most(a, b), o => day(o.last)],
  };
  let by = 'most', shown = 40; try { const s = localStorage.getItem('songs-rank'); if (RANK[s]) by = s; } catch {}
  const piece = el('dialog', { id: 'piece' }); piece.setAttribute('aria-label', 'Song'); piece.onclick = e => { if (e.target === piece) piece.close(); }; document.body.append(piece);
  const open = (o, all) => {
    const place = k => '#' + ([...all].sort(RANK[k][2]).indexOf(o) + 1), F = [['Played', times(o.n)[0].toUpperCase() + times(o.n).slice(1)], ['Most played rank', place('most')]];
    if (isFinite(o.pace)) F.push(['Your pace to it', mmss(o.pace) + ' /km'], ['Fastest rank', place('fast')]);
    if (o.m) F.push(['Carried you', (o.m / 1000).toFixed(2) + ' km']); if (o.sec) F.push(['Time together', mmss(o.sec)]);
    const row = el('div', { className: 'row' }); if (/^\w+$/.test(o.u || '')) row.append(el('a', { className: 'btn go', href: 'https://open.spotify.com/track/' + o.u, target: '_blank', rel: 'noopener', textContent: 'Open in Spotify' })); row.append(el('button', { type: 'button', textContent: 'Back to the gallery', onclick: () => piece.close() }));
    piece.replaceChildren(el('div', { className: 'big' }, el('span', { className: 'frame' }, pic(o.c, o.t)), el('div', {}, el('h2', { textContent: o.name }), el('p', { className: 'meta', textContent: o.by }), el('dl', {}, ...F.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))))),
      el('h3', { textContent: 'Heard on ' + runsOn(o.runs.size) }), el('ul', {}, ...[...o.runs.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map(r => el('li', {}, el('span', { textContent: [r.title, day(r.date)].filter(Boolean).join(', ') }), el('strong', { textContent: r.m > 50 ? mmss(r.sec / r.m * 1000) + ' /km' : '' })))), row);
    piece.showModal(); piece.scrollTop = 0;
  };
  const draw = () => {
    if (box.querySelector(':scope>.salon') || !box.querySelector(':scope>.song')) return;
    const all = collect(), [, note, sort, why] = RANK[by], ranked = [...all].sort(sort), q = document.getElementById('q').value.trim().toLowerCase(), L = ranked.map((o, i) => [o, i + 1]).filter(([o]) => key(o.t).includes(q));
    const work = ([o, n]) => { const b = el('button', { type: 'button', className: 'work', onclick: () => open(o, all) }, el('span', { className: 'frame' }, pic(o.c, '')), el('span', { className: 'plaque' }, el('b', { textContent: `${n}. ${o.name}` }), el('span', { textContent: o.by }), el('span', { className: 'why', textContent: why(o) }))); b.setAttribute('aria-label', `Number ${n}, ${o.t}, ${why(o)}`); return b; };
    const top = q || L.length < 3 ? 0 : 3, rest = L.slice(top, top + shown), again = () => { box.querySelector(':scope>.salon')?.remove(); draw(); };
    const s = el('section', { className: 'salon' }, el('div', { className: 'head' }, el('div', {}, el('h2', { textContent: q ? 'Found in the gallery' : 'The song gallery' }), el('p', { textContent: note })), el('div', { className: 'ranks' }, ...Object.entries(RANK).map(([k, [name]]) => { const b = el('button', { type: 'button', id: 'rank-' + k, textContent: name, onclick: () => { by = k; shown = 40; try { localStorage.setItem('songs-rank', k); } catch {} again(); document.getElementById('rank-' + k).focus(); } }); b.setAttribute('aria-pressed', k === by); return b; }))));
    if (top) s.append(el('div', { className: 'room' }, ...L.slice(0, 3).map(work))); if (rest.length) s.append(el('div', { className: 'halls' }, ...rest.map(work)));
    if (!top) s.lastChild.style.marginTop = '26px';
    if (L.length > top + shown) s.append(el('div', { className: 'bottom' }, el('button', { type: 'button', className: 'more', textContent: 'Show more', onclick: () => { shown += 40; again(); } })));
    box.append(s);
  };
  new MutationObserver(draw).observe(box, { childList: true }); draw();
}
