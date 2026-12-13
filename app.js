// The app's brain. It starts at the bottom of this file, in load().
function start(D,note){
const U=D.usd, N=D.dates.length, HOMES=['HKD','SGD','AUD','USD'];
const NAMES={HKD:'Hong Kong dollar',SGD:'Singapore dollar',AUD:'Australian dollar',USD:'US dollar',EUR:'Euro',GBP:'British pound',JPY:'Japanese yen',CNY:'Chinese yuan',KRW:'Korean won',TWD:'Taiwan dollar',THB:'Thai baht',MYR:'Malaysian ringgit',IDR:'Indonesian rupiah',PHP:'Philippine peso',VND:'Vietnamese dong',INR:'Indian rupee',NZD:'New Zealand dollar',CAD:'Canadian dollar',CHF:'Swiss franc',AED:'UAE dirham',SAR:'Saudi riyal',QAR:'Qatari riyal',TRY:'Turkish lira',ZAR:'South African rand',MXN:'Mexican peso',BRL:'Brazilian real',SEK:'Swedish krona',NOK:'Norwegian krone',DKK:'Danish krone',PLN:'Polish zloty',CZK:'Czech koruna',HUF:'Hungarian forint',ILS:'Israeli shekel',EGP:'Egyptian pound',LKR:'Sri Lankan rupee',NPR:'Nepalese rupee',KHR:'Cambodian riel',LAK:'Lao kip',MOP:'Macau pataca',BND:'Brunei dollar',FJD:'Fiji dollar',MVR:'Maldivian rufiyaa'};
const SPREADS=[['Wholesale',0],['Card / Wise',0.5],['Bank card',2.5],['Money changer',1],['Airport',8]];
const RANGES=[['1M',31],['3M',92],['1Y',366]];
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('fx.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('fx.'+k,JSON.stringify(v))}catch(e){}}};
let S={amt:store.get('amt','10000'),from:store.get('from','JPY'),spr:store.get('spr',2.5),fees:store.get('fees',{HKD:0,SGD:0,AUD:0,USD:0}),sel:store.get('sel','SGD'),rng:store.get('rng',92)};
const save=()=>{for(const k in S)store.set(k,S[k])};
const day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const T=D.dates.map(day), last=T[N-1];
// buying power: units of foreign X that 1 unit of home H buys, at index i
const bp=(X,H,i)=>U[X][i]/U[H][i];
const idxAgo=days=>{const t=last-days*864e5;let i=N-1;while(i>0&&T[i-1]>=t)i--;return T[i]<=t?i:Math.max(0,i-1)};
const fmt=(v,c)=>{const a=Math.abs(v),dp=a>=1000?0:a>=1?2:4;return new Intl.NumberFormat('en',{maximumFractionDigits:dp,minimumFractionDigits:a>=1000?0:Math.min(2,dp)}).format(v)};
const pct=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+'%';
$('asof').textContent='Rates as of '+last.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+(note?' · '+note:'');
$('from').innerHTML=Object.keys(NAMES).filter(c=>U[c]).map(c=>`<option value="${c}">${c} · ${NAMES[c]}</option>`).join('');
$('from').value=U[S.from]?S.from:'JPY';
$('amt').value=S.amt;
function stats(X,H){
  const i5=idxAgo(5),i1=idxAgo(365),now=bp(X,H,N-1);
  let lo=Infinity,hi=-Infinity,sum=0,n=0;
  for(let i=i1;i<N;i++){const v=bp(X,H,i);lo=Math.min(lo,v);hi=Math.max(hi,v);sum+=v;n++}
  const avg=sum/n,fee=+S.fees[H]||0;
  return {now,d5:(now/bp(X,H,i5)-1)*100,pos:hi>lo?(now-lo)/(hi-lo):.5,vsAvg:(now/avg-1)*100,score:(now/avg-1)*100-fee,fee};
}
function spark(X,H){
  const i0=idxAgo(30),pts=[];for(let i=i0;i<N;i++)pts.push(bp(X,H,i));
  const lo=Math.min(...pts),hi=Math.max(...pts),w=200,h=44;
  const p=pts.map((v,k)=>[(k/(pts.length-1))*w,h-4-(hi>lo?(v-lo)/(hi-lo):.5)*(h-8)]);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="30-day trend"><polyline points="${p.map(q=>q.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${p[p.length-1][0]}" cy="${p[p.length-1][1]}" r="3" fill="var(--acc)"/></svg>`;
}
function render(){
  const X=S.from, A=parseFloat(String(S.amt).replace(/[^0-9.]/g,''))||0, spr=+S.spr;
  const homes=HOMES.filter(h=>h!==X), st={};homes.forEach(h=>st[h]=stats(X,h));

  const ranked=[...homes].sort((a,b)=>st[b].score-st[a].score), best=ranked[0];
  if(!homes.includes(S.sel))S.sel=best;
  const mx=Math.max(1,...homes.map(h=>Math.abs(st[h].score)));
  $('hero').innerHTML=`<div><div style="font-size:14px">Best to pay with</div><div class="big">${best}</div><p>${X} is ${Math.abs(st[best].vsAvg).toFixed(1)}% ${st[best].vsAvg>=0?'cheaper':'dearer'} than its 1-year average in ${best}${st[best].fee?`, after your ${st[best].fee}% fee`:''}.</p></div>
  <div class="rank" aria-label="Value score versus 1-year average, after fees">${ranked.map(h=>{const s=st[h].score,w=Math.abs(s)/mx*50;return `<div><span>${h}</span><span class="tr"><b></b><i style="left:${s>=0?50:50-w}%;width:${w}%"></i></span><span>${pct(s)}</span></div>`}).join('')}<div style="opacity:.8"><span></span><span>value vs 1-yr average, after fees</span></div></div>`;
  $('rows').innerHTML=HOMES.map(h=>{
    if(h===X)return `<div class="row" style="cursor:default"><div class="cc">${h}</div><div class="same">Same as the currency you're paying in</div></div>`;
    const s=st[h],mid=A/s.now,cost=mid*(1+(spr+s.fee)/100);
    return `<button class="row" data-h="${h}" aria-pressed="${h===S.sel}"><div><div class="cc">${h}${h===best?'<em>best</em>':''}</div><div class="v">${fmt(cost)}</div><div class="mid">wholesale ${fmt(mid)} · 1 ${h} = ${fmt(s.now)} ${X}</div></div><div>${spark(X,h)}</div>
    <div class="stats"><span>5 days<b class="${s.d5>0.05?'up':s.d5<-0.05?'dn':''}">${s.d5>0.05?'▲':s.d5<-0.05?'▼':'■'} ${pct(s.d5)}</b></span><span>52-week<b>${Math.round(s.pos*100)}% of best</b><span class="rng"><i style="left:${s.pos*100}%"></i></span></span><span>vs 1-yr avg<b class="${s.vsAvg>0.05?'up':s.vsAvg<-0.05?'dn':''}">${pct(s.vsAvg)}</b></span></div></button>`;
  }).join('');
  $('spr').innerHTML=SPREADS.map(([n,v])=>`<button data-s="${v}" aria-pressed="${v==spr}">${n} ${v?'~'+v+'%':''}</button>`).join('');
  $('rngs').innerHTML=RANGES.map(([n,v])=>`<button data-r="${v}" aria-pressed="${v==S.rng}">${n}</button>`).join('');
  $('fees').innerHTML=HOMES.map(h=>`<label>${h}<input type="text" inputmode="decimal" data-f="${h}" value="${S.fees[h]||0}"></label>`).join('');
  $('ctitle').textContent=`What 1 ${S.sel} buys in ${X}`;
  save();draw();
}
function draw(){
  const svg=$('chart'),X=S.from,H=S.sel;if(H===X)return;
  const W=svg.clientWidth||600,Hh=220,pl=8,pr=58,pt=12,pb=24;
  const i0=idxAgo(S.rng),pts=[];for(let i=i0;i<N;i++)pts.push([T[i],bp(X,H,i)]);
  const vs=pts.map(p=>p[1]),lo=Math.min(...vs),hi=Math.max(...vs),pad=(hi-lo)*.08||lo*.01;
  const y0=lo-pad,y1=hi+pad,t0=+pts[0][0],t1=+pts[pts.length-1][0];
  const x=t=>pl+(t-t0)/(t1-t0||1)*(W-pl-pr),y=v=>pt+(1-(v-y0)/(y1-y0))*(Hh-pt-pb);
  const line=pts.map(p=>x(p[0]).toFixed(1)+','+y(p[1]).toFixed(1)).join(' ');
  const mon=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  svg.innerHTML=`<line x1="${pl}" x2="${W-pr}" y1="${y(hi)}" y2="${y(hi)}" stroke="var(--line)" stroke-dasharray="3 3"/><line x1="${pl}" x2="${W-pr}" y1="${y(lo)}" y2="${y(lo)}" stroke="var(--line)" stroke-dasharray="3 3"/>
  <text x="${W-pr+6}" y="${y(hi)+4}" font-size="13" fill="var(--mute)">${fmt(hi)}</text><text x="${W-pr+6}" y="${y(lo)+4}" font-size="13" fill="var(--mute)">${fmt(lo)}</text>
  <polygon points="${x(t0)},${Hh-pb} ${line} ${x(t1)},${Hh-pb}" fill="var(--acc)" opacity=".14"/><polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
  <text x="${pl}" y="${Hh-6}" font-size="13" fill="var(--mute)">${mon(pts[0][0])}</text><text x="${W-pr}" y="${Hh-6}" font-size="13" fill="var(--mute)" text-anchor="end">${mon(pts[pts.length-1][0])}</text>
  <g id="hov" style="display:none"><line id="hx" y1="${pt}" y2="${Hh-pb}" stroke="var(--mute)"/><circle id="hc" r="5" fill="var(--acc)" stroke="var(--bg)" stroke-width="2"/></g>`;
  const tip=$('tip'),now=pts[pts.length-1];
  const show=p=>{tip.textContent=`${p[0].toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}: 1 ${H} = ${fmt(p[1])} ${X}`};
  show(now);
  svg.onpointermove=e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W;let b=pts[0];for(const p of pts)if(Math.abs(x(p[0])-px)<Math.abs(x(b[0])-px))b=p;
    const g=svg.querySelector('#hov');g.style.display='';svg.querySelector('#hx').setAttribute('x1',x(b[0]));svg.querySelector('#hx').setAttribute('x2',x(b[0]));const c=svg.querySelector('#hc');c.setAttribute('cx',x(b[0]));c.setAttribute('cy',y(b[1]));show(b)};
  svg.onpointerleave=()=>{const g=svg.querySelector('#hov');if(g)g.style.display='none';show(now)};
}
$('amt').addEventListener('input',e=>{S.amt=e.target.value;render();e.target.focus()});
$('from').addEventListener('change',e=>{S.from=e.target.value;render()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.s!=null){S.spr=+b.dataset.s;render()}else if(b.dataset.r){S.rng=+b.dataset.r;render()}else if(b.dataset.h){S.sel=b.dataset.h;render()}});
$('fees').addEventListener('change',e=>{const h=e.target.dataset.f;if(h){S.fees[h]=Math.max(0,parseFloat(e.target.value)||0);render()}});
const ro=new ResizeObserver(draw);ro.observe($('chart'));
render();
}

// Step 1: get a year of history (data.json, refreshed daily by the GitHub robot).
// Step 2: try to add today's very latest rates straight from the rates service.
// If there's no internet, the service worker (sw.js) hands back the copies saved last time.
const LIVE=['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
            'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json'];
async function load(){
  let D;
  try{D=await (await fetch('data.json')).json()}
  catch(e){document.getElementById('asof').textContent='No rates saved yet. Open once with internet.';return}
  const note=navigator.onLine?'':'offline';
  for(const url of LIVE){
    try{
      const j=await (await fetch(url)).json(), last=D.dates[D.dates.length-1];
      if(j.date>last&&Object.keys(D.usd).every(c=>j.usd[c.toLowerCase()])){
        D.dates.push(j.date);for(const c in D.usd)D.usd[c].push(j.usd[c.toLowerCase()]);
      }
      break;
    }catch(e){}
  }
  start(D,note);
}
load();
