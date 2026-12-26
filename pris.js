// Kun til priser.html. Priser, rabat og links styres stadig af script.js og prisdata.js.
(function(){
  const $=id=>document.getElementById(id);

  // Tillægget for en stor bil regnes ud af priserne, så det altid passer med pakkerne
  if(window.VB){
    const d=[...new Set(Object.keys(VB.PRICES.car).map(k=>VB.PRICES.big[k]-VB.PRICES.car[k]))].sort((a,b)=>a-b);
    $('stor-diff').textContent=d.length>1?d[0]+'–'+d[d.length-1]:d[0];
  }

  // Et link til #forskel skal åbne sammenligningen
  const f=$('forskel'), vis=()=>{ if(location.hash==='#forskel'&&!f.open){ f.open=true; f.scrollIntoView(); } };
  addEventListener('hashchange',vis); vis();

  // Sidens ene effekt: mudderet bliver vasket af Kia'en, mens man ruller forbi.
  // Uden GSAP, eller med reduceret bevægelse, står billedet delt på midten (se .vask-f i pris.css).
  // Stillingen måles på selve billedet ved hver rulning, så den passer, også når man åbner en liste eller skifter biltype.
  addEventListener('gsap-klar',()=>{
    const g=window.gsap, v=$('vask'), box=v.querySelector('.vask-b'), foer=v.querySelector('.vask-f');
    v.classList.add('ruller');
    const tl=g.timeline({paused:true, defaults:{ease:'none',duration:1}})
      .fromTo(foer,{x:0,xPercent:0},{x:0,xPercent:101},0)
      .fromTo(foer.firstElementChild,{x:0,xPercent:0},{x:0,xPercent:-101},0)
      .fromTo(v.querySelector('.vask-e'),{opacity:0},{opacity:1,duration:.2},.15)
      .fromTo(v.querySelector('.vask-foer'),{opacity:1},{opacity:0,duration:.15},.75);
    // Beskidt, når billedet lige er kommet frem. Rent, når det står øverst på skærmen.
    const til=()=>g.utils.clamp(0,1,(innerHeight*.6-box.getBoundingClientRect().top)/(innerHeight*.42));
    tl.progress(til());
    addEventListener('scroll',()=>g.to(tl,{progress:til(),duration:.25,ease:'power2.out',overwrite:true}),{passive:true});
  });
})();
