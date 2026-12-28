{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const KINDS=['Easy','Long','Tempo','Intervals','Race','Trail','Treadmill'];
const SKY={Easy:['#ff9e7d','#ffd3a6'],Long:['#1d5a68','#ff9f7a'],Tempo:['#c23f3a','#ffab5e'],Intervals:['#17434f','#4fb3a5'],Race:['#d9782d','#ffdc82'],Trail:['#1e5a4c','#b6cf86'],Treadmill:['#33526e','#a7c4d8']};
const FIELDS=['title','date','type','km','time','place','feel','mix','link','tracks','note'];
$('type').innerHTML=KINDS.map(k=>`<option>${k}</option>`).join('');$('kind').insertAdjacentHTML('beforeend',$('type').innerHTML);
let runs=[],db,assets,canEdit=false,ready=false,shown=60,editing=null,route=null,start=null,end=null,det=null,goal=0,busy=false,viewing=null,undoFn=null,tTimer;
const num=v=>typeof v==='number'&&isFinite(v)?v:0;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const nice=s=>{const d=day(s);return isNaN(d)?'':d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})};
const clock=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
const pace=r=>num(r.km)&&num(r.sec)?r.sec/r.km:Infinity,pt=p=>isFinite(p)?clock(p)+' /km':'';
const kmf=n=>(Math.round(n*100)/100).toLocaleString('en-GB');
const list=r=>Array.isArray(r.tracks)?r.tracks.map(String):[];
const parseTime=t=>{t=t.trim();if(!t)return 0;if(!/^\d+(:\d{1,2}){0,2}$/.test(t))return NaN;const p=t.split(':').map(Number);return p.length===1?p[0]*60:p.reduce((a,b)=>a*60+b,0)};
const okId=s=>/^[\w-]{8,64}$/.test(s||'');

function cover(r){
 if(okId(r.photo))return `<img class="cover" loading="lazy" src="/_blob/${r.photo}" alt="">`;
 const n0=[...String(r.date)+(r.title||'')].reduce((a,x)=>(a*31+x.charCodeAt(0))%997,7),easy=[SKY.Easy,['#2c6b78','#f7c9a0'],['#a4505a','#ffb58a'],['#3d5f86','#f2a98c']],g=SKY[r.type]&&r.type!=='Easy'?SKY[r.type]:easy[n0%4],pale=g===SKY.Easy||r.type==='Race',c=pale?'#7a2417':'#fff',sx=40+n0%120,sy=58+n0%40,h=138+n0%14;let art='';
 const hills=`<circle cx="${sx}" cy="${sy}" r="34" fill="#fff" opacity=".28"/><path d="M-200 ${h}C-90 ${h-26} -30 ${h+12} 40 ${h-8}S150 ${h-30} 210 ${h-6}S330 ${h-24} 400 ${h}V220H-200Z" fill="${g[0]}" opacity=".5"/><path d="M-200 ${h+26}C-80 ${h+8} 20 ${h+38} 90 ${h+20}S190 ${h+6} 260 ${h+24}S350 ${h+10} 400 ${h+22}V220H-200Z" fill="#0b2027" opacity=".34"/>`;
 if(Array.isArray(r.route)&&r.route.length>3){
  const p=[];for(let i=0;i+1<r.route.length;i+=2)p.push(num(r.route[i])*1.3+35+','+(num(r.route[i+1])*1.3+35));
  const [ax,ay]=p[0].split(','),[bx,by]=p.at(-1).split(','),ln=`fill="none" stroke-linejoin="round" stroke-linecap="round" points="${p.join(' ')}"`;
  art=hills+`<polyline ${ln} transform="translate(0 4)" stroke="#0b2027" stroke-opacity=".3" stroke-width="6"/><polyline ${ln} stroke="${c}" stroke-width="5"/><circle cx="${ax}" cy="${ay}" r="5.5" fill="#0b2027" stroke="${c}" stroke-width="3"/><circle cx="${bx}" cy="${by}" r="5.5" fill="#ffc877" stroke="#0b2027" stroke-width="2"/>`;
 }else{ // a record with one groove per kilometre
  const n=Math.max(1,Math.min(42,Math.ceil(num(r.km)))),gap=Math.min(8,56/n),lab=g[1];
  art=hills+'<circle cx="100" cy="105" r="80" fill="#04101455"/><circle cx="100" cy="100" r="80" fill="#0b2027"/>';
  for(let i=0;i<n;i++){const part=i===n-1?(num(r.km)%1||1):1;art+=`<circle cx="100" cy="100" r="${(75-i*gap).toFixed(1)}" fill="none" stroke="${lab}" stroke-width="${Math.min(2.6,gap*.42).toFixed(1)}" pathLength="100" stroke-dasharray="${(part*100).toFixed(0)} 100" transform="rotate(-90 100 100)"/>`}
  art+=`<circle cx="100" cy="100" r="17" fill="${lab}"/><circle cx="100" cy="100" r="3" fill="#0b2027"/>`;
 }
 return `<svg class="cover" viewBox="0 0 200 200" style="background:linear-gradient(${g[0]},${g[1]})" aria-hidden="true"><g>${art}</g></svg>`;
}
const stad=k=>{const q=292-k*14;return `M${320-q} 322A${q} ${q} 0 0 1 ${320+q} 322`};

function draw(){
 const by=[...runs].sort((a,b)=>String(b.date).localeCompare(String(a.date))),last=by.slice(0,7),max=Math.max(1,...last.map(r=>num(r.km)));
 $('track').innerHTML='<circle cx="320" cy="322" r="200" fill="#ffd9a0" opacity=".25"/><circle cx="320" cy="322" r="192" fill="#ffd08a"/>'+Array.from({length:7},(_,k)=>`<path class="lane" d="${stad(k)}"/>`).join('')+last.map((r,k)=>num(r.km)?`<path class="run ${k?'':'new'}" data-id="${esc(r.id)}" tabindex="0" role="button" aria-label="${esc((r.title||'Run')+', '+kmf(r.km)+' km')}" d="${stad(k)}" pathLength="100" stroke-dasharray="${(num(r.km)/max*100).toFixed(1)} 100"/>`:'').join('');
 const tot=runs.reduce((a,r)=>a+num(r.km),0),sec=runs.reduce((a,r)=>a+num(r.sec),0);
 $('total').textContent=Math.round(tot*10)/10+' km';
 $('count').textContent=runs.length?`${runs.length} run${runs.length>1?'s':''}, ${Math.floor(sec/3600)} h ${Math.floor(sec%3600/60)} min`:'No runs yet';
 weeks();body();$('csv').hidden=!(downloads&&runs.length);
}
function weeks(){
 const m=new Date();m.setHours(0,0,0,0);m.setDate(m.getDate()-(m.getDay()+6)%7);
 const W=Array.from({length:12},(_,i)=>{const s=new Date(m);s.setDate(s.getDate()-7*(11-i));const e=new Date(s);e.setDate(e.getDate()+7);return{s,km:runs.reduce((a,r)=>{const d=day(r.date);return d>=s&&d<e?a+num(r.km):a},0)}});
 const x=Math.max(1,...W.map(w=>w.km));
 $('weeks').innerHTML=W.map(w=>`<div class="wk">${w.km?Math.round(w.km*10)/10:''}<i style="height:${Math.max(2,w.km/x*110)}px"></i><span>${w.s.getDate()} ${w.s.toLocaleDateString('en-GB',{month:'short'})}</span></div>`).join('');
 $('wkhead').textContent=runs.length?`${kmf(W[11].km)} km this week`:'Last 12 weeks';
}
function body(){
 const songs=location.hash==='#songs',prog=location.hash==='#progress';
 for(const [i,on] of [['n-runs',!songs&&!prog],['n-progress',prog],['n-songs',songs]])on?$(i).setAttribute('aria-current','page'):$(i).removeAttribute('aria-current');
 $('kind').hidden=$('sort').hidden=$('grid').hidden=songs||prog;$('q').hidden=prog;$('progress').hidden=!prog;$('songs').hidden=!songs;$('more').hidden=true;
 if(!ready)return;$('status').hidden=true;if(prog)return progress();
 const q=$('q').value.trim().toLowerCase();
 if(songs){
  const M=new Map();
  for(const r of runs)for(const t of new Set(list(r).map(t=>t.trim()).filter(Boolean))){const k=t.toLowerCase(),o=M.get(k)||{t,n:0,km:0,best:Infinity};o.n++;o.km+=num(r.km);o.best=Math.min(o.best,pace(r));M.set(k,o)}
  const all=[...M.values()].sort((a,b)=>b.n-a.n||a.best-b.best),L=all.filter(o=>o.t.toLowerCase().includes(q)).slice(0,200),x=all[0]?.n||1;
  $('songs').innerHTML=L.length?`<p class="meta">Ranked by how many runs each song was on. Pace is the fastest run it appeared in, start to finish.</p>`+L.map(o=>`<div class="song"><strong>${esc(o.t)}</strong><div class="bar" style="width:${o.n/x*100}%"></div><div class="r">${o.n} run${o.n>1?'s':''}<br>${pt(o.best)}</div></div>`).join(''):`<div class="empty"><h2>${q?'No songs match':'No songs yet'}</h2><p>${q?'Try another word.':'Add songs to a run and the ones you keep coming back to rise to the top here.'}</p></div>`;
  return;
 }
 const k=$('kind').value,s=$('sort').value;
 let L=runs.filter(r=>(!k||r.type===k)&&(!q||[r.title,r.place,r.note,r.mix,r.type,...list(r)].join('\n').toLowerCase().includes(q)));
 L.sort((a,b)=>(s==='km'?num(b.km)-num(a.km):s==='pace'?(pace(a)===pace(b)?0:pace(a)-pace(b)):0)||String(b.date).localeCompare(String(a.date)));
 $('more').hidden=L.length<=shown;
 const demo=!runs.length&&!q&&!k;if(demo)L=EX;$('grid').className=demo?'demo':'';
 $('grid').innerHTML=(demo?`<p style="grid-column:1/-1;max-width:70ch"><strong>These three are examples.</strong> Open one to see its stats and songs. They disappear when your first run arrives.</p>`:'')+(L.slice(0,shown).map((r,i)=>`<button class="card${i||q||k||s!=='date'?'':' lead'}" data-id="${esc(r.id)}">${cover(r)}<span style="display:block">${i||q||k||s!=='date'||demo?'':'<span class="meta">Latest run</span>'}<h3>${esc(r.title||'Run')}</h3><span class="meta">${esc([nice(r.date),r.type].filter(Boolean).join(', '))}</span><span class="stats num"><span>${kmf(num(r.km))} km</span>${num(r.sec)?`<span>${clock(r.sec)}</span><span>${pt(pace(r))}</span>`:''}</span>${r.mix||list(r).length?`<span class="mix"><strong>${esc(r.mix||'Songs')}</strong><br><span class="meta">${esc(list(r).slice(0,2).join(', '))}${list(r).length>2?` and ${list(r).length-2} more`:''}</span></span>`:''}</span></button>`).join('')
 ||`<div class="empty" style="grid-column:1/-1"><h2>${runs.length?'No runs match':'The track is empty'}</h2><p>${runs.length?'Clear the search or choose another type.':'Runs will show here once they are added.'}</p></div>`);
}
function progress(){
 const mon=d=>{d=new Date(d);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d},W=new Map();
 for(const r of runs){const d=day(r.date);if(!isNaN(d)){const k=iso(mon(d));W.set(k,(W.get(k)||0)+num(r.km))}}
 const back=n=>{const d=mon(new Date());d.setDate(d.getDate()-7*n);return iso(d)},now=W.get(back(0))||0,avg=[1,2,3,4].reduce((a,n)=>a+(W.get(back(n))||0),0)/4;
 $('p-goal').textContent=goal?(now>=goal?`Goal met: ${kmf(now)} of ${kmf(goal)} km`:`${kmf(now)} of ${kmf(goal)} km this week`):`${kmf(now)} km this week`;
 $('p-comp').textContent=avg?`Your previous four weeks averaged ${kmf(avg)} km.`:'Keep adding runs to compare with earlier weeks.';
 $('goalbar').hidden=!goal;$('goalbar').firstElementChild.style.width=goal?Math.min(100,now/goal*100)+'%':0;
 if(document.activeElement!==$('goal'))$('goal').value=goal||'';
 const P=runs.filter(r=>isFinite(pace(r))&&!isNaN(day(r.date))).sort((a,b)=>String(a.start||a.date).localeCompare(String(b.start||b.date))).slice(-60),svg=$('pace');
 const mean=a=>a.reduce((x,r)=>x+num(r.sec),0)/a.reduce((x,r)=>x+num(r.km),0);
 if(P.length<2){svg.style.display='none';$('p-pace').textContent='Pace shows after two timed runs'}else{
  svg.style.display='';
  if(P.length>=10){const d=Math.round(mean(P.slice(-10,-5))-mean(P.slice(-5)));$('p-pace').textContent=d?`Last five runs were ${Math.abs(d)} s/km ${d>0?'faster':'slower'}`:'Pace is holding steady'}else $('p-pace').textContent='Pace per kilometre';
  const w=svg.clientWidth||600,h=280,v=P.map(pace),lo=Math.min(...v),hi=Math.max(...v),pad=Math.max(10,(hi-lo)*.12),y=p=>14+(p-lo+pad)/(hi-lo+2*pad)*(h-50),x=i=>62+i/(P.length-1)*(w-80);
  svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  svg.innerHTML=[lo,(lo+hi)/2,hi].filter((p,i,a)=>!i||clock(p)!==clock(a[i-1])).map(p=>`<line x1="52" x2="${w}" y1="${y(p)}" y2="${y(p)}" stroke="var(--line)"/><text x="44" y="${y(p)+4}" text-anchor="end">${clock(p)}</text>`).join('')
  +(P.length>5?`<polyline fill="none" stroke="var(--brick)" stroke-width="3" points="${P.map((_,i)=>i<4?'':x(i)+','+y(mean(P.slice(i-4,i+1)))).join(' ')}"/>`:'')
  +P.map((r,i)=>`<circle cx="${x(i)}" cy="${y(v[i])}" r="5" fill="var(--ink)"><title>${esc(nice(r.date)+', '+kmf(num(r.km))+' km, '+pt(v[i]))}</title></circle>`).join('')
  +`<text x="62" y="${h-8}">${esc(nice(P[0].date).slice(5))}</text><text x="${w-4}" y="${h-8}" text-anchor="end">${esc(nice(P.at(-1).date).slice(5))}</text>`;
 }
 const top=(L,f)=>L.reduce((a,r)=>!a||f(r)>f(a)?r:a,null),far=top(runs,r=>num(r.km)),bw=[...W].reduce((a,b)=>!a||b[1]>a[1]?b:a,null);
 const fast=m=>top(runs.filter(r=>num(r.km)>=m&&isFinite(pace(r))),r=>-pace(r));
 let st=0;for(let n=W.has(back(0))?0:1;W.has(back(n));n++)st++;
 const B=[far&&['Longest run',kmf(num(far.km))+' km',nice(far.date)]];
 for(const m of [5,10,21.1]){const f=fast(m);if(f)B.push([`Best pace, ${m===21.1?'half marathon':m+' km'} or longer`,clock(pace(f)),nice(f.date)])}
 if(bw)B.push(['Biggest week',kmf(bw[1])+' km','Week of '+nice(bw[0])]);if(st)B.push(['Weeks in a row',String(st),'With at least one run']);
 $('best').innerHTML=B.filter(Boolean).map(b=>`<div>${esc(b[0])}<div class="num">${esc(b[1])}</div><span class="meta">${esc(b[2])}</span></div>`).join('')||'<p>Your longest run, best paces and biggest week will show here.</p>';
}
new ResizeObserver(()=>{if(ready&&location.hash==='#progress')progress()}).observe($('progress'));
$('goal').onchange=async()=>{const v=parseFloat($('goal').value.replace(',','.')),g=v>0&&v<1000?Math.round(v*10)/10:0;try{await db.doc('settings/goal').set({km:g});goal=g;progress();toast(g?'Goal saved':'Goal cleared')}catch(e){toast(why(e))}};

// Songs whose playing time overlaps a run. Reads Spotify's data export and ListenBrainz listens.
function plays(j){
 const L=Array.isArray(j)?j:j?.payload?.listens||[];
 return L.map(o=>{
  if(o?.track_metadata){const a=o.listened_at*1000,m=o.track_metadata;return{a,b:a+(m.additional_info?.duration_ms||180000),t:m.track_name,by:m.artist_name}}
  const ms=o?.ms_played??o?.msPlayed??0,b=Date.parse(o?.ts||(o?.endTime?o.endTime.replace(' ','T')+':00Z':''));
  return{a:b-ms,b,t:o?.master_metadata_track_name??o?.trackName,by:o?.master_metadata_album_artist_name??o?.artistName};
 }).filter(p=>p.t&&isFinite(p.a)&&isFinite(p.b));
}
$('hist').onclick=()=>{if(!runs.some(r=>r.start))return toast('Upload some GPX runs first. Songs are matched by each run’s start and end time.',null,null,6000);$('histf').click()};
$('histf').onchange=async()=>{
 const files=[...$('histf').files];$('histf').value='';if(!files.length||busy)return;busy=true;$('hist').disabled=true;$('hist').textContent='Matching…';
 let L=[],n=0,fail='';for(const f of files)try{for(const p of plays(JSON.parse(await f.text())))L.push(p)}catch{}
 L.sort((a,b)=>a.a-b.a);
 const T=runs.filter(r=>r.start&&!list(r).length);
 for(const r of T){const a=Date.parse(r.start),b=Date.parse(r.end)||a+num(r.sec)*1000,Q=L.filter(p=>Math.min(b,p.b)-Math.max(a,p.a)>=30000).slice(0,300).map(p=>({t:p.t+(p.by?' - '+p.by:''),s:Math.round(Math.max(0,p.a-a)/1000),e:Math.round((Math.min(b,p.b)-a)/1000)})),S=[...new Set(Q.map(p=>p.t))];
  if(S.length)try{await db.doc('runs/'+r.id).update({tracks:S,plays:Q});n++}catch(e){fail=why(e);break}}
 busy=false;$('hist').disabled=false;$('hist').textContent='Match Spotify songs';
 toast(!L.length?'No songs found in those files. Choose the StreamingHistory files from your Spotify data.':`Added songs to ${n} of ${T.length} run${T.length===1?'':'s'} without any. ${fail}`,null,null,8000);
};
// Example runs shown only while the gallery is empty; never saved.
const EX=[['Riverside long run','Long',12.4,372,[['Slow Sunrise','Paper Lanterns'],['Kerbside','Nadi North'],['Second Wind','The Overpass'],['Glasshouse','Mira Sol'],['Eleven Floors','Paper Lanterns'],['Low Tide Radio','Harbour Kids']]],['Lunch tempo','Tempo',6.1,318,[['Redline','The Overpass'],['Static Bloom','Mira Sol'],['Run the Amber','Nadi North']]],['Easy recovery','Easy',4.3,405,[['Soft Landing','Harbour Kids'],['Slow Sunrise','Paper Lanterns']]]].map(([title,type,km,p,S],n)=>{
 const splits=Array.from({length:Math.floor(km)},(_,i)=>Math.round(p+14*Math.sin(i*1.7+n)-i*1.5)),dur=Math.round(splits.reduce((a,b)=>a+b,0)+(km%1)*p),cum=[0];
 for(let i=1;i<=80;i++){let t=dur*i/80,d=0;for(const x of [...splits,p,p]){if(t<=x){d+=t/x*1000;break}t-=x;d+=1000}cum.push(Math.min(Math.round(d),km*1000))}
 const d=new Date();d.setDate(d.getDate()-2-n*2);let t=0;const plays=[];while(t<dur-40){const x=S[plays.length%S.length],l=190+(plays.length*37)%70;plays.push({t:x.join(' - '),s:t,e:Math.min(dur,t+l)});t+=l}
 const route=[];for(let i=0;i<=70;i++){const a=i/70*6.1,q=36+9*Math.sin(a*(2+n)+n);route.push(+(50+q*Math.cos(a)*1.2).toFixed(1),+(50+q*Math.sin(a)*.95).toFixed(1))}
 return{id:'example-'+n,ex:true,title,type,km,sec:dur,date:iso(d),mix:['Long run mix','Tempo mix','Easy mix'][n],tracks:[...new Set(plays.map(p=>p.t))],plays,route,det:{dur,cum,splits,gain:[64,22,9][n],hr:[148,166,134][n],hrMax:[165,181,146][n]}};
});
const find=id=>runs.find(r=>r.id===id)||(runs.length?null:EX.find(r=>r.id===id));
const distAt=(D,t)=>{const x=Math.max(0,Math.min(80,t/D.dur*80)),i=Math.min(79,Math.floor(x));return num(D.cum[i])+(x-i)*(num(D.cum[i+1])-num(D.cum[i]))};
function show(id){
 const r=find(id);if(!r)return;viewing=id;const D=r.det&&Array.isArray(r.det.cum)&&r.det.cum.length===81&&num(r.det.dur)?r.det:null;
 const SP=D&&Array.isArray(D.splits)?D.splits.filter(x=>num(x)>0):[],PL=Array.isArray(r.plays)?r.plays.filter(p=>p&&p.t&&num(p.e)>num(p.s)):[],best=Math.min(...SP),slow=Math.max(...SP);
 let link='';try{const u=new URL(r.link);if(u.protocol==='https:'){const h=u.hostname;link=`<a class="btn go" href="${esc(u.href)}" target="_blank" rel="noopener">Open ${/(^|\.)spotify\.com$/.test(h)?'in Spotify':/(^|\.)music\.apple\.com$/.test(h)?'in Apple Music':/(^|\.)(youtube\.com|youtu\.be)$/.test(h)?'in YouTube':'playlist'}</a>`}}catch{}
 const tile=(l,v)=>v?`<div><div class="num">${esc(v)}</div><span class="meta">${l}</span></div>`:'';
 const during=p=>{if(!D)return'';const d=distAt(D,p.e)-distAt(D,p.s);return d>50?pt((p.e-p.s)/d*1000):''};
 const fastest=D&&PL.length>1?PL.reduce((a,p)=>{const v=(distAt(D,p.e)-distAt(D,p.s))/(p.e-p.s);return p.e-p.s>=60&&(!a||v>a.v)?{p,v}:a},null):null;
 $('view').innerHTML=`<div class="top">${cover(r)}<div>${r.ex?'<p class="meta">Example run with made-up songs</p>':''}<h2 style="margin:0">${esc(r.title||'Run')}</h2><p class="meta">${esc([nice(r.date),r.type,r.place,r.feel&&'Felt '+r.feel.toLowerCase()].filter(Boolean).join(', '))}</p>
 <div class="tiles">${tile('Distance',kmf(num(r.km))+' km')}${tile('Time',num(r.sec)&&clock(r.sec))}${tile('Pace per km',isFinite(pace(r))&&clock(pace(r)))}${tile('Climb',D&&typeof D.gain==='number'&&D.gain+' m')}${tile('Average heart rate',D&&num(D.hr)&&String(D.hr))}${tile('Highest heart rate',D&&num(D.hrMax)&&String(D.hrMax))}</div></div></div>${r.note?`<section>${esc(r.note)}</section>`:''}
 ${D?`<div style="margin-top:22px"><h3>Pace through the run</h3><svg id="rp" role="img" aria-label="Pace through the run"></svg><p class="meta">Higher is faster.${PL.length?' Each number marks where that song started.':''}</p></div>`:''}
 <div class="two"><div><h3>${esc(r.mix||'Songs played')}</h3>${PL.length?(fastest?`<p class="meta">You ran fastest during ${esc(fastest.p.t)}.</p>`:'')+PL.map((p,i)=>`<div class="play"><span class="num">${i+1}</span><strong style="font-weight:600">${esc(p.t)}</strong><span class="r">${clock(num(p.s))} in<br><span class="meta">${during(p)}</span></span></div>`).join(''):list(r).length?`<ol>${list(r).map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:'<p class="meta">No songs yet. They appear once Spotify has played during a run, or add them under Edit.</p>'}${link?`<div style="margin-top:14px">${link}</div>`:''}</div>
 <div><h3>Kilometre splits</h3>${SP.length?SP.map((x,i)=>`<div class="split ${x===best?'f':''}"><span>${i+1} km</span><i style="width:${Math.max(8,best/x*100-(x-best)/(slow-best||1)*35)}%"></i><span>${clock(x)}</span></div>`).join('')+'<p class="meta">Longer bars are faster. The fastest kilometre stands out.</p>':'<p class="meta">Splits come from a GPX file with times. This run doesn’t have them.</p>'}</div></div>
 <div class="row" style="margin-top:22px">${canEdit&&!r.ex?'<button data-a="edit">Edit</button><button data-a="del">Delete</button>':''}<button data-a="close">Close</button></div>`;
 if(!$('view').open)$('view').showModal();$('view').scrollTop=0;if(D)runPace(D,PL);
}
function runPace(D,PL){
 const g=$('rp'),w=g.clientWidth||600,h=190,avg=D.dur/(D.cum[80]/1000||1),V=[];
 for(let i=0;i<80;i++){const a=Math.max(0,i-2),b=Math.min(80,i+3),d=D.cum[b]-D.cum[a];V.push(Math.min(avg*1.6,Math.max(avg*.6,d>0?(b-a)*D.dur/80/d*1000:1e9)))}
 const lo=Math.min(...V)-8,hi=Math.max(...V)+8,y=p=>30+(p-lo)/(hi-lo)*(h-60),x=t=>50+t/D.dur*(w-60),L=V.map((v,i)=>x((i+.5)*D.dur/80)+','+y(v)).join(' ');
 let lastX=-99;g.setAttribute('viewBox',`0 0 ${w} ${h}`);
 g.innerHTML=`<polygon points="${x(D.dur/160)},${h-26} ${L} ${x(D.dur*159/160)},${h-26}" fill="var(--brick)" opacity=".22"/><polyline points="${L}" fill="none" stroke="var(--brick)" stroke-width="3" stroke-linejoin="round"/><line x1="50" x2="${w-10}" y1="${y(avg)}" y2="${y(avg)}" stroke="var(--soft)" stroke-dasharray="4 5"/><text x="42" y="${y(avg)+4}" text-anchor="end">${clock(avg)}</text>`
 +PL.map((p,i)=>{const X=x(p.s),lab=X-lastX>20;if(lab)lastX=X;return `<line x1="${X}" x2="${X}" y1="20" y2="${h-26}" stroke="var(--line)"/>${lab?`<text x="${X+3}" y="15">${i+1}</text>`:''}`}).join('')
 +`<text x="50" y="${h-6}">0:00</text><text x="${w-10}" y="${h-6}" text-anchor="end">${clock(D.dur)}</text>`;
}
new ResizeObserver(()=>{const r=$('view').open&&find(viewing);if(r?.det&&$('rp'))runPace(r.det,Array.isArray(r.plays)?r.plays.filter(p=>p&&p.t&&num(p.e)>num(p.s)):[])}).observe($('view'));
function openForm(r){
 editing=r||null;route=r?.route||null;start=r?.start||null;end=r?.end||null;det=r?.det||null;$('f').reset();$('err').textContent='';
 $('edit-h').textContent=r?'Edit run':'Add a run';$('photo-l').hidden=!assets;$('drop-l').hidden=!(assets&&r?.photo);$('drop-l').style.display=$('drop-l').hidden?'none':'flex';
 const v=r?{...r,km:num(r.km)||'',time:num(r.sec)?clock(r.sec):'',tracks:list(r).join('\n')}:{date:iso(new Date()),type:'Easy'};
 for(const k of FIELDS)$(k).value=v[k]??'';
 $('edit').showModal();
}
async function shrink(file){
 let b;try{b=await createImageBitmap(file)}catch{throw{message:'This browser can’t read that photo. Try a JPEG or PNG.'}}
 const s=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,b.width*s);c.height=Math.max(1,b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(x=>x?ok(x):no({message:'That photo could not be prepared.'}),'image/jpeg',.85));
}
const why=e=>e?.code==='quota_exceeded'||e?.code==='quota_or_state'?'Storage is full. Remove some old photos or runs first.':e?.code==='invalid_argument'?'You don’t have permission to change this gallery.':e?.code?'That didn’t save. Check your connection and try again.':e?.message||'That didn’t save. Try again.';
$('f').onsubmit=async e=>{
 e.preventDefault();if(busy)return;const km=parseFloat($('km').value.replace(',','.')),sec=parseTime($('time').value),link=$('link').value.trim();
 const bad=(i,m)=>{$('err').textContent=m;$(i).focus()};
 if(!$('date').value)return bad('date','Pick the date of the run.');
 if(!(km>0&&km<1000))return bad('km','Enter the distance in km, such as 5.2.');
 if(isNaN(sec))return bad('time','Write the time as 28:30 or 1:05:00.');
 if(link&&!/^https:\/\/\S+\.\S+/i.test(link))return bad('link','The playlist link should start with https://');
 busy=true;$('save').disabled=true;$('save').textContent='Saving…';$('err').textContent='';
 let fresh=null;const old=editing?.photo||null;
 try{
  const d={km:Math.round(km*100)/100,sec,tracks:$('tracks').value.split('\n').map(t=>t.replace(/^\s*\d+[.)]\s+/,'').trim()).filter(Boolean).slice(0,300)};
  for(const k of ['title','date','type','place','feel','mix','note'])d[k]=$(k).value.trim();
  d.link=link;d.route=route;d.start=start;d.end=end;d.det=det;d.plays=(Array.isArray(editing?.plays)?editing.plays:[]).filter(p=>d.tracks.includes(p.t));d.photo=$('drop').checked?null:old;
  if(assets&&$('photo').files[0]){fresh=(await assets.upload(await shrink($('photo').files[0]),{type:'image/jpeg'})).id;d.photo=fresh}
  await (editing?db.doc('runs/'+editing.id):db.collection('runs').doc()).set(d);
  if(old&&old!==d.photo)assets?.delete(old).catch(()=>{});
  $('edit').close();$('f').reset();editing=null;toast('Run saved');
 }catch(x){if(fresh)assets.delete(fresh).catch(()=>{});$('err').textContent=why(x)}
 busy=false;$('save').disabled=false;$('save').textContent='Save run';
};
async function del(id){
 const r=runs.find(r=>r.id===id);if(!r)return;const {id:_,...d}=r;$('view').close();
 try{await db.doc('runs/'+id).delete()}catch(e){return toast(why(e))}
 toast('Run deleted',()=>db.doc('runs/'+id).set(d).catch(e=>toast(why(e))),()=>{if(d.photo)assets?.delete(d.photo).catch(()=>{})});
}
let expire=null;
function toast(m,undo,after,ms){clearTimeout(tTimer);expire?.();expire=after||null;undoFn=undo||null;$('tmsg').textContent=m;$('undo').hidden=!undo;$('toast').hidden=false;$('toast').style.padding=undo?'':'14px 18px';tTimer=setTimeout(()=>{$('toast').hidden=true;expire?.();expire=null},ms||(undo?9000:3000))}
$('undo').onclick=()=>{clearTimeout(tTimer);expire=null;$('toast').hidden=true;undoFn?.()};

// Splits, distance over time, climb and heart rate from the timed points.
function detail(T){
 if(T.length<3||!(T.at(-1).t>T[0].t))return null;
 const t0=T[0].t,d0=T[0].d,dur=(T.at(-1).t-t0)/1000,at=(k,v,o)=>{let i=1;while(i<T.length-1&&T[i][k]<v)i++;const a=T[i-1],b=T[i],f=b[k]===a[k]?0:Math.max(0,Math.min(1,(v-a[k])/(b[k]-a[k])));return a[o]+f*(b[o]-a[o])};
 const cum=Array.from({length:81},(_,i)=>Math.round(at('t',t0+dur*1000*i/80,'d')-d0)),tot=T.at(-1).d-d0,splits=[];let prev=t0;
 for(let k=1;k<=tot/1000&&k<=200;k++){const t=at('d',d0+k*1000,'t');splits.push(Math.round((t-prev)/1000));prev=t}
 let gain=0,ref=null;for(const p of T)if(isFinite(p.e)){if(ref===null||p.e<ref)ref=p.e;else if(p.e-ref>=3){gain+=p.e-ref;ref=p.e}}
 const H=T.map(p=>p.h).filter(h=>h>30&&h<250);
 return{dur:Math.round(dur),cum,splits,gain:ref===null?null:Math.round(gain),hr:H.length?Math.round(H.reduce((a,b)=>a+b)/H.length):null,hrMax:H.length?H.reduce((a,b)=>Math.max(a,b)):null};
}
function readGpx(text){
 const x=new DOMParser().parseFromString(text,'text/xml'),P=[...x.getElementsByTagNameNS('*','trkpt')].map(p=>({a:+p.getAttribute('lat'),o:+p.getAttribute('lon'),t:Date.parse(p.getElementsByTagNameNS('*','time')[0]?.textContent),e:parseFloat(p.getElementsByTagNameNS('*','ele')[0]?.textContent),h:parseFloat(p.getElementsByTagNameNS('*','hr')[0]?.textContent)})).filter(p=>isFinite(p.a)&&isFinite(p.o));
 if(P.length<2)return null;const R=Math.PI/180;let m=0;P[0].d=0;
 for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],h=Math.sin((b.a-a.a)*R/2)**2+Math.cos(a.a*R)*Math.cos(b.a*R)*Math.sin((b.o-a.o)*R/2)**2;m+=12742000*Math.asin(Math.sqrt(h));b.d=m}
 const step=Math.max(1,Math.ceil(P.length/220)),S=P.filter((_,i)=>i%step===0||i===P.length-1),c=Math.cos(P[0].a*R),X=S.map(p=>p.o*c),Y=S.map(p=>-p.a);
 const mn=a=>Math.min(...a),mx=a=>Math.max(...a),w=mx(X)-mn(X),h=mx(Y)-mn(Y),s=100/(Math.max(w,h)||1),ox=(100-w*s)/2,oy=(100-h*s)/2;
 const T=P.filter(p=>isFinite(p.t));
 return{det:detail(T),start:T[0]?new Date(T[0].t).toISOString():null,end:T[0]?new Date(T.at(-1).t).toISOString():null,km:m/1000,sec:T.length>1?(T.at(-1).t-T[0].t)/1000:0,date:T[0]?iso(new Date(T[0].t)):'',name:x.getElementsByTagNameNS('*','trk')[0]?.getElementsByTagNameNS('*','name')[0]?.textContent||'',route:S.flatMap((_,i)=>[+((X[i]-mn(X))*s+ox).toFixed(1),+((Y[i]-mn(Y))*s+oy).toFixed(1)])};
}
$('gpx').onchange=async()=>{const f=$('gpx').files[0];if(!f)return;const g=readGpx(await f.text());if(!g){$('err').textContent='No route found in that file. Export the run as GPX and try again.';return}
 $('err').textContent='';route=g.route;start=g.start;end=g.end;det=g.det;$('km').value=g.km.toFixed(2);if(g.sec)$('time').value=clock(g.sec);if(g.date)$('date').value=g.date;if(g.name&&!$('title').value)$('title').value=g.name.trim().slice(0,120)};

// Upload many runs at once; a run already in the gallery is skipped.
$('bulk').onclick=()=>{if(!ready)return toast('Your saved runs are still loading. Try again in a moment.');$('bulkf').click()};
$('bulkf').onchange=async()=>{
 const files=[...$('bulkf').files];$('bulkf').value='';if(!files.length||busy)return;
 busy=true;$('bulk').disabled=true;const have=runs.map(r=>({start:r.start,date:r.date,km:num(r.km)}));let added=0,dup=0,bad=[],fail='';
 for(const [i,f] of files.entries()){
  $('bulk').textContent=`Adding ${i+1} of ${files.length}…`;
  let g=null;try{g=readGpx(await f.text())}catch{}
  const km=g?Math.round(g.km*100)/100:0;if(!g||!g.date||!(km>0)){bad.push(f.name);continue}
  if(have.some(h=>h.start&&g.start?h.start===g.start:h.date===g.date&&Math.abs(h.km-km)<.1)){dup++;continue}
  try{await db.collection('runs').doc().set({title:g.name.trim().slice(0,120),date:g.date,start:g.start,end:g.end,det:g.det,plays:[],type:'Easy',km,sec:Math.round(g.sec),route:g.route,place:'',feel:'',mix:'',link:'',tracks:[],note:'',photo:null});have.push({start:g.start,date:g.date,km});added++}
  catch(e){fail=why(e);break}
 }
 busy=false;$('bulk').disabled=false;$('bulk').textContent='Upload GPX files';
 toast([`Added ${added} run${added===1?'':'s'}.`,dup&&`${dup} already here.`,bad.length&&`No dated route in ${bad.slice(0,3).join(', ')}${bad.length>3?` and ${bad.length-3} more`:''}.`,fail].filter(Boolean).join(' '),null,null,8000);
};
$('add').onclick=()=>openForm();$('cancel').onclick=()=>$('edit').close();$('edit').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
$('grid').onclick=e=>{const c=e.target.closest('.card');if(c)show(c.dataset.id)};
$('track').onclick=e=>{const c=e.target.closest('.run');if(c)show(c.dataset.id)};$('track').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.id){e.preventDefault();show(e.target.dataset.id)}};
$('view').onclick=e=>{const a=e.target.dataset?.a;if(a==='close'||e.target===$('view'))$('view').close();if(a==='edit'){const r=runs.find(r=>r.id===viewing);$('view').close();if(r)openForm(r)}if(a==='del')del(viewing)};
for(const i of ['q','kind','sort'])$(i).addEventListener('input',()=>{shown=60;body()});
$('more').onclick=()=>{shown+=60;body()};addEventListener('hashchange',body);
let downloads=null;
$('csv').onclick=async()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',H=['Date','Name','Type','Distance km','Time','Pace per km','Where','Felt','Playlist','Link','Songs','Notes'];
 const rows=[...runs].sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(r=>[r.date,r.title,r.type,r.km,num(r.sec)?clock(r.sec):'',isFinite(pace(r))?clock(pace(r)):'',r.place,r.feel,r.mix,r.link,list(r).join('; '),r.note].map(q).join(','));
 try{await downloads.save({filename:'runs.csv',data:'\ufeff'+[H.map(q).join(','),...rows].join('\r\n')})}catch{}};

// Keep an unsaved form through a page update.
const hot=window.claude?.hot;let draft=null;
hot?.snapshot?.(()=>({open:$('edit').open,id:editing?.id||null,route,start,end,det,vals:Object.fromEntries(FIELDS.map(k=>[k,$(k).value]))}));
const restore=()=>{if(!draft?.open||!canEdit||!ready)return;const d=draft;draft=null;const r=runs.find(r=>r.id===d.id);if(d.id&&!r)return;openForm(r);route=d.route;start=d.start||null;end=d.end||null;det=d.det||null;for(const k of FIELDS)$(k).value=d.vals[k]??''};
hot?.ready?.(d=>{draft=d;restore()});

draw();
(async()=>{
 const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
 const slow=setTimeout(()=>{$('status').textContent='Still trying to reach your saved runs. Check your connection.'},10000);
 use('downloads').then(d=>{downloads=d;$('csv').hidden=!(d&&runs.length)});
 use('assets').then(a=>{assets=a;if(a&&$('edit').open)$('photo-l').hidden=false});
 const user=use('user');
 db=await use('db');
 if(!db){clearTimeout(slow);$('status').textContent='The saved runs can’t be reached right now.';return}
 user.then(async u=>{let c=null;try{c=u?await u.canEdit():null}catch{}canEdit=c!==false;$('add').hidden=$('bulk').hidden=$('hist').hidden=$('goal-l').hidden=!canEdit;body();restore()});
 db.doc('settings/goal').onSnapshot(s=>{goal=num(s.data()?.km);if(ready&&location.hash==='#progress')progress()},()=>{});
 db.collection('runs').onSnapshot(s=>{
  runs=s.docs.map(d=>({...d.data(),id:d.id}));
  if(!s.metadata.fromCache||runs.length){ready=true}
  if(!s.metadata.fromCache)clearTimeout(slow);
  draw();restore();
 },()=>{clearTimeout(slow);$('status').hidden=false;$('status').textContent='The saved runs can’t be reached right now. Reload to try again.'});
})();
}
