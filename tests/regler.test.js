// Regler og priser: tjekker uden browser, at teksterne på siderne passer med prisdata.js, som er det ene sted, priser og regler står.
const fs=require('fs'), vm=require('vm'); let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const win={}; vm.runInNewContext(fs.readFileSync('prisdata.js','utf8'),{window:win,document:{readyState:'loading',addEventListener(){}},location:{search:'',hostname:'x'},URLSearchParams,URL,Date,Intl}); const VB=win.VB;
// Viktors godkendte priser og regler. Ændres de, skal både denne liste, prisdata.js og hans egen app rettes.
ok(JSON.stringify(VB.PRICES)===JSON.stringify({car:{voks:700,fuld:600,udv:350,uvoks:400,ind:400},big:{voks:800,fuld:700,udv:450,uvoks:500,ind:500},van:{ind:350}}),'priser');
ok(JSON.stringify(VB.FEES)===JSON.stringify({nohose:50,dirty:150,dogMax:150,lateCancel:200,platinPremium:50}),'tillæg');
ok([0,20,21,40,41,61].map(VB.driveFee).join()==='0,0,50,50,100,150','kørsel'); ok(VB.FAST.pct===15&&VB.FAST.minWashes===3&&VB.FAST.pkgs.join()==='voks,fuld'&&VB.FAST.intervals.length===3,'fast vask');
ok([600,700,800].map(VB.fastPrice).join()==='510,595,680','fast vask: 510, 595 og 680 kr.'); ok(!VB.needsHose('ind')&&['udv','uvoks','fuld','voks'].every(VB.needsHose),'vand og strøm');
ok(VB.LUKKET.til===true&&VB.LUKKET.fra==='2027-03-14'&&VB.LUKKET.slut==='2027-04-16','lukket 14. marts til og med 16. april 2027');
// Alle beløb i kroner på siderne skal kunne findes i reglerne
const P=Object.values(VB.PRICES).flatMap(o=>Object.values(o)), F=[...VB.FAST.pkgs.flatMap(k=>[VB.PRICES.car[k],VB.PRICES.big[k]])];
const lov=new Set([0,...P,...Object.values(VB.FEES),50,100,...F.flatMap(p=>[VB.fastPrice(p),VB.fastMin(p),VB.fastDiff(p),VB.fastSave(p)])]);
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.html'))){ const t=fs.readFileSync(f,'utf8').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ');
  const u=[...t.matchAll(/(\d[\d.]*)\s*kr\b/g)].map(m=>+m[1].replace(/\./g,'')).filter(n=>!lov.has(n)); ok(!u.length,f+': alle beløb findes i prisdata.js '+u.join(', '));
  ok(!/velkomstrabat|20 % rabat|mest populær/i.test(t),f+': ingen gammel rabat eller udokumenteret mærke'); }
console.log(fails?fails+' FEJL':'ALLE REGLER BESTÅET'); process.exit(fails?1:0);
