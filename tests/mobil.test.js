// Layout på 13 skærmbredder: ingen vandret rulning, afklippet tekst, for små knapper eller for lille tekst.
const {chromium}=require('playwright'); const fs=require('fs'); const B='http://localhost:8765/';
const W=[320,360,375,390,393,402,414,430,768,1024,1110,1200,1350,1440];
const pages=[...fs.readdirSync('.').filter(f=>f.endsWith('.html')),'book.html?pakke=voks&bil=big'];
(async()=>{
  const br=await chromium.launch(); const q=[...pages]; let fails=0; const out=[];
  await Promise.all([0,1,2,3].map(async()=>{ while(q.length){ const p=q.shift(); const bad=new Set();
    const ctx=await br.newContext({viewport:{width:390,height:740},reducedMotion:'reduce'}); await ctx.route(/^(?!http:\/\/localhost)/,r=>r.abort()); const pg=await ctx.newPage(); await pg.goto(B+p);
    for(const w of W){ await pg.setViewportSize({width:w,height:w<800?740:900}); await pg.waitForTimeout(60);
      const r=await pg.evaluate(w=>{ const o=[]; const vis=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!e.closest('[inert],.sr,.mp-map'); const t=e=>(e.className&&e.className.baseVal===undefined?e.tagName+'.'+e.className:e.tagName)+' "'+(e.textContent||'').trim().slice(0,30)+'"';
        const hd=[...document.querySelectorAll('.top .logo,.topnav a,.top-tel,.top .btn,.burger')].filter(vis).map(e=>[t(e),e.getBoundingClientRect()]); if(w>760) for(let i=0;i<hd.length;i++) for(let j=i+1;j<hd.length;j++){ const a=hd[i][1],b=hd[j][1]; if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1) o.push('menu overlapper: '+hd[i][0]+' / '+hd[j][0]); }
        if(document.documentElement.scrollWidth>w) o.push('vandret rulning '+document.documentElement.scrollWidth);
        for(const e of document.querySelectorAll('h1,h2,h3,p,a,button,li,td,th,label,summary,b')){ if(!vis(e)) continue; const b=e.getBoundingClientRect(); if(!b.width) continue;
          if((b.right>w+1||b.left<-1)&&!e.closest('.hr-list,.g-filter,.topnav')) o.push('uden for skærmen: '+t(e));
          if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).overflowX!=='visible'&&!e.matches('.r-card p')) o.push('afklippet: '+t(e)); }
        if(w<=430){ for(const e of document.querySelectorAll('button,summary,.btn,.fe-link,.mbar a,nav a,footer a')){ if(!vis(e)||e.closest('.foot-legal')) continue; const b=e.getBoundingClientRect(); if(b.height&&b.height<43.5) o.push('lav knap '+Math.round(b.height)+': '+t(e)); }
          for(const e of document.querySelectorAll('.btn-signal,.bk-next')){ if(!vis(e)) continue; const h=e.getBoundingClientRect().height; if(h&&(h<47.5||h>60)) o.push('hovedknap '+Math.round(h)+': '+t(e)); }
          for(const e of document.querySelectorAll('main p')){ if(vis(e)&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<14) o.push('lille tekst '+getComputedStyle(e).fontSize+': '+t(e)); } }
        return [...new Set(o)]; },w);
      r.forEach(x=>bad.add(w+' '+x)); }
    // felter uden label, billeder uden alt, én h1
    (await pg.evaluate(()=>{ const o=[]; document.querySelectorAll('input,textarea,select').forEach(e=>{ if(!(e.labels&&e.labels.length)&&!e.getAttribute('aria-label')) o.push('felt uden label '+e.id); }); document.querySelectorAll('img:not([alt])').forEach(e=>o.push('billede uden alt '+e.src)); document.querySelectorAll('button,a[href]').forEach(e=>{ if(!(e.textContent.trim()||e.getAttribute('aria-label'))) o.push('uden navn '+e.outerHTML.slice(0,80)); }); if(document.querySelectorAll('h1').length!==1) o.push('h1: '+document.querySelectorAll('h1').length); return o; })).forEach(x=>bad.add(x));
    if(bad.size) fails++; out.push((bad.size?'FAIL ':'PASS ')+p+(bad.size?'\n   '+[...bad].slice(0,12).join('\n   ')+(bad.size>12?'\n   … '+bad.size+' i alt':''):'')); await ctx.close(); } }));
  console.log(out.sort().join('\n')); await br.close(); console.log(fails?fails+' FEJL':'ALLE '+pages.length+' SIDER BESTÅET PÅ '+W.length+' BREDDER'); process.exit(fails?1:0);
})();
