// Independent SVG artwork above each panorama. No animation when the hero is offscreen.
(() => {
  const hero=document.querySelector('.hero');
  const weather=hero.querySelector('.weather');
  const button=hero.querySelector('.motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const water={IT:[85,95],JP:[86,94],GR:[80,91],AU:[83,97],BR:[64,72],CA:[73,84],CH:[84,94],FR:[89,95]};
  let enabled=!reduced.matches,visible=true;
  const flakes=Array.from({length:34},(_,i)=>
    '<i style="--x:'+(17+i*37%80)+'%;--y:'+(i*19%94)+'%;--delay:-'+(i*1.17).toFixed(2)+'s"></i>').join('');
  weather.innerHTML='<div class="stars">'+flakes+'</div><div class="glints">'+flakes+'</div>'+
    '<svg class="cloud-wisp" viewBox="0 0 260 40"><path fill="#fff" d="M1 34Q57 28 79 31Q92 20 106 23Q120 -9 152 18Q174 10 181 28L259 33Q120 39 1 34"/></svg>'+
    '<svg class="sailing" viewBox="0 0 56 53"><path d="M0 49q20 -4 55 0l-18 2-17-1Z" fill="#ecffff"/><path d="M4 39h47l-7 6H14Z" fill="#123255"/><path d="M28 0v36H8Q24 21 28 0" fill="#fff8d8"/><path d="M31 8v28h14Z" fill="#ffe5ab"/></svg>';
  function paint() {
    const id=hero.dataset.place;
    const band=water[id];
    const glints=weather.querySelector('.glints');
    glints.hidden=!band;
    if(band) {
      glints.style.top=band[0]+'%';
      glints.style.height=band[1]-band[0]+'%';
    }
    const boat=weather.querySelector('.sailing');
    boat.hidden=!['IT','GR','AU'].includes(id);
    if(band) boat.style.top=band[0]-4+'%';
    weather.hidden=!enabled || !visible || document.hidden;
    button.setAttribute('aria-pressed',String(enabled));
    button.innerHTML=enabled?'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h3v12H3zm7 0h3v12h-3z"/></svg>':'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1l11 7-11 7z"/></svg>';
  }
  new MutationObserver(paint).observe(hero,{attributes:true,attributeFilter:['data-place']});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;paint();}).observe(hero);
  reduced.addEventListener('change',()=>{enabled=!reduced.matches;paint();});
  document.addEventListener('visibilitychange',paint);
  button.onclick=()=>{enabled=!enabled;paint();};
  button.hidden=false;
  paint();
})();
