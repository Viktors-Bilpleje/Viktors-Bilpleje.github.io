// 72 hele bookingforløb med blandede biler, vaske, tillæg, kørsel og fast vask. Prisen regnes ud her, uafhængigt af hjemmesidens kode,
// og sammenlignes med prisen på skærmen, i SMS'en og i mailen. Sender aldrig noget: links bliver kun læst.
// EKSEMPLER=fil.json gemmer de færdige beskeder (opdigtede kunder), så Viktors app kan testes med dem.
const {chromium,devices}=require('playwright'); const fs=require('fs'); const B='http://localhost:8765/';
const PRIS={car:{fuld:600,voks:700,udv:350,uvoks:400,ind:400},big:{fuld:700,voks:800,udv:450,uvoks:500,ind:500},van:{ind:350}};
const NAVN={fuld:'Standardvask',voks:'Premiumvask',udv:'Standard Udvendig',uvoks:'Premium Udvendig',ind:'Standard Indvendig'}, TYPE={car:'Personbil',big:'Stor bil',van:'Varevogn'};
const IV={1:'hver måned',2:'hver anden måned',3:'hver tredje måned'};
const clean=t=>t.replace(/\s/g,' '), kr=n=>n.toLocaleString('da-DK')+' kr.';
const vand=p=>p!=='ind', fastOk=(t,p)=>t!=='van'&&(p==='fuld'||p==='voks');
// 72 forskellige bestillinger
const J=[]; const add=(biler,o={})=>J.push(Object.assign({biler,km:10},o));
for(const t of ['car','big']) for(const p of Object.keys(PRIS.car)){ add([[t,p]]); add([[t,p]],{dirty:1,km:25}); add([[t,p]],{dog:p!=='udv'&&p!=='uvoks',nohose:vand(p),km:41}); }        // 30
for(const p of ['fuld','voks']) for(const t of ['car','big']) for(const iv of [1,2,3]) add([[t,p]],{fast:iv,km:[0,20,45][iv-1],dirty:iv===2});                                        // 12
add([['van','ind']]); add([['van','ind']],{dirty:1,dog:1,km:61}); add([['van','ind'],['car','fuld']]); add([['van','ind'],['car','udv']],{nohose:1});                                   // 4
add([['car','fuld'],['car','fuld']],{dag:'2027-01-13'}); add([['car','voks'],['car','ind']],{nohose:1,km:30}); add([['car','udv'],['car','udv']],{dirty:1}); add([['car','fuld'],['big','voks']],{fast:2,km:33}); add([['big','voks'],['big','voks']],{fast:1,nohose:1});
add([['car','fuld'],['car','voks'],['big','ind']],{dog:1}); add([['car','ind'],['big','ind'],['van','ind']]); add([['car','fuld'],['car','fuld'],['car','fuld']],{fast:3,dirty:1,km:80});                                                                              // 8
for(const p of ['fuld','voks']) for(const t of ['car','big']) add([[t,p]],{platin:1,km:p==='fuld'?5:22,dirty:t==='big'});                                                              // 4
for(const p of ['fuld','voks','ind']) add([['car',p]],{flex:1}); add([['big','fuld']],{flex:1,fast:1}); add([['car','fuld']],{km:null}); add([['car','voks']],{km:'ca. 23 km'}); add([['car','udv']],{km:'20,5'});  // 7
add([['car','fuld']],{skift:'fast-en',fast:0}); add([['car','voks']],{skift:'en-fast',fast:2}); add([['car','fuld']],{genindlaes:1,fast:2,dirty:1}); add([['car','ind']],{vandskift:1}); add([['big','fuld']],{dag:'2027-01-12'}); add([['car','udv']],{dag:'2027-04-17'}); add([['big','voks']],{dag:'2027-03-13',tid:'Eftermiddag'}); // 7
const forventet=j=>{ const w=j.biler.reduce((a,[t,p])=>a+PRIS[t][p],0), hose=j.nohose?50*j.biler.filter(([,p])=>vand(p)).length:0, hosMig=j.nohose&&j.biler.every(([,p])=>vand(p));
  const k=j.km===null?null:Number(String(j.km).replace(/[^\d,]/g,'').replace(',','.')), drive=k===null||hosMig||k<=20?0:Math.ceil((k-20)/20)*50;
  return {w,hosMig,total:w+hose+(j.dirty?150*j.biler.length:0)+drive,fast:j.biler.reduce((a,[t,p])=>a+PRIS[t][p]*.85,0),k}; };
(async()=>{
  const br=await chromium.launch(); let fails=0; const ud=[], eks=[]; const q=J.map((j,i)=>[i+1,j]);
  const koer=async()=>{ while(q.length){ const [nr,j]=q.shift(); const fejl=[], ok=(c,m)=>{ if(!c) fejl.push(m); };
    const ctx=await br.newContext({...devices['iPhone 13'],reducedMotion:'reduce'}); await ctx.route(/^(?!http:\/\/localhost)/,r=>r.abort()); const pg=await ctx.newPage(); pg.setDefaultTimeout(8000); pg.on('pageerror',e=>fejl.push(e.message));
    const navn=j.biler.map(([t,p])=>TYPE[t]+' '+NAVN[p]).join(' + ')+Object.entries(j).filter(([k,v])=>k!=='biler'&&v).map(([k,v])=>' '+k+(v===1||v===true?'':'='+v)).join('');
    try{
      const F=forventet(j), next=()=>pg.click('#bk-next');
      await pg.goto(B+(j.fast&&nr%2?'fast-book.html':'book.html')+'?dato=2026-12-31'); await pg.waitForSelector('.bk-tile');
      // biler
      const n={car:0,big:0,van:0}; j.biler.forEach(([t])=>n[t]++); for(const t of ['big','van']) if(n[t]) await pg.click(`[data-type="${t}"]`); if(!n.car) await pg.click('[data-type="car"]');
      for(const t in n) for(let i=1;i<n[t];i++) await pg.click(`[data-cnt="${t}"][data-d="1"]`);
      const c={car:0,big:0,van:0}; for(const [t,p] of j.biler){ const id=t+'-'+c[t]++; if(await pg.$(`[data-tab="${id}"]`)) await pg.click(`[data-tab="${id}"]`); await pg.click(`[data-pkg="${p}"]`); }
      if(nr%5===0) await pg.fill('[data-model]','VW Golf');
      await next();
      const alleFast=j.biler.every(([t,p])=>fastOk(t,p)); ok(!!(await pg.$('[data-iv]'))===alleFast,'fast vask vises forkert');
      if(j.skift==='fast-en') await pg.click('[data-iv="1"]'); if(j.skift==='en-fast'){ await pg.click('[data-iv="3"]'); await pg.click('[data-iv=""]'); }
      if(alleFast) await pg.click(`[data-iv="${j.fast||''}"]`);
      ok(!!(await pg.$('[data-add="nohose"]'))===j.biler.some(([,p])=>vand(p)),'vandslange vises forkert');
      if(j.vandskift){ await pg.click('#bk-back'); await pg.click('[data-pkg="udv"]'); await next(); await pg.click('[data-add="nohose"]'); await pg.click('#bk-back'); await pg.click('[data-pkg="ind"]'); await next(); }
      for(const k of ['nohose','dirty','dog','platin']) if(j[k]) await pg.click(`[data-add="${k}"]`);
      if(j.flex) await pg.click('.bk-flex'); else { const d=j.dag||'2027-01-10'; for(let i=0;i<5&&!(await pg.$(`[data-day="${d}"]`));i++) await pg.click('[data-mon="1"]'); await pg.click(`[data-day="${d}"]`); await pg.click(d==='2027-01-12'||d==='2027-01-13'?'[data-time]':`[data-time="${j.tid||'Formiddag'}"]`); }
      if(j.genindlaes) await pg.reload();
      await next();
      ok(!!(await pg.$('#f-street'))===!F.hosMig,'adressefelt vises forkert');
      if(!F.hosMig){ await next(); ok(await pg.isVisible('#bk-err-sted'),'ingen fejl ved manglende adresse'); await pg.fill('#f-street','Prøvevej '+nr); await pg.fill('#f-zip','3230'); await pg.fill('#f-city','Græsted'); if(j.km!==null) await pg.fill('#f-km',String(j.km)); }
      await pg.fill('#f-name','Test Kunde '+nr); await next(); await pg.waitForSelector('.bk-sum');
      if(j.fast){ ok(await pg.getAttribute('#bk-send','href')===null,'SMS er ikke låst før accept'); await pg.check('#f-accept'); }
      ok(clean(await pg.textContent('#bk-total'))===kr(F.total),'skærmen viser '+clean(await pg.textContent('#bk-total'))+', ventede '+kr(F.total));
      ok(clean(await pg.textContent('.bk-grand .mono'))===kr(F.total),'opsummeringen viser en anden pris');
      const sms=decodeURIComponent((await pg.getAttribute('#bk-send','href')).split('body=')[1]), mail=decodeURIComponent((await pg.getAttribute('#bk-mail','href')).split('body=')[1]), s=clean(sms);
      ok(sms===mail,'SMS og mail er forskellige'); ok(s.includes((j.fast?'Forventet pris for første vask: ':'Forventet pris: ')+kr(F.total)),'prisen i beskeden er forkert');
      ok(s.includes('Antal biler: '+j.biler.length+' ('),'antal biler'); ok(s.includes('FAST VASKEAFTALE')===!!j.fast,'fast vask i beskeden');
      if(j.fast) ok(s.includes('Interval: '+IV[j.fast]+' ')&&s.includes('Fra anden vask: '+kr(F.fast)+' (15 %')&&clean(await pg.textContent('.bk-sum')).includes(kr(F.fast)),'pris fra anden vask');
      ok(s.includes('Medlemskort: Jeg vil gerne bruge min gratis vask.')===!!j.platin,'Medlemskort i beskeden'); if(j.platin) ok(/ikke trukket fra endnu/.test(await pg.textContent('.bk-sum')),'Medlemskort forklares ikke');
      ok(s.includes('vandslange')===!!j.nohose,'vandslange i beskeden'); ok(/ekstra beskidte? \(/.test(s)===!!j.dirty,'ekstra beskidt'); ok(/Der er hundehår/.test(s)===!!j.dog,'hundehår');
      ok(j.flex?/Jeg er fleksibel med datoen/.test(s):/(Dato|Første vask): (Man|Tirs|Ons|Tors|Fre|Lør|Søn)dag d\./.test(s),'dato'); ok(/Venlig hilsen\nTest Kunde \d+$/.test(sms),'navn til sidst');
      eks.push({nr,beskrivelse:navn,forventet:{pris:F.total,antalBiler:j.biler.length,fast:j.fast||0,platin:!!j.platin,fleksibel:!!j.flex,navn:'Test Kunde '+nr},besked:sms});
    }catch(e){ fejl.push(e.message.split('\n')[0]); }
    ud[nr]=(fejl.length?'FAIL ':'PASS ')+nr+'. '+navn+(fejl.length?': '+fejl.join('; '):''); if(fejl.length) fails++; await ctx.close(); } };
  await Promise.all(Array.from({length:6},koer));
  // lukkeperioden 14. marts til og med 16. april 2027
  const pg=await br.newPage(); await pg.route(/^(?!http:\/\/localhost)/,r=>r.abort()); await pg.goto(B+'book.html?pakke=fuld&bil=car&dato=2027-02-20'); const luk={};
  for(let i=0;i<3;i++){ Object.assign(luk,await pg.$$eval('[data-day]',a=>Object.fromEntries(a.map(e=>[e.dataset.day,!e.disabled])))); await pg.click('[data-mon="1"]'); }
  const d=(m,x)=>'2027-'+m+'-'+String(x).padStart(2,'0'); let kal=luk['2027-03-13']&&luk['2027-04-17']; for(let x=14;x<=31;x++) kal=kal&&!luk[d('03',x)]; for(let x=1;x<=16;x++) kal=kal&&!luk[d('04',x)];
  ud.push((kal?'PASS ':'FAIL ')+'lukkeperioden: 13. marts åben, 14. marts til 16. april lukket, 17. april åben'); if(!kal) fails++;
  // fuldt bookede dage 14. til 18. februar 2027, for en vask der ellers kan vælges på hverdage, både enkelt og fast vask
  for(const f of ['','&fast=1&interval=2']){ await pg.goto('about:blank'); await pg.goto(B+'book.html?pakke=fuld&bil=car&dato=2027-02-01'+f); const feb=await pg.$$eval('[data-day]',a=>Object.fromEntries(a.map(e=>[e.dataset.day,!e.disabled])));
    const ok2=feb['2027-02-13']&&feb['2027-02-19']&&[14,15,16,17,18].every(x=>feb[d('02',x)]===false);
    ud.push((ok2?'PASS ':'FAIL ')+'fuldt booket 14. til 18. februar, 13. og 19. februar åbne'+(f?' (fast vask)':'')); if(!ok2) fails++; }
  console.log(ud.filter(Boolean).join('\n')); if(process.env.EKSEMPLER) fs.writeFileSync(process.env.EKSEMPLER,JSON.stringify(eks.sort((a,b)=>a.nr-b.nr),null,1));
  await br.close(); console.log(fails?fails+' FEJL af '+J.length:'ALLE '+J.length+' FORLØB BESTÅET'); process.exit(fails?1:0);
})();
