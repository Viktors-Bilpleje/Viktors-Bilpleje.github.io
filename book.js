// Booking i fire trin:
// Din bil og vask → Tilvalg og tidspunkt → Dine oplysninger → Tjek og send.
// Hvert trin består af en eller flere dele (parts), som har deres egen visning i V og deres eget tjek i CHECKS.
// Til sidst skrives en SMS til Viktor, som kunden selv sender (siden sender aldrig selv noget).
// Enkeltvask og fast vaskeaftale er samme forløb: kunden vælger på trin 2, hvor ofte bilen skal vaskes (S.fast og S.interval).
// Links kan vælge fast vask på forhånd: book.html?fast=1&pakke=fuld&interval=2. Den gamle adresse fast-book.html sender videre hertil.
// Bookingbeskeden (smsBody) læses også af Viktors egen app. Behold linjernes begyndelser, fx "Antal biler:" og "Dato:".
// Priser, tillæg, kørsel og kampagner kommer fra prisdata.js.
(function(){
  const app=document.getElementById('bk'); if(!app||!window.VB) return;
  const WELCOME=VB.welcomeActive();
  const PHONE='+4561302294';
  const MAIL='viktorbilpleje@gmail.com';
  // FØRSTE LEDIGE DAG: ret datoen her, når der er fuldt booket (år-måned-dag)
  const FIRST_FREE='2026-12-01';
  // DAGE MED KUN TID TIL UDVENDIG VASK: kan kun vælges, når hele bestillingen er Standard Udvendig (år-måned-dag)
  const ONLY_UDV=[];
  // DAGE UDEN FORMIDDAG: kun eftermiddag (fra kl. 12.30) kan vælges (år-måned-dag)
  const NO_MORNING=['2026-12-20'];
  // FULDT BOOKEDE DAGE: kan ikke vælges til nogen vask (år-måned-dag)
  const BOOKED=['2026-12-05','2026-12-06','2026-12-12','2026-12-13','2026-12-19','2026-12-20','2026-12-26','2026-12-27','2026-12-28','2027-01-02','2027-01-03','2027-01-30','2027-02-14','2027-02-15','2027-02-16','2027-02-17','2027-02-18'];
  // DAGE MED ÉN FAST TID: kan vælges uanset ugedag, og kun med tiden herunder (år-måned-dag)
  const SPECIAL={'2026-12-28':'Kl. 10–13','2027-01-02':'Kl. 10–13','2027-01-03':'Kl. 10–13'};
  // DAGE MED ÉN TID TIL ÉN ENKELT VASK: kun 1 bil med Standard Indvendig, Standard Udvendig eller Premium Udvendig (år-måned-dag)
  const SINGLE={'2026-12-08':'Kl. 13'};
  // HVERDAGE: Standardvask og Premiumvask på 1–2 biler kan bookes mandag–fredag fra denne dato. Viktor vasker 2 biler samme dag på hverdage,
  // så bestiller man kun 1 bil, bliver dagen først bekræftet, når en anden kunde også har booket (år-måned-dag)
  const WEEKDAY_FROM='2027-01-04';
  const WEEKDAY_TIME='Kl. 9–16';
  // INDVENDIG RENGØRING PÅ HVERDAGE: sæt til true, når Standard Indvendig også må bookes mandag–fredag.
  // Reglen om 1–2 biler og teksterne i bookingen følger selv med. Ret også svaret "Hvornår kan du komme?" på forsiden (index.html, to steder).
  const WEEKDAY_IND=false;
  const WEEKDAY_PKGS=WEEKDAY_IND?['fuld','voks','ind']:['fuld','voks'];
  const WEEKDAY_TXT=()=>WEEKDAY_IND&&!FAST()?'Standardvask, Premiumvask eller Standard Indvendig':'Standardvask eller Premiumvask';
  // Januar og februar er åbne efter de almindelige regler (også søndage).
  const REDUCE=matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TYPES={
    car:{name:'Personbil', short:'Personbil', desc:'3- og 5-dørs biler og stationcars', ic:'<path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/>'},
    big:{name:'Stor bil', short:'Stor bil', desc:'7-personers, store SUV’er og pickups', ic:'<path d="M3 16h18v-4l-2-4H9L6 12H3z"/><circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/><path d="M9 8v4M14 8v4"/>'},
    van:{name:'Varevogn', short:'Varevogn', desc:'Kun indvendig vask af førerkabinen', ic:'<path d="M2 16V7h12v9M14 10h4l3 3v3h-7"/><circle cx="6.5" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>'}
  };
  const PK={
    udv:{name:'Standard Udvendig', desc:'Til dig, der vil have en ren bil udenpå.', dur:'ca. 30 min – 1 time', min:45,
      list:['Forvask i to trin med aktivt skum','Insektfjerner','Fælgrens og vask af dæksider','Skånsom håndvask med mikrofiberhandske','Ingen roterende børster','Dørkarme og tankdæksel','Ruder pudset udvendigt','Håndtørring med mikrofiber'],
      ic:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'},
    uvoks:{name:'Premium Udvendig', desc:'Udvendig håndvask med voks og glans.', dur:'ca. 30 min – 1 time + voks', min:75,
      list:['Alt fra Standard Udvendig','Et lag voks på lakken','Dækshine på dækkene','Glasforsegling af ruderne'],
      ic:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>'},
    ind:{name:'Standard Indvendig', desc:'Til dig, der vil have en ren og frisk kabine.', dur:'ca. 1–2 timer', min:90,
      list:['Oprydning af småt affald','Støvsugning af gulv, sæder, måtter og bagagerum','Aftørring af instrumentbræt, døre og paneler','Dørkarme, dørtrin og pedaler','Rat, gearstang og håndtag desinficeret','Lette pletter i sæderne','Ruder indvendigt'],
      ic:'<path d="M7 20v-3h10v3"/><path d="M8 17V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v11"/><path d="M5 12h3M16 12h3"/>'},
    fuld:{name:'Standardvask', desc:'Hele bilen, indvendigt og udvendigt.', dur:'ca. 2–3 timer', min:150,
      list:['Alt fra Standard Udvendig','Alt fra Standard Indvendig','Billigere end hver for sig'],
      ic:'<path d="M5 16h14l-1.5-5.5A2 2 0 0 0 15.6 9H8.4a2 2 0 0 0-1.9 1.5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/><path d="M3 13h2M19 13h2"/>'},
    voks:{name:'Premiumvask', desc:'Komplet vask med ekstra beskyttelse.', dur:'ca. 2–3 timer + voks', min:180, hot:'Ekstra beskyttelse',
      list:['Alt fra Standardvask','Et lag voks på lakken','Dækshine på dækkene','Glasforsegling af ruderne','Læderpleje, hvis bilen har lædersæder eller læderinteriør'],
      ic:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'}
  };
  const PRICES=VB.PRICES, FEES=VB.FEES;
  const PKG_ORDER=['fuld','voks','udv','uvoks','ind'];
  const IV=VB.FAST.intervals;
  const VAN_DUR='ca. 1–1½ time';

  const STEPS=[
    {key:'vask', parts:['bil','pakke'], label:'Din bil og vask', title:'Din bil og vask', sub:'Vælg din bil, og hvor grundigt den skal vaskes.'},
    {key:'valg', parts:['aftale','tilvalg','tid'], label:'Tilvalg og tidspunkt', title:'Tilvalg og tidspunkt', sub:'Vælg det, der passer til din bil, og hvornår jeg skal komme.'},
    {key:'info', parts:['sted','info'], label:'Dine oplysninger', title:'Dine oplysninger', sub:'Så ved jeg, hvem du er, og hvor bilen står.'},
    {key:'sum', parts:['sum'], label:'Tjek og send', title:'Næsten færdig', sub:'Tjek dine oplysninger, og send den færdige besked til mig. Husk at trykke send i din SMS-app. Jeg vender tilbage og bekræfter tidspunktet og den endelige pris.'}
  ];

  // ---------- tilstand ----------
  const q=new URLSearchParams(location.search);
  const startFast=q.get('fast')==='1'; // et link til fast vask kan kun have en vask med, som fast vask gælder for
  const urlPkg=(startFast?VB.FAST.pkgs:PKG_ORDER).includes(q.get('pakke'))?q.get('pakke'):'';
  const startPkg=urlPkg||PKG_ORDER[0];
  const startType=Object.hasOwn(TYPES,q.get('bil')||'')&&!(startFast&&q.get('bil')==='van')?q.get('bil'):'car';
  const startIv=IV.some(x=>x.k===q.get('interval'))?q.get('interval'):'';
  const S={
    types:{car:0,big:0,van:0}, pkg:{car:startPkg,big:startPkg,van:'ind'}, pkgs:{car:[],big:[],van:[]}, models:{car:[],big:[],van:[]}, newField:{car:-1,big:-1,van:-1}, tab:startType,
    first:false, flex:q.get('fleksibel')==='1', nohose:false, dirty:false, dirtyN:0, last:startPkg, msg:'', dog:false, platin:false, fast:startFast, interval:startIv, km:'', accept:false,
    date:null, time:'', wish:'', street:'', zip:'', city:'', name:'', note:'', src:'', camp:true, pay:'Kontant',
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
  // Hver bil kan have sin egen vask: pkgOf(type, nr) giver bilens pakke
  const pkgOf=(k,i)=>{ if(k==='van') return 'ind'; const p=S.pkgs[k][i]||S.pkg[k]; return PKG_ORDER.includes(p)?p:PKG_ORDER[0]; };
  const units=()=>sel().flatMap(k=>Array.from({length:S.types[k]},(_,i)=>({k,i,p:pkgOf(k,i)})));
  // Fast vask gælder kun Standardvask og Premiumvask og ikke varevogne. Skifter kunden til en anden vask, bliver bestillingen til én vask,
  // og skifter kunden tilbage, står intervallet der stadig.
  const fastOk=()=>sel().length>0&&units().every(u=>u.k!=='van'&&VB.FAST.pkgs.includes(u.p));
  const FAST=()=>S.fast&&fastOk();
  // Medlemskort: en gratis vask er en Standardvask (eller Premiumvask mod tillæg) og kan ikke bruges sammen med fast vask
  const platinOk=()=>!FAST()&&units().some(u=>u.k!=='van'&&VB.FAST.pkgs.includes(u.p));
  const platin=()=>S.platin&&platinOk();
  // Så mange af bilerne er ekstra beskidte (alle, indtil kunden vælger et andet antal)
  const dirtyN=()=>S.dirty?Math.min(S.dirtyN||cars(),cars()):0;
  // Vand og strøm følger den fælles regel i prisdata.js: kun biler med udvendig eller komplet vask skal bruge vandslange
  const hoseCars=()=>units().filter(u=>VB.needsHose(u.p)).length;
  const inOnly=()=>cars()-hoseCars();
  const ready=()=>hoseCars()&&!S.nohose?VB.READY.ud+(inOnly()?' Indvendig rengøring kræver kun strøm.':''):VB.READY.ind;
  const hasInside=()=>units().some(u=>u.p!=='udv'&&u.p!=='uvoks');
  const WD=['søndag','mandag','tirsdag','onsdag','torsdag','fredag','lørdag'], MO=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
  const dayTxt=d=>WD[d.getDay()][0].toUpperCase()+WD[d.getDay()].slice(1)+' d. '+d.getDate()+'. '+MO[d.getMonth()];
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const firstFree=new Date(FIRST_FREE+'T12:00:00');
  const today=new Date(VB.today()+'T12:00:00');
  const minDay=new Date(Math.max(firstFree, new Date(today.getFullYear(),today.getMonth(),today.getDate()+1,12).getTime()));
  // Vask hjemme hos Viktor: ingen adresse nødvendig, når alle biler skal have udvendig eller komplet vask.
  // Biler med kun indvendig rengøring (også varevogne) kan gøres rene hos kunden, så dér skal adressen stadig bruges.
  const atViktor=()=>S.nohose&&hoseCars()>0&&!inOnly();
  const onlyUdv=()=>sel().length>0 && units().every(u=>u.p==='udv');
  const udvDay=d=>ONLY_UDV.includes(iso(d));
  const noMorning=()=>!!(S.date&&NO_MORNING.includes(iso(S.date)));
  const wkOk=()=>sel().length>0&&!S.types.van&&units().every(u=>WEEKDAY_PKGS.includes(u.p))&&cars()<=2;
  const multiPrem=wkOk;
  const wkday=d=>d.getDay()>=1&&d.getDay()<=5&&iso(d)>=WEEKDAY_FROM&&!SPECIAL[iso(d)];
  const singleOk=()=>sel().length>0&&!S.types.van&&cars()===1&&units().every(u=>u.p==='udv'||u.p==='ind'||u.p==='uvoks');
  const singleDay=d=>!!SINGLE[iso(d)];
  const special=d=>SPECIAL[iso(d)]||(singleDay(d)&&singleOk()?SINGLE[iso(d)]:undefined)||(wkday(d)&&multiPrem()?WEEKDAY_TIME:undefined);
  // Lukket periode: indstilles kun i prisdata.js (VB.LUKKET)
  const LUK=VB.lukket&&VB.lukket(), lukket=d=>!!LUK&&iso(d)>=LUK.fra&&iso(d)<=LUK.slut, dm=s=>{ const d=new Date(s+'T12:00:00'); return d.getDate()+'. '+MO[d.getMonth()]; };
  // Teksten vises først, når den er nyttig: 30 dage før perioden, eller når kunden bladrer til en måned med lukkede dage
  const lukNaer=(y,m)=>{ if(!LUK) return false; const k=y===undefined?'':y+'-'+String(m+1).padStart(2,'0'); return k&&k>=LUK.fra.slice(0,7)&&k<=LUK.slut.slice(0,7)||iso(new Date(today.getFullYear(),today.getMonth(),today.getDate()+30))>=LUK.fra; };
  const lukTxt=()=>LUK?'Der er ingen ledige tider '+(LUK.fra<=iso(today)?'':'fra '+dm(LUK.fra)+' ')+'til og med '+dm(LUK.slut)+'. Du kan booke en dag fra '+dm(LUK.igen)+'.':'';
  const isFree=d=>d>=minDay && !lukket(d) && !BOOKED.includes(iso(d)) && (!!special(d) || ((d.getDay()===6||d.getDay()===0) && (!udvDay(d)||onlyUdv())));
  // Næste dag, der kan vælges til netop denne bestilling. Kommer kun fra kalenderens egne regler og fuldt bookede dage herover.
  const nextFree=()=>{ for(let i=0;i<120;i++){ const d=new Date(minDay.getFullYear(),minDay.getMonth(),minDay.getDate()+i,12); if(isFree(d)) return d; } return null; };
  const startDay=lukket(minDay)?new Date(LUK.igen+'T12:00:00'):minDay;
  let calMonth=new Date(startDay.getFullYear(),startDay.getMonth(),1,12);

  // ---------- husk valgene i denne fane ----------
  // Så intet går tabt ved tilbage-knappen, genindlæsning eller når SMS-appen har været åbnet. Slettes, når fanen lukkes.
  const KEY='vb-booking', KEY_ME='vb-kontakt', ME=['street','zip','city','km','name','note','src','pay'];
  const KEEP=['types','pkg','pkgs','models','tab','first','flex','nohose','camp','dirty','dirtyN','last','dog','platin','fast','interval','time','wish','step','reached'];
  const read=k=>{ try{ return JSON.parse(sessionStorage.getItem(k))||null; }catch(e){ return null; } };
  function save(){
    try{
      const o={}; KEEP.forEach(k=>o[k]=S[k]); o.date=S.date?iso(S.date):'';
      const me={}; ME.forEach(k=>me[k]=S[k]);
      sessionStorage.setItem(KEY,JSON.stringify(o)); sessionStorage.setItem(KEY_ME,JSON.stringify(me));
    }catch(e){}
  }
  function forget(){ try{ sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY_ME); }catch(e){} }
  (function restore(){
    const o=read(KEY), me=read(KEY_ME);
    if(me) ME.forEach(k=>{ if(typeof me[k]==='string') S[k]=me[k]; });
    const nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type;
    const back=nav==='reload'||nav==='back_forward';
    const chosen=!!urlPkg||(q.get('bil')==='van'&&!startFast);
    if(o){
      // Et nyt valg fra prissiden gælder frem for den gamle bil og vask, men resten af bestillingen huskes
      const fresh=!back&&(chosen||TYPES[q.get('bil')]);
      KEEP.forEach(k=>{ if(o[k]!==undefined&&!(fresh&&['types','pkg','pkgs','models','tab','step','reached'].includes(k))) S[k]=o[k]; });
      // Kun vasken er valgt på ny: behold bilerne, og giv dem den nye vask
      if(fresh&&!TYPES[q.get('bil')]&&o.types&&!o.types.van){ S.types=o.types; S.models=o.models; S.tab=o.tab; }
      Object.keys(S.types).forEach(k=>{ if(!TYPES[k]) S.types[k]=0; });
      if(!back&&q.has('foerste')) S.first=q.get('foerste')==='1';
      if(!WELCOME) S.first=false;
      // Et link siger selv, om det er fast vask. Uden et valg i linket gælder det, kunden valgte sidst
      const antal=x=>x?Object.values(x).reduce((a,n)=>a+n,0):0;
      if(fresh&&antal(o.types)>1&&cars()===1) S.msg='Bestillingen gælder nu 1 bil. Skal flere biler vaskes, så tryk Ret og tilføj dem.';
      if(!back&&(fresh||startFast)){ S.fast=startFast; if(startIv) S.interval=startIv; }
      const d=o.date?new Date(o.date+'T12:00:00'):null;
      if(!back&&q.get('fleksibel')==='1') S.flex=true;
      if(S.flex){ S.date=null; S.time=''; }
      else if(d&&isFree(d)){ S.date=d; calMonth=new Date(d.getFullYear(),d.getMonth(),1,12); } else { if(d) S.udvMsg=dayTxt(d)+' kan ikke vælges til den vask, så datoen er fjernet. Vælg en anden dag.'; S.time=''; S.step=Math.min(S.step,1); S.reached=Math.min(S.reached,1); }
      if(!fresh) return;
    }
    // Bil og vask er valgt på prissiden: gå direkte til tilvalg og tidspunkt
    if(chosen&&TYPES[q.get('bil')]) S.step=S.reached=1;
  })();

  function lines(){
    const G={}; units().forEach(u=>{ const id=u.k+'|'+u.p; const g=G[id]=G[id]||{k:u.k,p:u.p,n:0,ms:[]}, m=(S.models[u.k][u.i]||'').trim(); g.n++; if(m) g.ms.push(m); });
    const L=Object.values(G).map(({k,p,n,ms})=>{ const price=PRICES[k][p]*n;
      return {k,p,n,ms,price,label:(n>1?n+' × ':'')+TYPES[k].short, pkg:PK[p].name, dur:k==='van'?VAN_DUR:PK[p].dur}; });
    const wash=L.reduce((a,l)=>a+l.price,0);
    const disc=S.first&&WELCOME&&!FAST()?Math.round(wash*VB.WELCOME.pct/100):0;
    const hose=S.nohose?FEES.nohose*hoseCars():0; // aldrig for biler, der kun skal gøres rene indvendigt
    const dirty=FEES.dirty*dirtyN();
    // Kørsel: én gang pr. besøg, ikke pr. bil. Ingen kørsel, når bilen vaskes hjemme hos Viktor.
    const kmN=kmNum();
    const kmSet=!atViktor()&&String(S.km).trim()!==''&&isFinite(kmN)&&kmN>=0;
    const drive=kmSet?VB.driveFee(kmN):0;
    // Fast vask: rabat på selve vasken fra anden vask (ikke kørsel og tillæg)
    const fastWash=L.reduce((a,l)=>a+VB.fastPrice(PRICES[l.k][l.p])*l.n,0);
    return {L,wash,disc,hose,dirty,drive,kmSet,fastWash,total:wash-disc+hose+dirty+drive};
  }
  function durTxt(){
    const m=units().reduce((a,u)=>a+(u.k==='van'?75:PK[u.p].min),0);
    const h=Math.round(m/30)/2; return 'ca. '+String(h).replace('.',',')+' '+(h===1?'time':'timer');
  }

  // ---------- skelet ----------
  app.innerHTML=
    '<ol class="bk-prog" id="bk-prog" aria-label="Trin"></ol>'+
    '<p class="bk-where" id="bk-where" role="status"></p>'+
    '<div class="bk-bar" aria-hidden="true"><span id="bk-bar"></span></div>'+
    '<div class="bk-stage" id="bk-stage" tabindex="-1"></div>'+
    '<div class="bk-foot" id="bk-foot">'+
      '<p class="bk-calc" id="bk-calc"></p>'+
      '<button type="button" class="bk-back" id="bk-back">'+svg('<path d="M15 5l-7 7 7 7"/>',18,2.4)+'<span>Tilbage</span></button>'+
      '<div class="bk-total"><span id="bk-total-l"></span><b class="mono" id="bk-total"></b></div>'+
      '<button type="button" class="bk-next" id="bk-next">Fortsæt'+svg('<path d="M9 5l7 7-7 7"/>',18,2.4)+'</button>'+
      '<a class="bk-next bk-send" id="bk-send" href="sms:'+PHONE+'" hidden>'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'Åbn færdig SMS</a>'+
    '</div>';
  const $=id=>document.getElementById(id);
  // Bundlinjens højde skifter med prisens forklaring. Siden får altid plads nok under sig, så ingen felter dækkes.
  if('ResizeObserver' in window) new ResizeObserver(()=>document.documentElement.style.setProperty('--foot',$('bk-foot').offsetHeight+'px')).observe($('bk-foot'));
  const prog=$('bk-prog'), stage=$('bk-stage'), back=$('bk-back'), next=$('bk-next'), send=$('bk-send');
  prog.innerHTML=STEPS.map((s,i)=>'<li><button type="button" data-i="'+i+'"><span class="bk-num" aria-hidden="true">'+(i+1)+'</span><span class="bk-lbl">'+s.label+'</span></button></li>').join('');
  prog.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const i=+b.dataset.i; if(i<=S.reached) jump(i); });

  // ---------- trin ----------
  function head(s){ return '<div class="bk-head"><h2>'+s.title+'</h2><p>'+s.sub+'</p></div>'; }
  // Overskrift til de dele, et trin består af
  const PART={
    bil:()=>['Hvilken bil skal vaskes?','Du kan vælge flere biler på samme bestilling.'],
    pakke:()=>['Vælg din vask',''],
    aftale:()=>['Hvor ofte skal bilen vaskes?',''],
    tilvalg:()=>['Tilvalg','Vælg det, der passer. Ellers går du bare videre til datoen.'],
    tid:()=>[FAST()?'Hvornår skal den første vask være?':'Hvornår passer det dig?',FAST()?'De næste vaske aftaler vi sammen.':''],
    sted:()=>['Hvor står bilen?',''], info:()=>['Hvem er du?',''], sum:()=>null
  };
  const partsOf=s=>s.parts.filter(p=>!(p==='sted'&&atViktor())&&!(p==='aftale'&&!fastOk()));
  const stepHtml=s=>partsOf(s).map(p=>{ const h=PART[p](); return '<section class="bk-part bk-'+p+'">'+(h?'<div class="bk-part-h"><h3>'+h[0]+'</h3>'+(h[1]?'<p>'+h[1]+'</p>':'')+'</div>':'')+V[p]()+'</section>'; }).join('');
  // Det, kunden allerede har valgt, med mulighed for at rette det
  const washTxt=()=>lines().L.map(l=>l.label+': '+l.pkg).join(', ');
  const FLEX='Fleksibel dato', FLEX_TXT='Jeg kontakter dig og finder en dag, hvor tidspunktet og vejret passer.';
  const whenTxt=()=>S.flex?FLEX+(S.wish.trim()?', '+esc(S.wish.trim()):''):(S.date?dayTxt(S.date):'')+(S.time?', '+S.time.toLowerCase():(S.wish.trim()?', '+esc(S.wish.trim()):''));
  function chosenBox(){
    if(S.step===0||S.step===3) return '';
    const msg=S.msg?'<p class="bk-hint bk-klar" role="status">'+S.msg+'</p>':'';
    const row=(t,v,i)=>'<div class="bk-ch"><span><small>'+t+'</small><b>'+v+'</b></span><button type="button" class="bk-edit" data-go="'+i+'" aria-label="Ret '+t.toLowerCase()+'">Ret</button></div>';
    return '<div class="bk-chosen">'+row('Din vask',washTxt(),0)+(S.step>1?row('Tidspunkt',whenTxt(),1):'')+'</div>'+msg;
  }
  const V={};
  const errBox=(id,t)=>'<p class="bk-err" id="bk-err-'+id+'" role="alert" hidden>'+t+'</p>';
  // Biltyperne står som tre knapper ved siden af hinanden. Antal og model for de valgte biler kommer nedenunder.
  V.bil=()=>'<div class="bk-types">'+Object.entries(TYPES).map(([k,t])=>{ const n=S.types[k];
      return '<button type="button" class="bk-tile'+(n?' on':'')+'" data-type="'+k+'" aria-pressed="'+(n>0)+'"><span class="bk-tic">'+svg(t.ic,26,1.8)+'</span><b>'+t.name+'</b><span class="bk-tick">'+svg(CHECK,12,3.4)+'</span></button>'; }).join('')+'</div>'+
    (S.types.big&&S.types.van?'':'<p class="bk-hint bk-bilinfo">'+[S.types.big?'':'Vælg Stor bil til 7-personers biler, store SUV’er og pickups.',S.types.van?'':'I varevogne vasker jeg kun førerkabinen indvendigt.'].filter(Boolean).join(' ')+'</p>')+
    '<div class="bk-valgte">'+Object.entries(TYPES).filter(([k])=>S.types[k]).map(([k,t])=>{ const n=S.types[k];
      return '<div class="bk-type"><div class="bk-count"><span><b>'+t.name+'</b><small>'+t.desc+'</small></span><div class="bk-step"><button type="button" data-cnt="'+k+'" data-d="-1" aria-label="Én færre">−</button><b>'+n+'</b><button type="button" data-cnt="'+k+'" data-d="1" aria-label="Én mere">+</button></div></div>'+modelFields(k)+'</div>'; }).join('')+'</div>'+
    errBox('bil','Vælg mindst én bil.');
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
    const us=units(); if(!us.length) return '<p class="bk-hint">Vælg først en bil herover.</p>'; const ids=us.map(u=>u.k+'-'+u.i); if(!ids.includes(S.tab)) S.tab=ids.find(x=>x.startsWith(S.tab+'-'))||ids[0];
    const [k,ci]=S.tab.split('-'), i=+ci, keys=k==='van'?['ind']:PKG_ORDER;
    const tabs=us.length>1?'<p class="bk-hint">Hver bil kan få sin egen vask. Vælg bilen herunder, og vælg så vasken.</p><div class="bk-tabs" role="tablist">'+us.map(u=>{ const id=u.k+'-'+u.i, nm=(S.models[u.k][u.i]||'').trim(); return '<button type="button" role="tab" data-tab="'+id+'" aria-selected="'+(id===S.tab)+'">'+esc(nm||TYPES[u.k].short+(S.types[u.k]>1?' '+(u.i+1):''))+'<small>'+PK[u.p].name+'</small></button>'; }).join('')+'</div>':'';
    return tabs+'<div class="bk-pkgs'+(keys.length===1?' one':'')+'">'+keys.map(p=>{ const P=PK[p], on=pkgOf(k,i)===p, price=PRICES[k][p], off=S.first&&WELCOME;
      return '<div class="bk-pk'+(on?' on':'')+'"><button type="button" class="bk-pk-main" data-pkg="'+p+'" aria-pressed="'+on+'">'+
        '<span class="bk-pk-top"><b>'+P.name+'</b>'+(P.hot?'<span class="bk-badge">'+P.hot+'</span>':'')+'</span><small>'+P.desc+'</small>'+
        '<span class="bk-price mono">'+(off?'<s>'+kr(price)+'</s> ':'')+kr(off?price-Math.round(price*VB.WELCOME.pct/100):price)+'</span>'+(off?'<span class="saves">Du sparer '+kr(Math.round(price*VB.WELCOME.pct/100))+' på første vask</span>':'')+(S.fast&&k!=='van'&&VB.FAST.pkgs.includes(p)?'<span class="bk-fastp">Fra anden vask <b class="mono">'+kr(VB.fastPrice(price))+'</b> (−'+VB.FAST.pct+' %)</span><span class="saves">Du sparer '+kr(VB.fastDiff(price))+' pr. vask fra anden vask</span>':'')+'<span class="bk-dur">'+(k==='van'?VAN_DUR+', kun førerkabinen':P.dur)+'</span>'+
        '<span class="bk-pk-btn">'+(on?svg(CHECK,16,3)+'Valgt':'Vælg '+P.name)+'</span></button>'+
        '<details class="bk-inc"><summary>Se alt, der er inkluderet</summary><ul>'+P.list.map(x=>'<li>'+svg(CHECK,14,3)+x+'</li>').join('')+'</ul></details></div>'; }).join('')+'</div>'+
      (S.fast&&!fastOk()?'<p class="bk-hint bk-klar" role="status">Fast vask kan kun vælges til Standardvask og Premiumvask, og ikke til varevogne. Din bestilling gælder derfor én vask.</p>':'')+'<p class="bk-hint bk-klar">'+VB.ready(pkgOf(k,i))+'</p>'+(k==='van'?'':'<p class="bk-hint">Almindeligt snavs er inkluderet. Er bilen ekstra beskidt'+(pkgOf(k,i)==='udv'||pkgOf(k,i)==='uvoks'?'':', eller er der hundehår')+', kan der komme et tillæg. Det vælger du i næste trin.</p>');
  };
  const lastDayTxt=(()=>{ const d=new Date(VB.WELCOME.lastDay+'T12:00:00'); return d.getDate()+'. '+MO[d.getMonth()]+' '+d.getFullYear(); })();
  const ADD=[
    {k:'first', t:'Det er vores første vask', d:VB.WELCOME.pct+' % rabat på selve vasken. Én gang pr. husstand. Gælder til og med '+lastDayTxt+'.', p:()=>'−'+VB.WELCOME.pct+' %', hide:()=>!WELCOME||FAST()},
    {k:'nohose', t:'Vi har ingen vandslange', d:()=>(inOnly()?'Gælder '+(hoseCars()>1?'de '+hoseCars()+' biler':'den bil')+', der skal vaskes udvendigt. Den vask foregår hjemme hos mig i Blistrup. Indvendig rengøring kræver kun strøm.':(cars()>1?'Bilerne':'Bilen')+' vaskes hjemme hos mig i Blistrup.')+' Jeg skriver adressen til dig på SMS, når vi kommer tættere på datoen.', p:()=>'+'+kr(FEES.nohose)+(hoseCars()>1?' pr. bil':''), hide:()=>!hoseCars()},
    {k:'dirty', t:'Bilen er ekstra beskidt', d:'Meget mudder og jord. <a href="priser.html#beskidt">Se eksempel</a>', p:()=>'+'+kr(FEES.dirty)+(cars()>1?' pr. bil':'')},
    {k:'dog', t:'Der er hundehår i bilen', d:'Kun ved indvendig vask. Tillægget afhænger af mængden.', p:()=>'Op til +'+kr(FEES.dogMax), hide:()=>!hasInside()},
    {k:'platin', t:'Jeg vil bruge min gratis vask', d:'Til dig med 6 stempler på medlemskortet. Jeg tjekker kortet og trækker vasken fra prisen.', p:()=>'', hide:()=>!platinOk()}
  ];
  const ivName=()=>{ const x=IV.find(i=>i.k===S.interval); return x?x.name:''; };
  // Samme tekst som kassen "Er du i tvivl om prisen?" på prissiden
  const ASK=encodeURIComponent('Hej Viktor. Jeg vil gerne have en vurdering af, hvilken vask der passer til min bil. Jeg vedhæfter et par billeder.');
  const askBox='<div class="ask ask-s"><p class="ask-t"><b>Er du i tvivl om prisen?</b> Send et par billeder af bilen, så vurderer jeg, om der kommer et tillæg. Du vedhæfter selv billederne i beskeden.</p><div class="ask-b"><a class="bk-ghost" href="sms:'+PHONE+'?&amp;body='+ASK+'">Send billeder på SMS</a><a class="ask-m" href="mailto:'+MAIL+'?subject='+encodeURIComponent('Vurdering af min bil')+'&amp;body='+ASK+'">Send via mail</a></div></div>';
  // Ét spørgsmål dækker både enkeltvask og fast vask
  V.aftale=()=>{
    const T=lines(), on=k=>k?S.fast&&S.interval===k:!S.fast;
    const btn=(k,b,s)=>'<button type="button" data-iv="'+k+'" aria-pressed="'+on(k)+'"'+(on(k)?' class="on"':'')+'><b>'+b+'</b><small>'+s+'</small></button>';
    return '<div class="bk-times bk-iv" role="group" aria-label="Hvor ofte skal bilen vaskes?">'+btn('','Én gang',kr(T.wash))+IV.map(x=>btn(x.k,x.name,kr(T.fastWash)+' fra anden vask')).join('')+'</div>'+errBox('iv','Vælg, hvor ofte bilen skal vaskes.')+
      '<p class="bk-hint">'+(S.fast?'Første vask koster '+kr(T.wash)+' Rabatten gælder ikke tillæg og kørsel. ':'')+'Fast vask er uden binding. <a href="fast-vask.html">Sådan fungerer det</a></p>';
  };
  V.tilvalg=()=>    '<div class="bk-adds">'+ADD.filter(a=>!(a.hide&&a.hide())).map(a=>'<button type="button" class="bk-add'+(S[a.k]?' on':'')+'" data-add="'+a.k+'" aria-pressed="'+S[a.k]+'"><span class="bk-plus">'+svg(S[a.k]?CHECK:'<path d="M12 6v12M6 12h12"/>',16,2.6)+'</span><span class="bk-add-t"><b>'+a.t+'</b><small>'+(typeof a.d==='function'?a.d():a.d)+'</small></span><span class="bk-add-p mono">'+a.p()+'</span></button>').join('')+'</div>'+
    (S.dirty&&cars()>1?'<div class="bk-count bk-dirtyn"><span>Hvor mange biler er ekstra beskidte?</span><div class="bk-step"><button type="button" data-dirtyn="-1" aria-label="Én færre beskidt bil">−</button><b aria-live="polite">'+dirtyN()+'</b><button type="button" data-dirtyn="1" aria-label="Én mere beskidt bil">+</button></div></div>':'')+
    askBox;
  // Reglerne for hverdage vises, før datoen vælges
  function weekdayNote(){
    const w=new Date(WEEKDAY_FROM+'T12:00:00'), from=today<w?' fra '+w.getDate()+'. '+MO[w.getMonth()]:'';
    if(!wkOk()) return 'Du kan vælge lørdage og søndage. Hverdage'+from+' kan vælges, når du bestiller '+WEEKDAY_TXT()+' til 1 eller 2 biler. Passer det ikke, så <a href="sms:'+PHONE+'">skriv en SMS til mig</a>.';
    return '<b>Du kan også vælge en hverdag'+from+'.</b> På hverdage vasker jeg 2 biler samme dag. '+(cars()===2?'Dine 2 biler passer præcis. Jeg bekræfter dagen på SMS.':'Har du 1 bil, bliver dagen først bekræftet, når en anden kunde også har booket. Jeg skriver til dig på SMS.');
  }
  V.tid=()=>{
    const y=calMonth.getFullYear(), m=calMonth.getMonth();
    const first=new Date(y,m,1,12), start=(first.getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    const prevOk=new Date(y,m,0,12)>=minDay;
    let cells=''; for(let i=0;i<start;i++) cells+='<span></span>';
    for(let d=1;d<=days;d++){ const dt=new Date(y,m,d,12), ok=isFree(dt), on=S.date&&iso(S.date)===iso(dt);
      const u=udvDay(dt)&&dt>=minDay, bk=BOOKED.includes(iso(dt))||lukket(dt);
      cells+='<button type="button" class="'+(on?'on':'')+(u?' udv':'')+(bk?' booked':'')+'" data-day="'+iso(dt)+'" '+(ok?'':'disabled')+' aria-label="'+dayTxt(dt)+(ok?(u?' (kun udvendig vask)':''):(u?' (kun ledig til udvendig vask)':(lukket(dt)?' (ingen ledige tider)':bk?' (fuldt booket)':' (optaget)')))+'">'+d+'</button>'; }
    const flex='<button type="button" class="bk-add bk-flex'+(S.flex?' on':'')+'" data-flex="1" aria-pressed="'+S.flex+'"><span class="bk-plus">'+svg(S.flex?CHECK:'<path d="M12 6v12M6 12h12"/>',16,2.6)+'</span><span class="bk-add-t"><b>Jeg er fleksibel med datoen</b><small>'+FLEX_TXT+'</small></span></button>';
    const vejr='<p class="bk-note bk-narrow">'+svg('<path d="M7 16a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7.5a3.5 3.5 0 0 1 .5 7"/><path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2"/>',18)+'<span><b>Hvis vejret forhindrer vasken, finder vi en ny tid uden ekstra omkostninger.</b> Det kan ske ved frost, sne, kraftig regn eller andre forhold, hvor det ikke er forsvarligt. Du får besked på SMS. Ved 0 °C eller koldere laver jeg kun indvendig vask, hvis det kan gøres forsvarligt, og den udvendige vask flyttes til en anden dag.'+(FAST()?' Flytter jeg på grund af vejret, beholder du din rabat.':'')+'</span></p>';
    if(S.flex) return flex+'<p class="bk-note bk-narrow bk-flexn"><span>Det er en forespørgsel. Din tid er først aftalt, når jeg har skrevet til dig, og vi er enige om dagen.'+(lukNaer()?' '+lukTxt():'')+'</span></p>'+
      '<label class="bk-field bk-narrow"><span>Hvad passer dig bedst? <i>(valgfri)</i></span><input id="f-wish" type="text" placeholder="Fx en lørdag eller søndag formiddag" value="'+esc(S.wish)+'"></label>'+vejr+errBox('tid','Vælg en dag og et tidspunkt.');
    const nf=nextFree();
    return (nf?'<p class="bk-nextfree"><span>Næste mulige dag i kalenderen: <b>'+dayTxt(nf)+'</b>'+(wkday(nf)&&cars()===1?' (bekræftes, når en bil mere er booket)':'')+'</span>'+(S.date&&iso(S.date)===iso(nf)?'':'<button type="button" class="bk-edit" data-near="'+iso(nf)+'">Vælg dagen</button>')+'</p>':'')+
      '<p class="bk-note warn">'+(firstFree>today?'<b>Fuldt booket indtil '+firstFree.getDate()+'. '+MO[firstFree.getMonth()]+'.</b> ':'')+(lukNaer(y,m)?'<b>'+lukTxt()+'</b> ':'')+weekdayNote()+'</p>'+flex+
      '<div class="bk-cal"><div class="bk-cal-h"><button type="button" data-mon="-1" aria-label="Forrige måned" '+(prevOk?'':'disabled')+'>'+svg('<path d="M15 5l-7 7 7 7"/>',18,2.4)+'</button><b>'+MO[m][0].toUpperCase()+MO[m].slice(1)+' '+y+'</b><button type="button" data-mon="1" aria-label="Næste måned">'+svg('<path d="M9 5l7 7-7 7"/>',18,2.4)+'</button></div>'+
      '<div class="bk-cal-w">'+['Ma','Ti','On','To','Fr','Lø','Sø'].map(w=>'<span>'+w+'</span>').join('')+'</div><div class="bk-cal-d">'+cells+'</div></div>'+
      (ONLY_UDV.some(x=>{const d=new Date(x+'T12:00:00'); return d>=minDay&&d.getMonth()===m&&d.getFullYear()===y;})?'<p class="bk-udv-note"><span class="bk-udv-dot"></span>'+ONLY_UDV.map(x=>{const d=new Date(x+'T12:00:00'); return d.getDate()+'. '+MO[d.getMonth()];}).join(', ')+': kun ledig til Standard Udvendig'+(NO_MORNING.includes(ONLY_UDV[0])?' fra kl. 12.30':'')+(onlyUdv()?'.':'. Vælg Standard Udvendig, hvis du vil have den dag.')+'</p>':'')+(S.udvMsg?'<p class="bk-err" style="display:block">'+S.udvMsg+'</p>':'')+
      '<div class="bk-times" role="group" aria-label="Tidspunkt">'+(S.date&&special(S.date)?(t=>'<button type="button" data-time="'+t+'" aria-pressed="'+(S.time===t)+'"'+(S.time===t?' class="on"':'')+'><b>'+t+'</b><small>'+(singleDay(S.date)?'kun Indvendig eller Udvendig til 1 bil':wkday(S.date)?(cars()===1?'hverdag, bekræftes når en bil mere er booket':'hverdag, jeg bekræfter på SMS'):'den eneste tid denne dag')+'</small></button>')(special(S.date)):['Formiddag','Eftermiddag'].map(t=>{ const off=t==='Formiddag'&&noMorning(); return '<button type="button" data-time="'+t+'" aria-pressed="'+(S.time===t)+'"'+(S.time===t?' class="on"':'')+(off?' disabled':'')+'><b>'+t+'</b><small>'+(off?'optaget denne dag':(t==='Formiddag'?'kl. 9–12':'kl. 12.30–16'))+'</small></button>'; }).join(''))+'</div>'+
      '<label class="bk-field bk-narrow"><span>Ønske til tidspunkt <i>(valgfri)</i></span><input id="f-wish" type="text" placeholder="Fx helst kl. 10" value="'+esc(S.wish)+'"></label>'+
      vejr+
      errBox('tid','Vælg en dag og et tidspunkt.');
  };
  V.sted=()=>'<div class="bk-form">'+
      '<label class="bk-field"><span>Adresse</span><input id="f-street" type="text" autocomplete="address-line1" placeholder="Fx Blistrup Hovedgade 1" value="'+esc(S.street)+'" aria-describedby="bk-err-sted"></label>'+errBox('sted','Skriv adressen, så jeg ved, hvor jeg skal køre hen.')+
      '<div class="bk-row"><label class="bk-field"><span>Postnr.</span><input id="f-zip" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="4" placeholder="3230" value="'+esc(S.zip)+'"></label>'+
      '<label class="bk-field"><span>By</span><input id="f-city" type="text" autocomplete="address-level2" placeholder="Græsted" value="'+esc(S.city)+'"></label></div>'+
      '<label class="bk-field bk-narrow"><span>Køreafstand fra Blistrup i km <i>(valgfri)</i></span><input id="f-km" type="text" inputmode="decimal" autocomplete="off" placeholder="Fx 14" value="'+esc(S.km)+'" aria-describedby="bk-km"></label>'+
      '<p class="bk-sm bk-km" id="bk-km" aria-live="polite">'+kmTxt()+'</p>'+
      '<p class="bk-note">'+svg('<path d="M3 12h7a3 3 0 0 1 3 3v1"/><path d="M13 16h3l3-3"/>',18)+'<span>'+ready()+' Kørsel er gratis op til '+VB.DRIVE.freeKm+' km fra Blistrup, derefter +'+kr(VB.DRIVE.stepFee)+' pr. påbegyndt '+VB.DRIVE.stepKm+' km (regnet i køreafstand, én gang pr. besøg).</span></p>'+
      '</div>';
  // Kørselstekst ud fra den indtastede afstand
  // "25 km" og "ca. 25" læses som 25
  const KM_MAX=100; // længere væk end det regner siden ikke selv kørslen ud
  function kmNum(){ const n=Number(String(S.km).trim().replace(/^(ca\.?|cirka)\s*/i,'').replace(/\s*(km\.?|kilometer)?\s*(ca\.?)?$/i,'').replace(/^(\d{1,3})\.(\d{3})$/,'$1$2').replace(',','.')); return n>KM_MAX?NaN:n; }
  function kmTxt(){
    const raw=String(S.km).trim(); if(!raw) return 'Kender du ikke afstanden, så lad feltet stå tomt. Jeg finder den og bekræfter kørselsprisen, før din tid er aftalt.';
    const km=kmNum(); if(!isFinite(km)||km<0) return /\d{3}/.test(raw)?'Det er langt fra Blistrup. Jeg bekræfter, om jeg kan komme, og hvad kørslen koster.':'Skriv helst afstanden som ét tal, fx 14. Ellers finder jeg den og bekræfter kørselsprisen.';
    const f=VB.driveFee(km); return f?'Kørsel: +'+kr(f)+' (én gang pr. besøg). Jeg bekræfter afstanden.':'Kørsel: gratis (op til '+VB.DRIVE.freeKm+' km).';
  }
  // Kom kunden fra et af Viktors egne kampagnelinks, kan kilden stå i beskeden. Kunden ser den og kan slå den fra.
  const CAMP=VB.campaign&&VB.campaign();
  const SRC=['Facebook','Google','En ven eller nabo','Jeg er kunde i forvejen','Et andet sted'];
  V.info=()=>'<div class="bk-form">'+
      '<label class="bk-field"><span>Dit navn</span><input id="f-name" type="text" autocomplete="name" placeholder="Fx Mette Hansen" value="'+esc(S.name)+'" aria-describedby="bk-err-info"></label>'+errBox('info','Skriv dit navn.')+
      '<label class="bk-field"><span>Besked til mig <i>(valgfri)</i></span><textarea id="f-note" rows="3" placeholder="Fx bilen står i carporten, eller der er sand i bagagerummet">'+esc(S.note)+'</textarea></label>'+
      '<label class="bk-field"><span>Hvor har du hørt om mig? <i>(valgfri)</i></span><select id="f-src"><option value="">Vælg</option>'+SRC.map(x=>'<option'+(S.src===x?' selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
      (CAMP?'<label class="bk-accept bk-camp'+(S.camp?' on':'')+'"><input type="checkbox" id="f-camp"'+(S.camp?' checked':'')+'><span>Skriv i beskeden, at du kom fra '+esc(CAMP.txt)+'. <small>Så kan jeg se, hvilke opslag der hjælper. Det er kun navnet på linket og ingen oplysninger om dig.</small></span></label>':'')+
      '<p class="bk-note">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'<span>Jeg svarer på det nummer, du sender SMS’en fra.</span></p>'+
      '</div>';
  const PLATIN_TXT='Din gratis vask er ikke trukket fra endnu. Det gør jeg, når jeg har tjekket, at kortet har 6 stempler. En Premiumvask koster '+kr(FEES.platinPremium)+' oveni. Tillæg og kørsel betaler du som normalt.';
  V.sum=()=>{
    const T=lines(); const ex=[];
    if(S.first&&T.disc) ex.push(['Første vask (−'+VB.WELCOME.pct+' %)','−'+kr(T.disc)]); if(T.hose) ex.push([(inOnly()?'Udvendig vask':'Vask')+' hjemme hos mig i Blistrup','+'+kr(T.hose)]);
    if(S.dirty) ex.push(['Ekstra beskidt'+(cars()>1?' ('+dirtyN()+' af '+cars()+' biler)':''),'+'+kr(T.dirty)]); if(S.dog&&hasInside()) ex.push(['Hundehår','op til +'+kr(FEES.dogMax)]); if(platin()) ex.push(['Gratis vask med medlemskort','Jeg tjekker kortet']);
    if(!atViktor()) ex.push(T.kmSet?['Kørsel ('+String(kmNum()).replace('.',',')+' km fra Blistrup)',T.drive?'+'+kr(T.drive):'0 kr.']:['Kørsel','Jeg bekræfter prisen']);
    const box=(h,rows,cls,go)=>'<section class="bk-box'+(cls?' '+cls:'')+'"><h3>'+h+(go===undefined?'':'<button type="button" class="bk-edit" data-go="'+go+'" aria-label="Ret '+h.toLowerCase()+'">Ret</button>')+'</h3>'+rows+'</section>';
    const row=(a,b,sub)=>'<div class="bk-li"><span>'+svg(CHECK,14,3)+'<b>'+a+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span class="mono">'+b+'</span></div>';
    const fastBox=FAST()?box('Fast vaskeaftale',
        row('Interval',ivName()||'Ikke valgt')+
        row('Første vask',kr(T.wash),'Normalpris')+
        row('Fra anden vask',kr(T.fastWash),VB.FAST.pct+' % rabat på selve vasken')+
        row('Du sparer pr. vask',kr(T.wash-T.fastWash),'Fra anden vask')+
        '<ul class="bk-terms">'+fastTerms().map(t=>'<li>'+t+'</li>').join('')+'</ul>'+
        '<label class="bk-accept'+(S.accept?' on':'')+'"><input type="checkbox" id="f-accept"'+(S.accept?' checked':'')+' aria-describedby="bk-acc-err"><span>Jeg har læst og accepterer <a href="vilkaar.html#fast" target="_blank" rel="noopener">vilkårene for fast vaskeaftale</a>.</span></label>'+
        '<p class="bk-err" id="bk-acc-err"'+(S.accErr?'':' hidden')+'>Sæt flueben for at acceptere vilkårene, før du kan åbne SMS’en.</p>','bk-fast'):'';
    return '<div class="bk-sum">'+
      box(FAST()?'Vask (hver gang)':'Vask',T.L.map(l=>row(l.pkg,kr(l.price),l.label+(l.ms.length?' · '+esc(l.ms.join(', ')):'')+' · '+l.dur)).join(''),'',0)+
      (ex.length?box(FAST()?'Tilvalg og kørsel (ingen rabat)':'Tilvalg og kørsel',ex.map(e=>row(e[0],e[1])).join(''),'',1):'')+
      box(FAST()?'Første vask':'Tidspunkt','<p class="bk-big">'+(S.flex?FLEX:(S.date?dayTxt(S.date):'Ikke valgt')+(S.time?', '+S.time.toLowerCase():''))+'</p>'+(S.flex?'<p class="bk-sm">'+FLEX_TXT+' Det er en forespørgsel og ikke en aftalt tid.</p>':'')+(S.wish?'<p class="bk-sm">'+esc(S.wish)+'</p>':'')+(atViktor()?'<p class="bk-sm">Hjemme hos mig i Blistrup. Jeg skriver adressen til dig på SMS, når vi kommer tættere på datoen.</p>':'<p class="bk-sm">'+esc([S.street,[S.zip,S.city].filter(Boolean).join(' ')].filter(Boolean).join(', '))+'</p>')+'<p class="bk-sm">Hvis vejret forhindrer vasken, finder vi en ny tid uden ekstra omkostninger. Du får besked på SMS. Ved 0 °C eller koldere laver jeg kun indvendig vask, hvis det kan gøres forsvarligt.</p>','',1)+
      box('Dine oplysninger','<p class="bk-big">'+esc(S.name)+'</p>'+(S.note.trim()?'<p class="bk-sm">'+esc(S.note.trim())+'</p>':''),'',2)+
      '<section class="bk-box bk-tot"><div class="bk-li"><span>'+svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',16)+'<b>Forventet tid</b></span><span class="mono">'+durTxt()+'</span></div>'+
        '<div class="bk-li bk-grand"><b>'+(FAST()?'Første vask, forventet pris':'Forventet pris')+'</b><b class="mono">'+kr(T.total)+'</b></div>'+
        (FAST()?'<div class="bk-li"><span><b>Fra anden vask</b></span><span class="mono">'+kr(T.fastWash+T.hose+T.dirty+T.drive)+'</span></div><p class="bk-sm">Fra anden vask med samme tillæg og kørsel. Rabatten gælder kun selve vasken.</p>':'')+
        (atViktor()||T.kmSet?'':'<p class="bk-sm">Kørsel er ikke med i prisen endnu: gratis op til '+VB.DRIVE.freeKm+' km fra Blistrup, derefter +'+kr(VB.DRIVE.stepFee)+' pr. påbegyndt '+VB.DRIVE.stepKm+' km. Jeg bekræfter kørselsprisen.</p>')+(S.dog&&hasInside()?'<p class="bk-sm">Tillægget for hundehår, op til '+kr(FEES.dogMax)+', er ikke med i prisen endnu. Det afhænger af mængden.</p>':'')+(platin()?'<p class="bk-sm">'+PLATIN_TXT+'</p>':'')+'</section>'+
      fastBox+
      '<section class="bk-box"><h3>Betaling</h3><div class="bk-pay">'+[['Kontant','Betal når bilen er vasket','<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'],['MobilePay','Betal når bilen er vasket','<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>']].map(p=>'<button type="button" data-pay="'+p[0]+'" aria-pressed="'+(S.pay===p[0])+'" class="'+(S.pay===p[0]?'on':'')+'">'+svg(p[2],18)+'<span><b>'+p[0]+'</b><small>'+p[1]+'</small></span></button>').join('')+'</div><p class="bk-sm">'+(FAST()?'Du betaler efter hver udført vask. ':'')+'Der trækkes ingen penge på hjemmesiden. Du kan skifte betalingsform på dagen.</p></section>'+
      '<section class="bk-box"><h3>Afbud</h3><p class="bk-sm">Gratis afbud senest dagen før kl. 18. Senere afbud koster '+kr(FEES.lateCancel)+' Læs <a href="vilkaar.html" target="_blank" rel="noopener">vilkårene</a> og <a href="privatliv.html" target="_blank" rel="noopener">privatlivspolitikken</a>.</p></section>'+
      '<details class="bk-msg"><summary>Se den færdige besked</summary><pre id="bk-pre"></pre></details>'+
      '<div class="bk-alt"><button type="button" class="bk-ghost" id="bk-copy">'+svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',16)+'<span>Kopiér beskeden</span></button><a class="bk-ghost" id="bk-mail" href="mailto:'+MAIL+'">'+svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',16)+'Send via mail i stedet</a></div>'+
      '<p class="bk-sm">Sidder du ved en computer, eller åbner SMS-appen ikke? Kopiér beskeden, og send den til <span class="mono">61 30 22 94</span>, eller send den på mail.</p>'+
      '<p class="bk-tip">'+svg('<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',18)+'<span>Vedhæft gerne et billede af bilen i SMS’en, især hvis den er ekstra beskidt eller har hundehår.</span></p>'+
      '</div>';
  };
  // Vilkår for fast vask: samme tekst i opsummeringen, på fast-vask.html og i vilkaar.html#fast
  function fastTerms(){
    return ['Første vask er til normalpris. Fra anden gennemførte vask får du '+VB.FAST.pct+' % rabat på selve vasken, uanset interval.',
      'Du betaler efter hver udført vask, kontant eller med MobilePay.',
      'Der er ingen binding. Du kan stoppe, når du vil, uden gebyr, og du betaler kun for de vaske, der er udført.',
      'Du kan springe en vask over og beholde din rabat.',
      'Rabatten gælder ikke kørsel og tillæg.',
      'Aflyste og flyttede vaske tæller ikke som gennemførte. Flytter jeg på grund af vejret, beholder du rabatten.',
      'Du har 14 dages fortrydelsesret.',
      'Tiden er først bekræftet, når jeg har svaret på din besked.'];
  }
  function doneView(){
    return '<div class="bk-done"><span class="bk-done-ic">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',30,2.2)+'</span><h2>Din SMS er klar</h2>'+
      '<p>Tryk <b>Send</b> i din SMS-app, så jeg får din bestilling. Din tid er først aftalt, når jeg har svaret og bekræftet den.</p>'+
      '<p class="bk-big">'+(FAST()?'Fast vaskeaftale, '+ivName().toLowerCase()+'. Første vask: ':'Ønsket tid: ')+(S.flex?FLEX.toLowerCase():(S.date?dayTxt(S.date):'')+(S.time?', '+S.time.toLowerCase():''))+'</p>'+
      (atViktor()?'<p class="bk-sm">Bilen vaskes hjemme hos mig i Blistrup. Jeg skriver adressen til dig på SMS, når vi kommer tættere på datoen.</p>':'')+'<p class="bk-sm">Du betaler først, når bilen er vasket. Ved frost, sne, kraftig regn eller andre uforsvarlige forhold kan jeg flytte tiden gratis, og så skriver jeg til dig.</p>'+
      '<p class="bk-sm">Skal du aflyse, så skriv senest dagen før kl. 18, så er det gratis. Derefter koster det '+kr(FEES.lateCancel)+' <a href="vilkaar.html">Læs vilkårene</a>.</p>'+
      (FAST()||platin()?'':'<p class="bk-sm">Når vasken er betalt, kan du få <a href="medlemskort.html">medlemskortet</a> gratis og samle stempler til en gratis vask.</p>')+
      '<div class="bk-done-btns"><a class="bk-next" id="bk-resend" href="'+esc(smsHref())+'">'+svg('<path d="M4 5h16v11H9l-5 4z"/>',18)+'Åbn SMS igen</a><button type="button" class="bk-ghost" id="bk-copy">Kopiér beskeden</button><a class="bk-ghost" href="'+esc(mailHref())+'">Send via mail</a></div>'+
      '<div class="bk-done-btns"><button type="button" class="bk-ghost" id="bk-edit">Ret bestillingen</button><a class="bk-ghost" href="index.html">Til forsiden</a></div>'+
      '<p class="bk-sm">Kom SMS-appen ikke frem? Kopiér beskeden, og send den til <span class="mono" style="user-select:all">61 30 22 94</span>, eller ring til mig.</p></div>';
  }

  // ---------- SMS ----------
  function smsBody(){
    const T=lines();
    const order=T.L.map((l,i)=>(T.L.length>1?(i+1)+'. ':'')+l.pkg+', '+TYPES[l.k].name+(l.n>1?' ('+l.n+' stk.)':'')+' ('+kr(l.price)+')');
    const L=['Hej Viktor!','',FAST()?'Jeg vil gerne bestille en fast vaskeaftale:':'Jeg vil gerne bestille:',...order];
    L.push('Antal biler: '+cars()+' ('+sel().map(k=>S.types[k]+' '+TYPES[k].short.toLowerCase()).join(', ')+')');
    // Får bilerne forskellig vask, står vasken ved hver bil
    const ms=T.L.length>sel().length?T.L.filter(l=>l.ms.length).map(l=>l.ms.join(', ')+' ('+TYPES[l.k].short.toLowerCase()+', '+l.pkg+')'):sel().filter(k=>modelsOf(k).length).map(k=>modelsOf(k).join(', ')+(sel().length>1?' ('+TYPES[k].short.toLowerCase()+')':''));
    if(ms.length) L.push((cars()>1?'Bilerne: ':'Bilen: ')+ms.join('; '));
    if(T.hose) L.push('Vi har ingen vandslange, så '+(hoseCars()>1?'bilerne':'bilen')+(inOnly()?' med udvendig vask':'')+' skal vaskes hjemme hos dig (+'+kr(T.hose)+').'+(inOnly()?' Den indvendige rengøring kræver kun strøm og kan laves hos os.':'')+' Skriv gerne adressen til mig, når vi kommer tættere på datoen.');
    if(S.dirty) L.push((cars()>1?dirtyN()+' af '+cars()+' biler er ekstra beskidte':'Bilen er ekstra beskidt')+' (+'+kr(T.dirty)+').');
    if(S.dog&&hasInside()) L.push('Der er hundehår i bilen, så der kommer et tillæg på op til '+kr(FEES.dogMax));
    if(!T.hose&&!S.dirty&&!(S.dog&&hasInside())) L.push('Tilvalg: ingen');
    if(S.first&&T.disc) L.push('Det er vores første vask hos dig (−'+VB.WELCOME.pct+' %, −'+kr(T.disc)+').');
    if(!atViktor()) L.push(T.kmSet?'Køreafstand fra Blistrup: ca. '+String(kmNum()).replace('.',',')+' km, kørselstillæg '+(T.drive?'+'+kr(T.drive):'0 kr.'):'Køreafstand: '+(String(S.km).trim()?'"'+String(S.km).trim()+'"':'ved ikke')+' (bekræft venligst kørselsprisen)');
    if(platin()) L.push('Medlemskort: Jeg vil gerne bruge min gratis vask.');
    if(FAST()){
      L.push('','FAST VASKEAFTALE','Interval: '+ivName().toLowerCase(),
        'Første vask til normalpris: '+kr(T.wash),
        'Fra anden vask: '+kr(T.fastWash)+' ('+VB.FAST.pct+' % rabat på selve vasken)',
        'Jeg har læst og accepterer vilkårene for fast vaskeaftale.');
      L.push('','Forventet pris for første vask: '+kr(T.total)+(T.kmSet||atViktor()?'':' + evt. kørsel'));
    } else L.push('','Forventet pris: '+kr(T.total)+(T.kmSet||atViktor()?'':' + evt. kørsel'));
    L.push('',(FAST()?'Første vask: ':'Dato: ')+(S.flex?'Jeg er fleksibel med datoen. Kontakt mig gerne, så finder vi en dag, hvor tidspunktet og vejret passer.':'')+(S.date?dayTxt(S.date):'')+(S.time?', '+S.time.toLowerCase():'')+(S.date&&wkday(S.date)?(cars()===1?' (hverdag med 1 bil, venter på en bil mere samme dag)':' (hverdag, bekræft venligst)'):''));
    if(S.wish) L.push('Ønske: '+S.wish);
    if(!atViktor()) L.push('Adresse: '+[S.street,[S.zip,S.city].filter(Boolean).join(' ')].filter(Boolean).join(', '));
    L.push('Betaling: '+S.pay+(FAST()?' efter hver vask.':'.'));
    if(S.note) L.push('','Besked: '+S.note);
    if(SRC.includes(S.src)) L.push('','Hørt om dig: '+S.src);
    if(CAMP&&S.camp) L.push('','Fundet via: '+CAMP.txt);
    L.push('','Jeg har læst vilkårene: gratis afbud senest dagen før kl. 18, derefter '+kr(FEES.lateCancel));
    L.push('','Venlig hilsen',S.name);
    return L.join('\n');
  }
  // sms:-link, der virker på både iPhone og Android: "?&body=" og URL-kodet tekst (danske tegn og linjeskift)
  const smsHref=()=>'sms:'+PHONE+'?&body='+encodeURIComponent(smsBody());
  const mailHref=()=>'mailto:'+MAIL+'?subject='+encodeURIComponent(FAST()?'Bestilling af fast vaskeaftale':'Bestilling af bilvask')+'&body='+encodeURIComponent(smsBody());
  function copySms(btn){
    const txt=smsBody();
    const ok=()=>{ const l=btn.querySelector('span')||btn; l.textContent='Kopieret!'; btn.classList.add('ok'); clearTimeout(btn._t); btn._t=setTimeout(()=>{ l.textContent='Kopiér beskeden'; btn.classList.remove('ok'); },2000); };
    const fallback=()=>{ const t=document.createElement('textarea'); t.value=txt; t.setAttribute('readonly',''); t.style.cssText='position:fixed;left:-9999px;top:0'; document.body.appendChild(t); t.select(); let done=false; try{ done=document.execCommand('copy'); }catch(e){} t.remove(); if(done) ok(); else { const d=stage.querySelector('.bk-msg'); if(d){ d.open=true; const r=document.createRange(); r.selectNodeContents($('bk-pre')); const s=getSelection(); s.removeAllRanges(); s.addRange(r); } } };
    try{ navigator.clipboard.writeText(txt).then(ok,fallback); }catch(e){ fallback(); }
  }

  // ---------- visning ----------
  function update(){
    const T=lines(); $('bk-total').textContent=kr(T.total); $('bk-total-l').textContent=FAST()?'Første vask, forventet':'Forventet pris';
    // Sådan er prisen sat sammen: rabat og tillæg er altid synlige
    const c=[]; if(T.disc) c.push('Vask '+kr(T.wash),'første vask −'+kr(T.disc)); if(T.dirty) c.push('ekstra beskidt +'+kr(T.dirty)); if(T.hose) c.push('hjemme hos mig +'+kr(T.hose)); if(T.drive) c.push('kørsel +'+kr(T.drive));
    if(S.dog&&hasInside()) c.push('hundehår kan koste op til '+kr(FEES.dogMax)+' ekstra'); if(platin()) c.push('gratis vask er ikke trukket fra endnu'); if(!atViktor()&&!T.kmSet) c.push('evt. kørsel over '+VB.DRIVE.freeKm+' km er ikke med');
    const cs=c.join(' · '); $('bk-calc').textContent=cs?cs[0].toUpperCase()+cs.slice(1):'';
    save();
    const body=smsBody();
    // Fast vask: SMS'en kan først åbnes, når vilkårene er accepteret
    const locked=FAST()&&(!S.accept||!S.interval);
    if(locked){ send.removeAttribute('href'); send.setAttribute('aria-disabled','true'); }
    else { send.href=smsHref(); send.removeAttribute('aria-disabled'); }
    send.classList.toggle('is-off',locked);
    const pre=$('bk-pre'); if(pre) pre.textContent=locked?'Accepter vilkårene for at se den færdige besked.':body;
    const ml=$('bk-mail'); if(ml){ if(locked){ ml.removeAttribute('href'); ml.setAttribute('aria-disabled','true'); } else { ml.href=mailHref(); ml.removeAttribute('aria-disabled'); } }
    const cp=$('bk-copy'); if(cp&&!S.done) cp.disabled=locked;
  }
  function render(focus){
    if(!hoseCars()) S.nohose=false; // skifter kunden til kun indvendig, forsvinder et tidligere valgt vandtillæg helt
    if(S.date&&wkday(S.date)&&!multiPrem()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes med '+WEEKDAY_TXT()+' til 1 eller 2 biler, så datoen er fjernet. Vælg en lørdag eller søndag.'; S.date=null; S.time=''; }
    if(S.date&&singleDay(S.date)&&!singleOk()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes til Standard Indvendig, Standard Udvendig eller Premium Udvendig til 1 bil, så datoen er fjernet. Vælg en anden dag.'; S.date=null; S.time=''; }
    if(S.date&&udvDay(S.date)&&!onlyUdv()){ S.udvMsg=dayTxt(S.date)+' kan kun bookes til Standard Udvendig, så datoen er fjernet. Vælg en anden dag.'; S.date=null; }
    const s=STEPS[S.step];
    app.classList.toggle('is-done',S.done);
    stage.innerHTML=S.done?doneView():'<div class="bk-view bk-'+s.key+'">'+chosenBox()+head(s)+stepHtml(s)+(S.step===0&&S.reached>0||S.step===3?'<p class="bk-hint"><button type="button" class="bk-reset" id="bk-reset">Slet mine valg, og start forfra</button></p>':'')+'</div>';
    [...prog.children].forEach((li,i)=>{ const b=li.querySelector('button'); li.className=i===S.step&&!S.done?'now':(i<S.step||S.done?'past':''); b.disabled=i>S.reached||S.done; if(i===S.step) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current'); });
    document.body.classList.toggle('bk-later',S.step>1||S.done); // introen fylder kun på de første trin
    $('bk-where').innerHTML=S.done?'':'<b>Trin '+(S.step+1)+' af '+STEPS.length+'</b>';
    $('bk-bar').style.width=(S.done?100:((S.step+1)/STEPS.length)*100)+'%';
    back.style.visibility=S.step>0&&!S.done?'visible':'hidden';
    const last=S.step===STEPS.length-1;
    next.hidden=last||S.done; send.hidden=!last||S.done;
    $('bk-foot').hidden=S.done;
    update();
    if(focus){ window.scrollTo({top:Math.max(0,app.getBoundingClientRect().top+scrollY-90),behavior:REDUCE?'auto':'smooth'}); stage.focus({preventScroll:true}); }
    if(!REDUCE&&focus&&stage.firstElementChild&&stage.firstElementChild.animate) stage.firstElementChild.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(0.23,1,0.32,1)'});
  }
  // Hvad der skal være udfyldt i hver del, og hvor markøren skal hen, hvis det mangler
  const CHECKS={
    bil:{ok:()=>sel().length>0, at:'.bk-tile'},
    aftale:{ok:()=>!FAST()||!!S.interval, at:'[data-iv]', err:'iv'},
    tid:{ok:()=>S.flex||!!(S.date&&(S.time||S.wish.trim())), at:'.bk-cal'},
    sted:{ok:()=>!!S.street.trim(), at:'#f-street'},
    info:{ok:()=>!!S.name.trim(), at:'#f-name'}
  };
  // Viser fejl ved de dele, der mangler. Giver true, når hele trinnet er i orden
  function valid(i,only){
    let ok=true;
    partsOf(STEPS[i]).forEach(p=>{ const c=CHECKS[p]; if(!c) return; const good=c.ok(), e=$('bk-err-'+(c.err||p)), f=/^#/.test(c.at)&&stage.querySelector(c.at);
      if(!good) ok=false;
      if(e&&(!only||!e.hidden)) e.hidden=good;
      if(f&&(!only||f.hasAttribute('aria-invalid'))){ if(good) f.removeAttribute('aria-invalid'); else f.setAttribute('aria-invalid','true'); } });
    return ok;
  }
  function showMissing(i){
    const p=partsOf(STEPS[i]).find(p=>CHECKS[p]&&!CHECKS[p].ok()); if(!p) return;
    const el=stage.querySelector(CHECKS[p].at); if(!el) return;
    el.scrollIntoView({block:'center',behavior:REDUCE?'auto':'smooth'}); if(el.focus) el.focus({preventScroll:true});
  }
  // Hvert trin får sin egen plads i browserens historik, så telefonens tilbage-knap går ét trin tilbage
  function show(i){ S.done=false; S.step=Math.max(0,Math.min(STEPS.length-1,i)); S.reached=Math.max(S.reached,S.step); render(true); }
  function go(i){
    const st=history.state||{};
    if(i<S.step&&st.vbPrev===i){ history.back(); return; }
    if(i>S.step) history.pushState({vbStep:i,vbPrev:S.step},''); else history.replaceState({vbStep:i},'');
    show(i);
  }
  // Frem til et senere trin: stop ved det første trin, der mangler noget
  const missing=k=>partsOf(STEPS[k]).some(p=>CHECKS[p]&&!CHECKS[p].ok());
  function jump(i){
    for(let k=S.step;k<i;k++) if(missing(k)){ if(k!==S.step) go(k); valid(k); showMissing(k); return; }
    if(i!==S.step) go(i);
  }
  addEventListener('popstate',e=>{ const s=e.state&&e.state.vbStep; if(typeof s!=='number') return; let k=0; while(k<s&&!missing(k)) k++; show(k); }); // Frem i browseren springer ikke et trin over, der mangler noget
  next.addEventListener('click',()=>jump(S.step+1));
  back.addEventListener('click',()=>go(S.step-1));
  send.addEventListener('click',e=>{
    if(FAST()&&!S.accept){ e.preventDefault(); S.accErr=true; render(); const c=$('f-accept'); if(c){ c.focus(); c.closest('.bk-accept').scrollIntoView({block:'center',behavior:REDUCE?'auto':'smooth'}); } return; }
    setTimeout(()=>{ S.done=true; render(true); },600);
  });
  stage.addEventListener('change',e=>{ if(e.target.id==='f-camp'){ S.camp=e.target.checked; e.target.closest('.bk-camp').classList.toggle('on',S.camp); update(); return; } if(e.target.id==='f-accept'){ S.accept=e.target.checked; if(S.accept) S.accErr=false; const lb=e.target.closest('.bk-accept'); if(lb) lb.classList.toggle('on',S.accept); const er=$('bk-acc-err'); if(er) er.hidden=!S.accErr; update(); } });

  // ---------- input ----------
  stage.addEventListener('input',e=>{
    const t=e.target;
    if(t.dataset.model){ const [k,i]=t.dataset.model.split('-'); S.models[k][+i]=t.value; update(); return; }
    const map={'f-wish':'wish','f-street':'street','f-zip':'zip','f-city':'city','f-name':'name','f-note':'note','f-src':'src','f-km':'km'};
    if(map[t.id]){ S[map[t.id]]=t.value; update(); if(t.id==='f-km'){ const kt=$('bk-km'); if(kt) kt.textContent=kmTxt(); } valid(S.step,true); }
  });
  stage.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); next.click(); } });
  stage.addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.id==='bk-edit'){ show(STEPS.length-1); return; }
    if(b.id==='bk-reset'){ forget(); location.href=VB.withCampaign?VB.withCampaign(location.pathname):location.pathname; return; }
    if(b.dataset.go){ go(+b.dataset.go); return; }
    if(b.id==='bk-copy'){ copySms(b); return; }
    const d=b.dataset;
    const open=[...stage.querySelectorAll('.bk-err[id]:not([hidden])')].map(e=>e.id); // fejl, der allerede vises
    if(d.type||d.cnt||d.pkg){ S.accept=false; S.msg=''; } // vilkårene for fast vask accepteres for netop den bestilling, der sendes
    if(d.type){ const k=d.type; S.types[k]=S.types[k]?0:1; if(S.types[k]){ S.tab=k; if(k!=='van'&&!S.pkgs[k].length) S.pkg[k]=S.last; } render(); }
    else if(d.cnt){ const k=d.cnt, before=S.types[k]; S.types[k]=Math.min(10,Math.max(1,S.types[k]+(+d.d))); S.newField[k]=S.types[k]>before?S.types[k]-1:-1; render(); S.newField[k]=-1;
      if(S.types[k]>before){ const inp=stage.querySelector('[data-model="'+k+'-'+(S.types[k]-1)+'"]'); if(inp){ inp.scrollIntoView({block:'nearest',behavior:REDUCE?'auto':'smooth'}); } } }
    else if(d.tab){ S.tab=d.tab; render(); }
    else if(d.pkg){ const [k,i]=S.tab.split('-'); if(k!=='van'){ units().forEach(u=>{ if(u.k!=='van') S.pkgs[u.k][u.i]=u.p; }); S.pkgs[k][+i]=d.pkg; S.pkg[k]=S.last=d.pkg; }
      // gå automatisk videre til næste bil, så man kan vælge dens vask
      const ids=units().map(u=>u.k+'-'+u.i), nx=ids.indexOf(S.tab)+1; if(nx>0&&nx<ids.length){ S.tab=ids[nx]; render(); const tb=document.querySelector('.bk-tabs'); if(tb) { tb.scrollIntoView({behavior:REDUCE?'auto':'smooth',block:'center'}); const nt=tb.querySelector('[aria-selected="true"]'); if(nt) nt.focus({preventScroll:true}); } return; }
      render(); }
    else if(d.dirtyn){ S.dirtyN=Math.min(cars(),Math.max(1,dirtyN()+(+d.dirtyn))); render(); }
    else if(d.add){ S[d.add]=!S[d.add]; render(); }
    else if(d.iv!==undefined){ S.fast=!!d.iv; S.interval=d.iv; S.accept=false; render(); } // vilkårene accepteres for det interval, der er valgt
    else if(d.mon){ calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+(+d.mon),1,12); render(); }
    else if(d.flex){ S.flex=!S.flex; S.wish=''; S.date=null; S.time=''; S.udvMsg=''; render(); }
    else if(d.near||d.day){ S.date=new Date((d.near||d.day)+'T12:00:00'); calMonth=new Date(S.date.getFullYear(),S.date.getMonth(),1,12); S.udvMsg=''; if(noMorning()&&S.time==='Formiddag') S.time=''; const sp=special(S.date); if(sp) S.time=sp; else if(S.time&&S.time!=='Formiddag'&&S.time!=='Eftermiddag') S.time=''; render(); }
    else if(d.time){ S.time=S.time===d.time&&!(S.date&&special(S.date))?'':d.time; // dage med kun ét tidspunkt kan ikke fravælges ved et ekstra tryk
      render(); }
    else if(d.pay){ S.pay=d.pay; render(); }
    else return;
    // behold fokus på knappen efter genopbygning
    const sel2=Object.keys(d).map(k=>'[data-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())+'="'+d[k]+'"]').join('');
    const nb=d.near?stage.querySelector('[data-day="'+d.near+'"]'):sel2&&stage.querySelector(sel2); if(nb) nb.focus({preventScroll:true});
    if(open.length){ valid(S.step); [...stage.querySelectorAll('.bk-err[id]')].forEach(e=>{ if(!open.includes(e.id)) e.hidden=true; }); }
  });

  // Start aldrig efter et trin, der mangler noget, fx når et link til fast vask åbnes midt i en bestilling uden interval
  if(startFast&&S.fast&&!fastOk()) S.step=0;
  for(let k=0;k<S.step;k++) if(missing(k)){ S.step=k; break; }
  history.replaceState(Object.assign({},history.state,{vbStep:S.step}),'');
  render(false);
})();
