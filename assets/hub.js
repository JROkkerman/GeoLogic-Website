(() => {
  const {byID,catalog,labels:ui}=geo;
  const $=s=>document.querySelector(s),lang=document.documentElement.lang;
  const format=n=>n.toLocaleString(lang);
  const el=(name,text,cls)=>{
    const node=document.createElement(name);
    if(text!==undefined)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const art=(id,kind='postcard')=>{
    const img=new Image();
    img.alt='';img.loading='lazy';img.src=geo.imageURL(kind,id);
    return img;
  };
  const date=d=>new Date(d*86400000).toLocaleDateString(lang,{day:'numeric',month:'short',timeZone:'UTC'});
  const profile=$('.explorer-dialog'),player=$('[data-players]');
  const names=geo.profiles().players,me=names[geo.active];
  const nickname=p=>p.name||ui.explorer;
  const xpLevel=()=>ui.rankLevel+' '+(1+Math.floor(Math.sqrt(geo.xp()/100)))+' · '+format(geo.xp())+' XP';
  const hub=$('.play-hub'),grid=$('.game-grid');
  const games=[
    ['mystery','mystery','mysteryInfo','EG','adaptive'],
    ['conquest','conquest','conquestInfo','CA','regular'],
    ['party','party','partyInfo','MX','regular'],
    ['weekly','weekGame','weekHint','FJ','regular'],['daily','daily','dailyBlurb','CH','level'],
    ['smart','smartGame','smartHelp','JP','adaptive'],['practice','practice','practiceBlurb','IT','level'],
    ['pin','pinTitle','pinBlurb','AU','expert'],['borders','borderGame','borderHelp','PE','level'],
    ['typing','typing','typedHelp','GB','expert'],['friend','sharedRound','friendBlurb','BR','regular'],
    ['trip','expeditions','tripBlurb','GR','regular']
  ];
  const score=(id,log)=>{
    if(id==='party')return '2 – 6';
    if(id==='conquest')return Object.keys(log.conquests).length+' / '+catalog.length;
    if(id==='mystery')return log.records.mystery===undefined?'–':(log.records.mystery/20)+'/5';
    if(id==='pin')return log.pinBest===null?'–':format(log.pinBest)+' / '+format(5000);
    if(id==='daily'){
      const stats=geo.stats();
      return stats.best===null?'–':stats.best+'/5';
    }
    if(id==='weekly'){const points=log.weekly[geo.week().monday];return points===undefined?'–':points+'/10';}
    return log.records[id]===undefined?'–':log.records[id]+'%';
  };
  function launch(id) {
    if(id==='daily')return $('.hero [data-daily]').click();
    if(id==='practice')return $('.journal [data-quiz]').click();
    if(id==='pin')return $('[data-pin-game]').click();
    if(id==='trip')return geo.navigate('expeditions');
    if(['conquest','mystery','party'].includes(id))return geo.navigate(id);
    if(id==='borders')return borderGame();
    document.dispatchEvent(new CustomEvent('specialgame',{detail:id}));
  }
  for(const [id,title,copy,cover,difficulty] of games) {
    const button=el('button');
    button.dataset.game=id;
    const picture=el('span',undefined,'game-art');
    const card=art(cover);
    picture.append(card,el('small',difficulty==='level'?ui.beginner+' – '+ui.expert:ui[difficulty]));
    const content=el('span',undefined,'game-body');
    content.append(el('strong',ui[title]),el('span',ui[copy]),el('b'));
    button.append(picture,content);
    button.onclick=()=>launch(id);
    grid.append(button);
  }
  hub.hidden=false;
  player.querySelector('img').src=geo.imageURL('postcard',me.avatar);
  player.querySelector('b').textContent=nickname(me);
  function refresh(){
    const log=geo.book(),event=geo.week();
    player.querySelector('small').textContent=xpLevel();
    const weekly=grid.querySelector('[data-game=weekly]');
    weekly.querySelector('img').src=geo.imageURL('postcard',event.cover);
    weekly.querySelector('strong').textContent=event.title;
    weekly.querySelector('small').textContent=ui.weekGame+' · '+ui.regular+' · '+date(event.monday)+' – '+date(event.monday+6);
    const level=geo.stats().level;
    grid.querySelector('[data-game=daily] small').textContent=({3:ui.beginner,4:ui.regular,6:ui.expert})[level];
    for(const button of grid.children){
      const id=button.dataset.game;
      button.querySelector('b').textContent=(id==='party'?ui.playersLabel:id==='conquest'?ui.unlocked:ui.personalBest)+' · '+score(id,log);
    }
    const awards=$('.week-awards'),shelf=awards.querySelector('div');
    shelf.replaceChildren();
    for(const [day,points] of Object.entries(log.weekly).reverse()) {
      if(points<8)continue;
      const event=geo.week(Number(day)),badge=el('div');
      badge.append(art(event.cover),el('b','★ '+event.title),el('small',geo.dateText(Number(day))+' · '+points+'/10'));
      shelf.append(badge);
    }
    awards.hidden=!shelf.childElementCount;
    const stats=geo.pinStats(),panel=$('.pin-stats');
    panel.hidden=!stats;
    if(stats){
      $('[data-pin-total]').textContent=ui.points+' · '+score('pin',log)+' · '+stats.count+' '+ui.lengthLabel.toLowerCase();
      const [mean,acc,trend]=panel.querySelectorAll('b');
      mean.textContent=format(stats.mean)+' km';acc.textContent=stats.accuracy+'%';
      trend.textContent=stats.improvement===null?'–':(stats.improvement>0?'+':'')+format(stats.improvement)+' km';
    }
  }
  let day=geo.today();
  setInterval(()=>{if(day!==geo.today()){day=geo.today();refresh();}},60000);
  document.addEventListener('progresschange',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();

  // A fresh navigation closes any unfinished round before changing the storage namespace.
  const settings=$('.player-settings'),name=settings.querySelector('input'),message=settings.querySelector('[role=status]');
  let avatar,index;
  function switchTo(i,newName) {
    try{
      geo.selectPlayer(i,newName);
      location.reload();
    }catch{message.textContent=ui.storageError;}
  }
  function edit(i) {
    index=i;
    const p=names[i];
    avatar=p?.avatar||geo.featured[i%geo.featured.length];
    name.value=p?nickname(p):'';
    name.placeholder=p?nickname(p):ui.playerName;
    settings.querySelector('button[type=submit]').textContent=p?ui.savePlayer:ui.newPlayer;
    message.textContent='';
    for(const btn of $('.portraits').children)btn.setAttribute('aria-pressed',String(btn.dataset.avatar===avatar));
    for(const btn of $('.player-list').children)btn.setAttribute('aria-pressed',String(Number(btn.dataset.index)===i));
    $('.player-summary').hidden=$('.player-faves').hidden=!p;
    if(p)name.placeholder=ui.playerName;
  }
  function openProfiles() {
    const list=$('.player-list'),history=geo.book(),summary=$('.player-summary');
    list.replaceChildren();
    names.forEach((p,i)=>{
      const button=el('button');button.dataset.index=i;
      button.append(art(p.avatar),nickname(p));
      button.onclick=()=>i===geo.active?edit(i):switchTo(i);
      list.append(button);
    });
    const add=el('button','+ '+ui.newPlayer);
    add.dataset.index=names.length;
    add.onclick=()=>{edit(names.length);name.focus();};list.append(add);
    summary.replaceChildren(el('h3',xpLevel()));
    for(const [id,title] of games){
      if(id==='party')continue;
      const row=el('div',ui[title]+(id==='borders'?' · '+ui.independent:''));row.append(el('b',score(id,history)));summary.append(row);
    }
    const assistedRow=el('div',ui.borderGame+' · '+ui.assisted);
    assistedRow.append(el('b',score('assisted',history)));summary.append(assistedRow);
    if(history.records.legacyBorder!==undefined){
      const older=el('div',ui.borderGame+' · '+ui.older);
      older.append(el('b',score('legacyBorder',history)));summary.append(older);
    }
    const faves=$('.player-faves');
    faves.replaceChildren(el('h3',ui.favourites));
    if(!geo.saved().size)faves.append(el('p',ui.noSaved));
    for(const id of geo.saved()){
      const a=el('a');a.href='places/'+id.toLowerCase()+'/';a.append(art(id),byID.get(id).name);faves.append(a);
    }
    edit(geo.active);profile.showModal();profile.scrollTop=0;
  }
  for(const id of geo.featured){
    const button=el('button');button.type='button';button.dataset.avatar=id;
    button.setAttribute('aria-label',byID.get(id).name);button.append(art(id));
    button.onclick=()=>{
      avatar=id;
      for(const b of $('.portraits').children)b.setAttribute('aria-pressed',String(b===button));
    };
    $('.portraits').append(button);
  }
  player.onclick=openProfiles;
  settings.onsubmit=e=>{
    e.preventDefault();
    const label=name.value.trim();
    if(!label||names.some((p,i)=>i!==index&&nickname(p).toLowerCase()===label.toLowerCase())){
      message.textContent=ui.uniqueName;name.focus();return;
    }
    switchTo(index,{name:label,avatar});
  };

  const border=$('.crossing'),difficulty=border.querySelector('select');
  let route,trail,assisted;
  function borderGame(){
    route=geo.route(Number(difficulty.value));
    trail=[route[0]];assisted=false;
    border.querySelector('img').src=geo.imageURL('postcard',route.at(-1));
    if(!border.open)border.showModal();
    renderRoute();
  }
  function renderRoute(){
    const current=trail.at(-1),end=route.at(-1),done=current===end;
    const title=$('#crossing-title');
    title.textContent=byID.get(current).name+(done?' ✓':' → '+byID.get(end).name);
    $('.trail').textContent=trail.map(id=>byID.get(id).name).join(' → ');
    $('[data-hops]').textContent=(assisted?ui.assisted+' · ':'')+ui.crossings+' · '+(trail.length-1)+'     /     '+ui.optimal+' · '+(route.length-1);
    const box=$('.neighbours'),hint=$('[data-solution]');
    box.replaceChildren();hint.textContent='';
    $('[data-undo]').disabled=trail.length<=1;
    $('[data-undo]').hidden=$('[data-hint]').hidden=done;
    $('[data-another]').hidden=!done;
    if(done) {
      const {star,points,score}=geo.finishBorder(trail,route.length,assisted);
      hint.textContent=(star?'★ ':'')+(assisted?ui.assisted:ui.independent)+' · '+score+'% · +'+points+' XP';
      if(trail.length!==route.length)hint.append(el('p',ui.optimal+' · '+route.map(id=>byID.get(id).name).join(' → ')));
      geo.cue(star?'award':'right');
      geo.visit(...trail);
    }else{
      for(const id of geo.neighbors(current)){
        const button=el('button');
        button.dataset.cross=id;
        button.append(art(id,'flag'),byID.get(id).name);
        button.onclick=()=>{trail.push(id);renderRoute();};
        box.append(button);
      }
    }
    const log=geo.book();
    $('[data-border-best]').textContent=ui.personalBest+' · '+ui.independent+' '+score('borders',log)+' / '+ui.assisted+' '+score('assisted',log);
    title.focus({preventScroll:true});
    border.scrollTop=0;
  }
  $('[data-undo]').onclick=()=>{if(trail.length>1){trail.pop();renderRoute();}};
  $('[data-hint]').onclick=()=>{
    assisted=true;
    $('[data-hops]').textContent=ui.assisted+' · '+ui.crossings+' · '+(trail.length-1);
    const recommended=geo.paths(trail.at(-1)).get(route.at(-1))[1];
    const button=border.querySelector('[data-cross="'+recommended+'"]');
    button.classList.add('suggested');
    $('[data-solution]').textContent=ui.routeHint+' · '+byID.get(recommended).name;
  };
  difficulty.onchange=$('[data-reroute]').onclick=$('[data-another]').onclick=borderGame;

  const compare=$('.compare-dialog'),selectors=[...compare.querySelectorAll('select')];
  const sorted=[...catalog].sort((a,b)=>a.name.localeCompare(b.name,lang));
  for(const select of selectors) {
    for(const p of sorted)select.add(new Option(p.name,p.id));
    select.onchange=()=>renderCompare();
  }
  function renderCompare(){
    const places=selectors.map(s=>byID.get(s.value));
    selectors.forEach((select,i)=>{
      for(const option of select.options)option.disabled=option.value===places[1-i].id;
    });
    const [a,b]=places;
    $('.distance').textContent=ui.apart+' · '+format(geo.km(a,b))+' km';
    const artBox=$('.comp-art'),table=$('.comparisons');
    artBox.replaceChildren();table.replaceChildren();
    for(const p of places){
      const link=el('a');
      link.href='places/'+p.id.toLowerCase()+'/';
      link.append(art(p.id));
      if(p.id.length===2)link.append(art(p.id,'flag'));
      artBox.append(link);
    }
    function row(name,fn) {
      const group=el('div');
      group.append(el('strong',name));
      for(const p of places)group.append(el('span',fn(p,geo.compare[p.id])||'–'));
      table.append(group);
    }
    row(ui.capital,p=>p.role==='capital'?p.capital:p.capital&&p.capital+' · '+ui[p.role]);
    row(ui.population+' · 2024',(_,f)=>f.people&&format(f.people));
    row(ui.land+' · 2024',(_,f)=>f.land&&format(f.land)+' km²');
    row(ui.languagesLabel,(_,f)=>f.speech.join(', '));
    row(ui.money,(_,f)=>f.currency.join(', '));
    row(ui.localTime,(_,f)=>{
      const times=new Set();
      for(const timeZone of f.zones)try{
        times.add(new Intl.DateTimeFormat(lang,{timeZone,hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'}).format(new Date()));
      }catch{}
      return [...times].join(' · ');
    });
  }
  function compareNow(){
    const first=$('.map-info a').getAttribute('href').split('/').filter(Boolean).at(-1).toUpperCase();
    selectors[0].value=byID.has(first)?first:'IT';
    selectors[1].value=selectors[0].value==='JP'?'NL':'JP';
    renderCompare();compare.showModal();
  }
  setInterval(()=>{if(compare.open)renderCompare();},60000);
  $('[data-compare]').onclick=compareNow;
  function follow(){
    if(document.querySelector('dialog[open]'))return;
    const target=location.hash.slice(1);
    if(target==='profiles')openProfiles();
    if(target==='compare')compareNow();
    if(['weekly','borders','typing','smart','friend'].includes(target))launch(target);
  }
  window.addEventListener('hashchange',follow);follow();
})();
