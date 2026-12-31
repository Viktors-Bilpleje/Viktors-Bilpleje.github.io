// SÆSONINDHOLD – alt, der skifter med årstiden på hjemmesiden, står her. season.js vælger og viser det.
// Priser må IKKE skrives som tal her. Skriv {car.ind}, så hentes prisen fra prisdata.js.
window.VB_SEASON={

  // ---------- INDSTILLINGER ----------
  // 'auto' følger den danske dato. Skriv 'winter', 'spring', 'summer' eller 'autumn' for at låse siden til én sæson.
  seasonMode:'auto',
  // Vejret ændrer kun én kort linje på forsiden og vintersiden. Det rører aldrig priser, datoer eller bookinger.
  // 'auto' henter prognosen for Blistrup fra DMI. 'off' slår det fra. Eller vælg selv: 'frost', 'cold', 'mild' eller 'wet'.
  weatherMode:'auto',
  weatherPlace:{lat:56.09, lon:12.21},

  // ---------- SÆSONER ----------
  // h1/lead: overskrift og undertekst. price: prislinjer. cta/cta2: gul og grå knap. ok: tre fordele. note: linjen under fordelene.
  // packs: rækkefølgen af vaskene (ind = indvendig, hel = hele bilen, ud = udvendig). tag: mærkat på den fremhævede vask.
  // slider: billedpar fra "sliders" nederst. reviews: 'inde', 'ude' eller 'hel'. faq: de spørgsmål, der vises først.
  // fast: true viser fast vask højere oppe. town: linjen på bysiderne. tags: hvad galleriet viser først.
  seasons:{
    winter:{
      months:[12,1,2],
      h1:'Få vinterens snavs ud af bilen',
      lead:'Sand i måtterne, mudder på gulvet og beskidte sæder? Jeg kommer hjem til dig i Nordsjælland og gør kabinen grundigt ren.',
      price:[['Indvendig rengøring fra','car.ind'],['Komplet bilvask fra','car.fuld'],['Udvendig vask fra','car.udv']],
      cta:['Book indvendig rengøring','book.html?pakke=ind'], cta2:['Se alle vaskepakker','priser.html'],
      ok:['Indvendig rengøring kræver kun strøm, ingen vandslange.','Gratis kørsel de første 20 km fra Blistrup.','Betal efter rengøringen.'],
      note:['Er vandet lukket udenfor? Det gør ikke noget, når kun kabinen skal være ren.','Bilvask om vinteren','bilvask-om-vinteren.html'],
      packs:['ind','hel','ud'], tag:'God til vinteren',
      packText:['Skal kabinen være ren, kræver det kun strøm. Udvendig vask laver jeg også om vinteren, når vejret tillader det.','Læs om bilvask om vinteren','bilvask-om-vinteren.html'],
      priceText:['Skal kun kabinen være ren? Indvendig rengøring koster fra {car.ind} kr. og kræver kun strøm.','Se Standard Indvendig','#indvendig'],
      slider:'kona-bagsaede', reviews:'inde', faq:['vinter','klar','slange','vejr'], fast:false,
      town:{kyst:['Er vandet lukket ved sommerhuset om vinteren? Indvendig rengøring kræver kun strøm.','Læs om bilvask om vinteren','bilvask-om-vinteren.html'],
        by:['Om vinteren samler der sig sand og grus i måtterne. Indvendig rengøring kræver kun strøm.','Læs om bilvask om vinteren','bilvask-om-vinteren.html']},
      tags:['maatter','sand','mudder','bagsaede','bagagerum','hundehaar','indvendig']
    },
    spring:{
      months:[3,4,5],
      h1:'Giv bilen en grundig forårsrengøring',
      lead:'Få vinterens snavs væk fra både kabinen og lakken. Jeg kommer hjem til dig i Nordsjælland og klarer det hele i din indkørsel.',
      price:[['Komplet bilvask fra','car.fuld'],['Udvendig vask fra','car.udv'],['Indvendig rengøring fra','car.ind']],
      cta:['Book en komplet vask','book.html?pakke=fuld'], cta2:['Se før og efter','#foer-efter'],
      ok:['Fælge, dørkarme og kabine i ét besøg.','Gratis kørsel de første 20 km fra Blistrup.','Betal efter vasken.'],
      note:['Hvis vejret forhindrer vasken, finder vi en ny tid uden ekstra omkostninger.','Se, hvad en udvendig vask omfatter','udvendig-haandvask.html'],
      packs:['hel','ud','ind'], tag:'God til foråret',
      packText:['Efter vinteren sidder der ofte snavs både i måtterne og i dørkarmene. Standardvask og Premiumvask tager det hele.','Se forskellen på Standard og Premium','priser.html#forskel'],
      priceText:['Skal vinteren væk både ude og inde? En komplet vask koster fra {car.fuld} kr.','Se Standardvask','#standardvask'],
      slider:'citroen-bagende', reviews:'hel', faq:['tid','klar','fast','vejr'], fast:true,
      town:{kyst:['Om foråret vasker jeg salt og sand af lakken og støvsuger vinteren ud af kabinen.','Se Standardvask og Premiumvask','priser.html#pakker'],
        by:['Om foråret er en komplet vask en god måde at få vinterens vejsnavs væk på, både ude og inde.','Se Standardvask og Premiumvask','priser.html#pakker']},
      tags:['voks','faelge','udvendig']
    },
    summer:{
      months:[6,7,8],
      h1:'Brug sommeren på noget andet end bilvask',
      lead:'Jeg kommer til dig i Nordsjælland og vasker bilen i hånden, mens du nyder sommeren derhjemme eller i sommerhuset.',
      price:[['Udvendig vask fra','car.udv'],['Komplet bilvask fra','car.fuld'],['Indvendig rengøring fra','car.ind']],
      cta:['Se priser og book','priser.html'], cta2:['Se mine resultater','galleri.html'],
      ok:['Insekter, pollen og vejsnavs vaskes af i hånden.','Gratis kørsel de første 20 km fra Blistrup.','Betal efter vasken.'],
      note:['Står bilen ved sommerhuset? Så skriv den adresse i bookingen.','Se hele området','#kontakt'],
      packs:['ud','hel','ind'], tag:'God til sommeren',
      packText:['Vælg Premium, hvis du også vil have voks på lakken og glasforsegling af ruderne.','Læs om udvendig håndvask','udvendig-haandvask.html'],
      priceText:['Insekter på fronten og pollen på lakken? Udvendig håndvask koster fra {car.udv} kr.','Se Standard Udvendig','#udvendig'],
      slider:'modely-bagende', reviews:'ude', faq:['hvor','klar','slange','tid'], fast:false,
      town:{kyst:['Er du i sommerhus, kommer jeg gerne derud. Sand på gulvet er med i en almindelig indvendig vask.','Se priser og pakker','priser.html'],
        by:['Om sommeren vasker jeg insekter og pollen af lakken og støvsuger strandsandet ud af kabinen.','Se priser og pakker','priser.html']},
      tags:['udvendig','voks','faelge','sand']
    },
    autumn:{
      months:[9,10,11],
      h1:'Få bilen klar til efterårets regn og snavs',
      lead:'Mudder på gulvet og blade i bagagerummet? Jeg kommer hjem til dig i Nordsjælland og gør bilen ren og behagelig igen.',
      price:[['Komplet bilvask fra','car.fuld'],['Indvendig rengøring fra','car.ind'],['Udvendig vask fra','car.udv']],
      cta:['Find den rigtige vask','priser.html#find'], cta2:['Se priser og pakker','priser.html'],
      ok:['Måtter, sæder og bagagerum støvsuges grundigt.','Gratis kørsel de første 20 km fra Blistrup.','Betal efter vasken.'],
      note:['Regner det for meget på dagen, finder vi en ny tid uden ekstra omkostninger.','Har du hund? Læs om hundehår','hundehaar.html'],
      packs:['hel','ind','ud'], tag:'God til efteråret',
      packText:['Våde sko og hunde sætter spor i kabinen. Hundehår kan give et tillæg, som afhænger af mængden.','Læs om hundehår i bilen','hundehaar.html'],
      priceText:['Vil du have voks på lakken før vinteren? Premiumvask koster fra {car.voks} kr.','Se Premiumvask','#premiumvask'],
      slider:'suzuki-bagagerum', reviews:'inde', faq:['tillaeg','vejr','klar','fast'], fast:false,
      town:{kyst:['Om efteråret er det tit mudder, blade og vådt sand, der skal ud af kabinen.','Læs om indvendig rengøring','indvendig-rengoering.html'],
        by:['Om efteråret er det tit mudder, blade og hundehår, der skal ud af kabinen.','Læs om indvendig rengøring','indvendig-rengoering.html']},
      tags:['mudder','bagagerum','hundehaar','maatter','bagsaede']
    }
  },

  // ---------- MÅNEDER ----------
  // Skriv kun det, der er anderledes end sæsonen. Bruges kun, når måneden hører til den viste sæson.
  months:{
    1:{h1:'Få en ren bil indvendigt, også om vinteren', cta:['Se indvendig rengøring fra {car.ind} kr.','priser.html#indvendig'], slider:'enyaq-foererplads'},
    2:{h1:'Få en ren bil indvendigt, også om vinteren', cta:['Se indvendig rengøring fra {car.ind} kr.','priser.html#indvendig'], lead:'Grus fra vejen, våde støvler og sand i måtterne? Jeg kommer hjem til dig i Nordsjælland og gør kabinen grundigt ren.', slider:'kona-maatte'},
    3:{lead:'Vejsnavs på lakken og grus i måtterne? Jeg kommer hjem til dig i Nordsjælland og vasker vinteren af bilen, både ude og inde.'},
    4:{slider:'eqc-side'},
    5:{h1:'Få pollen og insekter vasket af bilen', lead:'Jeg kommer hjem til dig i Nordsjælland og vasker bilen i hånden. Med Premiumvask får lakken også voks, så snavs lettere preller af.', slider:'enyaq-bagklap'},
    6:{lead:'Skal I på bilferie? Jeg kommer hjem til dig i Nordsjælland og gør bilen klar, ude og inde, inden I kører.'},
    7:{lead:'Sand på gulvet og insekter på fronten? Jeg kommer til dig i Nordsjælland, også i sommerhuset, og vasker bilen i hånden.', slider:'peugeot-foererplads'},
    8:{h1:'Få sommerferien ud af bilen', lead:'Sand fra stranden, krummer på bagsædet og insekter på fronten. Jeg kommer hjem til dig i Nordsjælland og gør bilen ren igen.',
      packs:['hel','ud','ind'], slider:'kona-bagsaede', reviews:'hel'},
    9:{h1:'Få en ren bil i en travl hverdag', lead:'Jeg kommer hjem til dig i Nordsjælland og vasker bilen, mens du laver noget andet. Én gang eller som fast vask.', slider:'touran-bagsaede', fast:true, faq:['fast','tid','klar','betaling']},
    10:{lead:'Mudrede sko, våde blade og hundehår? Jeg kommer hjem til dig i Nordsjælland og gør bilen ren og behagelig igen.', slider:'eqc-hundehaar', packs:['ind','hel','ud']},
    11:{h1:'Få bilen klar til vinteren', lead:'Jeg kommer hjem til dig i Nordsjælland og vasker bilen ude og inde. Med Premiumvask får lakken også voks inden vinterens vejsnavs.',
      price:[['Komplet bilvask fra','car.fuld'],['Med voks og glasforsegling fra','car.voks'],['Indvendig rengøring fra','car.ind']]}
  },

  // ---------- KORTE PERIODER ----------
  // Forsvinder af sig selv dagen efter slutdatoen. from/to er måned-dag. Påsken regnes ud hvert år.
  // Skoleferier flytter sig, så de står med rigtige datoer. Mangler et år, vises månedens almindelige tekst.
  periods:[
    {id:'jul', from:'12-01', to:'12-20', h1:'Få bilen ren inden jul', lead:'Skal I besøge familien i julen? Jeg kommer hjem til dig i Nordsjælland og gør kabinen ren, fra måtter og sæder til bagagerum.'},
    {id:'efter-jul', from:'12-27', to:'01-20', lead:'Krummer på bagsædet og grus i måtterne efter jul? Jeg kommer hjem til dig i Nordsjælland og gør kabinen grundigt ren.'},
    {id:'paaske', easter:[-21,-5], h1:'Få bilen ren inden påske'},
    // Vejledende ferier for skoleåret 2026/27 og 2027/28 (uge 7 og 42). Kilde: kk.dk, "Vejledende ferieplan", læst 29.12.2026.
    // Perioden begynder lørdagen efter ferien og varer to uger.
    {id:'efter-vinterferie', dates:[['2027-02-20','2027-02-28'],['2028-02-19','2028-02-29']], lead:'Hjemme igen efter vinterferien? Jeg kommer hjem til dig i Nordsjælland og får sand, grus og krummer ud af kabinen.'},
    {id:'efter-efteraarsferie', dates:[['2027-10-23','2027-10-31']], lead:'Hjemme igen efter efterårsferien? Jeg kommer hjem til dig i Nordsjælland og får mudder, blade og krummer ud af bilen.'}
  ],

  // ---------- VEJR ----------
  // Korte linjer, der erstatter "note" på forsiden, når prognosen passer. Lover aldrig, at en vask kan gennemføres.
  weather:{
    frost:['Det er frostvejr. Kabinen kan stadig gøres grundigt ren, når forholdene tillader det.','Book indvendig rengøring','book.html?pakke=ind'],
    cold:['Det er koldt, men kabinen kan stadig gøres grundigt ren, når forholdene tillader det.','Book indvendig rengøring','book.html?pakke=ind'],
    mild:['Det ser mildt og tørt ud det næste døgn. Jeg vurderer altid vejret igen på selve dagen.','Book en komplet vask','book.html?pakke=fuld'],
    wet:['Der er meget nedbør på vej. Du kan booke en senere dag eller lade mig finde den.','Vælg fleksibel dato','book.html?fleksibel=1']
  },

  // ---------- BILLEDPAR TIL FORSIDEN ----------
  // Kun rigtige kundebiler, som også findes i galleriet. big = største bredde, w = de mindre udgaver, der findes.
  sliders:{
    'kona-bagsaede':{h2:'Bagsædet i en Hyundai Kona, før og efter', path:'galleri/kona/kona-bagsaede', big:1600, w:[800,1200], t:'Hyundai Kona, bagsæde', s:'Sand og indgroet støv ude af stoffet', vis:'indvendig'},
    'kona-maatte':{h2:'Måtten i en Hyundai Kona, før og efter', path:'galleri/kona/kona-maatte', big:1600, w:[800,1200], t:'Hyundai Kona, gulvmåtte', s:'Grus og sand støvsuget ud af måtten', vis:'indvendig'},
    'enyaq-foererplads':{h2:'Førerpladsen i en Skoda Enyaq, før og efter', path:'galleri/enyaq/enyaq-foererplads', big:1600, w:[800,1200], t:'Skoda Enyaq, førerplads', s:'Måtten er gået fra brun til sort igen', vis:'indvendig'},
    'enyaq-bagklap':{h2:'Bagklappen på en Skoda Enyaq, før og efter', path:'galleri/enyaq/enyaq-bagklap', big:1600, w:[800,1200], t:'Skoda Enyaq, bagklap', s:'Vejsnavs væk, lakken spejler igen', vis:'udvendig'},
    'citroen-bagende':{h2:'En Citroën ë-C5 Aircross, før og efter', path:'galleri/citroen/citroen-bagende', big:1600, w:[800,1200], t:'Citroën ë-C5 Aircross, bagende', s:'Fra grå af vejsnavs til blank, også ruden', vis:'udvendig'},
    'eqc-side':{h2:'En Mercedes EQC, før og efter', path:'galleri/eqc/eqc-side', big:1600, w:[800,1200], t:'Mercedes EQC, side', s:'Vejsnavs og sand væk, lakken spejler igen', vis:'udvendig'},
    'modely-bagende':{h2:'En Tesla Model Y, før og efter', path:'galleri/web/modely-bagende', big:1200, w:[800], t:'Tesla Model Y, bagende', s:'Fra grå af støv til blank sort', vis:'udvendig'},
    'peugeot-foererplads':{h2:'Førerpladsen i en Peugeot 5008, før og efter', path:'galleri/peugeot/peugeot-foererplads', big:1600, w:[800,1200], t:'Peugeot 5008, førerplads', s:'Sand og smuld væk fra måtte og pedaler', vis:'indvendig'},
    'touran-bagsaede':{h2:'Bagsædet i en VW Touran, før og efter', path:'galleri/web/touran-bagsaede', big:1200, w:[800], t:'VW Touran, bagsæde', s:'Krummer, jord og blade fjernet', vis:'indvendig'},
    'eqc-hundehaar':{h2:'Hundehår i en Mercedes EQC, før og efter', path:'galleri/web/eqc-hundehaar', big:1552, w:[800,1200], t:'Mercedes EQC, bagagerum med hundehår', s:'Hundehår støvsuget og børstet op af tæppet', vis:'dyrehaar'},
    'suzuki-bagagerum':{h2:'Bagagerummet i en Suzuki, før og efter', path:'galleri/web/suzuki-bagagerum', big:1200, w:[800], t:'Suzuki, bagagerum', s:'Blade, jord og grus fjernet', vis:'indvendig'}
  }
};
