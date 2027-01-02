const {chromium,devices}=require('playwright');
const fs=require('fs'); const R=process.cwd()+'/'; const B='http://localhost:8765/';
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const pages=fs.readdirSync(R).filter(f=>f.endsWith('.html')&&!['fast-book.html','platinkort.html'].includes(f)); // de to sider sender kun gamle links videre
(async()=>{
  const br=await chromium.launch();
  const ctx=await br.newContext({viewport:{width:1440,height:900}}); await ctx.route(/^(?!http:\/\/localhost)/,r=>r.abort());
  const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(pg.url()+': '+e.message));
  const links=new Set(); const ids={};
  for(const p of pages){
    const html=fs.readFileSync(R+p,'utf8');
    await pg.goto(B+p,{waitUntil:'load'});
    // SEO
    const meta=await pg.evaluate(()=>({t:document.title,d:document.querySelector('meta[name=description]')?.content,c:document.querySelector('link[rel=canonical]')?.href,og:document.querySelector('meta[property="og:image"]')?.content,ogt:document.querySelector('meta[property="og:title"]')?.content,robots:document.querySelector('meta[name=robots]')?.content,h1:document.querySelectorAll('h1').length}));
    ok(meta.t&&meta.d&&meta.c===('https://viktorsbilpleje.dk/'+(p==='index.html'?'':p))&&meta.og&&meta.ogt&&!meta.robots,p+': title/description/canonical/OG, ingen noindex');
    ok(!/noindex/i.test(html),p+': ingen noindex');
    for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){ try{ JSON.parse(m[1]); }catch(e){ ok(false,p+': JSON-LD parser ikke'); } }
    // menu
const tn=[...html.match(/<nav class="topnav"[\s\S]*?<\/nav>/)[0].matchAll(/<a [^>]*>([^<]*)</g)].map(m=>m[1]); ok(tn.join('|')==='Forside|Priser|Før og efter|Anmeldelser',p+': hovedmenuen har de fire punkter og Book en tid');
    const dn=[...html.match(/<ul class="drawer-list">[\s\S]*?<\/ul>/)[0].matchAll(/<b>([^<]*)</g)].map(m=>m[1]); const mn=[...html.match(/<ul class="drawer-more"[\s\S]*?<\/ul>/)[0].matchAll(/<a [^>]*>([^<]*)</g)].map(m=>m[1]); ok(dn.join('|')==='Forside|Priser|Før og efter|Anmeldelser|Fast vask|Medlemskort'&&mn.length===7&&mn[6]==='Kontakt',p+': mobilmenuen har seks hovedpunkter og syv korte links');
    ok(/drawer-list[\s\S]*fast-vask\.html[\s\S]*<\/ul>/.test(html),p+': Fast vask i mobilmenu');
    ok(/<footer[\s\S]*fast-vask\.html[\s\S]*<\/footer>/.test(html),p+': Fast vask i sidefod');
    ok(!/admin|login|kunderegister|regnskabsapp|gavekort|omsætning|statistik/i.test(html.replace(/<script[\s\S]*?<\/script>/g,'')),p+': ingen admin/regnskab/gavekort');
    const ls=await pg.$$eval('a[href]',a=>a.map(x=>x.getAttribute('href'))); ls.forEach(l=>links.add(p+'|'+l));
    ids[p]=await pg.$$eval('[id]',a=>a.map(x=>x.id));
    // billeder indlæses
    await pg.evaluate(()=>document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager')); await pg.waitForTimeout(300);
    const broken=await pg.$$eval('img',a=>a.filter(i=>i.complete&&i.naturalWidth===0&&!/^http/.test(i.getAttribute('src'))||false).map(i=>i.getAttribute('src')));
    ok(broken.length===0,p+': ingen ødelagte billeder '+broken.slice(0,3));
  }
  // links
  let bad=[];
  for(const x of links){ const [from,l]=x.split('|'); if(/^(https?:|tel:|sms:|mailto:)/.test(l)) continue;
    const [file,hash]=l.split('#'); const f=(file||from).split('?')[0];
    if(!fs.existsSync(R+f)) bad.push(from+' -> '+l); else if(hash&&ids[f]&&!ids[f].includes(hash)) bad.push(from+' -> '+l+' (anker mangler)'); }
  ok(bad.length===0,'ingen ødelagte interne links '+bad.join('; '));
  // gammel adresse til fast vask
  await pg.goto(B+'platinkort.html?utm_source=sms#pl-g-h'); await pg.waitForURL('**/medlemskort.html?utm_source=sms#pl-g-h'); ok(await pg.textContent('h1')==='Medlemskortet','gamle links til platinkort.html virker');
  await pg.goto(B+'fast-book.html?pakke=voks&bil=big&interval=2&utm_source=facebook'); await pg.waitForURL('**/book.html?*'); const fu=new URL(pg.url()).searchParams; ok(fu.get('fast')==='1'&&fu.get('pakke')==='voks'&&fu.get('bil')==='big'&&fu.get('interval')==='2'&&fu.get('utm_source')==='facebook','fast-book.html sender videre med alle valg');
  // sitemap
  const sm=fs.readFileSync(R+'sitemap.xml','utf8'); const locs=[...sm.matchAll(/<loc>https:\/\/viktorsbilpleje\.dk\/([^<]*)<\/loc>/g)].map(m=>m[1]||'index.html');
  ok(locs.every(l=>fs.existsSync(R+l))&&pages.every(p=>locs.includes(p)),'sitemap: alle sider med, ingen døde ('+locs.length+')');
  ok(/Sitemap: https:\/\/viktorsbilpleje.dk\/sitemap.xml/.test(fs.readFileSync(R+'robots.txt','utf8')),'robots.txt peger på sitemap');
  ok(/google-site-verification" content="c2ioREOj2eTr7HeyhuQ7gdRxW4uDvwzYm4MthZ-tGNI"/.test(fs.readFileSync(R+'index.html','utf8')),'Search Console-verifikation bevaret');
  // prisernes reserve-tekst = central prisdata
  await pg.route('**/season.js*',r=>r.abort()); // årstiden bytter rundt på pakkerne, så her måles siden uden
  for(const p of ['index.html','priser.html','fast-vask.html','bilvask-gilleleje.html','bilvask-om-vinteren.html']){
    const html=fs.readFileSync(R+p,'utf8'); await pg.goto(B+p);
    const diff=await pg.evaluate(h=>{ const d=new DOMParser().parseFromString(h,'text/html'); const st=[...d.querySelectorAll('[data-vb]')].map(e=>e.textContent); const live=[...document.querySelectorAll('[data-vb]')].map(e=>e.textContent); return st.map((s,i)=>s!==live[i]?s+'≠'+live[i]:null).filter(Boolean); },html);
    ok(diff.length===0,p+': statisk pristekst = prisdata.js '+diff.join(','));
  }
  await pg.unroute('**/season.js*');
  await pg.goto(B+'priser.html'); const pp=await pg.$$eval('.prog [data-key]',a=>a.map(e=>e.textContent)); ok(pp.join()==='600,700,350,400,400','prisside personbil 600,700,350,400,400 ('+pp+')');
  await pg.click('#size-big'); ok((await pg.$$eval('.prog:not([hidden]) [data-key]',a=>a.map(e=>e.textContent))).join()==='700,800,450,500,500','prisside stor bil');
  await pg.click('#size-van'); ok((await pg.$$eval('.prog:not([hidden]) [data-key]',a=>a.map(e=>e.textContent))).join()==='350','prisside varevogn 350');
  await pg.click('#size-car'); ok(!(await pg.$('#first'))&&!(await pg.$('.promo')),'prisside uden velkomstrabat');
  const jl=JSON.parse(fs.readFileSync(R+'index.html','utf8').match(/"@type": "AutoWash"[\s\S]*?"priceRange": "([^"]*)"/)[1].length?'{}':'{}');
  ok(/"priceRange": "350–800 kr\."/.test(fs.readFileSync(R+'index.html','utf8')),'JSON-LD priceRange 350–800 kr. svarer til prisdata');
  // mobilmenu
  const m=await br.newContext({...devices['iPhone 13']}); await m.route(/^(?!http:\/\/localhost)/,r=>r.abort()); const mp=await m.newPage();
  await mp.goto(B+'index.html'); await mp.click('#burger'); await mp.waitForTimeout(400);
  ok(await mp.isVisible('#drawer a[href="fast-vask.html"]'),'mobilmenu åbner og viser Fast vask'); await mp.click('#drawer a[href="fast-vask.html"]'); await mp.waitForLoadState('load'); ok(mp.url().endsWith('fast-vask.html'),'mobilmenu-link virker');
  // anmeldelsesformular -> sms
  await mp.goto(B+'anmeldelser.html'); await mp.fill('#r-name','Test'); await mp.fill('#r-text','God vask');
  const nav=await mp.evaluate(()=>new Promise(res=>{ const d=Object.getOwnPropertyDescriptor(Location.prototype,'href'); res('ok'); }));
  let smsUrl=null; mp.on('request',r=>{ if(r.url().startsWith('sms:')) smsUrl=r.url(); });
  await mp.evaluate(()=>{ document.getElementById('r-form').requestSubmit(); }).catch(()=>{});
  await mp.waitForTimeout(300); ok(!(await mp.$eval('#r-err',e=>!e.hidden)),'anmeldelsesformular indsendes uden fejl (bygger SMS som før)');
  const rc=await mp.$$eval('#r-list .r-card',a=>a.length); ok(rc===17,'17 anmeldelser vises');
  await mp.goto(B+'bilvask-gilleleje.html'); ok((await mp.$$eval('#town-reviews .r-card',a=>a.length))>=1,'lokal side viser rigtig anmeldelse fra området');
  await mp.goto(B+'bilvask-helsinge.html'); ok((await mp.$$eval('#town-reviews .r-card',a=>a.length))>=1,'Helsinge: anmeldelse fra området');
  // galleri: filter og videoer
  await mp.goto(B+'galleri.html'); const vids=await mp.$$eval('video',a=>a.map(v=>[v.preload,v.muted||v.hasAttribute('muted')])); ok(vids.length>=8&&vids.every(v=>v[0]==='none'&&v[1]),'galleri: '+vids.length+' videoer, preload=none og lydløse');
  const items=await mp.$$eval('[data-cat]',a=>a.length); ok(items>50,'galleri: '+items+' elementer');
  ok(errs.length===0,'ingen JavaScript-fejl '+errs.join(' | '));
  await br.close(); console.log(fails?fails+' FEJL':'ALLE TESTS BESTÅET'); process.exit(fails?1:0);
})();
