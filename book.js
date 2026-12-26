// Booking i trin (inspireret af VIP Mobile Detailing):
// Bil → Pakke → Tilvalg → Dato og tid → Adresse → Dine oplysninger → Opsummering → Bekræftet.
// Til sidst skrives en SMS til Viktor, som kunden selv sender (siden sender aldrig selv noget).
// Samme fil bruges til fast vaskeaftale (fast-book.html): <div id="bk" data-mode="fast">.
// Priser, tillæg, kørsel og kampagner kommer fra prisdata.js.
(function(){
  const app=document.getElementById('bk'); if(!app||!window.VB) return;
  const FAST=app.dataset.mode==='fast';
  if(FAST) app.classList.add('bk-fastmode');
  const WELCOME=!FAST&&VB.welcomeActive();
  const PHONE='+4561302294';
  const MAIL='viktorbilpleje@gmail.com';
  // FØRSTE LEDIGE DAG: ret datoen her, når der er fuldt booket (år-måned-dag)
  const FIRST_FREE='2026-12-01';
  // DAGE MED KUN TID TIL UDVENDIG VASK: kan kun vælges, når hele bestillingen er Standard Udvendig (år-måned-dag)
  const ONLY_UDV=[];
  // DAGE UDEN FORMIDDAG: kun eftermiddag (fra kl. 12.30) kan vælges (år-måned-dag)
  const NO_MORNING=['2026-12-20','2027-01-30'];
  // FULDT BOOKEDE DAGE: kan ikke vælges til nogen vask (år-måned-dag)
  const BOOKED=['2026-12-05','2026-12-06','2026-12-12','2026-12-13','2026-12-19','2026-12-20','2026-12-26','2026-12-27','2026-12-28','2027-01-03'];
  // DAGE MED ÉN FAST TID: kan vælges uanset ugedag, og kun med tiden herunder (år-måned-dag)
  const SPECIAL={'2026-12-28':'Kl. 10–13','2027-01-02':'Kl. 10–13','2027-01-03':'Kl. 10–13'};
  // DAGE MED ÉN TID TIL ÉN ENKELT VASK: kun 1 bil med Standard Indvendig, Standard Udvendig eller Premium Udvendig (år-måned-dag)
  const SINGLE={'2026-12-08':'Kl. 13'};
  // HVERDAGE: Standardvask og Premiumvask på 1–2 biler kan bookes mandag–fredag fra denne dato. Viktor vasker 2 biler ad gangen på hverdage,
  // så bestiller man kun 1 bil, bliver dagen først bekræftet, når en anden kunde også har booket (år-måned-dag)
  const WEEKDAY_FROM='2027-01-04';
  const WEEKDAY_TIME='Kl. 9–16';
  // Januar og februar er åbne efter de almindelige regler (også søndage).
  const REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TYPES={
    car:{name:'Personbil', short:'Personbil', desc:'3- og 5-dørs biler og stationcars', ic:'<path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/>'},
    big:{name:'Stor bil', short:'Stor bil', desc:'7-personers, store SUV’er og pickups', ic:'<path d="M3 16h18v-4l-2-4H9L6 12H3z"/><circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/><path d="M9 8v4M14 8v4"/>'},
    van:{name:'Varevogn', short:'Varevogn', desc:'Kun indvendig vask af førerkabinen', ic:'<path d="M2 16V7h12v9M14 10h4l3 3v3h-7"/><circle cx="6.5" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>'}
  };
  const PK={
    udv:{name:'Standard Udvendig', desc:'Ren lak, fælge og ruder udenpå.', dur:'ca. 30 min – 1 time', min:45,
      list:['Forvask i to trin med aktivt skum','Insektfjerner','Fælgrens og vask af dæksider','Skånsom håndvask med mikrofiberhandske','Ingen børster, der kan give ridser','Dørkarme og tankdæksel','Ruder pudset udvendigt','Håndtørring uden kalkpletter'],
      ic:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'},
    uvoks:{name:'Premium Udvendig', desc:'Udvendig vask med voks, dækshine og glasforsegling.', dur:'ca. 30 min – 1 time + voks', min:75,
      list:['Alt fra Standard Udvendig','Et lag voks på lakken','Dækshine på dækkene','Glasforsegling af ruderne'],
      ic:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>'},
    ind:{name:'Standard Indvendig', desc:'En frisk og ren kabine.', dur:'ca. 1–2 timer', min:90,
      list:['Oprydning af småt affald','Støvsugning af gulv, sæder, måtter og bagagerum','Aftørring af instrumentbræt, døre og paneler','Dørkarme, dørtrin og pedaler','Rat, gearstang og håndtag desinficeret','Lette pletter i sæderne','Ruder indvendigt'],
      ic:'<path d="M7 20v-3h10v3"/><path d="M8 17V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v11"/><path d="M5 12h3M16 12h3"/>'},
    fuld:{name:'Standardvask', desc:'Hele bilen ind og ud i ét besøg.', dur:'ca. 2–3 timer', min:150,
      list:['Alt fra Standard Udvendig','Alt fra Standard Indvendig','Billigere end hver for sig'],
      ic:'<path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/><path d="M3 13h2M19 13h2"/>'},
    voks:{name:'Premiumvask', desc:'Ind og ud med voks, dækshine og glasforsegling.', dur:'ca. 2–3 timer + voks', min:180, hot:'Populær',
      list:['Alt fra Standardvask','Et lag voks på lakken','Dækshine på dækkene','Glasforsegling af ruderne','Læderpleje, hvis bilen har lædersæder eller læderinteriør'],
      ic:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'}
  };
  const PRICES=VB.PRICES, FEES=VB.FEES;
  // Fast vask: kun Premiumvask og Standardvask, ikke varevogne
  if(FAST) delete TYPES.van;
  const PKG_ORDER=FAST?VB.FAST.pkgs.slice():['voks','fuld','udv','uvoks','ind'];
  const IV=VB.FAST.intervals;
  const VAN_DUR='ca. 1–1½ time';

  const STEPS=[
    {key:'bil', label:'Bil', title:'Din bil', sub:'Vælg de biler, der skal vaskes, og hvor mange.', ic:TYPES.car.ic},
    {key:'pakke', label:'Pakke', title:'Vælg din vask', sub:'Vælg hvor grundigt bilen skal vaskes.', ic:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>'},
    FAST?{key:'tilvalg', label:'Interval og tilvalg', title:'Hvor ofte skal bilen vaskes?', sub:'Vælg interval. Tilføj ekstra, hvis det passer til jer.', ic:'<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>'}
        :{key:'tilvalg', label:'Tilvalg', title:'Tilføj ekstra', sub:'Vælg det, der passer til jer. Eller spring over.', ic:'<path d="M12 5v14M5 12h14"/>'},
    {key:'tid', label:FAST?'Første vask':'Dato og tid', title:FAST?'Første vask':'Dato og tid', sub:FAST?'Vælg dato og tidspunkt for den første vask. De næste vaske aftaler Viktor med dig.':'Vælg hvornår det passer dig.', ic:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>'},
    {key:'sted', label:'Adresse', title:'Hvor står bilen?', sub:'Viktor kommer ud til dig.', ic:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'},
    {key:'info', label:'Dine oplysninger', title:'Dine oplysninger', sub:'Så ved Viktor, hvem han skriver med.', ic:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'},
    {key:'sum', label:'Opsummering', title:'Opsummering', sub:FAST?'Tjek aftalen, accepter vilkårene, og send den til Viktor.':'Tjek din bestilling, og send den til Viktor.', ic:'<path d="M5 12.5 10 17 19 7"/>'}
  ];

  // ---------- tilstand ----------
  const q=new URLSearchParams(location.search);
  const startPkg=PKG_ORDER.includes(q.get('pakke'))?q.get('pakke'):'voks';
  const startType=TYPES[q.get('bil')]?q.get('bil'):'car';
  const startIv=IV.some(x=>x.k===q.get('interval'))?q.get('interval'):'';
  const S={
    types:{car:0,big:0,van:0}, pkg:{car:startPkg,big:startPkg,van:'ind'}, pkgs:{car:[],big:[],van:[]}, models:{car:[],big:[],van:[]}, newField:{car:-1,big:-1,van:-1}, tab:startType,
    first:false, nohose:false, dirty:false, dog:false, interval:startIv, km:'', accept:false,
    date:null, time:'', wish:'', street:'', zip:'', city:'', name:'', note:'', pay:'Kontant',
    step:0, reached:0, done:false
  };
  S.types[startType]=1; if(startType==='van') S.pkg.van='ind'; if(WELCOME&&q.get('foerste')==='1') S.first=true; // efter udløbsdatoen kan rabatten ikke slås til via adressen

  // ---------- hjælpere ----------
  const kr=VB.kr;
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg=(p,s=20,w=2)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
  const CHECK='<path d="M5 12.5 10 17 19 7"/>';
  const sel=()=>Object.keys(TYPES).filter(k=>S.types[k]>0);
  const cars=()=>sel().reduce((a,k)=>a+S.types[k],0);
  const nonVan=()=>sel().filter(k=>k!=='van').reduce((a,k)=>a+S.types[k],0);
  // Hver bil kan have sin egen vask: pkgOf(type, nr) giver bilens pakke
  const pkgOf=(k,i)=>{ if(k==='van') return 'ind'; const p=S.pkgs[k][i]||S.pkg[k]; return PKG_ORDER.includes(p)?p:PKG_ORDER[0]; };
  const units=()=>sel().flatMap(k=>Array.from({length:S.types[k]},(_,i)=>({k,i,p:pkgOf(k,i)})));
  const hasInside=()=>units().some(u=>u.p!=='udv'&&u.p!=='uvoks');
  const WD=['søndag','mandag','tirsdag','onsdag','torsdag','fredag','lørdag'], MO=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
  const dayTxt=d=>WD[d.getDay()][0].toUpperCase()+WD[d.getDay()].slice(1)+' d. '+d.getDate()+'. '+MO[d.getMonth()];
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const firstFree=new Date(FIRST_FREE+'T12:00:00');
  const today=new Date(); today.setHours(12,0,0,0);
  const minDay=new Date(Math.max(firstFree, today.getTime()+864e5));
  // Vask hjemme hos Viktor: ingen adresse nødvendig (gælder ikke varevogne, som altid vaskes hos kunden)
  const atViktor=()=>S.nohose&&!S.types.van;
  const skipStep=i=>STEPS[i]&&STEPS[i].key==='sted'&&atViktor();
  const onlyUdv=()=>sel().length>0 && units().every(u=>u.p==='udv');
  const udvDay=d=>ONLY_UDV.includes(iso(d));
  const noMorning=()=>!!(S.date&&NO_MORNING.includes(iso(S.date)));
  const wkOk=()=>sel().length>0&&!S.types.van&&units().every(u=>u.p==='fuld'||u.p==='voks')&&cars()<=2;
  const multiPrem=wkOk;
  const wkday=d=>d.getDay()>=1&&d.getDay()<=5&&iso(d)>=WEEKDAY_FROM&&!SPECIAL[iso(d)];
  const singleOk=()=>sel().length>0&&!S.types.van&&cars()===1&&units().every(u=>u.p==='udv'||u.p==='ind'||u.p==='uvoks');
  const singleDay=d=>!!SINGLE[iso(d)];
  const special=d=>SPECIAL[iso(d)]||(singleDay(d)&&singleOk()?SINGLE[iso(d)]:undefined)||(wkday(d)&&multiPrem()?WEEKDAY_TIME:undefined);
  const isFree=d=>d>=minDay && !BOOKED.includes(iso(d)) && (!!special(d) || ((d.getDay()===6||d.getDay()===0) && (!udvDay(d)||onlyUdv())));
  let calMonth=new Date(minDay.getFullYear(),minDay.getMonth(),1,12);

  function lines(){
    const G={}; units().forEach(u=>{ const id=u.k+'|'+u.p; (G[id]=G[id]||{k:u.k,p:u.p,n:0}).n++; });
    const L=Object.values(G).map(({k,p,n})=>{ const price=PRICES[k][p]*n;
      return {k,p,n,price,label:(n>1?n+' × ':'')+TYPES[k].short, pkg:PK[p].name, dur:k==='van'?VAN_DUR:PK[p].dur}; });
    const wash=L.reduce((a,l)=>a+l.price,0);
    const disc=S.first&&WELCOME?Math.round(wash*VB.WELCOME.pct/100):0;
    const hose=S.nohose?FEES.nohose*nonVan():0;
    const dirty=S.dirty?FEES.dirty*cars():0;
    // Kørsel: én gang pr. besøg, ikke pr. bil. Ingen kørsel, når bilen vaskes hjemme hos Viktor.
    const kmN=Number(String(S.km).trim().replace(',','.'));
    const kmSet=!atViktor()&&String(S.km).trim()!==''&&isFinite(kmN)&&kmN>=0;
    const drive=kmSet?VB.driveFee(kmN):0;
    // Fast vask: rabat på selve vasken fra anden vask (ikke kørsel og tillæg)
    const fastWash=L.reduce((a,l)=>a+VB.fastPrice(PRICES[l.k][l.p])*l.n,0);
    const fastMin=wash+(VB.FAST.minWashes-1)*fastWash;
    return {L,wash,disc,hose,dirty,drive,kmSet,fastWash,fastMin,fastSave:VB.FAST.minWashes*wash-fastMin,total:wash-disc+hose+dirty+drive};
  }
  function durTxt(){
    const m=units().reduce((a,u)=>a+(u.k==='van'?75:PK[u.p].min),0);
    const h=Math.round(m/30)/2; return 'ca. '+String(h).replace('.',',')+' '+(h===1?'time':'timer');
  }

  // ---------- skelet ----------
  app.innerHTML=
    '<ol class="bk-prog" id="bk-prog" aria-label="Trin"></ol>'+
    '<p class="bk-where" id="bk-where"></p>'+
    '<div class="bk-bar" aria-hidden="true"><span id="bk-bar"></span></div>'+
    '<div class="bk-stage" id="bk-stage" tabindex="-1"></div>'+
    '<div class="bk-foot" id="bk-foot">'+
      '<button type="button" class="bk-back" id="bk-back">'+svg('<path d="M15 5l-7 7 7 7"/>',18,2.4)+'<span>Tilbage</span></button>'+
      '<div class="bk-total"><span>'+(FAST?'Første vask':'I alt')+'</span><b class="mono" id="bk-total"></b></div>'+
      '<button type="button" class="bk-next" id="bk-next">Fortsæt'+svg('<path d="M9 5l7 7-7 7"/>',18,2.4)+'</button>'+
      '<a class="bk-next bk-send" id="bk-send" href="sms:'+PHONE+'" hidden>'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'Åbn SMS og bestil</a>'+
    '</div>';
  const $=id=>document.getElementById(id);
  const prog=$('bk-prog'), stage=$('bk-stage'), back=$('bk-back'), next=$('bk-next'), send=$('bk-send');
  prog.innerHTML=STEPS.map((s,i)=>'<li><button type="button" data-i="'+i+'"><span class="bk-num">'+(i+1)+'</span><span class="bk-lbl">'+s.label+'</span></button></li>').join('');
  prog.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const i=+b.dataset.i; if(i<=S.reached) go(i); });

  // ---------- trin ----------
  function head(s){ return '<div class="bk-head"><span class="bk-ic">'+svg(s.ic,22)+'</span><h1>'+s.title+'</h1><p>'+s.sub+'</p></div>'; }
  const V={};
  V.bil=()=>'<div class="bk-types">'+Object.entries(TYPES).map(([k,t])=>{ const n=S.types[k];
      return '<div class="bk-type'+(n?' on':'')+'"><button type="button" class="bk-tile" data-type="'+k+'" aria-pressed="'+(n>0)+'"><span class="bk-tick">'+svg(CHECK,14,3)+'</span><span class="bk-tic">'+svg(t.ic,26,1.8)+'</span><b>'+t.name+'</b><small>'+t.desc+'</small></button>'+
        (n?'<div class="bk-count"><span>Antal</span><div class="bk-step"><button type="button" data-cnt="'+k+'" data-d="-1" aria-label="Én færre">−</button><b>'+n+'</b><button type="button" data-cnt="'+k+'" data-d="1" aria-label="Én mere">+</button></div></div>'+modelFields(k):'')+'</div>'; }).join('')+'</div>'+
    '<p class="bk-err" id="bk-err" hidden>Vælg mindst én bil.</p>';
  // Ét felt til mærke og model pr. bil
  // Eksempler i feltet pr. biltype (Kia EV9 er en stor bil, så personbiler får fx VW ID.4)
  const EX={car:['VW ID.4','VW Golf','Toyota Yaris','Tesla Model 3'], big:['Kia EV9','Volvo XC90','Tesla Model X','Ford Ranger'], van:['Ford Transit','VW Transporter']};
  // Ét felt til mærke og model pr. bil – inde i bilkortet, så et nyt felt dukker op ved hvert +
  function modelFields(k){
    const n=S.types[k]; let h='<div class="bk-models"><p class="bk-models-h">Mærke og model <i>(valgfri)</i></p>';
    for(let i=0;i<n;i++) h+='<label class="bk-mfield'+(i===S.newField[k]?' bk-new':'')+'"><span class="bk-mnum">'+(n>1?(i+1):'')+'</span><input data-model="'+k+'-'+i+'" type="text" autocomplete="off" aria-label="Mærke og model, '+TYPES[k].short.toLowerCase()+' '+(i+1)+'" placeholder="Fx '+EX[k][i%EX[k].length]+'" value="'+esc(S.models[k][i]||'')+'"></label>';
    return h+'</div>';
  }
  const modelsOf=k=>S.models[k].slice(0,S.types[k]).map(x=>(x||'').trim()).filter(Boolean);
  V.pakke=()=>{
    const us=units(), ids=us.map(u=>u.k+'-'+u.i); if(!ids.includes(S.tab)) S.tab=ids.find(x=>x.startsWith(S.tab+'-'))||ids[0];
    const [k,ci]=S.tab.split('-'), i=+ci, keys=k==='van'?['ind']:PKG_ORDER;
    const tabs=us.length>1?'<p class="bk-hint">Hver bil kan få sin egen vask. Vælg bilen herunder, og vælg så vasken.</p><div class="bk-tabs" role="tablist">'+us.map(u=>{ const id=u.k+'-'+u.i, nm=(S.models[u.k][u.i]||'').trim(); return '<button type="button" role="tab" data-tab="'+id+'" aria-selected="'+(id===S.tab)+'">'+esc(nm||TYPES[u.k].short+(S.types[u.k]>1?' '+(u.i+1):''))+'<small>'+PK[u.p].name+'</small></button>'; }).join('')+'</div>':'';
    return tabs+'<div class="bk-pkgs'+(keys.length===1?' one':'')+'">'+keys.map(p=>{ const P=PK[p], on=pkgOf(k,i)===p, n=1;
      return '<button type="button" class="bk-pk'+(P.hot?' hot':'')+(on?' on':'')+'" data-pkg="'+p+'" aria-pressed="'+on+'">'+(P.hot?'<span class="bk-badge">'+P.hot+'</span>':'')+
        '<span class="bk-pk-top"><span class="bk-pk-ic">'+svg(P.ic,18)+'</span><b>'+P.name+'</b></span><small>'+P.desc+'</small>'+
        '<span class="bk-price mono">'+(n>1?'<i>'+n+' × </i>':'')+kr(PRICES[k][p])+'</span>'+(FAST?'<span class="bk-fastp">Fra anden vask <b class="mono">'+kr(VB.fastPrice(PRICES[k][p]))+'</b> (−'+VB.FAST.pct+' %)</span>':'')+'<span class="bk-dur">'+(k==='van'?VAN_DUR+', kun førerkabinen':P.dur)+'</span>'+
        '<ul>'+P.list.map(x=>'<li>'+svg(CHECK,14,3)+x+'</li>').join('')+'</ul><span class="bk-pk-btn">'+(on?'Valgt':'Vælg')+'</span></button>'; }).join('')+'</div>';
  };
  const lastDayTxt=(()=>{ const d=new Date(VB.WELCOME.lastDay+'T12:00:00'); return d.getDate()+'. '+MO[d.getMonth()]+' '+d.getFullYear(); })();
  const ADD=[
    {k:'first', t:'Det er vores første vask', d:VB.WELCOME.pct+' % rabat på selve vasken. Én gang pr. husstand. Gælder til og med '+lastDayTxt+'.', p:()=>'−'+VB.WELCOME.pct+' %', hide:()=>!WELCOME},
    {k:'nohose', t:'Vi har ingen vandslange', d:'Bilen vaskes hjemme hos Viktor i Blistrup. Viktor skriver til dig på SMS med adressen, når vi kommer lidt tættere på datoen.', p:()=>'+'+kr(FEES.nohose)+(cars()>1?' pr. bil':''), hide:()=>!nonVan()},
    {k:'dirty', t:'Bilen er ekstra beskidt', d:'Meget mudder, jord eller sand. <a href="priser.html#beskidt">Se eksempel</a>', p:()=>'+'+kr(FEES.dirty)+(cars()>1?' pr. bil':'')},
    {k:'dog', t:'Der er hundehår i bilen', d:'Kun ved indvendig vask. Tillægget afhænger af mængden.', p:()=>'Op til +'+kr(FEES.dogMax), hide:()=>!hasInside()}
  ];
  const ivName=()=>{ const x=IV.find(i=>i.k===S.interval); return x?x.name:''; };
  V.tilvalg=()=>(FAST?'<fieldset class="bk-iv"><legend>Interval <i>(skal vælges)</i></legend><div class="bk-times" role="group" aria-label="Interval">'+IV.map(x=>'<button type="button" data-iv="'+x.k+'" aria-pressed="'+(S.interval===x.k)+'"'+(S.interval===x.k?' class="on"':'')+'><b>'+x.name+'</b><small>'+VB.FAST.pct+' % fra anden vask</small></button>').join('')+'</div>'+
      '<p class="bk-err" id="bk-err" hidden>Vælg, hvor ofte bilen skal vaskes.</p></fieldset><h2 class="bk-sub-h">Ekstra <i>(valgfri)</i></h2>':'')+
    '<div class="bk-adds">'+ADD.filter(a=>!(a.hide&&a.hide())).map(a=>'<button type="button" class="bk-add'+(S[a.k]?' on':'')+'" data-add="'+a.k+'" aria-pressed="'+S[a.k]+'"><span class="bk-plus">'+svg(S[a.k]?CHECK:'<path d="M12 6v12M6 12h12"/>',16,2.6)+'</span><span class="bk-add-t"><b>'+a.t+'</b><small>'+a.d+'</small></span><span class="bk-add-p mono">'+a.p()+'</span></button>').join('')+'</div>'+
    '<p class="bk-hint">'+(FAST?'Tillæg og kørsel er ikke med i rabatten.':'Ingen tilvalg? Tryk bare Fortsæt.')+'</p>';
  V.tid=()=>{
    const y=calMonth.getFullYear(), m=calMonth.getMonth();
    const first=new Date(y,m,1,12), start=(first.getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    const prevOk=new Date(y,m,0,12)>=minDay;
    let cells=''; for(let i=0;i<start;i++) cells+='<span></span>';
    for(let d=1;d<=days;d++){ const dt=new Date(y,m,d,12), ok=isFree(dt), on=S.date&&iso(S.date)===iso(dt);
      const u=udvDay(dt)&&dt>=minDay, bk=BOOKED.includes(iso(dt));
      cells+='<button type="button" class="'+(on?'on':'')+(u?' udv':'')+(bk?' booked':'')+'" data-day="'+iso(dt)+'" '+(ok?'':'disabled')+' aria-label="'+dayTxt(dt)+(ok?(u?' (kun udvendig vask)':''):(u?' (kun ledig til udvendig vask)':(bk?' (fuldt booket)':' (optaget)')))+'">'+d+'</button>'; }
    return '<p class="bk-note warn">'+(firstFree>today?'<b>Fuldt booket indtil '+firstFree.getDate()+'. '+MO[firstFree.getMonth()]+'.</b> ':'')+(wkOk()?(cars()===2?'<b>Du kan også vælge en hverdag fra 4. januar.</b> Viktor vasker 2 biler ad gangen på hverdage, så dine 2 biler passer præcis. Han bekræfter dagen på SMS.</p>':'<b>Du kan også vælge en hverdag fra 4. januar.</b> Viktor vasker 2 biler ad gangen på hverdage. Med 1 bil bliver dagen først bekræftet, når en anden kunde også har booket samme dag. Viktor skriver til dig på SMS.</p>'):'Vil du have vasket bilen på en hverdag? Så <a href="sms:'+PHONE+'">skriv en SMS til Viktor</a> på 61 30 22 94, så prøver vi at finde en dag, der passer. Fra 4. januar kan du selv vælge en hverdag, hvis du bestiller Standardvask eller Premiumvask til 1 eller 2 biler.</p>')+
      '<div class="bk-cal"><div class="bk-cal-h"><button type="button" data-mon="-1" aria-label="Forrige måned" '+(prevOk?'':'disabled')+'>'+svg('<path d="M15 5l-7 7 7 7"/>',18,2.4)+'</button><b>'+MO[m][0].toUpperCase()+MO[m].slice(1)+' '+y+'</b><button type="button" data-mon="1" aria-label="Næste måned">'+svg('<path d="M9 5l7 7-7 7"/>',18,2.4)+'</button></div>'+
      '<div class="bk-cal-w">'+['Ma','Ti','On','To','Fr','Lø','Sø'].map(w=>'<span>'+w+'</span>').join('')+'</div><div class="bk-cal-d">'+cells+'</div></div>'+
      (ONLY_UDV.some(x=>{const d=new Date(x+'T12:00:00'); return d>=minDay&&d.getMonth()===m&&d.getFullYear()===y;})?'<p class="bk-udv-note"><span class="bk-udv-dot"></span>'+ONLY_UDV.map(x=>{const d=new Date(x+'T12:00:00'); return d.getDate()+'. '+MO[d.getMonth()];}).join(', ')+': kun ledig til Standard Udvendig'+(NO_MORNING.includes(ONLY_UDV[0])?' fra kl. 12.30':'')+(onlyUdv()?'.':'. Vælg Standard Udvendig, hvis du vil have den dag.')+'</p>':'')+(S.udvMsg?'<p class="bk-err" style="display:block">'+S.udvMsg+'</p>':'')+
      '<div class="bk-times" role="group" aria-label="Tidspunkt">'+(S.date&&special(S.date)?(t=>'<button type="button" data-time="'+t+'" aria-pressed="'+(S.time===t)+'"'+(S.time===t?' class="on"':'')+'><b>'+t+'</b><small>'+(singleDay(S.date)?'kun Indvendig eller Udvendig til 1 bil':wkday(S.date)?(cars()===1?'hverdag, bekræftes når en bil mere er booket':'hverdag, Viktor bekræfter på SMS'):'den eneste tid denne dag')+'</small></button>')(special(S.date)):['Formiddag','Eftermiddag'].map(t=>{ const off=t==='Formiddag'&&noMorning(); return '<button type="button" data-time="'+t+'" aria-pressed="'+(S.time===t)+'"'+(S.time===t?' class="on"':'')+(off?' disabled':'')+'><b>'+t+'</b><small>'+(off?'optaget denne dag':(t==='Formiddag'?'kl. 9–12':'kl. 12.30–16'))+'</small></button>'; }).join(''))+'</div>'+
      '<label class="bk-field bk-narrow"><span>Ønske til tidspunkt <i>(valgfri)</i></span><input id="f-wish" type="text" placeholder="Fx helst kl. 10" value="'+esc(S.wish)+'"></label>'+
      '<p class="bk-note bk-narrow">'+svg('<path d="M7 16a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7.5a3.5 3.5 0 0 1 .5 7"/><path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2"/>',18)+'<span><b>Vask hele året, når vejret tillader det.</b> Ved frost, sne, kraftig regn eller andre forhold, hvor det ikke er forsvarligt, kan Viktor flytte vasken. Du får besked på SMS, og det er gratis. Ved 0 °C eller koldere laver Viktor kun indvendig vask, hvis det kan gøres forsvarligt, og den udvendige vask flyttes til en anden dag.'+(FAST?' Flytter Viktor på grund af vejret, beholder du din rabat.':'')+'</span></p>'+
      '<p class="bk-err" id="bk-err" hidden>Vælg en dag og et tidspunkt.</p>';
  };
  V.sted=()=>'<div class="bk-form">'+
      '<label class="bk-field"><span>Adresse</span><input id="f-street" type="text" autocomplete="address-line1" placeholder="Fx Blistrup Hovedgade 1" value="'+esc(S.street)+'"></label>'+
      '<div class="bk-row"><label class="bk-field"><span>Postnr.</span><input id="f-zip" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="4" placeholder="3230" value="'+esc(S.zip)+'"></label>'+
      '<label class="bk-field"><span>By</span><input id="f-city" type="text" autocomplete="address-level2" placeholder="Græsted" value="'+esc(S.city)+'"></label></div>'+
      '<label class="bk-field bk-narrow"><span>Køreafstand fra Blistrup i km <i>(valgfri)</i></span><input id="f-km" type="text" inputmode="decimal" autocomplete="off" placeholder="Fx 14" value="'+esc(S.km)+'" aria-describedby="bk-km"></label>'+
      '<p class="bk-sm bk-km" id="bk-km" aria-live="polite">'+kmTxt()+'</p>'+
      '<p class="bk-note">'+svg('<path d="M3 12h7a3 3 0 0 1 3 3v1"/><path d="M13 16h3l3-3"/>',18)+'<span>Viktor kommer med alt udstyret. Du skal bare have vandslange og strøm. Kørsel er gratis op til '+VB.DRIVE.freeKm+' km fra Blistrup, derefter +'+kr(VB.DRIVE.stepFee)+' pr. påbegyndt '+VB.DRIVE.stepKm+' km (regnet i køreafstand, én gang pr. besøg).</span></p>'+
      '<p class="bk-err" id="bk-err" hidden>Skriv adressen, så Viktor ved, hvor han skal køre hen.</p></div>';
  // Kørselstekst ud fra den indtastede afstand
  function kmTxt(){
    const raw=String(S.km).trim(); if(!raw) return 'Kender du ikke afstanden, så bekræfter Viktor den endelige kørselspris.';
    const km=Number(raw.replace(',','.')); if(!isFinite(km)||km<0) return 'Skriv afstanden som et tal, fx 14.';
    const f=VB.driveFee(km); return f?'Kørsel: +'+kr(f)+' (én gang pr. besøg). Viktor bekræfter afstanden.':'Kørsel: gratis (op til '+VB.DRIVE.freeKm+' km).';
  }
  V.info=()=>'<div class="bk-form">'+
      '<label class="bk-field"><span>Dit navn</span><input id="f-name" type="text" autocomplete="name" placeholder="Fx Mette Hansen" value="'+esc(S.name)+'"></label>'+
      '<label class="bk-field"><span>Besked til Viktor <i>(valgfri)</i></span><textarea id="f-note" rows="3" placeholder="Fx bilen står i carporten, eller der er sand i bagagerummet">'+esc(S.note)+'</textarea></label>'+
      '<p class="bk-note">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'<span>Viktor svarer på det nummer, du sender SMS’en fra.</span></p>'+
      '<p class="bk-err" id="bk-err" hidden>Skriv dit navn.</p></div>';
  V.sum=()=>{
    const T=lines(); const ex=[];
    if(S.first&&T.disc) ex.push(['Første vask (−'+VB.WELCOME.pct+' %)','−'+kr(T.disc)]); if(S.nohose) ex.push(['Vask hjemme hos Viktor','+'+kr(T.hose)]);
    if(S.dirty) ex.push(['Ekstra beskidt','+'+kr(T.dirty)]); if(S.dog&&hasInside()) ex.push(['Hundehår','op til +'+kr(FEES.dogMax)]);
    if(!atViktor()) ex.push(T.kmSet?['Kørsel ('+esc(String(S.km).trim())+' km fra Blistrup)',T.drive?'+'+kr(T.drive):'0 kr.']:['Kørsel','Viktor bekræfter']);
    const box=(h,rows,cls)=>'<section class="bk-box'+(cls?' '+cls:'')+'"><h2>'+h+'</h2>'+rows+'</section>';
    const row=(a,b,sub)=>'<div class="bk-li"><span>'+svg(CHECK,14,3)+'<b>'+a+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span class="mono">'+b+'</span></div>';
    const fastBox=FAST?box('Fast vaskeaftale',
        row('Interval',ivName()||'Ikke valgt')+
        row('Første vask',kr(T.wash),'Normalpris')+
        row('Fra anden vask',kr(T.fastWash),VB.FAST.pct+' % rabat på selve vasken')+
        row('Minimum '+VB.FAST.minWashes+' vaske',kr(T.fastMin),'Uden kørsel og tillæg. Du sparer '+kr(T.fastSave))+
        '<ul class="bk-terms">'+fastTerms().map(t=>'<li>'+t+'</li>').join('')+'</ul>'+
        '<label class="bk-accept'+(S.accept?' on':'')+'"><input type="checkbox" id="f-accept"'+(S.accept?' checked':'')+' aria-describedby="bk-acc-err"><span>Jeg har læst og accepterer <a href="vilkaar.html#fast" target="_blank" rel="noopener">vilkårene for fast vaskeaftale</a>.</span></label>'+
        '<p class="bk-err" id="bk-acc-err"'+(S.accErr?'':' hidden')+'>Sæt flueben for at acceptere vilkårene, før du kan åbne SMS’en.</p>','bk-fast'):'';
    return '<div class="bk-sum">'+
      box(FAST?'Vask (hver gang)':'Vask',T.L.map(l=>row(l.pkg,kr(l.price),l.label+(modelsOf(l.k).length?' · '+esc(modelsOf(l.k).join(', ')):'')+' · '+l.dur)).join(''))+
      (ex.length?box(FAST?'Tilvalg og kørsel (ingen rabat)':'Tilvalg og kørsel',ex.map(e=>row(e[0],e[1])).join('')):'')+
      box(FAST?'Første vask':'Tidspunkt','<p class="bk-big">'+(S.date?dayTxt(S.date):'Ikke valgt')+(S.time?', '+S.time.toLowerCase():'')+'</p>'+(S.wish?'<p class="bk-sm">'+esc(S.wish)+'</p>':'')+(atViktor()?'<p class="bk-sm">Hjemme hos Viktor i Blistrup. Viktor skriver til dig på SMS med adressen, når vi kommer lidt tættere på datoen.</p>':'<p class="bk-sm">'+esc([S.street,[S.zip,S.city].filter(Boolean).join(' ')].filter(Boolean).join(', '))+'</p>')+'<p class="bk-sm">Ved frost, sne, kraftig regn eller andre uforsvarlige forhold kan vasken blive flyttet gratis. Du får besked på SMS. Ved 0 °C eller koldere laver Viktor kun indvendig vask, hvis det kan gøres forsvarligt.</p>')+
      '<section class="bk-box bk-tot"><div class="bk-li"><span>'+svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',16)+'<b>Forventet tid</b></span><span class="mono">'+durTxt()+'</span></div>'+
        '<div class="bk-li bk-grand"><b>'+(FAST?'Første vask i alt':'Forventet pris')+'</b><b class="mono">'+kr(T.total)+'</b></div>'+
        (FAST?'<div class="bk-li"><span><b>Fra anden vask</b></span><span class="mono">'+kr(T.fastWash+T.hose+T.dirty+T.drive)+'</span></div><p class="bk-sm">Fra anden vask med samme tillæg og kørsel. Rabatten gælder kun selve vasken.</p>':'')+
        (atViktor()||T.kmSet?'':'<p class="bk-sm">Kørsel er ikke med i prisen endnu: gratis op til '+VB.DRIVE.freeKm+' km fra Blistrup, derefter +'+kr(VB.DRIVE.stepFee)+' pr. påbegyndt '+VB.DRIVE.stepKm+' km. Viktor bekræfter den endelige kørselspris.</p>')+'</section>'+
      fastBox+
      '<section class="bk-box"><h2>Betaling</h2><div class="bk-pay">'+[['Kontant','Betal når bilen er vasket','<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'],['MobilePay','Betal når bilen er vasket','<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>']].map(p=>'<button type="button" data-pay="'+p[0]+'" aria-pressed="'+(S.pay===p[0])+'" class="'+(S.pay===p[0]?'on':'')+'">'+svg(p[2],18)+'<span><b>'+p[0]+'</b><small>'+p[1]+'</small></span></button>').join('')+'</div><p class="bk-sm">'+(FAST?'Du betaler efter hver udført vask. ':'')+'Valget er ikke bindende. Der trækkes ingen betaling på hjemmesiden.</p></section>'+
      '<section class="bk-box"><h2>Afbud</h2><p class="bk-sm">Gratis afbud senest dagen før kl. 18. Senere afbud koster '+kr(FEES.lateCancel)+' Læs <a href="vilkaar.html" target="_blank" rel="noopener">vilkårene</a> og <a href="privatliv.html" target="_blank" rel="noopener">privatlivspolitikken</a>.</p></section>'+
      '<details class="bk-msg"><summary>Se beskeden til Viktor</summary><pre id="bk-pre"></pre></details>'+
      '<div class="bk-alt"><button type="button" class="bk-ghost" id="bk-copy">'+svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',16)+'Kopiér SMS-teksten</button><a class="bk-ghost" id="bk-mail" href="mailto:'+MAIL+'">'+svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',16)+'Send på mail i stedet</a></div>'+
      '<p class="bk-sm">Åbner SMS-appen ikke, eller sidder du ved en computer? Kopiér teksten og send den til <span class="mono">61 30 22 94</span>, eller send den på mail.</p>'+
      '<p class="bk-tip">'+svg('<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',18)+'<span>Vedhæft gerne et billede af bilen i SMS’en, især hvis den er ekstra beskidt eller har hundehår.</span></p>'+
      '</div>';
  };
  // Vilkår for fast vask: samme tekst i opsummeringen, på fast-vask.html og i vilkaar.html#fast
  function fastTerms(){
    return ['Første vask er til normalpris. Fra anden gennemførte vask får du '+VB.FAST.pct+' % rabat på selve vasken, uanset interval.',
      'Du betaler efter hver udført vask, kontant eller med MobilePay.',
      'Aftalen er som udgangspunkt på minimum '+VB.FAST.minWashes+' vaske. Du betaler kun for vaske, der er udført.',
      'Rabatten gælder ikke kørsel og tillæg, og den kan ikke kombineres med velkomstrabatten.',
      'Aflyste og flyttede vaske tæller ikke som gennemførte. Flytter Viktor på grund af vejret, beholder du rabatten.',
      'Du har 14 dages fortrydelsesret, og du kan altid opsige aftalen efter reglerne i <a href="vilkaar.html#fast" target="_blank" rel="noopener">vilkårene</a>.',
      'Tiden er først bekræftet, når Viktor har svaret på din SMS.'];
  }
  function doneView(){
    return '<div class="bk-done"><span class="bk-done-ic">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',30,2.2)+'</span><h1>Din SMS er klar</h1>'+
      '<p>Tryk <b>Send</b> i din SMS-app for at sende bestillingen til Viktor. Din tid er først bekræftet, når Viktor har svaret.</p>'+
      '<p class="bk-big">'+(FAST?'Fast vaskeaftale, '+ivName().toLowerCase()+'. Første vask: ':'Ønsket tid: ')+(S.date?dayTxt(S.date):'')+(S.time?', '+S.time.toLowerCase():'')+'</p>'+
      (atViktor()?'<p class="bk-sm">Bilen vaskes hjemme hos Viktor i Blistrup. Viktor skriver til dig på SMS med adressen, når vi kommer lidt tættere på datoen.</p>':'')+'<p class="bk-sm">Du betaler først, når bilen er vasket. Ved frost, sne, kraftig regn eller andre uforsvarlige forhold kan Viktor flytte tiden gratis og skriver til dig.</p>'+
      '<p class="bk-sm">Skal du aflyse, så skriv senest dagen før kl. 18, så er det gratis. Derefter koster det '+kr(FEES.lateCancel)+' <a href="vilkaar.html">Læs vilkårene</a>.</p>'+
      '<div class="bk-done-btns"><a class="bk-next" id="bk-resend" href="'+esc(smsHref())+'">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'Åbn SMS igen</a><button type="button" class="bk-ghost" id="bk-copy">Kopiér SMS-teksten</button><a class="bk-ghost" href="'+esc(mailHref())+'">Send på mail</a></div>'+
      '<div class="bk-done-btns"><button type="button" class="bk-ghost" id="bk-edit">Ret bestillingen</button><a class="bk-ghost" href="index.html">Til forsiden</a></div>'+
      '<p class="bk-sm">Kom SMS-appen ikke frem? Kopiér teksten og send den til <span class="mono" style="user-select:all">61 30 22 94</span>, eller ring til Viktor.</p></div>';
  }

  // ---------- SMS ----------
  function smsBody(){
    const T=lines();
    const order=T.L.map((l,i)=>(T.L.length>1?(i+1)+'. ':'')+l.pkg+', '+TYPES[l.k].name+(l.n>1?' ('+l.n+' stk.)':'')+' ('+kr(l.price)+')');
    const L=['Hej Viktor!','',FAST?'Jeg vil gerne bestille en fast vaskeaftale:':'Jeg vil gerne bestille:',...order];
    L.push('Antal biler: '+cars()+' ('+sel().map(k=>S.types[k]+' '+TYPES[k].short.toLowerCase()).join(', ')+')');
    const ms=sel().filter(k=>modelsOf(k).length).map(k=>modelsOf(k).join(', ')+(sel().length>1?' ('+TYPES[k].short.toLowerCase()+')':''));
    if(ms.length) L.push((cars()>1?'Bilerne: ':'Bilen: ')+ms.join('; '));
    if(S.nohose) L.push('Vi har ingen vandslange, så '+(cars()>1?'bilerne':'bilen')+' skal vaskes hjemme hos dig (+'+kr(T.hose)+').'+(atViktor()?' Skriv gerne adressen til mig, når vi kommer tættere på datoen.':''));
    if(S.dirty) L.push('Bilen er ekstra beskidt (+'+kr(T.dirty)+').');
    if(S.dog&&hasInside()) L.push('Der er hundehår i bilen, så der kommer et tillæg på op til '+kr(FEES.dogMax));
    if(!S.nohose&&!S.dirty&&!(S.dog&&hasInside())) L.push('Tilvalg: ingen');
    if(S.first&&T.disc) L.push('Det er vores første vask hos dig (−'+VB.WELCOME.pct+' %, −'+kr(T.disc)+').');
    if(!atViktor()) L.push(T.kmSet?'Køreafstand fra Blistrup: ca. '+String(S.km).trim()+' km, kørselstillæg '+(T.drive?'+'+kr(T.drive):'0 kr.'):'Køreafstand: ved ikke (bekræft venligst kørselsprisen)');
    if(FAST){
      L.push('','FAST VASKEAFTALE','Interval: '+ivName().toLowerCase(),
        'Første vask til normalpris: '+kr(T.wash),
        'Fra anden vask: '+kr(T.fastWash)+' ('+VB.FAST.pct+' % rabat på selve vasken)',
        'Minimum '+VB.FAST.minWashes+' vaske efter de gældende aftalevilkår: '+kr(T.fastMin)+' uden kørsel og tillæg',
        'Jeg har læst og accepterer vilkårene for fast vaskeaftale.');
      L.push('','Forventet pris for første vask: '+kr(T.total)+(T.kmSet||atViktor()?'':' + evt. kørsel'));
    } else L.push('','Forventet pris: '+kr(T.total)+(T.kmSet||atViktor()?'':' + evt. kørsel'));
    L.push('',(FAST?'Første vask: ':'Dato: ')+(S.date?dayTxt(S.date):'')+(S.time?', '+S.time.toLowerCase():'')+(S.date&&wkday(S.date)?(cars()===1?' (hverdag med 1 bil, venter på en bil mere samme dag)':' (hverdag, bekræft venligst)'):''));
    if(S.wish) L.push('Ønske: '+S.wish);
    if(!atViktor()) L.push('Adresse: '+[S.street,[S.zip,S.city].filter(Boolean).join(' ')].filter(Boolean).join(', '));
    L.push('Betaling: '+S.pay+(FAST?' efter hver vask.':'.'));
    if(S.note) L.push('','Besked: '+S.note);
    L.push('','Jeg har læst vilkårene: gratis afbud senest dagen før kl. 18, derefter '+kr(FEES.lateCancel));
    L.push('','Venlig hilsen',S.name);
    return L.join('\n');
  }
  // sms:-link, der virker på både iPhone og Android: "?&body=" og URL-kodet tekst (danske tegn og linjeskift)
  const smsHref=()=>'sms:'+PHONE+'?&body='+encodeURIComponent(smsBody());
  const mailHref=()=>'mailto:'+MAIL+'?subject='+encodeURIComponent(FAST?'Bestilling af fast vaskeaftale':'Bestilling af bilvask')+'&body='+encodeURIComponent(smsBody());
  function copySms(btn){
    const txt=smsBody();
    const ok=()=>{ btn.textContent='Kopieret!'; btn.classList.add('ok'); clearTimeout(btn._t); btn._t=setTimeout(()=>{ btn.textContent='Kopiér SMS-teksten'; btn.classList.remove('ok'); },2000); };
    const fallback=()=>{ const t=document.createElement('textarea'); t.value=txt; t.setAttribute('readonly',''); t.style.cssText='position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select(); let done=false; try{ done=document.execCommand('copy'); }catch(e){} t.remove(); if(done) ok(); else { const d=stage.querySelector('.bk-msg'); if(d){ d.open=true; const r=document.createRange(); r.selectNodeContents($('bk-pre')); const s=getSelection(); s.removeAllRanges(); s.addRange(r); } } };
    try{ navigator.clipboard.writeText(txt).then(ok,fallback); }catch(e){ fallback(); }
  }

  // ---------- visning ----------
  function update(){
    const T=lines(); $('bk-total').textContent=kr(T.total);
    // Vis først prisen, når man er nået til pakken (eller kom fra en bestemt pakke)
    $('bk-total').parentNode.style.visibility=(S.step===0&&!q.get('pakke')&&!S.done)?'hidden':'visible';
    const body=smsBody();
    // Fast vask: SMS'en kan først åbnes, når vilkårene er accepteret
    const locked=FAST&&!S.accept;
    if(locked){ send.removeAttribute('href'); send.setAttribute('aria-disabled','true'); }
    else { send.href=smsHref(); send.removeAttribute('aria-disabled'); }
    send.classList.toggle('is-off',locked);
    const pre=$('bk-pre'); if(pre) pre.textContent=locked?'Accepter vilkårene for at se den færdige besked.':body;
    const ml=$('bk-mail'); if(ml){ if(locked){ ml.removeAttribute('href'); ml.setAttribute('aria-disabled','true'); } else { ml.href=mailHref(); ml.removeAttribute('aria-disabled'); } }
    const cp=$('bk-copy'); if(cp&&!S.done) cp.disabled=locked;
  }
  function render(focus){
    if(S.date&&wkday(S.date)&&!multiPrem()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes med Standardvask eller Premiumvask til 1 eller 2 biler, så datoen er fjernet. Vælg en lørdag eller søndag.'; S.date=null; S.time=''; }
    if(S.date&&singleDay(S.date)&&!singleOk()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes til Standard Indvendig, Standard Udvendig eller Premium Udvendig til 1 bil, så datoen er fjernet. Vælg en anden dag.'; S.date=null; S.time=''; }
    if(S.date&&udvDay(S.date)&&!onlyUdv()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes til Standard Udvendig, så datoen er fjernet. Vælg en anden dag.'; S.date=null; }
    const s=STEPS[S.step];
    app.classList.toggle('is-done',S.done);
    stage.innerHTML=S.done?doneView():'<div class="bk-view bk-'+s.key+'">'+head(s)+V[s.key]()+'</div>';
    let vis=0; [...prog.children].forEach((li,i)=>{ li.hidden=skipStep(i); if(!li.hidden) li.querySelector('.bk-num').textContent=++vis; li.className=i===S.step&&!S.done?'now':(i<S.step||S.done?'past':''); li.querySelector('button').disabled=i>S.reached; if(i===S.step) li.querySelector('button').setAttribute('aria-current','step'); else li.querySelector('button').removeAttribute('aria-current'); });
    { const vis=STEPS.map((x,i)=>i).filter(i=>!skipStep(i)); const pos=vis.indexOf(S.step); const nx=STEPS[vis[pos+1]]; $('bk-where').innerHTML=S.done?'':'<b>Trin '+(pos+1)+' af '+vis.length+': '+s.label+'</b>'+(nx?'<span>Derefter: '+nx.label+'</span>':''); }
    $('bk-bar').style.width=(S.done?100:(S.step/(STEPS.length-1))*100)+'%';
    back.style.visibility=S.step>0&&!S.done?'visible':'hidden';
    const last=S.step===STEPS.length-1;
    next.hidden=last||S.done; send.hidden=!last||S.done;
    $('bk-foot').hidden=S.done;
    update();
    const now=prog.children[S.step]; if(now&&now.scrollIntoView&&prog.scrollWidth>prog.clientWidth) prog.scrollTo({left:now.offsetLeft-prog.clientWidth/2+now.offsetWidth/2,behavior:REDUCE?'auto':'smooth'});
    if(focus){ window.scrollTo({top:Math.max(0,app.getBoundingClientRect().top+scrollY-90),behavior:REDUCE?'auto':'smooth'}); stage.focus({preventScroll:true}); }
    if(!REDUCE&&focus&&stage.firstElementChild&&stage.firstElementChild.animate) stage.firstElementChild.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(0.23,1,0.32,1)'});
  }
  function err(show){ const e=$('bk-err'); if(e){ e.hidden=!show; if(show&&e.animate&&!REDUCE) e.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:220}); } return !show; }
  function valid(i){
    const k=STEPS[i].key;
    if(k==='bil') return err(!sel().length);
    if(k==='tilvalg'&&FAST) return err(!S.interval);
    if(k==='tid') return err(!(S.date&&(S.time||S.wish.trim())));
    if(k==='sted') return err(!S.street.trim());
    if(k==='info') return err(!S.name.trim());
    return true;
  }
  function go(i,dir){ dir=dir||1; while(skipStep(i)) i+=dir; S.step=Math.max(0,Math.min(STEPS.length-1,i)); S.reached=Math.max(S.reached,S.step); render(true); }
  next.addEventListener('click',()=>{ if(valid(S.step)) go(S.step+1); });
  back.addEventListener('click',()=>go(S.step-1,-1));
  send.addEventListener('click',e=>{
    if(FAST&&!S.accept){ e.preventDefault(); S.accErr=true; render(); const c=$('f-accept'); if(c){ c.focus(); c.closest('.bk-accept').scrollIntoView({block:'center',behavior:REDUCE?'auto':'smooth'}); } return; }
    setTimeout(()=>{ S.done=true; render(true); },600);
  });
  stage.addEventListener('change',e=>{ if(e.target.id==='f-accept'){ S.accept=e.target.checked; if(S.accept) S.accErr=false; const lb=e.target.closest('.bk-accept'); if(lb) lb.classList.toggle('on',S.accept); const er=$('bk-acc-err'); if(er) er.hidden=!S.accErr; update(); } });

  // ---------- input ----------
  stage.addEventListener('input',e=>{
    const t=e.target;
    if(t.dataset.model){ const [k,i]=t.dataset.model.split('-'); S.models[k][+i]=t.value; update(); return; }
    const map={'f-wish':'wish','f-street':'street','f-zip':'zip','f-city':'city','f-name':'name','f-note':'note','f-km':'km'};
    if(map[t.id]){ S[map[t.id]]=t.value; update(); if(t.id==='f-km'){ const kt=$('bk-km'); if(kt) kt.textContent=kmTxt(); } const er=$('bk-err'); if(er&&!er.hidden) valid(S.step); }
  });
  stage.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); next.click(); } });
  stage.addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.id==='bk-edit'){ S.done=false; go(STEPS.length-1); return; }
    if(b.id==='bk-copy'){ copySms(b); return; }
    const d=b.dataset;
    if(d.type){ const k=d.type; S.types[k]=S.types[k]?0:1; if(S.types[k]) S.tab=k; render(); }
    else if(d.cnt){ const k=d.cnt, before=S.types[k]; S.types[k]=Math.min(10,Math.max(1,S.types[k]+(+d.d))); S.newField[k]=S.types[k]>before?S.types[k]-1:-1; render(); S.newField[k]=-1;
      if(S.types[k]>before){ const inp=stage.querySelector('[data-model="'+k+'-'+(S.types[k]-1)+'"]'); if(inp){ inp.scrollIntoView({block:'nearest',behavior:REDUCE?'auto':'smooth'}); } } }
    else if(d.tab){ S.tab=d.tab; render(); }
    else if(d.pkg){ const [k,i]=S.tab.split('-'); if(k!=='van'){ units().forEach(u=>{ if(u.k!=='van') S.pkgs[u.k][u.i]=u.p; }); S.pkgs[k][+i]=d.pkg; S.pkg[k]=d.pkg; }
      // gå automatisk videre til næste bil, så man kan vælge dens vask
      const ids=units().map(u=>u.k+'-'+u.i), nx=ids.indexOf(S.tab)+1; if(nx>0&&nx<ids.length){ S.tab=ids[nx]; render(); const tb=document.querySelector('.bk-tabs'); if(tb) tb.scrollIntoView({behavior:REDUCE?'auto':'smooth',block:'center'}); return; }
      // sidste (eller eneste) bil: vis valget et øjeblik og gå så videre til næste trin
      render(); const st=S.step; setTimeout(()=>{ if(S.step===st&&valid(S.step)) go(S.step+1); },REDUCE?0:450); }
    else if(d.add){ S[d.add]=!S[d.add]; render(); }
    else if(d.iv){ S.interval=d.iv; render(); }
    else if(d.mon){ calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+(+d.mon),1,12); render(); }
    else if(d.day){ S.date=new Date(d.day+'T12:00:00'); S.udvMsg=''; if(noMorning()&&S.time==='Formiddag') S.time=''; const sp=special(S.date); if(sp) S.time=sp; else if(S.time&&S.time!=='Formiddag'&&S.time!=='Eftermiddag') S.time=''; render(); }
    else if(d.time){ S.time=S.time===d.time?'':d.time; render(); }
    else if(d.pay){ S.pay=d.pay; render(); }
    else return;
    // behold fokus på knappen efter genopbygning
    const sel2=Object.keys(d).map(k=>'[data-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())+'="'+d[k]+'"]').join('');
    const nb=sel2&&stage.querySelector(sel2); if(nb) nb.focus({preventScroll:true});
    const er=$('bk-err'); if(er&&!er.hidden) valid(S.step);
  });

  render(false);
})();
