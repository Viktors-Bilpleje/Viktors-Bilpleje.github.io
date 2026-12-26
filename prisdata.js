// PRISER OG KAMPAGNER – ét sted for hele hjemmesiden.
// Ret priserne her, så følger forsiden, prissiden, bookingen, fast vask og SMS'erne med.
// (Tekst i HTML-filerne er kun en reserve, hvis JavaScript er slået fra. Tjek dem også, når priserne ændres.)
// De endelige 2027-priser er IKKE godkendt endnu, så de står ikke her.
(function(){
  const VB={};
  // Grundpriser i kr. pr. bil. car = personbil, big = stor bil, van = varevogn (kun førerkabinen)
  // voks = Premiumvask, fuld = Standardvask, udv = Standard Udvendig, uvoks = Premium Udvendig, ind = Standard Indvendig
  VB.PRICES={
    car:{voks:600, fuld:500, udv:250, uvoks:300, ind:300},
    big:{voks:700, fuld:600, udv:350, uvoks:400, ind:400},
    van:{ind:250}
  };
  // Nye priser fra en bestemt dato. Skriv dem her, når de er besluttet, så skifter hele hjemmesiden selv på datoen:
  // VB.NEXT_PRICES={ from:'2027-01-01', car:{voks:…, fuld:…, udv:…, uvoks:…, ind:…}, big:{…}, van:{ind:…} };
  VB.NEXT_PRICES=null;
  // Tillæg i kr.
  VB.FEES={ nohose:50, dirty:150, dogMax:150, lateCancel:200 };

  // Kørsel fra Blistrup (regnes i køreafstand, én gang pr. besøg – ikke pr. bil):
  // op til 20 km gratis, derefter 50 kr. pr. påbegyndt 20 km (20–40 km: 50 kr., 40–60 km: 100 kr. osv.)
  VB.DRIVE={ freeKm:20, stepKm:20, stepFee:50 };
  VB.driveFee=function(km){
    km=Number(km); if(!isFinite(km)||km<=VB.DRIVE.freeKm) return 0;
    return Math.ceil((km-VB.DRIVE.freeKm)/VB.DRIVE.stepKm)*VB.DRIVE.stepFee;
  };

  // Velkomsttilbud: 20 % på selve vasken første gang. Udløber automatisk efter sidste dag.
  VB.WELCOME={ pct:20, lastDay:'2027-01-31' };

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
    const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  };
  if(VB.NEXT_PRICES&&VB.today()>=VB.NEXT_PRICES.from) VB.PRICES={car:VB.NEXT_PRICES.car, big:VB.NEXT_PRICES.big, van:VB.NEXT_PRICES.van};
  VB.welcomeActive=()=>VB.today()<=VB.WELCOME.lastDay;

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
    // Strukturerede data: fjern FAQ-svar om velkomsttilbuddet, når det er udløbet
    if(!VB.welcomeActive()) document.querySelectorAll('script[type="application/ld+json"]').forEach(s=>{
      try{ const j=JSON.parse(s.textContent); if(j['@type']==='FAQPage'){ j.mainEntity=j.mainEntity.filter(q=>!/rabat første gang/i.test(q.name)); s.textContent=JSON.stringify(j); } }catch(e){}
    });
  }
  window.VB=VB;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply); else apply();
})();
