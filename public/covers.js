// The run's playlist as prints pegged on a string, plus small covers on cards and in the Songs tab.
{
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
.art{width:52px;height:52px;border-radius:4px;display:block;object-fit:cover;background:var(--field)}
.none{display:grid;place-items:center;color:#fff;font:700 1.6em Gabarito,sans-serif;background:linear-gradient(150deg,#1b5160,#ff9e7d)}
.song.has{grid-template-columns:52px minmax(0,1.5fr) minmax(0,1fr) 8.5em}@media(max-width:560px){.song.has{grid-template-columns:52px minmax(0,1fr) 7.5em}}
.strip{display:flex;margin:10px 0 12px 2px}.strip .art{width:50px;height:50px;border:3px solid #fffaf4;border-bottom-width:9px;border-radius:2px;margin-right:-5px;box-shadow:0 3px 7px #0006;rotate:-4deg}.strip .art:nth-child(even){rotate:3deg;translate:0 4px}.lead .strip .art{width:70px;height:74px}
#view .hang{margin:26px calc(-1*clamp(18px,4vw,36px)) 0;padding:22px 0 14px;overflow:hidden;white-space:normal;background:linear-gradient(#1b5160,#8d6a70 55%,#e79a78)}
.hang h3,.hang>p{padding-inline:clamp(18px,4vw,36px)}.hang>p{color:#ffe9d9;font-size:15px}
.rope{position:relative}.rope svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.print,.print:hover{position:absolute;top:0;display:block;padding:7px 7px 0;border:0;border-radius:2px;background:#fffaf4;color:#38211d;text-align:center;font-weight:400;box-shadow:0 9px 18px #0005;transform-origin:50% -6px;rotate:var(--r);transition:rotate .35s,scale .35s;min-height:0}
.print:hover,.print:focus-visible{rotate:calc(var(--r)*-.6);scale:1.05;z-index:2}
.print::before{content:"";position:absolute;left:50%;top:-13px;width:11px;height:27px;margin-left:-5px;border-radius:3px;background:linear-gradient(90deg,#e2b076,#b97f45);box-shadow:0 2px 3px #0004;z-index:1}
.print .art{width:100%;height:auto;aspect-ratio:1;border-radius:2px}
.print b{display:block;font:700 21px/1.05 Caveat,"Segoe Print",cursive;padding:7px 0 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes sway{0%{rotate:calc(var(--r) + 7deg)}40%{rotate:calc(var(--r) - 4deg)}75%{rotate:calc(var(--r) + 2deg)}100%{rotate:var(--r)}}.hang.in-view .print{animation:sway 1.3s ease-out}
#view .two.solo{grid-template-columns:minmax(0,1fr)}
#song{width:min(780px,calc(100vw - 24px));background:#fffaf4;color:#38211d;border:0;border-radius:6px}#song button,#song .btn{border-color:#38211d40}#song button:hover{background:#38211d12}#song .go{background:#ffc877;border-color:#ffc877}
#song :focus-visible{outline-color:#b4452a}#song .big{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(18px,4vw,34px);align-items:center}#song .art{width:100%;height:auto;aspect-ratio:1}
#song h2{font:700 clamp(38px,6vw,54px)/1 Caveat,"Segoe Print",cursive;margin:0}#song .by{font-size:17px;color:#7b5a50}#song dl{margin:16px 0;display:grid;gap:12px}#song dt{font-size:14px;color:#7b5a50}#song dd{margin:0;font:700 25px/1.1 Gabarito,sans-serif}
@media(max-width:560px){#song .big{grid-template-columns:minmax(0,1fr)}#song .big>:first-child{max-width:210px}}` }));
  const $ = i => document.getElementById(i), el = (t, o, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; };
  const good = c => /^https:\/\/i\.scdn\.co\/image\/\w+$/.test(c || ''), plays = d => (Array.isArray(d?.plays) ? d.plays : []).filter(p => p?.t && p.e > p.s);
  const key = t => String(t).trim().toLowerCase(), runDocs = () => [...window.savedRuns()].filter(([k]) => k.startsWith('runs/')).map(([, d]) => d);
  // A cover, or a small painted tile where there is none or it won't load.
  const pic = (c, name) => { const blank = () => el('span', { className: 'art none', textContent: '♪' }); if (!good(c)) return blank(); const i = el('img', { className: 'art', alt: name ? 'Cover of ' + name : '', src: c }); i.onerror = () => i.replaceWith(blank()); return i; };
  const split = t => { const i = t.lastIndexOf(' - '); return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']; };
  const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // The wall
  let run = null, list = [], at = 0;
  for (const ev of ['click', 'keydown']) document.addEventListener(ev, e => { const c = e.target.closest?.('[data-id]'); if (c) run = c.dataset.id; }, true);
  const facts = i => {
    const p = list[i], d = window.savedRuns().get('runs/' + run), D = d?.det?.cum?.length === 81 && d.det.dur ? d.det : null, F = [];
    if (D && p.e > p.s) {
      const dist = t => { const x = Math.max(0, Math.min(80, t / D.dur * 80)), n = Math.min(79, Math.floor(x)); return D.cum[n] + (x - n) * (D.cum[n + 1] - D.cum[n]); };
      const a = dist(p.s), b = dist(p.e), pace = (p.e - p.s) / (b - a) * 1000, usual = D.dur / D.cum[80] * 1000, gap = Math.round(usual - pace);
      if (b - a > 50) F.push(['Your pace', mmss(pace) + ' /km'], ['Next to the whole run', Math.abs(gap) < 3 ? 'About the same' : `${Math.abs(gap)} s/km ${gap > 0 ? 'faster' : 'slower'}`], ['It carried you', `${((b - a) / 1000).toFixed(2)} km, from ${(a / 1000).toFixed(1)} to ${(b / 1000).toFixed(1)} km`]);
    } else if (p.pace) F.push(['Your pace', p.pace]);
    F.push(['It came on', p.from === '0:00' ? 'Right at the start' : p.from + ' into the run']);
    const n = runDocs().filter(r => plays(r).some(x => key(x.t) === key(p.t))).length; if (n > 1) F.push(['You’ve run to it', n + ' times']);
    return F;
  };
  const song = el('dialog', { id: 'song' }); song.setAttribute('aria-label', 'Song'); document.body.append(song);
  const open = i => {
    at = (i + list.length) % list.length; const p = list[at], [name, by] = split(p.t), go = (t, f, c = '') => el('button', { type: 'button', textContent: t, className: c, onclick: f });
    const row = el('div', { className: 'row' }); if (/^\w+$/.test(p.u || '')) row.append(el('a', { className: 'btn go', href: 'https://open.spotify.com/track/' + p.u, target: '_blank', rel: 'noopener', textContent: 'Open in Spotify' }));
    if (list.length > 1) row.append(go('Previous', () => open(at - 1)), go('Next', () => open(at + 1))); row.append(go('Back to the wall', () => song.close()));
    song.replaceChildren(el('div', { className: 'big' }, pic(p.c, p.t), el('div', {}, el('h2', { textContent: name }), el('p', { className: 'by', textContent: by }), el('dl', {}, ...facts(at).map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))))), row);
    if (!song.open) song.showModal(); song.scrollTop = 0;
  };
  song.onclick = e => { if (e.target === song) song.close(); };
  song.onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s && list.length > 1) { e.preventDefault(); open(at + s); } };
  const layout = wall => {
    const W = wall.clientWidth, size = W < 480 ? 128 : 158, per = Math.max(2, Math.floor((W - 24) / (size + 26))), H = size + 104;
    if (W < 100 || wall.dataset.w === W + '') return; wall.dataset.w = W; wall.querySelectorAll('.rope').forEach(r => r.remove());
    for (let r = 0; r < list.length; r += per) {
      const L = list.slice(r, r + per), sag = 34, y = t => 16 + 4 * sag * t * (1 - t) + (r / per % 2 ? 8 * (1 - t) : 8 * t), rope = el('div', { className: 'rope' }); rope.style.height = H + 'px';
      const pts = Array.from({ length: 41 }, (_, i) => `${(i / 40 * W).toFixed(1)},${y(i / 40).toFixed(1)}`).join(' '), gap = W / L.length;
      const bulbs = L.length > 1 ? L.slice(1).map((_, i) => { const x = gap * (i + 1); return `<circle cx="${x}" cy="${y(x / W) + 8}" r="13" fill="#ffd98f" opacity=".25"/><circle cx="${x}" cy="${y(x / W) + 8}" r="5" fill="#ffe7b3"/>`; }).join('') : '';
      rope.innerHTML = `<svg aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#fff3e2" stroke-width="2.5" opacity=".9"/>${bulbs}</svg>`;
      L.forEach((p, i) => { const x = gap * (i + .5), b = el('button', { type: 'button', className: 'print', title: p.t, onclick: () => open(r + i) }, pic(p.c, ''), el('b', { textContent: `${r + i + 1}. ${split(p.t)[0]}` })); b.setAttribute('aria-label', p.t + ', see details'); b.style.cssText = `width:${size}px;left:${x - size / 2}px;top:${y(x / W) + 5}px;--r:${[-3.2, 2.1, -1.4, 3.4, -2.3, 1.2][(r + i) % 6]}deg`; rope.append(b); });
      wall.append(rope);
    }
  };
  let wall = null; const ro = new ResizeObserver(() => { if (wall?.isConnected) layout(wall); });
  const hang = box => {
    const two = box.querySelector('.two'), rows = [...box.querySelectorAll('.play')]; if (!two || !rows.length) return;
    const P = plays(window.savedRuns().get('runs/' + run)), col = two.firstElementChild;
    list = rows.map((r, i) => { const t = r.querySelector('strong').textContent, m = P[i] && key(P[i].t) === key(t) ? P[i] : {}; return { t, c: m.c, u: m.u, s: m.s, e: m.e, from: r.querySelector('.r').firstChild.textContent.replace(' in', ''), pace: r.querySelector('.meta')?.textContent }; });
    const best = col.querySelector('p.meta')?.textContent.replace('You ran fastest during ', 'Fastest legs: ').replace(/\.$/, '');
    wall = el('section', { className: 'hang' }, el('h3', { textContent: col.querySelector('h3').textContent === 'Songs played' ? 'What you ran to' : col.querySelector('h3').textContent }), el('p', { textContent: (best?.startsWith('Fastest') ? best + '. ' : '') + 'Pick a cover to see how you ran to it.' }));
    two.before(wall); const link = col.querySelector('a.btn'); if (link) box.querySelector(':scope > .row')?.prepend(link); col.remove(); two.classList.add('solo');
    layout(wall); ro.disconnect(); ro.observe(wall); wall.classList.add('in-view');
  };

  // Small covers elsewhere
  const songs = box => { const L = [...box.querySelectorAll('.song:not(.has)')]; if (!L.length) return; const m = new Map(); for (const d of runDocs()) for (const p of plays(d)) if (good(p.c)) m.set(key(p.t), p); if (!m.size) return; for (const r of L) { r.classList.add('has'); r.prepend(pic(m.get(key(r.querySelector('strong').textContent))?.c, '')); } };
  const cards = box => { for (const c of box.querySelectorAll('.card')) { const mix = c.querySelector('.mix'), urls = [...new Set(plays(window.savedRuns().get('runs/' + c.dataset.id)).map(p => p.c).filter(good))].slice(0, 5); if (mix && urls.length && !mix.querySelector('.strip')) mix.prepend(el('span', { className: 'strip' }, ...urls.map(u => pic(u, '')))); } };
  for (const [id, f] of [['view', hang], ['songs', songs], ['grid', cards]]) { const b = $(id); new MutationObserver(() => f(b)).observe(b, { childList: true }); f(b); }
}
