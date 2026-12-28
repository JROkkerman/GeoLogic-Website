(() => {
  const {byID,catalog,labels:ui}=geo;
  const $=s=>document.querySelector(s),lang=document.documentElement.lang;
  const el=(tag,label='')=>{const node=document.createElement(tag);node.textContent=label;return node;};
  const link=id=>'places/'+id.toLowerCase()+'/';
  const format=n=>n.toLocaleString(lang);
  const sorted=catalog.slice().sort((a,b)=>a.name.localeCompare(b.name,lang));
  const options=(select,list)=>select.replaceChildren(...list.map(p=>new Option(p.name,p.id)));
  const prefs=$('.sound-settings');
  $('[data-preferences]').onclick=()=>{
    for(const input of prefs.querySelectorAll('input')){
      const vibration=input.name==='vibration';
      input.disabled=vibration?!navigator.vibrate:!(window.AudioContext||window.webkitAudioContext);
      input.checked=!input.disabled&&!!geo.book().preferences[input.name];
      input.onchange=()=>{
        const log=geo.book();
        log.preferences[input.name]=input.checked;
        geo.saveBook(log,false);
        if(input.checked)geo.cue('right');
      };
    }
    $('[data-unavailable]').hidden=!!navigator.vibrate;
    prefs.showModal();
  };

  const guess=$('.clue-content select'),form=$('.clue-content form'),more=$('.clue-content [type=button]');
  let puzzleDay;
  function puzzle(){
    const {day,place:p,score,step}=geo.mystery();
    const done=score!==null;
    puzzleDay=day;
    if(!guess.options.length){
      options(guess,sorted.filter(place=>place.id.length===2&&place.quiz&&place.role==='capital'&&geo.compare[place.id].people));
      guess.add(new Option(ui.yourAnswer,''),0);
    }
    guess.selectedIndex=0;
    $('[data-mystery-date]').textContent=geo.dateText(day);
    $('.clue-picture img').src=geo.imageURL(done?'postcard':'outline',p.id);
    $('.clue-picture b').textContent=done?score+' / 5':ui.clue+' '+(step+1)+' / 5';
    const list=$('.clue-content ol');
    const clues=[el('li',ui.tOutline||geo.quiz.outline),
      el('li',ui.population+' · 2024 · '+format(geo.compare[p.id].people)),
      el('li',p.borders.length?ui.borders+' · '+p.borders.map(id=>byID.get(id).name).join(', '):ui.near+' · '+byID.get(p.near).name),
      el('li'),el('li',ui.capital+' · '+p.capital)];
    if(done||step>=3){
      const flag=new Image();flag.src=geo.imageURL('flag',p.id);flag.alt=ui.tFlag||geo.quiz.flag;
      clues[3].append(flag);
    }
    list.replaceChildren(...clues.slice(0,done?5:step+1));
    form.hidden=done;more.hidden=step===4;
    $('.clue-content h3').textContent=done?p.name+' · +'+score*10+' XP':(5-step)+' / 5 · '+ui.points;
    const details=$('.clue-content a');details.hidden=!done;details.href=done?link(p.id):'#mystery';
  }
  function submit(id){
    if(geo.today()!==puzzleDay)return puzzle();
    const state=geo.guess(id,puzzleDay);
    if(id)geo.cue(state.score?'right':'wrong');
    puzzle();
    if(id&&!state.score){
      const name=byID.get(id).name;
      $('.clue-content h3').prepend('× '+name+' · ');
    }
    if(state.score===null)guess.focus();
  }
  more.onclick=()=>submit(null);
  form.onsubmit=e=>{e.preventDefault();submit(guess.value);};
  function rollover(){
    if(document.body.dataset.view==='mystery'&&puzzleDay!==geo.today())puzzle();
  }
  document.addEventListener('visibilitychange',rollover);
  setInterval(rollover,15000);

  const target=$('[data-target]'),map=$('.claim-map');
  const svg=(tag,attrs={})=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    return node;
  };
  geo.svg=svg;
  const remaining=(list,log)=>list.filter(id=>log.conquests[id]===undefined);
  function highlight(center=false){
    const log=geo.book();
    for(const node of map.querySelectorAll('[data-id]')){
      const id=node.dataset.id;
      node.classList.toggle('collected',log.conquests[id]!==undefined);
      node.classList.toggle('chosen',id===target.value);
    }
    if(center&&map.scrollWidth>map.clientWidth){
      const shape=map.querySelector('.chosen');
      if(shape){
        const bounds=shape.getBoundingClientRect();
        map.scrollLeft+=bounds.left-map.getBoundingClientRect().left+(bounds.width-map.clientWidth)/2;
      }
    }
    $('[data-claim]').lastChild.textContent=ui.start+' · '+byID.get(target.value).name;
  }
  function choose(id){
    if(!byID.has(id))return;
    target.value=id;
    highlight(true);
  }
  target.onchange=()=>highlight(true);
  map.onclick=e=>choose(e.target.closest('[data-id]')?.dataset.id);
  $('[data-claim]').onclick=()=>document.dispatchEvent(new CustomEvent('conquestquiz',{detail:target.value}));
  $('[data-unclaimed]').onclick=()=>{
    const options=remaining(catalog.map(p=>p.id),geo.book()).filter(id=>id!==target.value);
    choose(geo.shuffle(options)[0]||target.value);
  };
  async function conquest(){
    const log=geo.book();
    const prev=target.value;
    options(target,sorted.map(p=>({...p,name:(log.conquests[p.id]===undefined?'':'✓ ')+p.name})));
    target.value=prev||remaining(sorted.map(p=>p.id),log)[0]||'IT';
    $('[data-world-count]').textContent=Object.keys(log.conquests).length+' / '+catalog.length;
    $('[data-unclaimed]').hidden=Object.keys(log.conquests).length>=catalog.length;
    $('.region-scores').replaceChildren(...geo.countries.map((ids,i)=>{
      const left=remaining(ids,log);
      const button=el('button');
      button.append(el('strong',geo.continents[i]),el('span',(ids.length-left.length)+' / '+ids.length+(!left.length?' · ★ 100 XP':'')));
      button.classList.toggle('complete',!left.length);
      button.onclick=()=>choose(geo.shuffle(left.length?left:ids)[0]);
      return button;
    }));
    highlight();
    if(map.querySelector('svg'))return;
    try{
      const data=await geo.geometry(),world=svg('svg',{viewBox:'0 0 36000 18000','aria-hidden':'true'}),islands=[];
      for(const [id,[path,cx,cy,extent]] of Object.entries(data)){
        const shape=svg('path',{d:path,'data-id':id});
        const title=svg('title');title.textContent=byID.get(id).name;shape.append(title);
        world.append(shape);
        if(extent<300)islands.push(svg('circle',{cx,cy,r:96,'data-id':id}));
      }
      world.append(...islands);map.replaceChildren(world);highlight(true);
    }catch{map.textContent=ui.offlineError;}
  }

  const {tiers,medal}=geo;
  function cabinet(){
    $('.cabinet').replaceChildren(...geo.trophies().map(({key,value,goals,art,tier})=>{
      const card=el('article'),img=new Image(),bar=el('progress');
      img.alt='';img.src=geo.imageURL('postcard',art);
      const goal=goals[Math.min(tier,3)];
      bar.max=goal;bar.value=Math.min(value,goal);bar.setAttribute('aria-label',ui[key]);
      card.append(img,medal(tier),el('h3',ui[key]),el('b',tier?ui[tiers[tier]]:'—'),bar,
        el('p',format(value)+(tier===4?' ✓':' / '+format(goal)+' · '+ui[tiers[tier+1]])));
      card.title=goals.map((goal,i)=>ui[tiers[i+1]]+' · '+format(goal)).join(' / ');
      return card;
    }));
  }
  const period=$('[data-period]'),choice=$('[data-period-choice]'),poster=$('[data-year-poster]');
  let printData;
  function recap(){
    const book=geo.yearbook(choice.value);
    const names=ids=>ids.map(id=>byID.get(id).name).join(' · ')||'—';
    const rows=[
      [ui.rounds,book.rounds||!book.total?format(book.rounds):'—'],
      ['XP',book.rounds||!book.total?format(book.xp):'—'],
      [ui.accuracy,book.total?Math.round(100*book.correct/book.total)+'%':'—'],
      [ui.improved,book.change===null?'—':(book.change>0?'+':'')+format(book.change)],
      [ui.strongest,geo.continents[book.best]||'—'],
      [ui.mostPlayed,names(book.top)],[ui.favourites,names(book.favourites)]
    ];
    const cover=book.favourites[0]||book.top[0]||geo.profiles().players[geo.active].avatar;
    const image=new Image();image.alt='';image.src=geo.imageURL('postcard',cover);
    const label=choice.selectedOptions[0].textContent;
    $('.recap-art').replaceChildren(image,el('h3',label));
    const list=el('dl');
    for(const [caption,value] of rows){
      const cell=el('div');cell.append(el('dt',caption),el('dd',value));list.append(cell);
    }
    $('.recap-copy').replaceChildren(list);
    printData={rows,cover,label,prefix:choice.value};
    $('[data-export-note]').textContent='';
  }
  function periods(){
    const old=choice.value,width=period.value==='month'?7:4;
    const days=[geo.today(),...Object.keys(geo.activity().days),...Object.keys(geo.book().history)];
    const items=new Map();
    for(const day of days){
      const key=geo.dateText(Number(day)).slice(0,width);
      const label=width===4?key:new Date(day*86400000).toLocaleDateString(lang,{year:'numeric',month:'long',timeZone:'UTC'});
      items.set(key,label);
    }
    choice.replaceChildren(...[...items.keys()].sort().reverse().map(key=>new Option(items.get(key),key)));
    if(items.has(old))choice.value=old;
    recap();
  }
  period.onchange=periods;
  choice.onchange=recap;
  poster.onclick=async()=>{
    poster.disabled=true;
    const {rows,cover,label,prefix}=printData;
    try{
      const image=new Image();image.src=geo.imageURL('postcard',cover);await image.decode();
      const canvas=el('canvas');canvas.width=1200;canvas.height=1600;
      const ctx=canvas.getContext('2d');
      const text=(value,x,y,size,color='#0c203c',max=1050)=>{
        ctx.fillStyle=color;ctx.font='bold '+size+'px system-ui, sans-serif';ctx.fillText(value,x,y,max);
      };
      ctx.fillStyle='#f0f6ff';ctx.fillRect(0,0,1200,1600);
      const scale=Math.max(1200/image.width,510/image.height);
      ctx.save();ctx.beginPath();ctx.rect(0,0,1200,510);ctx.clip();
      ctx.drawImage(image,(1200-image.width*scale)/2,(510-image.height*scale)/2,image.width*scale,image.height*scale);
      const shade=ctx.createLinearGradient(0,150,0,510);shade.addColorStop(0,'#061b4200');shade.addColorStop(1,'#061b42ef');
      ctx.fillStyle=shade;ctx.fillRect(0,0,1200,510);
      text('GeoLogic   /   '+ui.yearbook,64,355,40,'white');text(label,60,459,86,'white');
      ctx.restore();
      rows.forEach(([key,value],i)=>{
        const x=i<4?56+(i%2)*554:56,y=i<4?562+Math.floor(i/2)*177:916+(i-4)*177;
        const w=i<4?534:1088;
        ctx.fillStyle='white';ctx.beginPath();ctx.roundRect(x,y,w,157,24);ctx.fill();
        text(key,x+30,y+54,32,'#446287',w-60);text(value,x+30,y+121,i<4?58:44,'#0852c7',w-60);
      });
      text('jrokkerman.github.io/GeoLogic-Website',60,1532,32,'#446287');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error();
      const a=el('a');a.download='GeoLogic-'+prefix+'.png';a.href=URL.createObjectURL(blob);
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }catch{$('[data-export-note]').textContent=ui.exportError;}
    finally{poster.disabled=false;}
  };
  function render(){
    const draw=({conquest,mystery:puzzle,trophies:cabinet,yearbook:periods})[document.body.dataset.view];
    draw?.();
  }
  document.addEventListener('viewchange',render);
  document.addEventListener('progresschange',render);
  render();
})();
