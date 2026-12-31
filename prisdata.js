// PRISER OG KAMPAGNER – ét sted for hele hjemmesiden.
// Ret priserne her, så følger forsiden, prissiden, bookingen, fast vask og SMS'erne med.
// (Tekst i HTML-filerne er kun en reserve, hvis JavaScript er slået fra. Tjek dem også, når priserne ændres.)
// Priserne for 2027 er godkendt af Viktor 26. december 2026 og har efter hans ønske været gældende siden 28. december 2026.
(function(){
  const VB={};
  // Grundpriser i kr. pr. bil. car = personbil, big = stor bil, van = varevogn (kun førerkabinen)
  // voks = Premiumvask, fuld = Standardvask, udv = Standard Udvendig, uvoks = Premium Udvendig, ind = Standard Indvendig
  VB.PRICES={
    car:{voks:700, fuld:600, udv:350, uvoks:400, ind:400},
    big:{voks:800, fuld:700, udv:450, uvoks:500, ind:500},
    van:{ind:350}
  };
  // Nye priser fra en bestemt dato, fx {from:'2028-01-01', car:{...}, big:{...}, van:{...}}.
  // Hele hjemmesiden skifter selv på datoen. Sæt til null, hvis der ingen er.
  VB.NEXT_PRICES=null;
  // Tillæg i kr.
  // platinPremium: det, en Premiumvask koster oveni, når den gratis vask på Platinkortet bruges
  VB.FEES={ nohose:50, dirty:150, dogMax:150, lateCancel:200, platinPremium:50 };

  // ---------- vand og strøm: én fælles regel for hele hjemmesiden ----------
  // Indvendig rengøring (også varevogne) kræver kun strøm. Udvendig og komplet vask kræver vandslange og strøm.
  VB.WATER=['udv','uvoks','fuld','voks'];
  VB.needsHose=pkg=>VB.WATER.includes(pkg);
  VB.READY={
    ind:'Du skal kun have adgang til strøm i nærheden af bilen. Jeg medbringer støvsuger, produkter og resten af udstyret.',
    ud:'Du skal have adgang til en vandslange og strøm. Jeg medbringer resten af udstyret.'
  };
  // Teksten til én eller flere vaske: er der bare én udvendig eller komplet vask imellem, skal der være vand
  VB.ready=pkgs=>VB.READY[[].concat(pkgs).some(VB.needsHose)?'ud':'ind'];

  // Kørsel fra Blistrup (regnes i køreafstand, én gang pr. besøg – ikke pr. bil):
  // op til 20 km gratis, derefter 50 kr. pr. påbegyndt 20 km (20–40 km: 50 kr., 40–60 km: 100 kr. osv.)
  VB.DRIVE={ freeKm:20, stepKm:20, stepFee:50 };
  VB.driveFee=function(km){
    km=Number(km); if(!isFinite(km)||km<=VB.DRIVE.freeKm) return 0;
    return Math.ceil((km-VB.DRIVE.freeKm)/VB.DRIVE.stepKm)*VB.DRIVE.stepFee;
  };

  // Velkomsttilbud: rabat på selve vasken første gang. Stoppet af Viktor 28. december 2026.
  // Teksterne om tilbuddet er fjernet fra siderne, så det kræver mere end en ny dato at starte det igen.
  VB.WELCOME={ pct:20, lastDay:'2026-12-26' };

  // Fast vaskeaftale: kun Premiumvask og Standardvask (i den rækkefølge), 15 % fra anden gennemførte vask
  VB.FAST={
    pkgs:['voks','fuld'],
    pct:15,
    minWashes:3,
    intervals:[
      {k:'1', name:'Hver måned', short:'hver måned'},
      {k:'2', name:'Hver anden måned', short:'hver anden måned'},
      {k:'3', name:'Hver tredje måned', short:'hver tredje måned'}
    ]
  };
  // Pris for én vask fra anden vask (kun selve vasken – ikke kørsel og tillæg)
  VB.fastPrice=price=>Math.round(price*(100-VB.FAST.pct)/100);
  // Minimum tre vaske: første til normalpris + to med rabat
  VB.fastMin=price=>price+(VB.FAST.minWashes-1)*VB.fastPrice(price);
  VB.fastDiff=price=>price-VB.fastPrice(price);
  VB.fastSave=price=>VB.FAST.minWashes*price-VB.fastMin(price);

  // ---------- datoer ----------
  // Dato i dansk tid som 'år-måned-dag' (siden kan testes med ?dato=2027-02-01 på en lokal server)
  VB.today=function(){
    const q=new URLSearchParams(location.search).get('dato');
    if(q&&/^\d{4}-\d{2}-\d{2}$/.test(q)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return q;
    const d=new Date();
    // sv-SE skriver datoen som år-måned-dag. Tidszonen gør, at siden følger den danske dato, også hvis telefonen står på en anden.
    try{ const s=d.toLocaleDateString('sv-SE',{timeZone:'Europe/Copenhagen'}); if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; }catch(e){}
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  };
  // ---------- lukket periode ----------
  // Ét sted for hele siden. Sæt til:true, og skriv første og sidste lukkede dag (år-måned-dag). Så kan dagene ikke vælges i kalenderen,
  // og forsiden viser i perioden, hvornår der igen er ledige tider. Med til:false eller en ugyldig dato sker der intet.
  VB.LUKKET={til:true, fra:'2027-03-14', slut:'2027-04-16'};
  VB.lukket=function(){ // giver {fra,slut,igen}, når perioden er slået til og ikke er forbi
    const L=VB.LUKKET, ok=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
    if(!L||L.til!==true||!ok(L.fra)||!ok(L.slut)||L.fra>L.slut||VB.today()>L.slut) return null;
    return {fra:L.fra, slut:L.slut, igen:new Date(Date.parse(L.slut+'T12:00:00Z')+864e5).toISOString().slice(0,10)};
  };
  const changed={}; // gammel pris → ny pris, til beskrivelserne i sidernes hoved
  if(VB.NEXT_PRICES&&VB.today()>=VB.NEXT_PRICES.from){
    for(const t of ['car','big']) for(const k in VB.PRICES[t]) changed[VB.PRICES[t][k]]=VB.NEXT_PRICES[t][k];
    VB.PRICES={car:VB.NEXT_PRICES.car, big:VB.NEXT_PRICES.big, van:VB.NEXT_PRICES.van};
  }
  VB.welcomeActive=()=>VB.today()<=VB.WELCOME.lastDay;

  // ---------- kampagnelinks ----------
  // Fx ?utm_source=facebook&utm_medium=group&utm_campaign=vinter2027. Kun kendte kilder bruges, og intet gemmes på kundens telefon:
  // navnene følger kun med i adressen fra side til side. Andre oplysninger i adressen (fx fbclid) bliver aldrig læst.
  const UTM=['utm_source','utm_medium','utm_campaign'];
  const KILDER={
    facebook:{organic:'Viktors Facebook-side',group:'en lokal Facebook-gruppe',paid:'en Facebook-annonce',story:'en Facebook-story'},
    instagram:{organic:'Instagram',story:'en Instagram-story',paid:'en Instagram-annonce'},
    tiktok:{organic:'TikTok',paid:'en TikTok-annonce'},
    google:{profile:'Google Virksomhedsprofil',paid:'en Google-annonce',organic:'Google'}
  };
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;
  VB.campaign=function(){
    const q=new URLSearchParams(location.search), g=k=>(q.get(k)||'').toLowerCase();
    const src=own(KILDER,g('utm_source')), txt=src&&own(src,g('utm_medium')||'organic'); if(!txt) return null;
    const name=/^[a-z0-9-]{1,40}$/.test(g('utm_campaign'))?g('utm_campaign'):'';
    return {source:g('utm_source'), medium:g('utm_medium')||'organic', name, txt:txt+(name?' ('+name+')':'')};
  };
  // Lægger kampagnens navn på en af vores egne adresser, fx når kunden starter bookingen forfra
  VB.withCampaign=function(url){
    const c=VB.campaign(), u=new URL(url,location.href); if(!c) return u.href;
    [c.source,c.medium,c.name].forEach((v,i)=>{ if(v) u.searchParams.set(UTM[i],v); }); return u.href;
  };
  // Klikker kunden videre til en anden af vores sider, følger kampagnens navn med i linket
  // (pointerdown tager højreklik, midterklik og langt tryk med, så kilden også følger med i en ny fane)
  ['pointerdown','click'].forEach(t=>document.addEventListener(t,e=>{
    const a=e.target.closest&&e.target.closest('a[href]'), c=a&&VB.campaign(); if(!c) return;
    const h=a.getAttribute('href'); if(/^(#|[a-z]+:)/i.test(h)) return;
    const u=new URL(h,location.href); if(u.origin!==location.origin||u.pathname===location.pathname&&u.hash) return;
    [c.source,c.medium,c.name].forEach((v,i)=>{ if(v) u.searchParams.set(UTM[i],v); });
    a.href=u.pathname.split('/').pop()+u.search+u.hash;
  },true));

  VB.kr=n=>Number(n).toLocaleString('da-DK')+' kr.';
  VB.num=n=>Number(n).toLocaleString('da-DK');

  // ---------- fælles for alle sider ----------
  function apply(){
    const today=VB.today();
    // Kampagnetekster med en slutdato forsvinder af sig selv: data-until="2027-01-31"
    document.querySelectorAll('[data-until]').forEach(el=>{ if(today>el.dataset.until) el.remove(); });
    // Tekst der først skal vises efter en dato: data-from="2027-02-01"
    document.querySelectorAll('[data-from]').forEach(el=>{ el.hidden=today<el.dataset.from; });
    // Priser i teksten: data-vb="car.voks" (grundpris), data-vb="fast.car.voks" (fra anden vask),
    // data-vb="diff.car.voks" (besparelse pr. vask fra anden vask),
    // data-vb="min.car.voks" (minimum tre vaske), data-vb="save.car.voks" (besparelse efter tre vaske), data-vb="minprice" (laveste pris)
    document.querySelectorAll('[data-vb]').forEach(el=>{
      const p=el.dataset.vb.split('.'); let v;
      if(p[0]==='minprice') v=Math.min(...Object.values(VB.PRICES).flatMap(o=>Object.values(o)));
      else if(p[0]==='maxprice') v=Math.max(...Object.values(VB.PRICES).flatMap(o=>Object.values(o)));
      else if(p[0]==='pct') v=VB.FAST.pct;
      else if(p[0]==='welcome') v=VB.WELCOME.pct;
      else if(p[0]==='fee') v=VB.FEES[p[1]];
      else {
        const fn={fast:VB.fastPrice,diff:VB.fastDiff,min:VB.fastMin,save:VB.fastSave}[p[0]];
        const base=fn?(VB.PRICES[p[1]]||{})[p[2]]:(VB.PRICES[p[0]]||{})[p[1]];
        if(base!==undefined) v=fn?fn(base):base;
      }
      if(v!==undefined&&el.textContent!==VB.num(v)) el.textContent=VB.num(v);
    });
    // Det skal kunden have klar: data-ready="ind" eller "ud"
    document.querySelectorAll('[data-ready]').forEach(el=>{ const t=VB.READY[el.dataset.ready]; if(t&&el.textContent!==t) el.textContent=t; });
    // Beskrivelser til søgemaskiner: samme prisskift som på siden
    if(Object.keys(changed).length){
      const swap=t=>t.replace(/\b\d{3}(?= kr\.|–\d{3} kr\.)/g,n=>changed[n]||n);
      document.querySelectorAll('meta[name="description"],meta[property="og:description"]').forEach(m=>{ m.content=swap(m.content); });
      document.querySelectorAll('script[type="application/ld+json"]').forEach(e=>{ e.textContent=swap(e.textContent); });
    }
    // Strukturerede data: fjern FAQ-svar om velkomsttilbuddet, når det er udløbet
    if(!VB.welcomeActive()) document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{
      try{ const j=JSON.parse(s.textContent); if(j['@type']==='FAQPage'){ j.mainEntity=j.mainEntity.filter(q=>!/rabat første gang/i.test(q.name)); s.textContent=JSON.stringify(j); } }catch(e){}
    });
  }
  window.VB=VB;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply); else apply();
})();
