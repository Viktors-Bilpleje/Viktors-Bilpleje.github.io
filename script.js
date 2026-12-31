// Ny side starter altid i toppen (men tilbage-knappen husker, hvor man var)
(function(){
  try{
    const nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
    if(location.hash || (nav&&nav.type==='back_forward')) return;
    const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
    top(); addEventListener('DOMContentLoaded',top); addEventListener('load',top);
    addEventListener('pageshow',e=>{ if(!e.persisted) top(); });
  }catch(e){}
})();
(function(){
  const PHONE='+4561302294';
  const smsHref=body=>'sms:'+PHONE+'?&body='+encodeURIComponent(body);
  // Små bevægelser, der viser at noget skete. Slås fra, hvis man har bedt om mindre bevægelse.
  const REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE='cubic-bezier(0.23,1,0.32,1)';
  // Prisen "hopper" kort, når den ændrer sig, så øjet opdager det
  function bump(el){ if(REDUCE||!el||!el.animate) return;
    el.animate([{transform:'none'},{transform:'translateY(-3px) scale(1.12)',offset:.35},{transform:'none'}],{duration:280,easing:EASE}); }
  // Nyt billede i stor visning glider ind fra den side, man bladrer mod
  function slideIn(el,dir){ if(REDUCE||!dir||!el||!el.animate) return;
    el.animate([{transform:'translateX('+(dir*32)+'px)',opacity:.35},{transform:'none',opacity:1}],{duration:220,easing:EASE}); }

  // Priser, rabat og SMS-links (kun på Priser og booking)
  if(document.querySelector('.sizes')&&window.VB){
  // Priserne kommer fra prisdata.js. Velkomstrabatten kan kun slås til, indtil den udløber.
  const W=VB.WELCOME.pct, disc=p=>Math.round(p*(100-W)/100);
  const firstBox=document.getElementById('first')||{checked:false}, KEY='vb-valg';
  const sizes=[...document.querySelectorAll('.sizes button')], kr=VB.kr;
  let size='car', touched=false;
  // Valgene huskes i denne fane, så de står rigtigt, hvis man går tilbage fra bookingen
  try{ const o=JSON.parse(sessionStorage.getItem(KEY)); if(o&&VB.PRICES[o.size]){ size=o.size; firstBox.checked=!!o.first; touched=true; } }catch(e){}
  // Et delt link eller et link fra en anden side kan have bil og pakke med: priser.html?pakke=voks&bil=big#premiumvask
  const inq=new URLSearchParams(location.search), inPkg=inq.get('pakke'), inBil=inq.get('bil');
  if(VB.PRICES[inBil]&&(!inPkg||VB.PRICES[inBil][inPkg])){ size=inBil; touched=true; }
  else if(inPkg&&VB.PRICES.car[inPkg]&&!VB.PRICES[size][inPkg]) size='car';
  if(!VB.welcomeActive()){ firstBox.checked=false; const pr=document.querySelector('.promo'); if(pr) pr.remove(); }

  function update(){
    const first=firstBox.checked, P=VB.PRICES[size];
    sizes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===size));
    document.querySelectorAll('.prog').forEach(card=>{
      const el=card.querySelector('[data-price]');
      const price=P[el.dataset.key];
      card.hidden=price===undefined;
      if(price===undefined) return;
      const wrap=el.parentElement;
      let old=wrap.querySelector('s'); if(!old){old=document.createElement('s');wrap.prepend(old)}
      let save=card.querySelector('.saves'); if(!save){save=document.createElement('p');save.className='saves';wrap.after(save)}
      save.hidden=!first; save.textContent='Du sparer '+kr(price-disc(price))+' på første vask';
      old.textContent=kr(price); old.hidden=!first;
      const nv=VB.num(first?disc(price):price);
      if(el.textContent!==nv){ el.textContent=nv; if(el.dataset.ready) bump(el); }
      el.dataset.ready='1';
      wrap.classList.toggle('is-first',first);
    });
    compare(); if(findDraw) findDraw();
    const durNote={car:'Meget beskidte biler tager lidt længere.',big:'Store og meget beskidte biler tager lidt længere.',van:'Meget beskidte varevogne tager lidt længere.'}[size];
    document.querySelectorAll('.dur').forEach(el=>{
      const d=JSON.parse(el.dataset.dur)[size];
      if(d) el.querySelector('.dur-t').textContent=d;
    });
    document.getElementById('dur-n').textContent=durNote;
    const hose=document.getElementById('hose-pill'); if(hose) hose.hidden=size==='van';
    document.getElementById('size-desc').innerHTML={
      car:'<strong>Personbil:</strong> 3- og 5-dørs biler og almindelige familiebiler, fx stationcars.',
      big:'<strong>Stor bil:</strong> 7-personers, store SUV’er, pickups og lignende.',
      van:'<strong>Varevogn:</strong> Kun indvendig vask af førerkabinen. '+VB.READY.ind
    }[size];
    // Biltype og første vask følger med til bookingen
    document.querySelectorAll('main a[href^="book.html"]').forEach(a=>{
      const u=new URL(a.getAttribute('href'),location.href);
      if(touched||u.searchParams.has('pakke')) u.searchParams.set('bil',size);
      if(touched&&VB.welcomeActive()) u.searchParams.set('foerste',first?'1':'0'); else u.searchParams.delete('foerste');
      a.href='book.html'+u.search;
    });
  }
  // ---------- sammenligning af Standard og Premium ----------
  const NAVN={fuld:'Standardvask',voks:'Premiumvask',udv:'Standard Udvendig',uvoks:'Premium Udvendig',ind:'Standard Indvendig'};
  const now=k=>{ const p=VB.PRICES[size][k]; return firstBox.checked?disc(p):p; };
  const priceHtml=k=>(firstBox.checked?'<s>'+kr(VB.PRICES[size][k])+'</s> ':'')+kr(now(k));
  const durOf=k=>JSON.parse(document.querySelector('[data-key="'+k+'"]').closest('.prog').querySelector('.dur').dataset.dur)[size];
  // "For 100 kr. ekstra får du også ...": forskellen regnes ud af de priser, kunden ser lige nu
  const extraTxt=ud=>'For '+kr(now(ud?'uvoks':'voks')-now(ud?'udv':'fuld'))+' ekstra får du også voksbehandling, dækshine'+(ud?' og glasforsegling.':', glasforsegling og læderpleje, hvis bilen har læder.');
  const cmpBox=document.getElementById('forskel'); let par='hel';
  function compare(){
    cmpBox.hidden=size==='van'; if(size==='van') return; // varevogne har kun én vask
    const ud=par==='ud', ks=ud?['udv','uvoks']:['fuld','voks'];
    cmpBox.querySelectorAll('[data-par]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.par===par));
    cmpBox.querySelectorAll('[data-hel]').forEach(r=>r.hidden=ud);
    document.getElementById('cmp-txt').textContent='Begge vaske gør bilen lige grundigt ren. '+extraTxt(ud);
    ks.forEach((k,i)=>{
      cmpBox.querySelector('[data-ch="'+i+'"]').textContent=NAVN[k];
      cmpBox.querySelector('[data-cd="'+i+'"]').textContent=durOf(k);
      cmpBox.querySelector('[data-cmp="'+i+'"]').innerHTML=priceHtml(k);
      const a=cmpBox.querySelector('[data-cb="'+i+'"]'); a.href='book.html?pakke='+k+'&bil='+size; a.querySelector('.sr').textContent=' '+NAVN[k];
    });
    document.getElementById('cmp-bil').textContent=({car:'personbil',big:'stor bil'}[size]||'')+(firstBox.checked?', første vask':'');
  }
  cmpBox.addEventListener('click',e=>{ const b=e.target.closest('[data-par]'); if(b){ par=b.dataset.par; update(); } });

  // ---------- Find den rigtige vask (frivillig) ----------
  let findDraw=null;
  const findBox=document.getElementById('find-box'), findBtn=document.getElementById('find-open');
  (function(){
    const BIL={car:'Personbil',big:'Stor bil',van:'Varevogn'};
    const INK={ud:['To lag skum som forvask','Fælge, dæk og ruder','Håndvask og håndtørring'], ind:['Støvsugning af gulv, sæder, måtter og bagagerum','Aftørring af instrumentbræt, døre og konsol','Dørkarme, pedaler og indvendige ruder'], plus:['Voks på lakken','Dækshine','Glasforsegling af ruderne']};
    const DEL={udv:['ud'],uvoks:['ud','plus'],ind:['ind'],fuld:['ud','ind'],voks:['ud','ind','plus']};
    let A={}; // bil, hvad (ind/ud/hel), voks (ja/nej/tvivl)
    const pkgOf=()=>A.bil==='van'||A.hvad==='ind'?'ind':(A.hvad==='ud'?(A.voks==='ja'?'uvoks':'udv'):(A.voks==='ja'?'voks':'fuld'));
    const href=k=>'book.html?pakke='+k+'&amp;bil='+A.bil;
    const q=(id,t,opts)=>'<h3 id="find-q" tabindex="-1">'+t+'</h3><div class="find-opts" role="group" aria-labelledby="find-q">'+opts.map(o=>'<button type="button" data-q="'+id+'" data-a="'+o[0]+'">'+o[1]+'</button>').join('')+'</div>';
    function why(k){
      const P=VB.PRICES[size];
      if(A.bil==='van') return 'Til varevogne tilbyder jeg indvendig vask af førerkabinen.';
      return {ind:'Du vil have kabinen gjort ren, så du behøver ikke betale for en udvendig vask.',
        udv:'Bilen bliver vasket grundigt udenpå, og du betaler ikke for voks, når du ikke har brug for det.',
        uvoks:'Bilen bliver vasket grundigt udenpå og får voks, så vand og snavs lettere preller af.',
        fuld:'Hele bilen bliver gjort ren, både inde og ude.'+(P.fuld<P.udv+P.ind?' Det er '+kr(P.udv+P.ind-P.fuld)+' billigere end at bestille de to vaske hver for sig.':''),
        voks:'Hele bilen bliver gjort ren, både inde og ude, og lakken får voks, så vand og snavs lettere preller af.'}[k];
    }
    function result(k){
      let inc=DEL[k].flatMap(d=>INK[d]); if(k==='voks') inc.push('Læderpleje, hvis bilen har læder');
      if(A.bil==='van') inc=['Støvsugning af førerkabinen, sæder og måtter','Aftørring af instrumentbræt, døre og konsol','Dørkarme, pedaler og indvendige ruder'];
      const inde=DEL[k].includes('ind'), P=VB.PRICES[size][k];
      const till=['<a href="#beskidt">Ekstra beskidt bil +'+kr(VB.FEES.dirty)+'</a>']; if(inde) till.push('<a href="#hund">Hundehår op til +'+kr(VB.FEES.dogMax)+'</a>'); till.push('<a href="#tillaeg">Kørsel over '+VB.DRIVE.freeKm+' km fra Blistrup</a>');
      return '<div class="find-res"><p class="find-s">Jeg anbefaler til din '+BIL[A.bil].toLowerCase()+'</p><h3 id="find-q" tabindex="-1">'+NAVN[k]+'</h3><p>'+why(k)+'</p>'+
        '<p class="find-p mono">'+priceHtml(k)+'</p>'+(firstBox.checked?'<p class="saves">Du sparer '+kr(P-disc(P))+' på første vask</p>':'')+'<p class="find-d">Tager '+durOf(k)+'</p>'+
        '<ul>'+inc.map(x=>'<li>'+x+'</li>').join('')+'</ul><p class="find-t find-klar"><b>Det skal du have klar:</b> '+VB.ready(k)+'</p><p class="find-t"><b>Mulige tillæg:</b> '+till.join(' ')+'</p>'+
        '<div class="find-b"><a class="btn btn-signal" id="find-go" href="'+href(k)+'">Vælg denne vask</a><a class="btn btn-ghost" href="#pakker">Se alle pakker</a></div></div>';
    }
    function doubt(){
      const ud=A.hvad==='ud', ks=ud?['udv','uvoks']:['fuld','voks'];
      return '<h3 id="find-q" tabindex="-1">Begge gør bilen lige grundigt ren</h3><p>'+extraTxt(ud)+' Voksen gør, at vand og snavs lettere preller af. Er det ikke vigtigt for dig, er '+NAVN[ks[0]]+' nok.</p>'+
        '<div class="find-two">'+ks.map(k=>'<div><b>'+NAVN[k]+'</b><span class="find-p mono">'+priceHtml(k)+'</span><span class="find-d">'+durOf(k)+'</span><a class="btn btn-ghost" href="'+href(k)+'">Vælg '+NAVN[k]+'</a></div>').join('')+'</div><p><a href="#forskel">Se hele sammenligningen</a></p>';
    }
    findDraw=(focus)=>{
      if(findBox.hidden) return;
      if(A.bil) A.bil=size; // skifter man biltype øverst på siden, følger anbefalingen med
      let h;
      if(!A.bil) h=q('bil','Hvilken bil har du?',Object.entries(BIL));
      else if(A.bil==='van') h=result('ind');
      else if(!A.hvad) h=q('hvad','Hvad trænger din bil til?',[['ind','Kun indvendig rengøring'],['ud','Kun udvendig vask'],['hel','Både indvendig og udvendig vask']]);
      else if(A.hvad!=='ind'&&!A.voks) h=q('voks','Vil du også have ekstra glans og beskyttelse?',[['ja','Ja, gerne voks og ekstra beskyttelse'],['nej','Nej, en grundig vask er nok'],['tvivl','Jeg er i tvivl']]);
      else h=A.voks==='tvivl'?doubt():result(pkgOf());
      findBox.innerHTML=(A.bil&&A.bil!=='van'&&!A.hvad?'<p class="find-s">'+BIL[A.bil]+' <button type="button" data-om="bil">Ret bil</button></p>':'')+h+(A.bil?'<button type="button" class="find-re" data-om="alt">Start forfra</button>':'');
      if(focus){ const t=document.getElementById('find-q'); t.focus({preventScroll:true}); const r=findBox.parentElement.getBoundingClientRect(); if(r.top<70||t.getBoundingClientRect().bottom>innerHeight-90) scrollTo({top:r.top+scrollY-84,behavior:REDUCE?'auto':'smooth'}); }
    };
    function open(){ findBox.hidden=false; findBtn.hidden=true; findBtn.setAttribute('aria-expanded','true'); A=touched?{bil:size}:{}; findDraw(true); }
    findBtn.addEventListener('click',open);
    findBox.addEventListener('click',e=>{
      const b=e.target.closest('button'); if(!b) return;
      if(b.dataset.om) A={};
      else { A[b.dataset.q]=b.dataset.a; if(b.dataset.q==='bil'){ size=b.dataset.a; changed(); } }
      findDraw(true); update();
    });
    const auto=()=>{ if(location.hash==='#find'&&findBox.hidden) open(); };
    addEventListener('hashchange',auto); setTimeout(auto,0);
  })();

  // ---------- Del denne vask ----------
  document.querySelectorAll('.prog').forEach(card=>{
    const b=document.createElement('button'), k=card.querySelector('[data-key]').dataset.key; b.type='button'; b.className='del'; b.textContent='Del denne vask'; b.setAttribute('aria-label','Del '+NAVN[k]);
    card.append(b);
    b.addEventListener('click',async()=>{
      // Linket indeholder kun pakke og biltype, aldrig noget om kunden
      const url=new URL('priser.html?pakke='+k+'&bil='+size+'#'+card.id,location.href).href;
      if(navigator.share){ try{ await navigator.share({title:NAVN[k]+' hos Viktors Bilpleje',url}); return; }catch(e){ if(e.name==='AbortError') return; } }
      const say=t=>{ b.textContent=t; clearTimeout(b._t); b._t=setTimeout(()=>{ b.textContent='Del denne vask'; },2500); };
      try{ await navigator.clipboard.writeText(url); say('Linket er kopieret'); }
      catch(e){ let i=card.querySelector('.del-url'); if(!i){ i=document.createElement('input'); i.className='del-url'; i.readOnly=true; i.setAttribute('aria-label','Link til '+NAVN[k]); b.after(i); } i.value=url; i.focus(); i.select(); }
    });
    if(k===inPkg) card.classList.add('is-shared');
  });

  const changed=()=>{ touched=true; try{ sessionStorage.setItem(KEY,JSON.stringify({size,first:firstBox.checked})); }catch(e){} update(); };
  sizes.forEach(b=>b.addEventListener('click',()=>{ size=b.dataset.size; changed(); }));
  if(firstBox.addEventListener) firstBox.addEventListener('change',changed);
  update();
  }

  // Årstallet i sidefoden følger selv med
  document.querySelectorAll('.foot-bottom span:first-child').forEach(e=>{ if(window.VB) e.textContent=e.textContent.replace(/20\d\d/,VB.today().slice(0,4)); });

  // Anmeldelser: tilføj godkendte anmeldelser her, de sødeste først (4 stjerner og under nederst).
  // Filen er offentlig, så skriv kun det forkortede navn her, aldrig hele navnet.
  // Eksempel: {stars:5, name:'Met…, Helsinge', date:'2026-11-01', text:'Bilen har aldrig været så ren.'}
  const REVIEWS=[
    {stars:5, name:'Pet…', date:'2026-12-31', text:'Meget fin og hurtig service, bilen blev flot ren'},
    {stars:5, name:'Sai… A. M.', date:'2026-12-29', text:'Jeg har efterhånden prøvet et par forskellige firmaer til at vaske mine biler.... men når man oplever god service, og en bil der faktisk er SUPER ren så fortjener det også opmærksomhed. For Viktorsbilpleje har virkelig sat en ny standard, kan kun anbefales!!!'},
    {stars:5, name:'Lei… S.', date:'2026-12-27', text:'Skinnende ren - både ude og inde. Ser helt ny ud. Virkelig godt, omhyggeligt og grundigt arbejde. Jeg er meget, meget tilfreds. Jeg er fan. Kan kun give Viktors bilpleje min allerbedste anbefaling.'},
    {stars:5, name:'And… H. M.', date:'2026-12-25', text:'Kæmpe anbefaling af Viktor – de var utroligt grundige, tog sig god tid, og både min og min kones bil har aldrig været så rene før. Det var alle pengene værd, og vi vil helt sikkert fortsætte med at bruge dem fremover!'},
    {stars:5, name:'Bir… S., Alsønderup', date:'2026-12-06', text:'Har lige fået ordnet bil. Vi er yderst tilfredse, vil gerne give 5 stjerner.'},
    {stars:5, name:'Git…, Hillerød', date:'2026-11-30', text:'Super tilfreds med Viktor og kollega. Rigtig god kundeservice, søde og tiltalende unge mennesker, som knokler. Bilen har ALDRIG været flottere indvendig. ...og bagagerummet, som ikke var tømt, (jeg troede, rengøringen kun gjaldt kabinen) blev tømt og rengjort. T A K. De får min varmeste anbefaling.'},
    {stars:5, name:'Cha…', date:'2026-12-01', text:'MEGET flot og grundig vask af min bil, både ude og indvendig - den har aldrig været så flot 🤩 vil helt sikkert anbefale Viktor til alle 🙏'},
    {stars:5, name:'Met…, Gilleleje', date:'2026-12-01', text:'Sikke en forkælelse at få sin virkelig snavsese bil gjort så fint i stand! Det er absolut ikke sidste gang. Det er som af få en ny bil.  Jeg kan virkelig anbefale det.'},
    {stars:5, name:'Hel…', date:'2026-11-14', text:'10 stjerner herfra🤩 helt igennem fantastisk rengøring af vores bil, den ser ud som ny både indvendig og udvendig. Vil helt klart benytte os af Viktor igen!!'},
    {stars:5, name:'Nan', date:'2026-11-09', text:'Altså ⭐️ Top professionel og super tillidsfuld anbefaling fra os. Vi overlod en snavset bil til Victors bilpleje og kom hjem til et velduftende og håndpoleret pragteksemplar. 1000 tak!'},
    {stars:5, name:'Maj…, Esbønderup', date:'2026-11-15', text:'Jeg vil stærkt anbefale Viktors bilpleje!! Jeg har både fåret vasket privatbil og firmabil hos Viktor, og han er bare super dygtigt. Han har vasket for mig 2 gange, og kommer helt sikkert til det igen🤩'},
    {stars:5, name:'Car…, Alsønderup', date:'2026-11-07', text:'Få din bil ordnet af Viktor! De var så gode og vi er mere end tilfredse med resultatet! Det var intet problem at få ordnet en ekstra bil i samme omgang. En kæmpe anbefaling herfra!'},
    {stars:5, name:'Ghi…, Helsinge', date:'2026-11-01', text:'Viktor fortjener helt sikkert en kæmpe anbefaling herfra. Aldrig har min bil været så fin og ren! Super service og god og nem kommunikation.'},
    {stars:5, name:'Lun…', date:'2026-11-15', text:'Fantastiske mennesker, min bil er så flot og lækker både inde og ude 🙂'},
    {stars:5, name:'Lai…', date:'2026-11-09', text:'Fik klargjort 2 biler og de blev virkelig flot, og super søde og venlige var de. Vil bestemt bruge dem igen'},
    {stars:5, name:'Gus…', date:'2026-11-01', text:'Det var en rigtig grundig klargøring af min bil, det kan 100% anbefales herfra.'},
    {stars:4, name:'Met…, Hornbæk', date:'2026-12-01', text:'Jeg var yderst tilfreds med vask af min bil både ud- og indvendigt.'}
  ];
  const starSvg=(n,size)=>Array.from({length:5},(_,i)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="currentColor" class="'+(i<n?'':'off')+'" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>').join('');
  // Ekstra sikkerhed: skulle et helt navn være skrevet ovenfor, vises det alligevel kun forkortet
  const maskName=n=>{const [who,...rest]=String(n).split(',');const m=who.trim().split(/\s+/).map((p,i)=>{const c=p.replace(/\*/g,''); return i?c[0]+'.':(p.length>3?c.slice(0,3)+'…':c);}).join(' ');return rest.length?m+','+rest.join(','):m};
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // De nyeste anmeldelser på forsiden
  (function(){
    const box=document.getElementById('home-reviews'); if(!box||!REVIEWS.length) return;
    const avg=REVIEWS.reduce((a,r)=>a+r.stars,0)/REVIEWS.length;
    const sc=document.getElementById('hr-score');
    if(sc){ sc.innerHTML='<span class="hr-avg mono">'+avg.toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1})+'</span><span class="stars-row" aria-hidden="true">'+starSvg(Math.round(avg),18)+'</span><span class="hr-n">'+REVIEWS.length+' anmeldelser</span>';
      sc.setAttribute('aria-label',avg.toFixed(1)+' ud af 5 stjerner fra '+REVIEWS.length+' anmeldelser'); sc.hidden=false; }
    // Om vinteren vises de anmeldelser først, der nævner kabinen, og om sommeren dem om ydersiden. Ellers er rækkefølgen den samme.
    const ORD={inde:[/indvendig|bagagerum|\binde\b/i],ude:[/skinnende|udvendig|\bude\b|håndpoleret/i],hel:[/både (ude|inde|ind|ud|indvendig|udvendig)/i]}[window.SEASON&&SEASON.current.reviews]||[];
    const hit=r=>ORD.some(x=>x.test(r.text)), first=REVIEWS.filter(r=>r.stars===5&&hit(r)), pickR=first.concat(REVIEWS.filter(r=>!first.includes(r))).slice(0,3);
    box.innerHTML=pickR.map(r=>'<article class="r-card"><span class="stars-row" role="img" aria-label="'+r.stars+' af 5 stjerner">'+starSvg(r.stars,18)+'</span><p>'+esc(r.text)+'</p><div class="r-meta"><b>'+esc(maskName(r.name))+'</b><span>'+(r.date?new Date(r.date+'T12:00').toLocaleDateString('da-DK',{day:'numeric',month:'long'}):'')+'</span></div></article>').join('');
  })();

  // Lokale sider: anmeldelser fra kunder i området (kun rigtige anmeldelser fra REVIEWS)
  (function(){
    const box=document.getElementById('town-reviews'); if(!box) return;
    const towns=box.dataset.town.split(',');
    const rs=REVIEWS.filter(r=>towns.some(t=>r.name.includes(t)));
    if(!rs.length){ const s=document.getElementById('lc-rev'); if(s) s.remove(); return; }
    box.innerHTML=rs.slice(0,3).map(r=>'<article class="r-card"><span class="stars-row" role="img" aria-label="'+r.stars+' af 5 stjerner">'+starSvg(r.stars,18)+'</span><p>'+esc(r.text)+'</p><div class="r-meta"><b>'+esc(maskName(r.name))+'</b><span>'+(r.date?new Date(r.date+'T12:00').toLocaleDateString('da-DK',{day:'numeric',month:'long'}):'')+'</span></div></article>').join('');
  })();

  // Samlet rating øverst på forsiden
  (function(){
    const el=document.getElementById('hero-rating');
    if(!el||!REVIEWS.length) return;
    const avg=REVIEWS.reduce((a,r)=>a+r.stars,0)/REVIEWS.length;
    const n=REVIEWS.length;
    el.innerHTML='<span class="stars-row" aria-hidden="true">'+starSvg(Math.round(avg),16)+'</span><b>'+avg.toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1})+'</b><span class="cnt">('+n+' anmeldelse'+(n>1?'r':'')+')</span>';
    el.setAttribute('aria-label',avg.toFixed(1)+' ud af 5 stjerner fra '+n+' anmeldelse'+(n>1?'r':'')+'. Læs anmeldelserne');
    el.hidden=false;
  })();

  (function(){
    const list=document.getElementById('r-list'), sum=document.getElementById('r-summary');
    if(!list) return;
    if(!REVIEWS.length){
      list.innerHTML='<div class="r-empty"><strong>Ingen anmeldelser endnu</strong><span>Har du fået vasket bilen hos Viktor? Bliv den første til at skrive en anmeldelse.</span><a class="btn btn-signal" href="#r-form">Skriv en anmeldelse</a></div>';
      return;
    }
    const avg=REVIEWS.reduce((a,r)=>a+r.stars,0)/REVIEWS.length;
    sum.hidden=false;
    sum.innerHTML='<span class="r-avg">'+avg.toLocaleString('da-DK',{minimumFractionDigits:1,maximumFractionDigits:1})+'</span><div><span class="stars-row" role="img" aria-label="'+avg.toFixed(1)+' af 5 stjerner">'+starSvg(Math.round(avg),22)+'</span><div class="r-count">'+REVIEWS.length+' anmeldelse'+(REVIEWS.length>1?'r':'')+'</div></div>';
    // Fordeling af stjerner i procent (som Trustpilot)
    const n=REVIEWS.length;
    sum.innerHTML='<div class="r-top">'+sum.innerHTML+'</div><ul class="r-bars" aria-label="Fordeling af stjerner">'+[5,4,3,2,1].map(k=>{const c=REVIEWS.filter(r=>r.stars===k).length, p=Math.round(c/n*100);return '<li><span class="rb-lab">'+k+' stjerne'+(k>1?'r':'')+'</span><span class="rb-bar" aria-hidden="true"><i style="width:'+p+'%"></i></span><span class="rb-pct mono">'+p+' %</span></li>'}).join('')+'</ul>';
    list.innerHTML=REVIEWS.map(r=>'<article class="r-card"><span class="stars-row" role="img" aria-label="'+r.stars+' af 5 stjerner">'+starSvg(r.stars,18)+'</span><p>'+esc(r.text)+'</p><div class="r-meta"><b>'+esc(maskName(r.name))+'</b><span>'+(r.date?new Date(r.date+'T12:00').toLocaleDateString('da-DK',{day:'numeric',month:'long',year:'numeric'}):'')+'</span></div></article>').join('');
  })();

  // Skriv anmeldelse → SMS
  (function(){
    if(!document.getElementById('r-form')) return;
    const words={1:'Dårlig',2:'Under middel',3:'Okay',4:'God',5:'Fantastisk'};
    const labels=[...document.querySelectorAll('#star-btns label')];
    const txt=document.getElementById('star-txt');
    let stars=5;
    const paint=n=>{labels.forEach((l,i)=>l.classList.toggle('on',i<n)); txt.textContent=n+' af 5 stjerner: '+words[n]};
    document.querySelectorAll('input[name="stars"]').forEach(inp=>inp.addEventListener('change',()=>{stars=+inp.value;paint(stars)}));
    labels.forEach((l,i)=>{l.addEventListener('mouseenter',()=>paint(i+1));});
    document.getElementById('star-btns').addEventListener('mouseleave',()=>paint(stars));
    document.getElementById('r-form').addEventListener('submit',e=>{
      e.preventDefault();
      const name=document.getElementById('r-name'), text=document.getElementById('r-text');
      const bad=[name,text].filter(x=>!x.value.trim());
      document.getElementById('r-err').hidden=!bad.length;
      if(bad.length){bad[0].focus();return}
      const body=['Anmeldelse til Viktors Bilpleje','','★'.repeat(stars)+'☆'.repeat(5-stars)+' ('+stars+'/5)','Navn: '+name.value.trim(),'',text.value.trim(),'','Jeg giver lov til, at anmeldelsen bliver vist på hjemmesiden.'].join('\n');
      location.href=smsHref(body);
    });
  })();


  // Stor billedvisning: telefonens tilbageknap lukker billedet i stedet for at forlade siden
  const lbHist=(function(){
    let shut=null, y=0;
    addEventListener('popstate',()=>{ if(!shut) return; const f=shut; shut=null; f(); if(Math.abs(scrollY-y)>2) scrollTo({top:y,behavior:'instant'}); });
    // Tab bliver inde i visningen, så længe den er åben
    addEventListener('keydown',e=>{ if(!shut||e.key!=='Tab') return;
      const f=[...document.querySelectorAll('#lb button,#lb a[href],#lb input,#lb video')].filter(x=>x.offsetParent), a=document.activeElement, z=f[f.length-1];
      if(e.shiftKey&&a===f[0]){ e.preventDefault(); z.focus(); } else if(!e.shiftKey&&a===z){ e.preventDefault(); f[0].focus(); } });
    return { open(f){ shut=f; y=scrollY; history.pushState({vbLb:1},''); }, close(){ if(shut) history.back(); } };
  })();

  // Før/efter-galleri
  (function(){
    if(!document.querySelector('.ba')) return;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; // ease-in-out til bevægelse på skærmen
    function initBA(box,auto){
      const input=box.querySelector('input');
      const tags=box.querySelectorAll('.ba-tag');
      let anim=null, touched=false;
      const set=v=>{box.style.setProperty('--pos',v+'%'); input.value=v;
        tags[0].style.opacity=v<12?0:1; tags[1].style.opacity=v>88?0:1;};
      const stop=()=>{touched=true; if(anim){cancelAnimationFrame(anim); anim=null;}};
      input.addEventListener('input',()=>{stop(); set(+input.value);});
      // Træk hvor som helst på billedet. Lodret stryg ruller siden (touch-action:pan-y), vandret flytter stregen.
      let sx=0, down=false;
      const end=()=>{down=false; box.classList.remove('dragging');};
      box.addEventListener('pointerdown',e=>{ if(e.button||e.target.closest('button')) return; stop(); down=true; sx=e.clientX; });
      box.addEventListener('pointermove',e=>{
        if(!down) return;
        const dx=e.clientX-sx;
        if(!box.classList.contains('dragging')){ if(Math.abs(dx)<4) return; box.classList.add('dragging'); try{box.setPointerCapture(e.pointerId);}catch(_){} }
        const r=box.getBoundingClientRect(); set(Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100)));
      });
      box.addEventListener('pointerup',end); box.addEventListener('pointercancel',end); box.addEventListener('dragstart',e=>e.preventDefault());
      // Ét roligt glid fra kant til kant og tilbage, første gang billedet kommer frem: hele før, hele efter og midten igen
      const keys=[[0,50],[1100,100],[1400,100],[3300,0],[3600,0],[4700,50]];
      function play(){
        if(reduce||touched) return;
        const t0=performance.now();
        const step=now=>{
          const t=now-t0; let i=0; while(i<keys.length-2&&t>keys[i+1][0]) i++;
          const [ta,va]=keys[i],[tb,vb]=keys[i+1];
          const p=Math.min(1,Math.max(0,(t-ta)/(tb-ta)));
          set(va+(vb-va)*ease(p));
          if(t<keys[keys.length-1][0]) anim=requestAnimationFrame(step); else {anim=null; set(50);}
        };
        anim=requestAnimationFrame(step);
      }
      set(50);
      if(!auto) return;
      // Rører man selv skyderen, stopper det.
      if('IntersectionObserver' in window){
        const io=new IntersectionObserver(es=>es.forEach(e=>{
          if(e.isIntersecting){ io.disconnect(); Promise.all([...box.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))).then(()=>setTimeout(play,250)); }
        }),{threshold:.6});
        io.observe(box);
      } else setTimeout(play,400);
    }
    document.querySelectorAll('.ba-list .ba').forEach(b=>initBA(b,true));

    // Stor visning
    const lb=document.getElementById('lb'), slot=document.getElementById('lb-slot');
    let last=null;
    const allCards=[...document.querySelectorAll('.ba-list .ba-card')];
    const shown=el=>!el.closest('[hidden]');
    let cards=allCards, mode='ba', phs=[], pi=-1;
    const nav=document.getElementById('lb-nav'), count=document.getElementById('lb-count');
    let idx=-1;
    const BIG='(max-width:700px) 100vw, 1200px'; // billedbredde i stor visning
    function showCard(i){
      const dir=idx<0?0:(i>idx?1:-1);
      idx=(i+cards.length)%cards.length;
      const card=cards[idx];
      const clone=card.querySelector('.ba').cloneNode(true);
      clone.classList.remove('dragging');
      clone.querySelectorAll('img').forEach(im=>{im.sizes=BIG; im.loading='eager';});
      slot.replaceChildren(clone); initBA(clone,true); slideIn(clone,dir);
      document.getElementById('lb-title').textContent=card.querySelector('.ba-cap b').textContent;
      document.getElementById('lb-sub').textContent=card.querySelector('.ba-cap span').textContent;
      setGo(card);
      if(nav){ nav.hidden=cards.length<2; count.textContent=(idx+1)+' / '+cards.length; }
      // hent naboerne i forvejen, så bladring føles øjeblikkelig
      [idx+1,idx-1].forEach(j=>{const c=cards[(j+cards.length)%cards.length]; c.querySelectorAll('.ba img').forEach(im=>{const p=new Image(); p.sizes=BIG; p.srcset=im.srcset; p.src=im.src;});});
    }
    // Knap til samme slags vask. Den faktiske pakke kendes ikke altid, så den fører til typen af vask.
    const go=document.createElement('a'); go.className='btn btn-signal lb-go'; go.textContent='Få samme behandling'; go.hidden=true;
    if(document.getElementById('galleri')) lb.querySelector('.lb-inner').append(go);
    function setGo(card){ const c=(card.dataset.cat||'').split(' '); go.hidden=false; go.href=c.includes('dyrehaar')?'hundehaar.html':'priser.html#'+(c.includes('indvendig')?'indvendig':'udvendig'); }
    function step(d){ if(lb.dataset.pics) return; if(mode==='ph') showPh(pi+d); else showCard(idx+d); }
    function openLB(card,btn){
      last=btn; mode='ba'; cards=allCards.filter(shown); idx=-1;
      showCard(cards.indexOf(card));
      lb.hidden=false; document.body.classList.add('lb-lock'); lbHist.open(closeLB);
      requestAnimationFrame(()=>lb.classList.add('open'));
      document.getElementById('lb-close').focus({preventScroll:true});
    }
    if(nav){
      document.getElementById('lb-prev').addEventListener('click',()=>step(-1));
      document.getElementById('lb-next').addEventListener('click',()=>step(1));
      // stryg til siden uden for billedet (f.eks. på pilene eller teksten) for at bladre
      let tx=null, ty=0;
      lb.addEventListener('touchstart',e=>{ if(e.target.closest('.ba')) {tx=null; return;} tx=e.touches[0].clientX; ty=e.touches[0].clientY; },{passive:true});
      lb.addEventListener('touchend',e=>{ if(tx===null||nav.hidden) return; const dx=e.changedTouches[0].clientX-tx, dy=e.changedTouches[0].clientY-ty; tx=null;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) step(dx<0?1:-1); },{passive:true});
    }
    function closeLB(){
      lb.classList.remove('open'); document.body.classList.remove('lb-lock');
      setTimeout(()=>{lb.hidden=true; slot.replaceChildren();},220);
      if(last) last.focus({preventScroll:true}); last=null;
    }
    document.querySelectorAll('.ba-card').forEach(card=>{
      const btn=card.querySelector('.ba-open');
      btn.addEventListener('click',e=>{e.stopPropagation(); openLB(card,btn);});
      // tryk (uden at trække) på billedet åbner også stor visning
      const box=card.querySelector('.ba'); let sx=0, sy=0, moved=false;
      box.addEventListener('pointerdown',e=>{sx=e.clientX; sy=e.clientY; moved=false;});
      box.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)>6||Math.abs(e.clientY-sy)>6) moved=true;});
      box.addEventListener('click',e=>{ if(!moved && e.target.tagName!=='BUTTON') openLB(card,btn); });
    });
    // Videoer hentes og spiller først, når de er på skærmen (sparer data på telefonen), og pauser igen bagefter
    // Stillbilledet til en video hentes først, når man nærmer sig den, så de øverste billeder kommer hurtigst frem
    const poster=v=>{ if(v.dataset.poster){ v.poster=v.dataset.poster; delete v.dataset.poster; } };
    const pv=[...document.querySelectorAll('video[data-poster]')];
    if('IntersectionObserver' in window){ const pio=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ poster(e.target); pio.unobserve(e.target); } }),{rootMargin:'1200px 0px'}); pv.forEach(v=>pio.observe(v)); } else pv.forEach(poster);
    const vids=[...document.querySelectorAll('.g-ph video[data-autoplay]')];
    if(!reduce && 'IntersectionObserver' in window){
      const vio=new IntersectionObserver(es=>es.forEach(e=>{
        const v=e.target;
        if(e.isIntersecting){ if(v.preload==='none') v.preload='auto'; v.play().catch(()=>{}); }
        else v.pause();
      }),{rootMargin:'200px 0px',threshold:.25});
      vids.forEach(v=>vio.observe(v));
    } else if(!reduce){ vids.forEach(v=>{v.preload='auto'; v.play().catch(()=>{});}); }
    const allPhs=[...document.querySelectorAll('.g-ph')];
    function showPh(k){
      const dir=pi<0?0:(k>pi?1:-1);
      pi=(k+phs.length)%phs.length; const fig=phs[pi];
      const src=fig.querySelector('.g-pair,img,video');
      const media=src.cloneNode(true);
      if(media.classList.contains('g-pair')) media.querySelectorAll('img').forEach(im=>{im.loading='eager'; im.src=im.src.replace('-800.webp','.webp');});
      else { media.className='lb-img'; media.removeAttribute('width'); media.removeAttribute('height');
        if(media.tagName==='IMG'){ media.loading='eager'; media.sizes='100vw'; }
        else { media.controls=true; media.muted=true; media.preload='auto'; } }
      slot.replaceChildren(media); slideIn(media,dir); if(media.tagName==='VIDEO') media.play().catch(()=>{});
      if(nav){ nav.hidden=phs.length<2; count.textContent=(pi+1)+' / '+phs.length; }
      document.getElementById('lb-title').textContent=fig.querySelector('figcaption b').textContent;
      document.getElementById('lb-sub').textContent=fig.querySelector('figcaption span').textContent;
    }
    allPhs.forEach(fig=>{
      const btn=fig.querySelector('button');
      btn.addEventListener('click',()=>{
        last=btn; mode='ph'; phs=allPhs.filter(shown); pi=-1; go.hidden=true;
        showPh(phs.indexOf(fig)); lbHist.open(closeLB);
        lb.hidden=false; document.body.classList.add('lb-lock');
        requestAnimationFrame(()=>lb.classList.add('open'));
        document.getElementById('lb-close').focus({preventScroll:true});
      });
    });
    document.getElementById('lb-close').addEventListener('click',lbHist.close);
    lb.addEventListener('click',e=>{ if(e.target===lb) lbHist.close(); });
    document.addEventListener('keydown',e=>{
      if(lb.hidden) return;
      if(e.key==='Escape') lbHist.close();
      // piletaster bladrer – undtagen når skyderen har fokus (så flytter de stregen)
      else if(nav && !nav.hidden && (e.key==='ArrowRight'||e.key==='ArrowLeft') && !(e.target.matches&&e.target.matches('input[type=range]'))){
        e.preventDefault(); step(e.key==='ArrowRight'?1:-1);
      }
    });
  })();

  // Fotokatalog: kategorifiltre
  (function(){
    const bar=document.querySelector('.g-filter'); if(!bar) return;
    const items=[...document.querySelectorAll('[data-cat]')], blocks=[...document.querySelectorAll('.g-block')];
    const empty=document.querySelector('.g-empty');
    const hdr=document.querySelector('header.top');
    const pin=()=>{ if(hdr) bar.style.top=(hdr.getBoundingClientRect().height+8)+'px'; };
    pin(); addEventListener('resize',pin);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    // "Flere resultater" viser først de stærkeste. Resten kommer frem med knappen eller med et filter.
    const list=document.getElementById('g-flere'), more=document.getElementById('g-all');
    let expanded=false;
    const limit=on=>{ const n=+list.dataset.first; [...list.children].forEach((el,i)=>el.classList.toggle('g-over',on&&i>=n)); more.hidden=!on; };
    if(more){ limit(true); more.addEventListener('click',()=>{ expanded=true; limit(false); const el=list.children[+list.dataset.first]; if(el) el.querySelector('.ba-open').focus({preventScroll:true}); }); }
    function apply(f,scroll){
      bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f));
      if(more) limit(f==='alle'&&!expanded);
      items.forEach(el=>{ const on=f==='alle'||(el.dataset.cat+' '+(el.dataset.tags||'')).split(' ').includes(f); el.hidden=!on;
        if(on&&!reduce){ el.classList.remove('g-fade'); void el.offsetWidth; el.classList.add('g-fade'); } });
      let any=false;
      blocks.forEach(b=>{ const vis=[...b.querySelectorAll('[data-cat]')].some(el=>!el.hidden); b.hidden=!vis; any=any||vis; });
      if(empty) empty.hidden=any;
      const vh=document.querySelector('.g-h3'); if(vh) vh.hidden=f!=='alle'&&![...vh.nextElementSibling.children].some(el=>!el.hidden);
      document.querySelectorAll('.g-ph video').forEach(v=>{ if(v.closest('[hidden]')) v.pause(); });
      if(scroll){ const a=document.querySelector('.ba-hint')||bar; const y=a.getBoundingClientRect().top+scrollY-(hdr?hdr.getBoundingClientRect().height:80)-16; if(scrollY>y+40) scrollTo({top:y,behavior:reduce?'auto':'smooth'}); }
      const u=new URL(location.href); if(f==='alle') u.searchParams.delete('vis'); else u.searchParams.set('vis',f); history.replaceState(null,'',u);
    }
    bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) apply(b.dataset.f,true); });
    const start=({'foer-efter':'alle'})[new URL(location.href).searchParams.get('vis')]||new URL(location.href).searchParams.get('vis'); // gamle links med ?vis=foer-efter virker stadig
    if(start && bar.querySelector(`[data-f="${start}"]`)) apply(start,false);
  })();

  // Forside: video fra en vask (spiller lydløst, når den er på skærmen)
  (function(){
    const fig=document.querySelector('.vid-feature'); if(!fig) return;
    const v=fig.querySelector('video'), btn=fig.querySelector('.vid-toggle');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let user=null;
    const ico=p=>btn.innerHTML=p?'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
    const sync=()=>{ ico(!v.paused); btn.setAttribute('aria-label',v.paused?'Afspil video':'Sæt video på pause'); };
    v.addEventListener('play',sync); v.addEventListener('pause',sync); sync();
    btn.addEventListener('click',()=>{ if(v.paused){ user=true; v.preload='auto'; v.play().catch(()=>{});} else { user=false; v.pause(); } });
    if(!reduce && 'IntersectionObserver' in window){
      new IntersectionObserver(es=>es.forEach(e=>{
        if(e.isIntersecting){ if(user!==false){ v.preload='auto'; v.play().catch(()=>{}); } } else v.pause();
      }),{threshold:.4}).observe(v);
    }
  })();

  // Eksempelbilleder på Priser-siden (ekstra beskidt bil): tryk for stor visning
  (function(){
    const figs=[...document.querySelectorAll('.dirty-pics figure')];
    const lb=document.getElementById('lb');
    if(!figs.length||!lb) return;
    const slot=document.getElementById('lb-slot'), nav=document.getElementById('lb-nav'), count=document.getElementById('lb-count');
    let i=0, last=null;
    function show(k,dir){
      i=(k+figs.length)%figs.length;
      const f=figs[i], img=f.querySelector('img').cloneNode(true);
      img.className='lb-img'; img.loading='eager'; img.sizes='100vw'; img.removeAttribute('width'); img.removeAttribute('height');
      slot.replaceChildren(img); slideIn(img,dir);
      document.getElementById('lb-title').textContent=f.querySelector('figcaption').textContent;
      document.getElementById('lb-sub').textContent='Eksempel på en ekstra beskidt bil';
      nav.hidden=figs.length<2; count.textContent=(i+1)+' / '+figs.length;
    }
    // før/efter-billederne bruger samme visning; kun den, der åbnede den, må bladre
    const step=d=>{ if(lb.dataset.pics) show(i+d,d); };
    function open(k,btn){
      last=btn; lb.dataset.pics='1'; show(k); lbHist.open(close);
      lb.hidden=false; document.body.classList.add('lb-lock');
      requestAnimationFrame(()=>lb.classList.add('open'));
      document.getElementById('lb-close').focus({preventScroll:true});
    }
    function close(){
      lb.classList.remove('open'); document.body.classList.remove('lb-lock');
      setTimeout(()=>{lb.hidden=true; slot.replaceChildren(); delete lb.dataset.pics;},220);
      if(last) last.focus({preventScroll:true}); last=null;
    }
    figs.forEach((f,k)=>{const b=f.querySelector('.dirty-open'); if(b) b.addEventListener('click',()=>open(k,b));});
    document.getElementById('lb-prev').addEventListener('click',()=>step(-1));
    document.getElementById('lb-next').addEventListener('click',()=>step(1));
    document.getElementById('lb-close').addEventListener('click',close);
    lb.addEventListener('click',e=>{ if(e.target===lb) close(); });
    document.addEventListener('keydown',e=>{
      if(lb.hidden) return;
      if(e.key==='Escape') close();
      else if(lb.dataset.pics&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); step(e.key==='ArrowRight'?1:-1); }
    });
    // stryg til siden for at bladre
    let tx=null, ty=0;
    lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX; ty=e.touches[0].clientY;},{passive:true});
    lb.addEventListener('touchend',e=>{ if(tx===null) return; const dx=e.changedTouches[0].clientX-tx, dy=e.changedTouches[0].clientY-ty; tx=null;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5) step(dx<0?1:-1); },{passive:true});
  })();

  // Fast knapbjælke på telefonen: gemmes væk, når bestillingen er på skærmen (den har sin egen bund med pris og knapper)
  (function(){
    const bar=document.getElementById('mbar'), card=document.getElementById('bestil');
    if(!bar||!card||!('IntersectionObserver' in window)) return;
    new IntersectionObserver(es=>es.forEach(e=>bar.classList.toggle('away',e.isIntersecting)),{threshold:0}).observe(card);
  })();

  // Kort over Viktors område: vektorkort (MapLibre + OpenFreeMap, mørk stil) med Viktors område – kun på land.
  // Zonen: 30 min. køretidszone udvidet, så hele Frederiksværk, Ølsted, Skævinge, Hillerød, Fredensborg, Tikøb, Hornbæk, Dronningmølle, Gilleleje og Tisvildeleje er med (byernes placering fra OpenStreetMap), klippet til land. Hentes først, når kortet kommer frem.
  (function(){
    const el=document.getElementById('area-map'); if(!el) return;
    const HOME=[56.0855,12.2135]; // Blistrup by (ikke en privat adresse)
    const ZONE=[[[[55.9723,11.9644],[55.9665,11.9653],[55.9636,11.9667],[55.9663,11.974],[55.9669,11.9766],[55.967,11.9792],[55.9653,11.9855],[55.9651,11.9889],[55.9677,11.9972],[55.967,11.9994],[55.9643,11.9965],[55.9643,11.9971],[55.9652,12.0028],[55.9666,12.0033],[55.9677,12.0057],[55.9686,12.0107],[55.9683,12.0111],[55.9671,12.0118],[55.9651,12.0062],[55.963,12.0047],[55.9606,12.0042],[55.9598,12.0095],[55.9634,12.0116],[55.9639,12.0132],[55.9618,12.0165],[55.9612,12.0144],[55.9592,12.011],[55.9576,12.0132],[55.9598,12.0175],[55.9593,12.0186],[55.9558,12.021],[55.9467,12.0226],[55.9438,12.0251],[55.9416,12.0281],[55.9363,12.0324],[55.9342,12.0336],[55.9337,12.0354],[55.9312,12.0386],[55.9287,12.0404],[55.9245,12.0432],[55.9234,12.0434],[55.92,12.046],[55.9169,12.0464],[55.9145,12.0481],[55.9078,12.0471],[55.9066,12.0463],[55.9039,12.0456],[55.9017,12.0457],[55.8959,12.0492],[55.8798,12.1442],[55.8791,12.1545],[55.8797,12.1654],[55.8913,12.2874],[55.9014,12.3274],[55.9042,12.3364],[55.9077,12.3441],[55.9613,12.4328],[56.0047,12.4963],[56.0098,12.5011],[56.0154,12.504],[56.0205,12.5049],[56.0876,12.512],[56.0888,12.5066],[56.0914,12.4982],[56.0918,12.4873],[56.0932,12.4822],[56.0937,12.4761],[56.093,12.4652],[56.0936,12.4602],[56.0944,12.4588],[56.0934,12.4573],[56.0934,12.4567],[56.0943,12.4569],[56.0946,12.458],[56.0948,12.4565],[56.093,12.4446],[56.0932,12.4349],[56.0943,12.4243],[56.0966,12.417],[56.0979,12.4152],[56.0995,12.4094],[56.1,12.3975],[56.1013,12.3853],[56.1026,12.3827],[56.1036,12.3789],[56.105,12.3759],[56.1058,12.3753],[56.1073,12.371],[56.1101,12.3679],[56.118,12.3543],[56.1198,12.3492],[56.1205,12.3347],[56.1235,12.319],[56.1244,12.3172],[56.1249,12.3138],[56.1256,12.3137],[56.1255,12.31],[56.1264,12.3084],[56.1271,12.3103],[56.1277,12.3102],[56.128,12.3086],[56.1295,12.3095],[56.1279,12.3018],[56.1278,12.2975],[56.129,12.2913],[56.1292,12.2869],[56.1281,12.2758],[56.1265,12.2667],[56.1239,12.257],[56.1225,12.2491],[56.1221,12.2419],[56.1166,12.2199],[56.114,12.2077],[56.1132,12.196],[56.1081,12.1792],[56.0993,12.1613],[56.0985,12.158],[56.0939,12.1492],[56.0796,12.1138],[56.0753,12.1051],[56.0619,12.072],[56.0588,12.0634],[56.0593,12.0622],[56.05,12.0464],[56.0479,12.0408],[56.0402,12.0283],[56.036,12.0202],[56.0241,11.9906],[56.0084,11.9779],[55.9778,11.9654],[55.9723,11.9644]]]];
    const BOUNDS=[[55.8791,11.9644],[56.1295,12.512]];
    // Vektorkort (MapLibre + OpenFreeMap, mørk stil): skarpt på alle skærme, gratis og uden nøgle
    let started=false;
    // Kan kortet ikke hentes, vises området som tekst i stedet for et tomt felt
    function mapFail(){ if(el.classList.contains('mp-fail')) return; el.className='mp-map mp-fail'; el.removeAttribute('role'); el.removeAttribute('aria-label');
      el.innerHTML='<p><b>Kortet kan ikke vises lige nu.</b> Jeg holder til i Blistrup og kører fra Frederiksværk i vest til Hornbæk i øst og ned til Hillerød og Fredensborg.</p><p><a href="https://www.google.com/maps/search/?api=1&query=Blistrup+3230" target="_blank" rel="noopener">Se Blistrup på Google Maps</a>, eller <a href="sms:+4561302294">spørg mig på SMS</a>, om jeg kører ud til dig.</p>'; }
    function start(){
      if(started) return; started=true;
      let n=0; const ready=()=>{ if(++n===2) init(); };
const fail=()=>mapFail();
      const css=document.createElement('link'); css.rel='stylesheet'; css.href='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'; css.onload=ready; css.onerror=ready; document.head.appendChild(css);
      const js=document.createElement('script'); js.src='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'; js.onload=ready; js.onerror=fail;
      document.head.appendChild(js);
    }
    function init(){
if(!window.maplibregl){ mapFail(); return; }
      el.innerHTML=''; el.classList.add('live','gl');
      const ring=ZONE[0][0].map(([la,lo])=>[lo,la]);
      const bounds=[[BOUNDS[0][1],BOUNDS[0][0]],[BOUNDS[1][1],BOUNDS[1][0]]];
      const touch=matchMedia('(pointer:coarse)').matches;
      const map=new maplibregl.Map({container:el, style:'https://tiles.openfreemap.org/styles/dark', bounds, fitBoundsOptions:{padding:14},
        scrollZoom:false, dragPan:!touch, dragRotate:false, pitchWithRotate:false, touchPitch:false, cooperativeGestures:false,
        attributionControl:{compact:true}, minZoom:8, maxZoom:15, fadeDuration:0});
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
      let ok=false; setTimeout(()=>{ if(!ok) mapFail(); },12000);
      map.on('load',()=>{ ok=true;
        const layers=map.getStyle().layers;
        // danske navne, lidt lysere tekst og vand med et strejf af blå, så kysten kan ses
        layers.forEach(l=>{ if(l.type==='symbol'&&l.layout&&l.layout['text-field']){ map.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:da'],['get','name']]); map.setPaintProperty(l.id,'text-color','#B9C6CC'); map.setPaintProperty(l.id,'text-halo-color','#0B0F12'); } });
        if(map.getLayer('water')) map.setPaintProperty('water','fill-color','#0E2430');
        // Kortets egne bynavne skjules (nogle små landsbyer står forkert), og vi sætter selv de vigtige byer på (placering fra OpenStreetMap, tjekket)
        const font=((layers.find(l=>l.id.startsWith('place_')&&l.layout&&l.layout['text-font'])||{}).layout||{})['text-font']||['Noto Sans Regular'];
        layers.filter(l=>/^place_(other|suburb|village|town|city)/.test(l.id)).forEach(l=>map.setLayoutProperty(l.id,'visibility','none'));
        const TOWNS=[['Gilleleje',56.1244,12.3124],['Helsinge',56.0211,12.1951],['Græsted',56.0632,12.2844],['Vejby',56.0655,12.1409],['Tisvildeleje',56.0594,12.078],['Frederiksværk',55.9719,12.0174],['Ølsted',55.9232,12.0697],['Skævinge',55.9088,12.1553],['Hillerød',55.9286,12.3064],['Fredensborg',55.9822,12.3951],['Tikøb',56.0208,12.4518],['Hornbæk',56.0879,12.4588],['Esrum',56.0503,12.3785],['Helsingør',56.0349,12.613,1],['Hundested',55.9669,11.8515,1],['Slangerup',55.8456,12.1744,1]];
        map.addSource('towns',{type:'geojson',data:{type:'FeatureCollection',features:TOWNS.map(t=>({type:'Feature',properties:{n:t[0],o:t[3]?1:0},geometry:{type:'Point',coordinates:[t[2],t[1]]}}))}});
        map.addLayer({id:'town-dot',type:'circle',source:'towns',paint:{'circle-radius':3,'circle-color':['case',['==',['get','o'],1],'#6B7C85','#E8F3F7'],'circle-stroke-width':1,'circle-stroke-color':'#0B0F12'}});
        map.addLayer({id:'town-lbl',type:'symbol',source:'towns',layout:{'text-field':['get','n'],'text-font':font,'text-size':12,'text-offset':[0,.9],'text-anchor':'top','text-allow-overlap':false,'text-padding':2},
          paint:{'text-color':['case',['==',['get','o'],1],'#7F9099','#E8F3F7'],'text-halo-color':'#0B0F12','text-halo-width':1.4}});
        const sym=(layers.find(l=>l.type==='symbol')||{}).id;
        map.addSource('zone',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}}});
        map.addLayer({id:'zone-fill',type:'fill',source:'zone',paint:{'fill-color':'#FFC531','fill-opacity':.2}},sym);
        map.addLayer({id:'zone-line',type:'line',source:'zone',paint:{'line-color':'#FFC531','line-width':2,'line-dasharray':[3,2.5]}},sym);
      });
      const pin=document.createElement('div'); pin.className='mp-pin'; pin.style.cssText='width:18px;height:18px';
      pin.innerHTML='<span class="mp-ring"></span><span class="mp-dot"></span><span class="mp-lbl">Blistrup</span>';
      new maplibregl.Marker({element:pin}).setLngLat([HOME[1],HOME[0]]).addTo(map);
      addEventListener('resize',()=>ok&&map.fitBounds(bounds,{padding:14,animate:false}));
    }
    if('IntersectionObserver' in window){
      const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); start(); } },{rootMargin:'300px'});
      io.observe(el);
    } else start();
  })();

  // Menu (burger)
  (function(){
    const btn=document.getElementById('burger'), drawer=document.getElementById('drawer'), scrim=document.getElementById('scrim'), close=document.getElementById('drawer-close');
    let open=false;
    function set(v){
      open=v;
      btn.setAttribute('aria-expanded',v); btn.setAttribute('aria-label',v?'Luk menu':'Åbn menu');
      document.body.classList.toggle('menu-open',v);
      if(v){ drawer.inert=false; scrim.hidden=false; requestAnimationFrame(()=>{drawer.classList.add('open'); scrim.classList.add('open')}); setTimeout(()=>drawer.querySelector('a').focus({preventScroll:true}),50); }
      else { drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.inert=true; setTimeout(()=>{ if(!open) scrim.hidden=true },300); btn.focus({preventScroll:true}); }
    }
    btn.addEventListener('click',()=>set(!open));
    close.addEventListener('click',()=>set(false));
    scrim.addEventListener('click',()=>set(false));
    drawer.querySelectorAll('.drawer-list a,.drawer-more a').forEach(a=>a.addEventListener('click',()=>set(false)));
    document.addEventListener('keydown',e=>{ if(open&&e.key==='Escape') set(false) });
  })();

  // Forsidens spørgsmål: de seks første vises, resten med knappen. Uden JavaScript vises alle.
  (function(){
    const list=document.getElementById('fq-list'), b=document.getElementById('fq-alle'); if(!list||!b) return;
    list.classList.add('fq-kort'); b.hidden=false;
    b.addEventListener('click',()=>{ list.classList.remove('fq-kort'); b.hidden=true; const s=list.querySelector('.fq:nth-child(7) summary'); if(s) s.focus({preventScroll:true}); });
  })();
  // Kopiér nummer
  const copy=document.getElementById('copy');
  if(copy) copy.addEventListener('click',()=>{
    const done=()=>{
      copy.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17 19 7"/></svg>Kopieret!';
      copy.classList.add('ok'); bump(copy);
      clearTimeout(copy._t); copy._t=setTimeout(()=>{copy.textContent='Kopiér nummer'; copy.classList.remove('ok');},1800);
    };
    const sel=()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('phone'));const s=getSelection();s.removeAllRanges();s.addRange(r)};
    try{navigator.clipboard.writeText('+4561302294').then(done,sel)}catch(e){sel()}
  });

})();

// Bevægelse fra videoerne: Lenis (blød scroll på computer) + GSAP (ord-for-ord overskrift, priser der hopper op, magnetiske knapper).
// Hentes efter siden er vist, så intet venter på det. Slås fra ved "reducer bevægelse".
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
  const load=src=>new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); });
  const h1=document.querySelector('.hero h1');
  // Del overskriften i ord med det samme, så den ikke blinker, før GSAP er hentet
  if(h1){
    const wrap=n=>{ [...n.childNodes].forEach(c=>{ if(c.nodeType===3){ const f=document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w=>{ if(!w) return; if(/^\s+$/.test(w)) f.appendChild(document.createTextNode(w)); else { const o=document.createElement('span'); o.className='gw'; const i=document.createElement('span'); i.className='gw-i'; i.textContent=w; o.appendChild(i); f.appendChild(o);} }); c.replaceWith(f);} else if(c.nodeType===1) wrap(c); }); };
    // (ældrevenlig) overskriften vises med det samme – ingen ord-for-ord animation
  }
  const go=async()=>{
    try{
      await load('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js');
      await load('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js');
    }catch(e){ if(h1) h1.classList.remove('gs-split'); return; }
    const g=window.gsap; g.registerPlugin(window.ScrollTrigger);
    // 1) Overskriften kommer op ord for ord
    if(false) g.fromTo(h1.querySelectorAll('.gw-i'),{yPercent:110,opacity:0},{yPercent:0,opacity:1,duration:.9,ease:'expo.out',stagger:.07,delay:.15,onComplete:()=>h1.classList.remove('gs-split')});
    // 2) Priser og procent hopper op, når de kommer frem (tallet står fast, ingen optælling)
    [].forEach(el=>{
      if(getComputedStyle(el).display==='inline') el.style.display='inline-block';
      g.from(el,{y:14,scale:.85,opacity:0,duration:.6,ease:'back.out(2.2)',scrollTrigger:{trigger:el,start:'top 90%',once:true}});
    });
    // 3) Magnetiske knapper på computer (React Bits "Magnet")
    if(fine) document.querySelectorAll('.btn-signal, .bk-next').forEach(b=>{
      const qx=g.quickTo(b,'x',{duration:.5,ease:'elastic.out(1,.4)'}), qy=g.quickTo(b,'y',{duration:.5,ease:'elastic.out(1,.4)'});
      b.addEventListener('pointermove',e=>{ const r=b.getBoundingClientRect(); qx((e.clientX-r.left-r.width/2)*.25); qy((e.clientY-r.top-r.height/2)*.35); });
      b.addEventListener('pointerleave',()=>{ qx(0); qy(0); });
    });
    // 4) Blød scroll med Lenis på computer
    if(fine){
      try{ await load('https://unpkg.com/lenis@1.1.13/dist/lenis.min.js'); }catch(e){ return; }
      const lenis=new window.Lenis({duration:1.1, smoothWheel:true, anchors:{offset:-80}});
      document.documentElement.classList.add('lenis');
      lenis.on('scroll',window.ScrollTrigger.update);
      g.ticker.add(t=>lenis.raf(t*1000)); g.ticker.lagSmoothing(0);
      window.__lenis=lenis;
    }
  };
  if(document.readyState==='complete') setTimeout(go,50); else addEventListener('load',()=>setTimeout(go,50));
})();
