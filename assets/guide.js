(() => {
  const root=document.documentElement;
  const $=selector=>document.querySelector(selector);
  const canonical=$('link[rel=canonical]').href;
  const base=new URL(document.body.dataset.base,canonical);
  const deck=$('#quiz');
  function shuffle(items) {
    const list=[...items];
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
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
  if(deck) {
    share($('.send-guide'),$('.guide-actions [role=status]'),$('.guide-actions input'),()=>canonical);
    const labels=JSON.parse(deck.querySelector('template').content.textContent);
    const rows=[...document.querySelectorAll('.reference tbody tr')].map(tr=>[...tr.cells].map(cell=>cell.textContent));
    const prompt=$('#question'), feedback=$('.quiz-result'), counter=$('.quiz-count');
    const next=deck.querySelector('.lesson-next'), choices=$('.guide-options');
    const format=(text,n)=>text.replace('{n}',n).replace('{total}',rows.length);
    let list,index,hits;
    function ask(moveFocus=true) {
      next.hidden=true;
      feedback.textContent='';
      const [place,city]=list[index];
      counter.textContent=format(labels.questionCount,index+1);
      prompt.textContent=labels.quizPrompt.replace('{place}',place);
      const others=shuffle(rows.filter(row=>row[1]!==city)).slice(0,2).map(row=>row[1]);
      choices.replaceChildren(...shuffle([city,...others]).map(answer=>{
        const option=document.createElement('button');
        option.type='button';
        option.textContent=answer;
        option.onclick=()=>{
          if(!next.hidden)return;
          if(answer===city)hits++;
          for(const el of choices.children){
            el.setAttribute('aria-disabled','true');
            if(el.textContent===city)el.dataset.answer='yes';
            else if(el===option)el.dataset.answer='no';
          }
          const end=index+1===rows.length;
          feedback.textContent=(answer===city?labels.correct:labels.missed.replace('{answer}',city))+
            (end?' · '+format(labels.score,hits):'');
          next.textContent=end?labels.startOver:labels.nextCheck;
          next.hidden=false;
          next.focus({preventScroll:true});
        };
        return option;
      }));
      if(moveFocus)prompt.focus({preventScroll:true});
    }
    function restart(moveFocus) {
      index=hits=0;
      list=shuffle(rows);
      ask(moveFocus);
    }
    next.onclick=()=>++index===list.length?restart(true):ask();
    $('.quick-answer').hidden=true;
    restart(false);
    return;
  }

  // The standalone map shares the same flight code, picker and local
  // preferences as the homepage, without loading the other app previews.
  const sheet=$('#boarding'),stop=$('.stop-card');
  const boarding=createBoardingPass({root,reduced:matchMedia('(prefers-reduced-motion: reduce)'),shuffle,refreshRoute(){}});
  function dress(){
    const outfit=root.dataset.outfit;
    const src=sheet.dataset.assets+(outfit?'previews/outfits/'+outfit+'.webp':'pip.webp');
    sheet.querySelector('.runway image').setAttribute('href',src);
  }
  dress();
  new MutationObserver(dress).observe(root,{attributeFilter:['data-outfit']});
  const linkFor=id=>$('[data-guide="'+id+'"]')?.href;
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
    if(place.area)row(profile.dataset.area,place.area.toLocaleString(root.lang)+' km²');
    const join=stop.querySelector('a');
    join.hidden=!linkFor(place.id);
    if(!join.hidden)join.href=linkFor(place.id);
    stop.showModal();
  };
  const lesson=$('.map-lesson');
  lesson.removeAttribute('aria-controls');
  lesson.removeAttribute('aria-haspopup');
  lesson.onclick=()=>location.assign(linkFor(lesson.dataset.lesson));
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
