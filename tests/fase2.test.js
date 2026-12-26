// Pakkevælger, sammenligning, besparelser, vurdering på billeder, deling, galleri, billedvisning, menu, kort og årsskiftet.
// Der sendes aldrig noget: sms:- og mailto:-links læses kun.
const {chromium}=require('playwright'); const fs=require('fs'); const B='http://localhost:8765/';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const P={car:{voks:600,fuld:500,udv:250,uvoks:300,ind:300},big:{voks:700,fuld:600,udv:350,uvoks:400,ind:400},van:{ind:250}};
const N={fuld:'Standardvask',voks:'Premiumvask',udv:'Standard Udvendig',uvoks:'Premium Udvendig',ind:'Standard Indvendig'};
(async()=>{
  const br=await chromium.launch();
  const ny=async(o={})=>{ const c=await br.newContext(Object.assign({viewport:{width:390,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'},o)); await c.route(/^(?!http:\/\/localhost)/,r=>r.abort()); const p=await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror',e=>ok(false,'JavaScript-fejl: '+e.message)); return p; };
  const parts=[
  async()=>{ // pakkevælgeren: alle svar for alle biltyper
    for(const bil of ['car','big']) for(const [hvad,voks,k] of [['ind',null,'ind'],['ud','ja','uvoks'],['ud','nej','udv'],['hel','ja','voks'],['hel','nej','fuld']]){
      const p=await ny(); await p.goto(B+'priser.html'); ok(await p.isHidden('#find-box'),'vælgeren er lukket fra start'); await p.click('#find-open');
      await p.click(`[data-a="${bil}"]`); await p.click(`[data-a="${hvad}"]`); if(voks) await p.click(`[data-a="${voks}"]`); else ok(!(await p.$('[data-q="voks"]')),'voks-spørgsmålet vises ikke ved kun indvendig');
      const t=await p.innerText('.find-res'); ok(t.includes(N[k])&&t.includes(P[bil][k]+' kr.'),`vælger ${bil}/${hvad}/${voks}: ${N[k]} ${P[bil][k]} kr.`);
      ok(/hundehår/i.test(t)===(k!=='udv'&&k!=='uvoks'),'hundehår nævnes kun, når kabinen er med');
      await p.click('#find-go'); await p.waitForSelector('.bk-chosen'); const c=await p.innerText('.bk-chosen'); ok(c.includes(N[k])&&c.includes(bil==='car'?'Personbil':'Stor bil')&&/Trin 2 af 4/.test(await p.innerText('#bk-where')),'bookingen starter på trin 2 med '+c.replace(/\n/g,' ')); await p.context().close(); }
  },
  async()=>{
    const p=await ny(); await p.goto(B+'priser.html#find'); await p.waitForSelector('#find-q'); ok(true,'priser.html#find åbner vælgeren');
    await p.click('[data-a="van"]'); let t=await p.innerText('.find-res'); ok(/førerkabinen/.test(t)&&t.includes('250 kr.')&&!(await p.$('[data-q]')),'varevogn: direkte til indvendig vask af førerkabinen, 250 kr.'); ok(!/bagagerum/.test(t),'varevogn: bagagerum loves ikke');
    await p.click('[data-om="alt"]'); ok(/Hvilken bil/.test(await p.innerText('#find-q')),'Start forfra virker');
    await p.click('[data-a="car"]'); await p.click('[data-a="hel"]'); await p.click('[data-a="tvivl"]'); t=await p.innerText('#find-box'); ok(/For 100 kr\. ekstra/.test(t)&&t.includes('500 kr.')&&t.includes('600 kr.'),'tvivl: viser begge og forskellen på 100 kr.');
    ok((await p.$$eval('#find-box .btn-signal',a=>a.length))===0,'tvivl: ingen af de to vaske er fremhævet');
    await p.click('#size-big'); ok((await p.innerText('#find-box')).includes('700 kr.'),'skifter man biltype, følger vælgeren med');
    await p.check('#first',{force:true}); t=await p.innerText('#find-box'); ok(/For 80 kr\. ekstra/.test(t)&&t.includes('480 kr.')&&t.includes('560 kr.'),'rabat: 480, 560 og forskel 80 kr.');
    await p.reload(); await p.waitForSelector('#find-q'); ok(/Hvad trænger/.test(await p.innerText('#find-q')),'biltypen genbruges og spørges der ikke om igen');
    await p.goto(B+'book.html?pakke=ind&bil=van'); ok((await p.innerText('.bk-chosen')).includes('Varevogn'),'varevogn føres med til booking'); await p.context().close();
  },
  async()=>{ // sammenligning, besparelse og deling
    const p=await ny(); await p.goto(B+'priser.html'); const c=()=>p.innerText('#forskel'); await p.click('#forskel summary');
    let t=await c(); ok(/For 100 kr\. ekstra/.test(t)&&/Læderpleje/.test(t)&&/2–3 timer/.test(t),'sammenligning hele bilen: 100 kr., læder og tid');
    await p.click('[data-par="ud"]'); t=await c(); ok(/For 50 kr\. ekstra/.test(t)&&!/Læder/i.test(t)&&t.includes('250 kr.')&&t.includes('300 kr.'),'sammenligning kun udvendig: 50 kr., ingen læderpleje');
    ok((await p.getAttribute('[data-cb="1"]','href')).includes('pakke=uvoks'),'Book fører til Premium Udvendig');
    await p.click('[data-par="hel"]'); await p.check('#first',{force:true}); t=await c(); ok(/For 80 kr\. ekstra/.test(t)&&t.includes('400 kr.')&&t.includes('480 kr.'),'sammenligning med rabat');
    for(const [k,v] of Object.entries(P.car)){ const s=await p.innerText(`.prog:has([data-key="${k}"])`); ok(s.includes(v+' kr.')&&s.includes(String(v*.8))&&s.includes('Du sparer '+v*.2+' kr.'),`${N[k]}: normalpris ${v}, rabatpris ${v*.8}, sparer ${v*.2}`); }
    await p.uncheck('#first',{force:true}); ok(!(await p.isVisible('.prog .saves')),'uden rabat vises ingen besparelse');
    await p.click('#size-van'); ok(await p.isHidden('#forskel'),'varevogn: ingen sammenligning'); await p.click('#size-big');
    await p.evaluate(()=>{ window.__s=null; navigator.share=async d=>{ window.__s=d; }; }); await p.click('#premiumvask .del'); let u=(await p.evaluate(()=>window.__s)).url; ok(u===B+'priser.html?pakke=voks&bil=big#premiumvask','delingslink: '+u);
    await p.evaluate(()=>{ navigator.share=undefined; Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__c=t}},configurable:true}); }); await p.click('#premiumvask .del'); await p.waitForTimeout(50); ok((await p.evaluate(()=>window.__c))===u&&/kopieret/.test(await p.innerText('#premiumvask .del')),'uden delefunktion kopieres linket');
    await p.evaluate(()=>{ Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}); }); await p.click('#udvendig .del'); ok((await p.inputValue('.del-url')).includes('pakke=udv&bil=big'),'uden adgang til at kopiere vises linket');
    const q=await ny(); await q.goto(u); await q.waitForTimeout(300); ok((await q.getAttribute('#size-big','aria-pressed'))==='true'&&await q.$eval('#premiumvask',e=>e.classList.contains('is-shared')&&e.getBoundingClientRect().top<400&&e.getBoundingClientRect().top>0),'delt link åbner Premiumvask til stor bil');
    await q.goto(B+'priser.html?pakke=voks&bil=van'); ok(await q.isVisible('#premiumvask'),'forkert kombination i linket vælger ikke varevogn'); await q.goto(B+'priser.html?bil=<script>&pakke=xx'); ok(await q.isVisible('#standardvask'),'ugyldigt link giver den almindelige side'); await q.context().close(); await p.context().close();
  },
  async()=>{ // send billeder
    const T='Hej Viktor. Jeg vil gerne have en vurdering af, hvilken vask der passer til min bil. Jeg vedhæfter et par billeder.';
    const p=await ny(); for(const f of ['priser.html','galleri.html','hundehaar.html','indvendig-rengoering.html','udvendig-haandvask.html','book.html?pakke=ind&bil=car']){ await p.goto(B+f); const a=await p.$$eval(':is(.ask,.spoerg) a',x=>x.map(e=>e.getAttribute('href')));
      ok(a.length===2&&a[0].startsWith('sms:+4561302294?&body=')&&decodeURIComponent(a[0].split('body=')[1])===T&&a[1].startsWith('mailto:viktorbilpleje@gmail.com?subject=')&&decodeURIComponent(a[1].split('body=')[1])===T,f+': SMS og mail med den rigtige tekst'); ok(/vedhæfter selv/.test(await p.innerText(':is(.ask,.spoerg)')),f+': forklarer, at man selv vedhæfter'); } await p.context().close();
  },
  async()=>{ // galleri og stor visning
    const p=await ny(); await p.goto(B+'galleri.html'); const all=await p.$$eval('[data-cat]',a=>a.length);
    for(const b of await p.$$eval('.g-filter button',a=>a.map(x=>x.dataset.f))){ await p.click(`.g-filter [data-f="${b}"]`); const r=await p.evaluate(f=>{ const v=[...document.querySelectorAll('[data-cat]')].filter(e=>e.offsetParent); return [v.length,v.every(e=>f==='alle'||e.dataset.cat.split(' ').includes(f))]; },b); ok(r[0]>2&&r[1],`filter ${b}: ${r[0]} billeder`); }
    ok(all===58,'alle 58 elementer findes stadig'); await p.goto(B+'galleri.html?vis=foer-efter'); ok(await p.isVisible('.ba-card'),'gammelt link med ?vis=foer-efter virker');
    const nb=await p.$$eval('.ba-card .ba-cap b',a=>a.map(x=>x.textContent.split(',')[0])); ok(nb.every((x,i)=>x!==nb[i+1]),'samme bil ligger aldrig to gange i træk');
    const card=p.locator('.ba-card').nth(4); await card.scrollIntoViewIfNeeded(); const y=await p.evaluate(()=>scrollY); await card.locator('.ba-open').click(); await p.waitForTimeout(300); ok(await p.isVisible('#lb')&&/5 \/ 44/.test(await p.innerText('#lb-count')),'stor visning åbner på billede 5 af 44');
    await p.click('#lb-next'); ok(/6 \/ 44/.test(await p.innerText('#lb-count')),'næste'); await p.click('#lb-prev'); await p.click('#lb-prev'); ok(/4 \/ 44/.test(await p.innerText('#lb-count')),'forrige');
    const box=await p.locator('#lb .ba').boundingBox(); ok(Math.abs(box.width/box.height-4/3)<.02&&box.width<=390,'billedet beholder sine proportioner');
    ok((await p.getAttribute('.lb-go','href'))==='priser.html#udvendig','Få samme behandling: '+await p.getAttribute('.lb-go','href'));
    await p.goBack(); await p.waitForTimeout(350); ok(p.url().includes('galleri.html')&&await p.isHidden('#lb')&&Math.abs(await p.evaluate(()=>scrollY)-y)<3,'telefonens tilbageknap lukker billedet, og man er samme sted');
    const swipe=async(x0,x1,sel)=>p.evaluate(([x0,x1,sel])=>{ const e=document.querySelector(sel), y=e.getBoundingClientRect().top+5; const t=x=>[new Touch({identifier:1,target:e,clientX:x,clientY:y})]; e.dispatchEvent(new TouchEvent('touchstart',{touches:t(x0),changedTouches:t(x0),bubbles:true})); e.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:t(x1),bubbles:true})); },[x0,x1,sel]);
    await card.locator('.ba-open').click(); await p.waitForTimeout(250); await swipe(300,100,'.lb-bar'); ok(/6 \/ 44/.test(await p.innerText('#lb-count')),'stryg uden for billedet bladrer'); await swipe(300,100,'#lb .ba input'); ok(/6 \/ 44/.test(await p.innerText('#lb-count')),'stryg på slideren bladrer ikke');
    ok((await p.$eval('.ba',e=>getComputedStyle(e).touchAction)).includes('pan-y'),'lodret rulning virker hen over slideren'); await p.context().close();
    const d=await ny({viewport:{width:1280,height:800},isMobile:false,hasTouch:false}); await d.goto(B+'galleri.html'); await d.locator('.ba-open').first().click(); await d.waitForTimeout(250); await d.keyboard.press('ArrowRight'); ok(/2 \/ 44/.test(await d.innerText('#lb-count')),'piletast bladrer');
    for(let i=0;i<9;i++) await d.keyboard.press('Tab'); ok(await d.evaluate(()=>document.activeElement.closest('#lb')!==null),'Tab bliver inde i visningen'); await d.keyboard.press('Escape'); await d.waitForTimeout(350); ok(await d.isHidden('#lb')&&await d.evaluate(()=>document.activeElement.classList.contains('ba-open')),'Escape lukker, og markøren er tilbage på billedet'); await d.context().close();
    const l=await ny({viewport:{width:740,height:360}}); await l.goto(B+'galleri.html'); await l.locator('.ba-open').first().click(); await l.waitForTimeout(250); const b=await l.locator('#lb .ba').boundingBox(), n=await l.locator('#lb-next').boundingBox(); ok(b.height>220&&b.y>=0&&b.y+b.height<=360&&n.x>=b.x+b.width,'liggende mobil: billedet er '+Math.round(b.height)+' px højt, og pilene dækker det ikke'); await l.context().close();
  },
  async()=>{ // menu, bundmenu, kort, noter, forstørret tekst
    const p=await ny({viewport:{width:320,height:568}}); await p.goto(B+'index.html'); await p.click('#burger'); await p.waitForTimeout(450); const li=await p.$$eval('#drawer a',a=>a.map(x=>x.getBoundingClientRect().height)); ok(li.length===10&&li.every(h=>h>=44),'mobilmenu 320 px: 10 links på mindst 44 px'); await p.locator('#drawer .btn').scrollIntoViewIfNeeded(); ok(await p.isVisible('#drawer .btn'),'Book en tid kan nås i menuen');
    await p.click('#drawer a[href="index.html#faq"]'); await p.waitForTimeout(500); const fy=await p.$eval('#faq',e=>e.getBoundingClientRect().top); ok(fy>-5&&fy<200,'Ofte stillede spørgsmål: menuen lukker og ruller derhen');
    ok(await p.$eval('#area-map',async e=>{ e.scrollIntoView(); await new Promise(r=>setTimeout(r,700)); return e.classList.contains('mp-fail')&&/Blistrup/.test(e.textContent)&&!!e.querySelector('a'); }),'kortet kan ikke hentes: området vises som tekst med links');
    await p.goto(B+'book.html?pakke=fuld&bil=car'); ok(await p.evaluate(()=>{ const m=document.querySelector('.mbar'); return !m||getComputedStyle(m).display==='none'; }),'ingen dobbelt bundmenu i bookingen');
    for(let i=0;i<3&&!(await p.$('[data-day="2027-01-10"]'));i++) await p.click('[data-mon="1"]'); await p.click('[data-day="2027-01-10"]'); await p.click('[data-time="Formiddag"]'); await p.click('#bk-next'); await p.waitForSelector('#f-note'); await p.evaluate(()=>scrollTo(0,99999)); await p.waitForTimeout(150);
    const g=await p.evaluate(()=>document.querySelector('#bk-foot').getBoundingClientRect().top-document.querySelector('#f-note').getBoundingClientRect().bottom); ok(g>=16,'320 px: bemærkningsfeltet har '+Math.round(g)+' px luft til bundlinjen'); await p.context().close();
    const bs=await chromium.launch({args:['--blink-settings=defaultFontSize=32']}); const s=await (await bs.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'})).newPage(); await s.route(/^(?!http:\/\/localhost)/,r=>r.abort()); for(const f of ['index.html','priser.html','book.html','galleri.html','hundehaar.html']){ await s.goto(B+f); await s.waitForTimeout(100); const w=await s.evaluate(()=>[...document.querySelectorAll('main .btn,main h1,main p')].filter(e=>e.offsetParent&&!e.closest('.r-grid,.g-filter,[class*=scroll],.r-card')&&e.getBoundingClientRect().right>innerWidth+2).length); ok(w===0,f+': tekst i dobbelt størrelse bliver på skærmen'); } await bs.close();
  },
  async()=>{ // årsskiftet og rabattens slutdato
    const p=await ny();
    await p.goto(B+'priser.html?dato=2027-01-31'); ok(await p.isVisible('.promo'),'31. januar: rabatten er der'); await p.goto(B+'priser.html?dato=2027-02-01'); ok(!(await p.$('.promo'))&&!(await p.isVisible('.saves')),'1. februar: rabatten er væk');
    await p.goto(B+'book.html?pakke=fuld&bil=car&foerste=1&dato=2027-02-01'); ok((await p.innerText('#bk-total'))==='600 kr.','efter udløb kan rabatten ikke slås til i adressen'); await p.context().close();
    const NY={car:{voks:700,fuld:600,udv:300,uvoks:400,ind:400},big:{voks:800,fuld:700,udv:400,uvoks:500,ind:500},van:{ind:350}}; const c=await ny();
    for(const [d,T] of [['2026-12-31',P],['2027-01-01',NY]]){
      for(const bil of ['car','big','van']) for(const k in T[bil]){ await c.goto(B+`book.html?pakke=${k}&bil=${bil}&dato=${d}`); const v=await c.innerText('#bk-total'); ok(v===T[bil][k]+' kr.',`${d} booking ${bil}/${k}: ${v}`); await c.evaluate(()=>sessionStorage.clear()); }
      await c.goto(B+'priser.html?dato='+d); for(const bil of ['car','big']){ await c.click('#size-'+bil); for(const k in T[bil]) ok((await c.innerText(`[data-key="${k}"]`))===String(T[bil][k]),`${d} prissiden ${bil}/${k}`); }
      ok((await c.textContent('#forskel')).includes(T.big.voks+' kr.'),d+' sammenligningen følger med');
      await c.goto(B+'fast-vask.html?dato='+d); ok((await c.innerText('[data-vb="diff.car.fuld"]'))===String(T.car.fuld*.15),d+' fast vask: sparer '+T.car.fuld*.15);
      for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html'))){ await c.goto(B+f+'?dato='+d); const bad=await c.evaluate(T=>[...document.querySelectorAll('[data-vb]')].filter(e=>{ const [a,b]=e.dataset.vb.split('.'); return T[a]&&e.textContent!==String(T[a][b]); }).map(e=>e.dataset.vb),T);
        const hoved=await c.evaluate(()=>[document.querySelector('meta[name="description"]').content,(document.querySelector('meta[property="og:description"]')||{}).content,...[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>(JSON.parse(e.textContent),e.textContent))].join(' '));
        const gl=d>='2027'?/250 kr|250–700|fra 500 kr/:/250–800|300–800|fra 600 kr/; ok(!bad.length&&!gl.test(hoved),d+' '+f+': priser og beskrivelse '+bad); }
      ok(await c.goto(B+'index.html?dato='+d).then(()=>c.evaluate(()=>/Nye priser fra 1\. januar/.test(document.body.innerText)))===(d<'2027'),d+' beskeden om nye priser'); }
    await c.context().close();
  },
  async()=>{ // alle kombinationer af bil, pakke, rabat, tillæg og kørsel mod en selvstændig udregning
    const p=await ny(); let n=0,bad=[]; for(const bil in P) for(const k in P[bil]) for(const f of [0,1]) for(const d of [0,1]) for(const h of bil==='van'?[0]:[0,1]) for(const km of h?['']:['','20','25','41']){
      await p.goto(B+`book.html?pakke=${k}&bil=${bil}&foerste=${f}`); if(d) await p.click('[data-add="dirty"]'); if(h) await p.click('[data-add="nohose"]');
      const want=P[bil][k]*(f?.8:1)+d*150+h*50+(km===''?0:{20:0,25:50,41:100}[km]);
      if(km!==''){ await p.evaluate(km=>{ sessionStorage.setItem('vb-kontakt',JSON.stringify({km})); },km); await p.reload(); }
      const got=await p.innerText('#bk-total'); n++; if(got!==want.toLocaleString('da-DK')+' kr.') bad.push([bil,k,f,d,h,km,got,want].join('/')); await p.evaluate(()=>sessionStorage.clear()); await p.goto('about:blank'); }
    ok(!bad.length,n+' priskombinationer regnet rigtigt '+bad.slice(0,4)); await p.context().close();
  },
  async()=>{ // kundetyper, der ikke er dækket af scenarier.test.js: fra Google, Facebook, galleriet, SUV, hund, kun ring
    for(const [navn,start] of [['Google','index.html?gclid=x&utm_source=google'],['Facebook','index.html?fbclid=x&utm_source=facebook']]){ const p=await ny(); await p.goto(B+start); await p.locator('.hero .btn-signal').click(); await p.waitForURL('**/priser.html*'); await p.click('#standardvask a[href^="book"]'); await p.waitForSelector('.bk-chosen'); ok(/Standardvask/.test(await p.innerText('.bk-chosen')),'fra '+navn+': tre tryk til trin 2 med Standardvask valgt'); await p.context().close(); }
    let p=await ny(); await p.goto(B+'galleri.html'); await p.locator('.ba-card .cap-go, .ba-card a[href^="priser.html"]').first().click(); await p.waitForURL('**/priser.html*'); ok(await p.isVisible('#standard-indvendig, #indvendig, .prog'),'fra galleriet: Få samme behandling åbner prissiden'); await p.context().close();
    p=await ny(); await p.goto(B+'hundehaar.html'); await p.locator('main a[href*="book.html"]').first().click(); await p.waitForURL('**/book.html*'); ok(/Indvendig|Standardvask/.test(await p.innerText('main')),'hundehår: siden fører til booking af en indvendig vask'); ok(/hundehår/i.test(await p.innerText('main')),'hundehår: tillægget nævnes i bookingen'); await p.context().close();
    p=await ny(); for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html')&&!/book/.test(f))){ await p.goto(B+f); const a=await p.$$eval('.mbar a',x=>x.map(e=>[e.getAttribute('href').split('?')[0],Math.round(e.getBoundingClientRect().height)])); ok(a.length===3&&a[0][0]==='tel:+4561302294'&&a[1][0].startsWith('sms:+4561302294')&&/book/.test(a[2][0])&&a.every(x=>x[1]>=44),f+': Ring, SMS og Book vask i bundmenuen'); const g=await p.evaluate(()=>{ scrollTo(0,9e9); const m=document.querySelector('.mbar').getBoundingClientRect(), l=[...document.querySelectorAll('footer a')].pop().getBoundingClientRect(); return m.top-l.bottom; }); ok(g>=0,f+': bundmenuen dækker ikke det sidste link'); } await p.context().close();
  },
  async()=>{ // slideren glider af sig selv fra kant til kant, én gang, og stopper, når man rører den
    const maal=(p,ms)=>p.evaluate(ms=>new Promise(r=>{ const i=[...document.querySelectorAll('.ba-list .ba')][0].querySelector('input'); let a=50,b=50; const t0=performance.now(); const f=()=>{ a=Math.min(a,+i.value); b=Math.max(b,+i.value); performance.now()-t0<ms?requestAnimationFrame(f):r([a,b,+i.value]); }; f(); }),ms);
    for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html')&&/class="ba"/.test(fs.readFileSync(f,'utf8')))){ const p=await ny({reducedMotion:'no-preference'}); await p.goto(B+f); ok(await p.evaluate(()=>[...document.querySelectorAll('.ba')].every(b=>b.closest('.ba-list,#lb'))),f+': alle slidere er med'); await p.locator('.ba-list .ba').first().scrollIntoViewIfNeeded(); await p.locator('.ba-list .ba').first().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'})); const [a,b,v]=await maal(p,6200); ok(a<=1&&b>=99&&v===50,`${f}: stregen gik fra ${a} til ${b} og endte på ${v}`); await p.context().close(); }
    const p=await ny({reducedMotion:'no-preference',isMobile:false,hasTouch:false}); await p.goto(B+'galleri.html'); const s=p.locator('.ba-list .ba').first(); await s.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'})); await p.waitForTimeout(900); const r=await s.boundingBox(); await p.mouse.move(r.x+r.width*.3,r.y+40); await p.mouse.down(); await p.mouse.move(r.x+r.width*.2,r.y+40,{steps:4}); await p.mouse.up(); const v0=await s.locator('input').inputValue(); await p.waitForTimeout(1200); ok(v0<30&&v0===await s.locator('input').inputValue(),'glidet stopper, når man selv trækker'); await p.context().close();
    const q=await ny(); await q.goto(B+'galleri.html'); const z=await maal(q,1500); ok(z[0]===50&&z[1]===50,'ingen bevægelse, når telefonen er sat til reduceret bevægelse'); await q.context().close();
  },
  async()=>{ // personoplysninger i det offentlige
    const js=fs.readFileSync('script.js','utf8'); const names=[...js.match(/const REVIEWS=\[[\s\S]*?\n  \];/)[0].matchAll(/name:'([^']*)'/g)].map(m=>m[1].split(',')[0]); ok(names.length===14&&names.every(n=>/^(\S{1,3}…?)( \S\.)*$/.test(n)),'kun forkortede navne i den offentlige kode');
    const p=await ny(); await p.goto(B+'anmeldelser.html'); const st=[...js.matchAll(/\{stars:(\d)/g)].slice(-14).map(m=>+m[1]); ok((await p.innerText('.r-avg'))===(st.reduce((a,b)=>a+b)/14).toFixed(1).replace('.',','),'gennemsnittet er regnet af de 14 anmeldelser'); await p.context().close();
  }];
  const only=process.argv[2]; const q=only?[parts[only]]:parts.slice(); await Promise.all([0,1,2,3].map(async()=>{ let f; while(f=q.shift()) await f().catch(e=>ok(false,'stoppede: '+e.message.split('\n')[0]+(e.stack.match(/fase2\.test\.js:\d+/)||''))); }));
  await br.close(); console.log(fails?fails+' FEJL':'ALLE TESTS BESTÅET'); process.exit(fails?1:0);
})();
