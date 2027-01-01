// SÆSONSYSTEM: finder årstid, måned og korte perioder ud fra den danske dato og viser indholdet fra season-content.js.
// HTML'en har altid en almindelig tekst, der gælder hele året. Den bliver stående, hvis JavaScript er slået fra, eller noget går galt.
// Her ændres kun tekster, links, billeder og rækkefølge. Priser læses fra prisdata.js, og bookingens regler bliver aldrig rørt.
// Forhåndsvisning på egen computer: ?dato=2027-07-10, ?saeson=summer, ?vejr=frost (virker kun på localhost).
(function(){
  const C=window.VB_SEASON, VB=window.VB; if(!C||!VB) return;
  const KEYS=['winter','spring','summer','autumn'], WX=['frost','cold','mild','wet'];
  const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname), Q=new URLSearchParams(location.search);
  const DAY=864e5, utc=s=>Date.parse(s+'T00:00:00Z'), iso=t=>new Date(t).toISOString().slice(0,10);

  // Påskedag efter den gregorianske beregning (Meeus/Jones/Butcher)
  function easter(y){
    const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,
      i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;
    return y+'-'+String(Math.floor(n/31)).padStart(2,'0')+'-'+String(n%31+1).padStart(2,'0');
  }
  function inPeriod(p,date){
    if(p.dates) return p.dates.some(([a,b])=>date>=a&&date<=b);
    if(p.easter){ const e=utc(easter(+date.slice(0,4))); return date>=iso(e+p.easter[0]*DAY)&&date<=iso(e+p.easter[1]*DAY); }
    const md=date.slice(5); return p.from<=p.to?md>=p.from&&md<=p.to:md>=p.from||md<=p.to; // en periode må gerne gå hen over nytår
  }
  // Alt indhold for en dato: sæson, derefter måned, derefter korte perioder
  function resolve(date,mode){
    const month=+date.slice(5,7), auto=KEYS.find(k=>C.seasons[k].months.includes(month)), season=KEYS.includes(mode)?mode:auto;
    const out=Object.assign({season,month,date,period:null},C.seasons[season]);
    if(season!==auto) return out; // en låst sæson får ikke tekster fra en måned, den ikke hører til
    Object.assign(out,C.months[month]);
    // Er kalenderen lukket den dag, vises overskriften til en kort periode ikke, for tiderne kan ikke bookes
    const L=VB.lukket&&VB.lukket(), p=L&&date>=L.fra&&date<=L.slut?null:C.periods.find(p=>inPeriod(p,date)); if(p){ if(p.h1) out.h1=p.h1; if(p.lead) out.lead=p.lead; out.period=p.id; }
    return out;
  }
  const pick=(k,ok,def)=>LOCAL&&ok.includes(Q.get(k))?Q.get(k):def;
  const cur=resolve(VB.today(),pick('saeson',KEYS,C.seasonMode));

  // ---------- visning ----------
  const $=s=>document.querySelector(s), done={};
  const once=(k,el,f)=>{ if(el&&!done[k]){ done[k]=1; f(el); } };
  const price=k=>{ const [t,p]=k.split('.'); return VB.num(VB.PRICES[t][p]); };
  const fill=t=>t.replace(/\{(\w+)\.(\w+)\}/g,(m,t,p)=>price(t+'.'+p));
  const line=(el,[t,a,h])=>{ el.textContent=fill(t)+' '; const l=document.createElement('a'); l.textContent=a; l.href=h; el.append(l); };
  // Flytter elementer i en ny rækkefølge uden at røre dem, der ikke er nævnt
  const order=(box,els)=>els.slice().reverse().forEach(e=>e&&box.prepend(e));

  function paint(){
    once('hero',$('[data-s="hero"]'),el=>{
      el.querySelector('h1').textContent=cur.h1; el.querySelector('.lead').textContent=cur.lead;
      el.querySelector('.hero-price').replaceChildren(...cur.price.map(([t,k])=>{ const li=document.createElement('li'), b=document.createElement('b'), n=document.createElement('span');
        n.dataset.vb=k; n.textContent=price(k); b.append(n,' kr.'); li.append(t+' ',b); return li; }));
      // På telefonen vises kun én prislinje. Står den første pris allerede på knappen, vises den næste.
      el.querySelector('.hero-price').children[/\{/.test(cur.cta[0])?1:0].className='hp-kort';
      [cur.cta,cur.cta2].forEach(([t,h],i)=>{ const a=el.querySelectorAll('.cta a')[i]; a.textContent=fill(t); a.href=h; });
      [...el.querySelectorAll('.hero-ok li')].forEach((li,i)=>{ li.lastChild.textContent=cur.ok[i]; });
      line(el.querySelector('[data-s="note"]'),cur.note);
    });
    once('slider',$('[data-s="slider"] .ba-cap'),()=>{
      const box=$('[data-s="slider"]'), s=C.sliders[cur.slider], card=box.querySelector('.ba-card'); if(!s) return;
      box.querySelector('h2').textContent=s.h2; box.querySelector('.fe-link').href='galleri.html?vis='+s.vis;
      card.dataset.cat='foer-efter '+(s.vis==='udvendig'?'udvendig':'indvendig');
      card.querySelectorAll('img').forEach(im=>{ const n=s.path+(im.classList.contains('ba-before')?'-foer':'-efter');
        const set=s.w.map(w=>n+'-'+w+'.webp '+w+'w').concat(n+'.webp '+s.big+'w').join(', '); if(im.getAttribute('srcset')===set) return;
        im.width=s.big; im.height=s.big*3/4; im.srcset=set; im.src=n+'.webp'; im.alt=s.t+(im.classList.contains('ba-before')?' før vask':' efter vask'); });
      card.querySelector('input').setAttribute('aria-label','Før og efter: '+s.t);
      card.querySelector('.ba-cap b').textContent=s.t; card.querySelector('.ba-cap span').textContent=s.s;
    });
    once('packs',$('[data-s="packs"]'),box=>{
      const by=k=>box.querySelector('[data-pk="'+k+'"]'); order(box,cur.packs.map(by));
      const h=by(cur.packs[0]).querySelector('h3'), t=document.createElement('span'); t.className='s-tag'; t.textContent=cur.tag; h.after(t);
      const p=$('[data-s="packText"]'); if(p) line(p,cur.packText);
    });
    once('price',$('[data-s="priceText"]'),el=>line(el,cur.priceText));
    once('town',$('[data-s="town"]'),el=>line(el,cur.town[el.dataset.sted]||cur.town.by));
    once('faq',$('#faq .fq-list'),box=>order(box,cur.faq.map(k=>box.querySelector('[data-faq="'+k+'"]'))));
    once('fast',$('#fast-vask')&&$('#kontakt'),()=>{ if(cur.fast) $('#pakker').after($('#fast-vask')); });
    once('lead',$('.g-lead'),gallery); // kaldes lige efter hver liste, så billederne ikke bytter plads for øjnene af kunden
    once('more',$('#g-all')&&$('#g-flere'),gallery);
  }

  // Galleriet: billeder, der passer til årstiden, kommer først. Rækkefølgen inden for hver gruppe er stadig de bedste først,
  // og den samme bil vises aldrig to gange i træk.
  function gallery(box){
    const fits=e=>{ const t=(e.dataset.tags||'').split(' '); return cur.tags.some(x=>t.includes(x)); };
    const car=e=>e.querySelector('.ba-cap b').textContent.split(',')[0];
    const all=[...box.children], rest=all.filter(fits).concat(all.filter(e=>!fits(e))), out=[];
    const lead=$(".g-lead"); let last=box!==lead?car(lead.lastElementChild):'';
    while(rest.length){ const i=Math.max(0,rest.findIndex(e=>car(e)!==last)), e=rest.splice(i,1)[0]; last=car(e); out.push(e); }
    // Bliver der to ens i træk til sidst, sættes den ene ind tidligere, hvor der er plads
    for(let i=1;i<out.length;i++) if(car(out[i])===car(out[i-1])){ const e=out.splice(i,1)[0];
      for(let j=i-1;j>0;j--) if(car(out[j-1])!==car(e)&&car(out[j])!==car(e)){ out.splice(j,0,e); break; } if(!out.includes(e)) out.splice(i,0,e); }
    if(out.every((e,i)=>e===all[i])) return;
    if(box===lead&&out[0]!==all[0]){ // det store billede øverst hentes først, resten venter
      const a=out[0].querySelectorAll('.ba img'), b=all[0].querySelectorAll('.ba img'), s=[a[0].sizes,b[0].sizes];
      a.forEach(i=>{ i.sizes=s[1]; i.loading='eager'; i.setAttribute('fetchpriority','high'); }); b.forEach(i=>{ i.sizes=s[0]; i.loading='lazy'; i.removeAttribute('fetchpriority'); });
    }
    box.append(...out);
  }

  // ---------- vejr ----------
  // Prognose fra DMI (frie data, CC BY 4.0, må bruges erhvervsmæssigt, ingen nøgle). Hentes først, når siden er indlæst, og højst hver tredje time.
  // Svarer DMI ikke, bliver sæsonens egen linje stående.
  function classify(f){
    const h=f.map(x=>({t:x.properties['temperature-2m']-273.15,p:x.properties['total-precipitation'],k:+new Date(x.properties.step).toLocaleString('en-GB',{timeZone:'Europe/Copenhagen',hour:'2-digit',hour12:false})})).filter(x=>isFinite(x.t));
    if(h.length<12) return null;
    const day=h.filter(x=>x.k>=9&&x.k<=16).map(x=>x.t); if(!day.length) return null;
    const min=Math.min(...day), nat=Math.min(...h.map(x=>x.t)), rain=h[h.length-1].p-h[0].p; // nedbør er lagt sammen fra prognosens start, i mm
    if(rain>=10||(rain>=3&&min<=1)) return 'wet'; // omkring 10 mm på et døgn, eller nedbør der kan falde som sne
    if(min<=0) return 'frost';
    if(min<=3) return 'cold';
    return rain<1&&min>=6&&nat>=3&&![5,6,7,8,9].includes(cur.month)?'mild':null; // også plusgrader om natten. Om sommeren er mildt vejr ikke en nyhed
  }
  function showWeather(w,src){
    const el=$('[data-s="note"]'); if(!el||!C.weather[w]) return;
    line(el,C.weather[w]); el.dataset.weather=w;
    if(src){ const s=document.createElement('small'); s.innerHTML='Vejrdata: <a href="https://www.dmi.dk/friedata" target="_blank" rel="noopener">DMI</a>'; el.append(' ',s); }
  }
  function weather(){
    const L=VB.lukket&&VB.lukket(); if(L&&VB.today()>=L.fra){ const n=$('[data-s="note"]'); if(n) line(n,['Jeg tager imod bookinger fra '+new Date(L.igen+'T12:00:00Z').toLocaleDateString('da-DK',{day:'numeric',month:'long',timeZone:'UTC'})+'.','Se ledige tider','book.html']); return; }
    const mode=pick('vejr',WX.concat('off','auto'),C.weatherMode);
    if(!$('[data-s="note"]')||mode==='off') return; if(WX.includes(mode)){ showWeather(mode,true); return; }
    const KEY='vb-vejr'; try{ const o=JSON.parse(sessionStorage.getItem(KEY)); if(o&&Date.now()-o.at<108e5){ showWeather(o.w,true); return; } }catch(e){}
    const hour=t=>new Date(t).toISOString().slice(0,13)+':00:00Z', now=Date.now(), P=C.weatherPlace;
    const url='https://opendataapi.dmi.dk/v1/forecastedr/collections/harmonie_dini_sf/position?coords=POINT('+P.lon+'%20'+P.lat+')&crs=crs84&parameter-name=temperature-2m,total-precipitation&datetime='+hour(now)+'/'+hour(now+DAY)+'&f=GeoJSON';
    const stop=new AbortController(), t=setTimeout(()=>stop.abort(),5000);
    fetch(url,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{ const w=classify(j.features); try{ sessionStorage.setItem(KEY,JSON.stringify({at:now,w})); }catch(e){} showWeather(w,true); }).catch(()=>{}).finally(()=>clearTimeout(t));
  }
  addEventListener('load',()=>setTimeout(weather,200));

  window.SEASON={paint,resolve,easter,classify,current:cur};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',paint); else paint();
})();
