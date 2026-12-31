const {chromium,devices}=require('playwright');
const B='http://localhost:8765/';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
async function next(pg){ await pg.click('#bk-next'); await pg.waitForTimeout(80); }
async function toCalendarPickJanSunday(pg){
  // gå frem til januar 2027 og vælg søndag 10. januar
  for(let i=0;i<3;i++){ if(await pg.$('[data-day="2027-01-10"]')) break; await pg.click('[data-mon="1"]'); }
  await pg.click('[data-day="2027-01-10"]'); await pg.click('[data-time="Formiddag"]');
}
// Ny kunde: tom fane-hukommelse
async function fresh(pg,url){ await pg.goto(B+'vilkaar.html'); await pg.evaluate(()=>sessionStorage.clear()); await pg.goto(B+url); }
const tot=async pg=>(await pg.textContent('#bk-total')).replace(/\s/g,' ');
const where=pg=>pg.textContent('#bk-where');
async function smsText(pg){ const h=await pg.getAttribute('#bk-send','href'); return h?decodeURIComponent(h.split('body=')[1]):null; }
(async()=>{
  const br=await chromium.launch();
  const ctx=await br.newContext({...devices['iPhone 13'],reducedMotion:'reduce'});
  await ctx.route(/^(?!http:\/\/localhost)/,r=>r.abort());
  const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(pg.url()+': '+e.message));

  // 1. Almindelig booking af alle pakker (personbil) + pris
  const P={voks:700,fuld:600,udv:350,uvoks:400,ind:400};
  const N={voks:'Premiumvask',fuld:'Standardvask',udv:'Standard Udvendig',uvoks:'Premium Udvendig',ind:'Standard Indvendig'};
  for(const k of Object.keys(P)){
    await pg.goto(B+'book.html?pakke='+k);
    const t=await pg.textContent('#bk-total'); ok(t.replace(/\s/g,' ')===P[k]+' kr.','almindelig '+N[k]+' pris '+t);
  }
  // Rækkefølge: Standardvask først
  await fresh(pg,'book.html');
  const order=await pg.$$eval('.bk-pk-top b',x=>x.map(e=>e.textContent)); ok(order.join()==='Standardvask,Premiumvask,Standard Udvendig,Premium Udvendig,Standard Indvendig','almindelig pakkeorden '+order.join(', '));

  // 2. Flere biler: 2 personbiler + 1 stor bil, individuelt pakkevalg, kørsel én gang
  await fresh(pg,'book.html');
  await pg.click('[data-cnt="car"][data-d="1"]'); await pg.click('[data-type="big"]');
  await pg.fill('[data-model="car-0"]','VW Golf');
  // pakke: car-0 -> voks, car-1 -> udv, big-0 -> fuld
  await pg.click('[data-tab="car-0"]'); await pg.click('[data-pkg="voks"]'); await pg.waitForTimeout(50); await pg.click('[data-pkg="udv"]'); await pg.waitForTimeout(50); await pg.click('[data-pkg="fuld"]'); await next(pg);
  const step=await where(pg); ok(step==='Trin 2 af 4','trin 2 af 4 er tilvalg og tidspunkt ('+step+')');
  await pg.click('[data-add="dirty"]'); // +150 x 3
  await toCalendarPickJanSunday(pg);
  ok(await pg.$eval('[data-day="2027-01-02"]',e=>e.disabled),'2. jan 2027 (fuldt booket) er spærret');
  ok(await pg.$eval('[data-day="2027-01-03"]',e=>e.disabled),'3. jan 2027 (fuldt booket) er spærret');
  ok(await pg.$eval('[data-day="2027-01-30"]',e=>e.disabled),'30. jan 2027 (fuldt booket) er spærret');
  ok(!(await pg.$eval('[data-day="2027-01-10"]',e=>e.disabled)),'søndag 10. jan 2027 kan vælges');
  ok(!(await pg.$eval('[data-day="2027-01-17"]',e=>e.disabled)),'søndag 17. jan 2027 kan vælges');
  ok(!(await pg.$('text=Ingen søndage')),'ingen tekst om lukkede søndage');
  await next(pg);
  await pg.fill('#f-street','Testvej 1'); await pg.fill('#f-zip','3400'); await pg.fill('#f-city','Hillerød'); await pg.fill('#f-km','23');
  ok(/\+50 kr/.test(await pg.textContent('#bk-km')),'23 km giver +50 kr. ('+await pg.textContent('#bk-km')+')');
  await pg.fill('#f-name','Test Testesen'); await pg.fill('#f-note','Bilen står i carporten'); await pg.selectOption('#f-src','Facebook'); await next(pg);
  // 600+250+600=1450 +450 dirty +50 drive = 1950
  ok((await pg.textContent('#bk-total')).replace(/\s/g,' ')==='2.250 kr.','flere biler total 2.250 kr. ('+await pg.textContent('#bk-total')+')');
  let sms=await smsText(pg);
  for(const s of ['Antal biler: 3','Premiumvask, Personbil','Standard Udvendig, Personbil','Standardvask, Stor bil','3 af 3 biler er ekstra beskidte (+450 kr.)','Bilerne: VW Golf (personbil, Premiumvask)','Køreafstand fra Blistrup: ca. 23 km, kørselstillæg +50 kr.','Forventet pris: 2.250 kr.','Dato: Søndag d. 10. januar, formiddag','Adresse: Testvej 1, 3400 Hillerød','Betaling: Kontant','Besked: Bilen står i carporten','Hørt om dig: Facebook','Venlig hilsen\nTest Testesen'])
    ok(sms.includes(s),'SMS indeholder "'+s.replace('\n',' / ')+'"');
  ok((await pg.getAttribute('#bk-send','href')).startsWith('sms:+4561302294?&body='),'sms-link format sms:+4561302294?&body=');
  ok(/%C3%B8|%C3%A6|%C3%A5/.test(await pg.getAttribute('#bk-send','href'))&&/%0A/.test(await pg.getAttribute('#bk-send','href')),'danske tegn og linjeskift URL-kodet');
  ok((await pg.textContent('#bk-send')).includes('Åbn færdig SMS'),'knaptekst "Åbn færdig SMS"');
  const mail=await pg.getAttribute('#bk-mail','href'); ok(mail.startsWith('mailto:viktorbilpleje@gmail.com?subject=')&&decodeURIComponent(mail).includes('Antal biler: 3'),'mail-alternativ');
  // kopi
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:B});
  await pg.click('#bk-copy'); await pg.waitForTimeout(100);
  const clip=await pg.evaluate(()=>navigator.clipboard.readText()); ok(clip===sms,'Kopiér beskeden kopierer hele beskeden');
  // klik send -> SMS-klar visning (navigation til sms: blokeres i browseren)
  await pg.evaluate(()=>{ document.getElementById('bk-send').addEventListener('click',e=>e.preventDefault()); });
  await pg.click('#bk-send'); await pg.waitForTimeout(800);
  const done=await pg.textContent('.bk-done'); ok(done.includes('Din SMS er klar')&&done.includes('Din tid er først aftalt, når jeg har svaret og bekræftet den'),'bekræftelsesvisning siger "Din SMS er klar"');
  ok(!/booking er modtaget|er bekræftet!/i.test(done),'påstår ikke at bookingen er bekræftet');

  // 11. kørselsgebyrer (funktion)
  const fees=await pg.evaluate(()=>[0,20,20.5,40,41,60,61,80,81].map(k=>VB.driveFee(k)));
  ok(JSON.stringify(fees)==='[0,0,50,50,100,100,150,150,200]','kørselsgebyr 0/20/20.5/40/41/60/61/80/81 km = '+fees);

  // ukendt afstand
  await fresh(pg,'book.html?pakke=fuld&bil=car'); ok(await where(pg)==='Trin 2 af 4','bil og vask fra prissiden: starter på trin 2');
  await toCalendarPickJanSunday(pg); await next(pg);
  await pg.fill('#f-street','X 1'); ok(/Jeg finder den og bekræfter kørselsprisen/.test(await pg.textContent('#bk-km')),'ukendt afstand: Viktor finder og bekræfter');
  await pg.fill('#f-name','A'); await next(pg);
  sms=await smsText(pg); ok(sms.includes('Køreafstand: ved ikke'),'SMS: køreafstand ukendt');
  ok(/Jeg bekræfter kørselsprisen/.test(await pg.textContent('.bk-sum')),'opsummering: kørsel bekræftes');

  // 12. tillæg: ingen vandslange 2 biler + hundehår
  await fresh(pg,'book.html?pakke=ind'); await pg.click('[data-cnt="car"][data-d="1"]'); await pg.click('[data-pkg="ind"]'); await pg.waitForTimeout(80); await pg.click('[data-pkg="ind"]'); await next(pg);
  ok(!(await pg.$('[data-add="nohose"]')),'2× indvendig: vandslange kan ikke vælges, den kræver kun strøm'); await pg.click('[data-add="dog"]');
  ok((await pg.textContent('#bk-total')).replace(/\s/g,' ')==='800 kr.','2× indvendig uden tillæg = 800 kr. ('+await pg.textContent('#bk-total')+')');
  ok((await pg.$$('[data-add="first"]')).length===0,'velkomstrabat kan ikke vælges');

  // 19. velkomstrabat udløber
  await fresh(pg,'book.html?pakke=voks&foerste=1&dato=2027-01-15'); ok((await pg.textContent('#bk-total')).replace(/\s/g,' ')==='700 kr.','jan: foerste=1 giver ingen rabat (700 kr.)');
  await pg.goto(B+'book.html?pakke=voks&foerste=1&dato=2027-02-01'); ok((await pg.textContent('#bk-total')).replace(/\s/g,' ')==='700 kr.','1. feb: foerste=1 virker ikke længere (700 kr.)');
  await next(pg); ok(await where(pg)==='Trin 2 af 4'&&(await pg.$$('[data-add="first"]')).length===0,'1. feb: velkomstrabat ikke valgbar');
  for(const p of ['index.html','priser.html','book.html']){
    await pg.goto(B+p+'?dato=2027-02-01'); const txt=await pg.evaluate(()=>document.body.innerText);
    ok(!/20 %|20 % rabat|31\. jan/.test(txt),p+' efter udløb: ingen tekst om 20 %/31. januar');
    ok(!/Book inden 1\. januar|Book før 1\. januar|Nye priser fra 1\. januar|Booker du inden/.test(txt),p+' efter 1. jan: ingen "Book inden 1. januar"');
  }
  await pg.goto(B+'index.html?dato=2027-02-01'); const ldtxt=await pg.evaluate(()=>[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>s.textContent).join('')); ok(!/rabat første gang/.test(ldtxt),'FAQ JSON-LD uden velkomstrabat efter udløb');
  await pg.goto(B+'priser.html?dato=2027-02-01'); ok(!(await pg.$('#first')),'prisside: rabatkontakt fjernet efter udløb');
  await pg.goto(B+'priser.html?dato=2027-01-15'); ok(!(await pg.$('#first')),'prisside: rabatkontakt er fjernet');
  await pg.goto(B+'index.html?dato=2026-12-20'); ok(!/Nye priser fra|Booker du inden|Book før 1\. januar/.test(await pg.evaluate(()=>document.body.innerText)),'før 1. jan: intet løfte om de gamle priser');

  // ===== FAST VASK =====
  const FP={voks:{car:[700,595,1890,210],big:[800,680,2160,240]},fuld:{car:[600,510,1620,180],big:[700,595,1890,210]}};
  for(const pk of ['voks','fuld']) for(const sz of ['car','big']) for(const iv of ['1','2','3']){
    await fresh(pg,`fast-book.html?pakke=${pk}`); if(sz==='big'){ await pg.click('[data-type="big"]'); await pg.click('[data-type="car"]'); }
    const types=await pg.$$eval('.bk-tile b',x=>x.map(e=>e.textContent)); 
    
    await pg.click(`[data-pkg="${pk}"]`); await next(pg);
    if(iv==='1'&&pk==='voks'&&sz==='car'){ await next(pg); ok(!(await pg.$eval('#bk-err-iv',e=>e.hidden))&&await where(pg)==='Trin 2 af 4','fast: interval skal vælges'); ok((await pg.$$('[data-add="first"]')).length===0,'fast: velkomstrabat kan ikke vælges'); }
    await pg.click(`[data-iv="${iv}"]`);
    await toCalendarPickJanSunday(pg); await next(pg);
    await pg.fill('#f-street','Vej 2'); await pg.fill('#f-km','10'); await pg.fill('#f-name','Fast Kunde'); await next(pg);
    const [f,s2,m,sv]=FP[pk][sz]; const fmt=n=>n.toLocaleString('da-DK');
    const sum=await pg.textContent('.bk-fast');
    ok(sum.includes(fmt(f)+' kr.')&&sum.includes(fmt(s2)+' kr.')&&sum.includes(fmt(m)+' kr.')&&sum.includes('sparer '+fmt(sv)+' kr.'),`fast ${pk}/${sz}/interval ${iv}: ${fmt(f)} → ${fmt(s2)}, min ${fmt(m)}, spar ${fmt(sv)}`);
    if(sz==='car'&&iv!=='1') continue;
    // accept påkrævet
    ok(await pg.getAttribute('#bk-send','href')===null&&await pg.getAttribute('#bk-send','aria-disabled')==='true','fast: SMS-knap låst før accept');
    await pg.click('#bk-send'); await pg.waitForTimeout(150);
    ok(!(await pg.$eval('#bk-acc-err',e=>e.hidden))&&!(await pg.$('.bk-done')),'fast: klik uden accept viser fejl og åbner ikke SMS');
    await pg.check('#f-accept'); await pg.waitForTimeout(50);
    const s=await smsText(pg);
    const ivn={'1':'hver måned','2':'hver anden måned','3':'hver tredje måned'}[iv];
    for(const t of ['fast vaskeaftale','FAST VASKEAFTALE','Interval: '+ivn,'Første vask til normalpris: '+fmt(f)+' kr.','Fra anden vask: '+fmt(s2)+' kr. (15 % rabat','Minimum 3 vaske efter de gældende aftalevilkår: '+fmt(m)+' kr. uden kørsel og tillæg','accepterer vilkårene for fast vaskeaftale','Antal biler: 1','Køreafstand fra Blistrup: ca. 10 km, kørselstillæg 0 kr.','Betaling: Kontant efter hver vask'])
      ok(s&&s.includes(t),`fast SMS (${pk}/${sz}/${iv}) indeholder "${t}"`);
  }
  // fast: et link med en vask, som fast vask ikke gælder for, giver Standardvask
  await fresh(pg,'fast-book.html?pakke=udv');
  ok((await pg.$$eval('.bk-pk.on .bk-pk-top b',x=>x.map(e=>e.textContent)))[0]==='Standardvask','fast: ?pakke=udv falder tilbage til Standardvask');
  // skift til en vask uden fast aftale: bliver til én vask med tydelig besked, og intervallet er der stadig ved skift tilbage
  await next(pg); await pg.click('[data-iv="3"]'); await pg.click('#bk-back'); await pg.click('[data-pkg="ind"]');
  ok(/gælder derfor én vask/.test(await pg.textContent('.bk-pakke'))&&/Forventet pris/.test(await pg.textContent('#bk-total-l')),'fast: Standard Indvendig gør bestillingen til én vask og siger det');
  await next(pg); ok(!(await pg.$('[data-iv]')),'fast: intet interval ved Standard Indvendig'); await pg.click('#bk-back'); await pg.click('[data-pkg="fuld"]'); await next(pg);
  ok(await pg.getAttribute('[data-iv="3"]','aria-pressed')==='true','fast: intervallet er husket');
  await pg.click('[data-iv=""]'); ok(/Forventet pris/.test(await pg.textContent('#bk-total-l')),'fast: Én gang slår aftalen fra');
  // fast: to biler, rabat kun på vask, kørsel én gang
  await fresh(pg,'fast-book.html?pakke=voks'); await pg.click('[data-type="big"]');
  await pg.click('[data-tab="car-0"]'); await pg.click('[data-pkg="voks"]'); await pg.waitForTimeout(80); await pg.click('[data-pkg="fuld"]'); await next(pg);
  await pg.click('[data-iv="2"]'); await pg.click('[data-add="dirty"]'); await toCalendarPickJanSunday(pg); await next(pg);
  await pg.fill('#f-street','V 3'); await pg.fill('#f-km','45'); await pg.fill('#f-name','To Biler'); await next(pg);
  // vask 700+700=1400; fra anden 595+595=1190; dirty 300; kørsel 100 (én gang)
  ok((await pg.textContent('#bk-total')).replace(/\s/g,' ')==='1.800 kr.','fast 2 biler første vask 1.800 kr. (1400+300+100)');
  const sum2=await pg.textContent('.bk-sum'); ok(sum2.includes('1.190 kr.')&&sum2.includes('3.780 kr.')&&sum2.includes('1.590 kr.'),'fast 2 biler: fra anden 1.190, min 3.780, fra anden inkl. tillæg 1.590');

  ok(errs.length===0,'ingen JavaScript-fejl ('+errs.join(' | ')+')');
  await br.close(); console.log(fails?fails+' FEJL':'ALLE TESTS BESTÅET'); process.exit(fails?1:0);
})();
