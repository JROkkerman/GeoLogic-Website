(() => {
  const $=s=>document.querySelector(s);
  // Only fold sections when the interactive application is available.
  const sections={
    home:'.welcome,.hero',play:'#play',map:'#map,#postcards',journey:'#journey,#passport',
    iphone:'#iphone,#features,#how-to-play,#offline,.release',
    conquest:'#conquest',party:'#party',mystery:'#mystery',trophies:'#trophies',yearbook:'#yearbook',expeditions:'#expeditions'
  };
  const nav={home:'play',conquest:'play',party:'play',mystery:'play',expeditions:'play',trophies:'journey',yearbook:'journey'};
  const aliases={passport:'journey',profiles:'play',postcards:'map',globe:'map',compare:'map',features:'iphone','how-to-play':'iphone',offline:'iphone'};
  const dock=$('.dock');
  dock.hidden=false;
  // The postcard viewer can open from the phone as well as from Explore.
  document.body.append($('.viewer'));
  function openView(initial=false) {
    const hash=location.hash.slice(1);
    const target=hash.startsWith('map-')?'map':hash.startsWith('expeditions-')?'expeditions':hash;
    const view=Object.hasOwn(sections,target)?target:Object.hasOwn(aliases,target)?aliases[target]:!hash||hash==='main'?'home':'play';
    for(const [name,selector] of Object.entries(sections)) {
      const current=name===view||view==='home'&&name==='play';
      for(const node of document.querySelectorAll(selector)) {
        if(node.classList.contains('atlas-game'))node.hidden=!current;
        node.classList.toggle('section-off',!current);
      }
    }
    const active=nav[view]||view;
    document.body.dataset.view=view;
    for(const link of document.querySelectorAll('.dock a,.masthead a[href*="#"]')) {
      if(link.hash==='#'+active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    $('.compact').open=false;
    const anchor=document.getElementById(target);
    if(!initial||hash) {
      if(['postcards','how-to-play','passport','offline','features'].includes(target)&&anchor)
        anchor.scrollIntoView({behavior:'instant',block:'start'});
      else window.scrollTo({top:0,behavior:'instant'});
    }
    document.dispatchEvent(new CustomEvent('viewchange',{detail:view}));
  }
  geo.navigate=hash=>{
    if(hash==='home'){history.pushState(null,'',location.pathname+location.search);openView();}
    else if(location.hash==='#'+hash)openView();
    else location.hash=hash;
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a?.hash&&a.hash===location.hash&&a.pathname===location.pathname&&!e.ctrlKey&&!e.metaKey)openView();
  });
  window.addEventListener('hashchange',()=>openView());
  window.addEventListener('pageshow',()=>openView(true));
  openView(true);
})();
