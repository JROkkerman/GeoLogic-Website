(() => {
  const root=document.documentElement;
  const $=selector=>document.querySelector(selector);
  const canonical=$('link[rel=canonical]').href;
  const base=new URL(document.body.dataset.base,canonical);
  function share(button,feedback,input,getURL) {
    button.hidden=false;
    const label=button.getAttribute('aria-label');
    let timer;
    const copy=button.dataset.copy;
    if(!navigator.share && copy){
      button.setAttribute('aria-label',copy);
      button.title=copy;
    }else button.title=label;
    button.onclick=async()=>{
      const url=getURL();
      const payload={title:document.title,url};
      feedback.textContent='';
      input.hidden=true;
      try{
        if(navigator.share && (!navigator.canShare || navigator.canShare(payload))) return await navigator.share(payload);
        await navigator.clipboard.writeText(url);
        feedback.textContent=button.dataset.copied;
        clearTimeout(timer);
        timer=setTimeout(()=>{feedback.textContent=''},2600);
      }catch(error){
        if(error.name==='AbortError')return;
        input.value=url;
        input.hidden=false;
        input.focus();
        input.select();
      }
    };
  }
  if($('.send-guide')) {
    share($('.send-guide'),$('.guide-actions [role=status]'),$('.guide-actions input'),()=>canonical);
    return;
  }
  // The standalone map shares the same flight code, picker and local
  // preferences as the homepage, without loading the other app previews.
  const sheet=$('#boarding'),stop=$('.stop-card');
  const boarding=createBoardingPass({root,reduced:matchMedia('(prefers-reduced-motion: reduce)'),refreshRoute(){}});
  function dress(){
    const outfit=root.dataset.outfit;
    const src=sheet.dataset.assets+(outfit?'previews/outfits/'+outfit+'.webp':'pip.webp');
    sheet.querySelector('.runway image').setAttribute('href',src);
  }
  dress();
  new MutationObserver(dress).observe(root,{attributeFilter:['data-outfit']});
  const linkFor=id=>document.body.dataset.base+'places/'+id.toLowerCase()+'/';
  const data=JSON.parse($('.map-data').content.textContent);
  const open=$('.map-open');
  open.onclick=()=>{
    const place=data.destinations.find(p=>p.id===open.dataset.destination);
    if(!place)return;
    const img=stop.querySelector('.postcard-body>img');
    img.src=sheet.dataset.assets+'cards/'+place.id+'.webp';
    img.alt=place.scene;
    $('#stop-title').textContent=place.name;
    stop.querySelector('p').textContent=place.scene+' · '+place.continent;
    const profile=stop.querySelector('dl');
    profile.replaceChildren();
    function row(name,value){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;dd.textContent=value;
      profile.append(dt,dd);
    }
    row(place.capital?profile.dataset.capital:profile.dataset.reference,place.pin);
    if(place.area)row(profile.dataset.area,place.area.toLocaleString(root.lang)+(root.lang==='he'?' קמ״ר':root.lang==='ar'?' كم²':' km²'));
    const join=stop.querySelector('a');
    join.hidden=!linkFor(place.id);
    if(!join.hidden)join.href=linkFor(place.id);
    stop.showModal();
  };
  const fleet=$('.map-fleet');
  fleet.onclick=()=>{
    sheet.showModal();
    boarding.show({paint:true});
    sheet.scrollTop=0;
  };
  share($('.send-preview'),$('.preview-feedback'),$('.preview-url'),()=>new URL('?preview=boarding&paint=1',base).href);
  for(const dialog of [stop,sheet]){
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
  }
})();
