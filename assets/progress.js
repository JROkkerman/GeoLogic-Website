(() => {
  const {labels:ui,byID}=geo;
  const lang=document.documentElement.lang;
  const $=selector=>document.querySelector(selector);
  const local=$('[data-place-id]')?.dataset.placeId;
  const create=(tag,content,cls)=>{
    const el=document.createElement(tag);
    if(content!==undefined)el.textContent=content;
    if(cls)el.className=cls;
    return el;
  };
  const names={3:ui.beginner,4:ui.regular,6:ui.expert};
  const textDate=(day,opt)=>new Date(day*86400000).toLocaleDateString(lang,{timeZone:'UTC',...opt});
  const percent=(n,count)=>count?Math.round(100*n/count)+'%':'–';
  const launch=(name,detail)=>document.dispatchEvent(new CustomEvent(name,{detail}));
  function clocks() {
    for(const node of document.querySelectorAll('[data-zones]')) {
      const groups=new Map();
      for(const zone of node.dataset.zones.split(' ')) {
        try {
          const time=new Intl.DateTimeFormat(lang,{timeZone:zone,hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'}).format(new Date());
          if(!groups.has(time))groups.set(time,[]);
          groups.get(time).push(zone);
        } catch { /* Older engines can still display the static zone names. */ }
      }
      if(!groups.size) continue;
      node.replaceChildren();
      for(const [clock,ids] of groups) {
        const row=create('div');
        const cities=ids.map(z=>z.split('/').pop().replaceAll('_',' '));
        row.append(create('span',cities.join(' · ')),create('b',clock));
        node.append(row);
      }
    }
  }
  function show() {
    const info=geo.activity(),stats=geo.stats(),today=geo.today();
    if(local) {
      const item=info.places[local];
      const tier=geo.tier(item);
      const label=$('.detail-rank b');
      const score=geo.recall(item);
      label.dataset.tier=tier;
      label.textContent=[ui[tier],(item?.skills?.length||0)+' / '+geo.localLesson(local).length+' · '+ui.skills,score===null?null:ui.recall+' '+score+'%'].filter(Boolean).join(' · ');
      return;
    }
    const week=$('.week');
    week.replaceChildren();
    let correct=0,total=0;
    for(let d=today-6;d<=today;d++){
      const n=info.days[d]?.total||0;
      const right=info.days[d]?.correct||0;
      const day=create('div',undefined,n?'active':'');
      const detail=textDate(d,{weekday:'long',month:'short',day:'numeric'})+' · '+right+'/'+n;
      day.title=detail;day.setAttribute('aria-label',detail);
      day.append(create('span',textDate(d,{weekday:'short'})),create('b',n||'·'));
      week.append(day); correct+=right;total+=n;
    }
    $('.week-summary').textContent=total+' '+ui.lengthLabel.toLocaleLowerCase(lang)+' · '+ui.accuracy+' '+percent(correct,total);
    const records=$('.records');
    records.replaceChildren();
    for(const n of geo.levels) {
      const row=create('div',names[n]);
      row.append(create('b',(stats.bests[n]??'–')+'/5'));
      records.append(row);
    }
    if(stats.legacyBest!==null)records.append(create('small',ui.older+' · '+stats.legacyBest+'/5'));
    const topics=$('.topic-stats');
    topics.replaceChildren();
    for(const key of geo.topics){
      const metric=info.topics[key]||{correct:0,total:0};
      const row=create('div'), label=create('span',ui['t'+key[0].toUpperCase()+key.slice(1)]);
      const bar=create('progress');
      bar.max=metric.total||1;bar.value=metric.correct;
      bar.setAttribute('aria-label',label.textContent);
      row.title=metric.correct+' / '+metric.total;
      row.append(label,create('b',percent(metric.correct,metric.total)),bar);
      topics.append(row);
    }
    const score=row=>geo.recall(row)??Math.round(100*row.correct/row.total);
    const weak=Object.entries(info.places).filter(([id,n])=>byID.has(id)&&score(n)<100)
      .sort(([,a],[,b])=>score(a)-score(b)||b.total-a.total).slice(0,3);
    const box=$('.to-practice');
    box.replaceChildren();
    if(!weak.length)box.append(create('p',ui.noWeak));
    for(const [id,n] of weak) {
      const link=create('a'),img=new Image();
      link.href='places/'+id.toLowerCase()+'/';
      img.src=geo.imageURL('postcard',id);img.alt='';img.loading='lazy';
      link.append(img,create('span',byID.get(id).name),create('b',score(n)+'%'));
      box.append(link);
    }
    const due=geo.due(today);
    const welcome=$('.welcome');
    const history=geo.book();
    welcome.hidden=!(stats.days.size||geo.visits().size||stats.saved||total||history.decks.length||history.pinBest!==null);
    $('[data-run]').textContent=stats.streak;
    $('[data-today]').textContent=stats.today===undefined?'':(' · '+stats.today+'/5');
    const review=$('[data-due]');
    review.querySelector('b').textContent=due.length;
    review.disabled=!due.length;
    review.onclick=()=>launch('recall');
    const resume=$('[data-resume]');
    const route=geo.routes.find(({name,stops})=>info.trips[name]?.length && info.trips[name].length<stops.length);
    resume.hidden=!route;
    if(route) {
      resume.querySelector('img').src=geo.imageURL('postcard',route.cover);
      resume.querySelector('span').textContent=ui[route.name]+' · '+info.trips[route.name].length+'/'+route.stops.length;
      resume.onclick=()=>launch('playroute',route.name);
    }
    const recall=$('[data-recall]');
    recall.hidden=!due.length;
    recall.querySelector('b').textContent=due.length;
    recall.onclick=()=>launch('recall');
    const next=Math.min(...Object.values(info.schedule).map(v=>v.day).filter(day=>day>today));
    $('.scheduled').textContent=Number.isFinite(next)?ui.scheduled+' · '+textDate(next,{day:'numeric',month:'short'}):'';
    const tiers=Object.values(info.places).map(geo.tier);
    for(const button of document.querySelectorAll('.medals a')) {
      button.querySelector('b').textContent=tiers.filter(t=>t===button.dataset.tier).length;
      button.onclick=()=>$('[data-layer=skill]').click();
    }
    const shelf=$('.reward-shelf'),routes=$('.routes');
    shelf.replaceChildren();routes.replaceChildren();
    for(const {name,cover,stops} of geo.routes) {
      const done=info.trips[name]||[],complete=done.length===stops.length;
      const card=create('article'),img=new Image();
      img.src=geo.imageURL('postcard',cover);img.alt='';img.loading='lazy';
      const ribbon=create('div',undefined,'route-art');
      ribbon.append(img,create('h3',ui[name]));
      const controls=create('div',undefined,'route-controls');
      const list=create('ol');
      for(const id of stops) {
        const li=create('li');
        if(done.includes(id))li.className='done';
        const a=create('a',byID.get(id).name);
        a.href='places/'+id.toLowerCase()+'/';
        li.append(a); list.append(li);
      }
      const play=create('button',complete?geo.again:done.length?geo.quiz.next:ui.start,'text-link');
      play.dataset.trip=name;
      play.onclick=()=>launch('playroute',name);
      controls.append(create('b',complete?'✓ '+ui.earnedBadge:ui.stops+' · '+done.length+'/'+stops.length),play);
      card.append(ribbon,list,controls);
      routes.append(card);
      if(complete){
        const badge=create('a',undefined,'route-badge');
        badge.href='#expeditions';
        badge.append(img.cloneNode(),create('span',ui[name]));
        shelf.append(badge);
      }
    }
    shelf.hidden=!shelf.childElementCount;
  }
  show();
  if(local){clocks();setInterval(clocks,60000);}
  let date=geo.today();
  setInterval(()=>{if(date!==geo.today()){date=geo.today();show();}},60000);
  document.addEventListener('progresschange',show);
  window.addEventListener('pageshow',show);
})();
