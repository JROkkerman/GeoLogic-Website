(() => {
  const ui=geo.labels,$=s=>document.querySelector(s);
  const el=(tag,label='')=>{const node=document.createElement(tag);node.textContent=label;return node;};
  const tiers=['','bronze','silver','gold','platinum'];
  const medal=(tier)=>{
    const wrap=el('span');
    wrap.className='prize-medal';wrap.dataset.level=tiers[tier];
    wrap.append($('.quiz [data-stat=best]').parentElement.querySelector('svg').cloneNode(true));
    return wrap;
  };
  let previous=geo.trophies(),timer;
  const toast=$('.prize-toast');
  function celebrate(){
    const current=geo.trophies(),log=geo.book(),earned=[];
    current.forEach(({tier,key},i)=>{
      for(let n=previous[i].tier+1;n<=tier;n++){
        const id=key.toLowerCase()+n;
        if(log.badges[id]!==undefined)continue;
        log.badges[id]=geo.today();earned.push({key,tier:n});
      }
    });
    previous=current;
    if(!earned.length)return;
    geo.saveBook(log,false);
    const prize=earned.at(-1);
    toast.replaceChildren(medal(prize.tier),el('strong',ui.unlocked+' · '+earned.map(p=>ui[p.key]+' ('+ui[tiers[p.tier]]+')').join(' · ')));
    toast.hidden=false;
    if(toast.showPopover){
      toast.popover='manual';
      if(!toast.matches(':popover-open'))toast.showPopover();
    }else ($('dialog[open]')||document.body).append(toast);
    setTimeout(()=>geo.cue('award'),240);
    clearTimeout(timer);
    timer=setTimeout(()=>{toast.hidePopover?.();toast.hidden=true;},3400);
  }

  Object.assign(geo,{tiers,medal});
  document.addEventListener('progresschange',celebrate);
  let stampCount=geo.visits().size;
  document.addEventListener('progresschange',()=>{
    const size=geo.visits().size;
    if(size>stampCount&&navigator.userActivation?.hasBeenActive)setTimeout(()=>geo.cue('stamp'),95);
    stampCount=size;
  });
  document.addEventListener('pointerdown',()=>{
    if(geo.book().preferences.audio)geo.enableAudio();
  },{passive:true});
})();
