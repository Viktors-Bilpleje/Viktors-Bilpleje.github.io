// Prissiden: tillæg, skrifter, effekt og visning uden JavaScript eller animation.
// Kør: python3 -m http.server 8765 &  node tests/pris.test.js [mappe med gsap.min.js og ScrollTrigger.min.js]
const {chromium}=require('playwright');
const U='http://localhost:8765/priser.html', GSAP=process.argv[2];
(async()=>{
  const b=await chromium.launch(); let fejl=0;
  const ok=(c,t)=>{ console.log((c?'PASS ':'FAIL ')+t); if(!c) fejl++; };
  const side=async(o={},u='')=>{ const p=await (await b.newContext({viewport:{width:390,height:844},...o})).newPage(); p.on('pageerror',e=>ok(false,'JavaScript-fejl '+e.message));
    if(GSAP) for(const n of ['gsap','ScrollTrigger']) await p.route('**/'+n+'.min.js',r=>r.fulfill({path:GSAP+'/'+n+'.min.js',contentType:'text/javascript'}));
    await p.goto(U+u); return p; };
  const x=p=>p.$eval('.vask-f',e=>new DOMMatrix(getComputedStyle(e).transform).m41/e.offsetWidth);
  let p=await side();
  const t=await p.innerText('#tillaeg');
  for(const s of ['Ekstra beskidt bil','+150 kr.','Hundehår','op til','Stor bil','+100 kr.','Kørsel over 20 km','+50 kr.','Ingen vandslange']) ok(t.includes(s),'tillæg viser '+s);
  ok((await p.$$eval('.prog h3',a=>a.slice(0,2).map(e=>e.textContent))).join()==='Premiumvask,Standardvask','Premiumvask og Standardvask står først');
  ok(!/populær|mest valgt/i.test(await p.innerText('main')),'ingen påstand om populær');
  const f=await p.$$eval('body *',a=>[...new Set(a.filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>getComputedStyle(e).fontFamily.split(',')[0]))]); ok(f.length===2,'kun to skrifter: '+f);
  ok(await p.evaluate(async()=>{ for(const f of ['800 40px "Archivo Smal"','400 17px "Hanken Grotesk"']) if(!(await document.fonts.load(f,'æøåÆØÅ')).length) return false; return true; }),'skrifterne er hentet');
  for(const [bil,n] of [['car',5],['big',5],['van',1]]){ await p.click('#size-'+bil); const l=await p.$$eval('.prog:not([hidden]) .bk',a=>a.map(e=>e.getAttribute('href'))); ok(l.length===n&&l.every(h=>h.includes('bil='+bil)),bil+': '+n+' bookingknapper med rigtig bil'); }
  ok(await p.isHidden('#hel-h')&&await p.isHidden('#hose-pill')&&await p.isVisible('.kun-van'),'varevogn: kun førerkabinen');
  await p.goto('about:blank'); await p.goto(U+'#forskel'); ok(await p.$eval('#forskel',e=>e.open),'#forskel åbner sammenligningen');
  p=await side({},'?dato=2027-01-01'); ok(await p.textContent('#stor-diff')==='100'&&!(await p.$('.p-note[data-until]')),'2027: stor bil +100 kr., besked om nye priser væk');
  // priser og titler må aldrig ligge oven i hinanden, heller ikke med rabat på en smal telefon
  for(const w of [320,360,390,430,820,821,1024,1280,1600]){ p=await side({viewport:{width:w,height:800}}); await p.click('#size-big'); await p.check('#first');
    const r=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,[...document.querySelectorAll('.prog,.till')].some(c=>{ const g=e=>{const r=document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect();}, a=g(c.querySelector('h3')), k=g(c.querySelector('.price,.kr')); return a.right>k.left+1&&a.left<k.right&&a.bottom>k.top+1&&a.top<k.bottom; })]); ok(!r[0]&&!r[1],w+' px: intet overlap, ingen vandret rulning'); await p.context().close(); }
  p=await side({reducedMotion:'reduce'}); await p.waitForTimeout(500); await p.locator('#vask').scrollIntoViewIfNeeded(); ok(Math.abs(await x(p)-.5)<.01,'reduceret bevægelse: billedet står delt på midten');
  p=await side({javaScriptEnabled:false}); ok(await p.isVisible('#premiumvask .bk')&&(await p.innerText('#premiumvask')).includes('600'),'uden JavaScript: pris og booking kan ses');
  if(GSAP){ p=await side(); await p.waitForSelector('.vask.ruller',{timeout:5000}); const rul=async d=>{ await p.evaluate(d=>{ const r=document.getElementById('vask').getBoundingClientRect(); scrollTo({top:r.top+scrollY-innerHeight*d,behavior:'instant'}); },d); await p.waitForTimeout(700); return x(p); };
    await rul(.9); await p.waitForTimeout(300); const a=await rul(.9), c=await rul(.4), d=await rul(.1); ok(a<.02&&c>.05&&c<.95&&d>.99,'mudderet bliver vasket af, mens man ruller: '+[a,c,d].map(n=>n.toFixed(2)));
    await p.click('#forskel summary'); await p.waitForTimeout(400); ok(await rul(.9)<.02,'effekten passer stadig, når siden er blevet højere'); }
  await b.close(); console.log(fejl?fejl+' FEJL':'ALLE TESTS BESTÅET'); process.exit(fejl?1:0);
})();
