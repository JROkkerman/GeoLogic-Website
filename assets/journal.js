(() => {
  const {labels:ui,byID,continents,catalog}=geo;
  const $=s=>document.querySelector(s);
  const lang=document.documentElement.lang;
  const formatDay=day=>new Date(day*86400000).toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'});
  const el=(name,text)=>{
    const node=document.createElement(name);
    if(text!==undefined)node.textContent=text;
    return node;
  };
  function download(blob,name) {
    const link=el('a');
    link.href=URL.createObjectURL(blob);
    link.download='GeoLogic-'+name+'-'+geo.dateText(geo.today())+(blob.type==='image/png'?'.png':'.json');
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const passport=$('[data-stamp-page]'),turn=$('.page-turn'),poster=$('[data-poster]');
  let page=0;
  function stamps() {
    const area=passport.value;
    const visited=geo.visits(),history=geo.book();
    const collected=[...visited].reverse();
    const total=region=>catalog.filter(p=>p.area===region);
    passport.replaceChildren(new Option(ui.allPlaces+' · '+visited.size+'/'+catalog.length,''));
    continents.forEach((name,i)=>{
      const group=total(i),n=group.filter(p=>visited.has(p.id)).length;
      passport.add(new Option((n===group.length?'✓ ':'')+name+' · '+n+'/'+group.length,i));
    });
    passport.value=area;
    const ids=area===''?collected:total(Number(area)).sort((a,b)=>
      Number(visited.has(b.id))-Number(visited.has(a.id))).map(p=>p.id);
    const count=Math.ceil(ids.length/6);
    page=Math.max(0,Math.min(page,count-1));
    const box=$('.stamps');
    box.replaceChildren();
    for(const id of ids.slice(page*6,page*6+6)) {
      const link=el('a'),seal=el('div'),image=new Image(),label=el('span',byID.get(id).name);
      const obtained=visited.has(id);
      link.href='places/'+id.toLowerCase()+'/';
      link.className=obtained?'issued':'unissued';
      image.src=geo.imageURL('postcard',id);image.alt='';
      seal.append(image,el('b',obtained?id:'＋'));link.append(seal,label);
      if(history.stamps[id]!==undefined) {
        const time=el('time',formatDay(history.stamps[id]));
        time.dateTime=geo.dateText(history.stamps[id]);link.append(time);
      }
      box.append(link);
    }
    turn.hidden=count<2;
    turn.querySelector('span').textContent=(page+1)+' / '+count;
    turn.querySelector('.previous').disabled=page===0;
    turn.querySelector('.next').disabled=page>=count-1;
    poster.disabled=!visited.size;
  }
  passport.onchange=()=>{page=0;stamps();};
  turn.querySelector('.previous').onclick=()=>{page--;stamps();};
  turn.querySelector('.next').onclick=()=>{page++;stamps();};
  document.addEventListener('progresschange',stamps);
  window.addEventListener('pageshow',stamps);
  stamps();

  // Render the poster locally from the traveller's own passport and the offline atlas.
  poster.onclick=async()=>{
    poster.disabled=true;
    const status=$('[data-poster-info]');
    status.textContent='';
    try {
      const visited=geo.visits(),recent=[...visited].reverse().slice(0,3);
      const art=await Promise.all(recent.map(async id=>{
        const img=new Image();img.src=geo.imageURL('postcard',id);await img.decode();return img;
      }));
      const world=await geo.geometry();
      await document.fonts.ready;
      const canvas=el('canvas'),ctx=canvas.getContext('2d');
      canvas.width=1440;canvas.height=1920;
      const ink='#0b2853',blue='#0952d5',paper='#fffaf0';
      function text(value,x,y,size,color=ink,width=1260) {
        ctx.fillStyle=color;ctx.font='750 '+size+'px "DM Sans", sans-serif';
        ctx.fillText(value,x,y,width);
      }
      ctx.fillStyle=paper;ctx.fillRect(0,0,1440,1920);
      const w=(1320-(art.length-1)*24)/art.length;
      art.forEach((img,i)=>{
        const x=60+i*(w+24),scale=Math.max(w/img.width,530/img.height);
        ctx.save();ctx.beginPath();ctx.roundRect(x,60,w,530,28);ctx.clip();
        ctx.drawImage(img,x+(w-img.width*scale)/2,325-img.height*scale/2,img.width*scale,img.height*scale);
        const shade=ctx.createLinearGradient(0,360,0,590);
        shade.addColorStop(0,'#061d4300');shade.addColorStop(1,'#061d43ee');
        ctx.fillStyle=shade;ctx.fillRect(x,360,w,230);
        text(byID.get(recent[i]).name,x+28,550,42,'white',w-56);ctx.restore();
      });
      text(ui.passport,70,727,100,ink,850);
      ctx.textAlign='right';text('GeoLogic',1370,721,68,blue,340);ctx.textAlign='left';
      text(ui.visited+'   '+visited.size+' / '+catalog.length+'     ·     '+ui.record+'   '+geo.stats().record,76,798,42,blue);
      ctx.fillStyle='#d5ecff';ctx.beginPath();ctx.roundRect(60,858,1320,660,28);ctx.fill();
      ctx.save();ctx.translate(70,863);ctx.scale(1300/36000,1300/36000);
      for(const [id,[path]] of Object.entries(world)) {
        const shape=new Path2D(path);
        ctx.fillStyle=visited.has(id)?blue:'#fff';ctx.fill(shape,'evenodd');
        ctx.strokeStyle='#93b8ca';ctx.lineWidth=20;ctx.stroke(shape);
      }
      for(const id of visited) {
        const [,x,y]=world[id];ctx.fillStyle='#ffae39';ctx.beginPath();ctx.arc(x,y,135,0,2*Math.PI);ctx.fill();
      }
      ctx.restore();
      continents.forEach((name,i)=>{
        const group=catalog.filter(p=>p.area===i),amount=group.filter(p=>visited.has(p.id)).length;
        const x=72+i%4*330,y=1608+Math.floor(i/4)*112;
        text(name,x,y,32,ink,300);text(amount+' / '+group.length,x,y+44,32,blue);
      });
      text(formatDay(geo.today()),72,1858,32);
      ctx.textAlign='right';text('jrokkerman.github.io/GeoLogic-Website',1360,1858,32,blue,805);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error();
      download(blob,'Passport');
    }catch{status.textContent=ui.exportError;}
    finally{poster.disabled=false;}
  };

  const backup=$('.backup'),input=backup.querySelector('input'),message=backup.querySelector('[role=status]');
  $('[data-export]').onclick=()=>{
    try {
      const data=geo.backup();
      if(!geo.checkBackup(data))throw Error();
      download(new Blob([JSON.stringify(data)],{type:'application/json'}),'Backup');
      message.textContent='';
    }catch{message.textContent=ui.exportError;}
  };
  $('[data-import]').onclick=()=>input.click();
  input.onchange=async()=>{
    const [file]=input.files;
    if(!file)return;
    input.value='';message.textContent='';
    try {
      if(file.size>5e6)throw Error();
      const data=JSON.parse(await file.text());
      if(!geo.checkBackup(data))throw Error();
      if(!confirm(ui.replaceAsk+'\n'+ui.visited+' · '+data.values[4].length))return;
      geo.restore(data);
      message.textContent=ui.restored;
    } catch {message.textContent=ui.restoreError;}
  };

  const editor=$('.deck-editor');
  const picker=$('[data-choose-deck]'),name=$('[data-deck-name]'),topic=$('[data-deck-topic]');
  const search=$('[data-search-deck]'),list=$('.deck-list'),save=$('[data-save-deck]');
  const play=$('[data-play-deck]'),copy=$('[data-deck-link]'),remove=$('[data-remove-deck]');
  const info=editor.querySelector('[role=status]'),fallback=editor.querySelector('[readonly]');
  const addSaved=$('[data-use-saved]');
  topic.replaceChildren(...[...$('.setup [name=topic]').options].map(o=>o.cloneNode(true)));
  let selected=new Set();
  function refresh() {
    const available=[...selected].filter(id=>topic.value==='capital'?byID.get(id).quiz:topic.value!=='flag'||id.length===2);
    play.querySelector('b').textContent='· '+Math.min(20,available.length);
    copy.disabled=play.disabled=!available.length;
    save.disabled=!name.value.trim()||play.disabled;
    remove.hidden=picker.value==='';
    addSaved.disabled=!geo.saved().size;
    info.textContent='';fallback.hidden=true;
  }
  function showList() {
    const q=search.value.toLocaleLowerCase(lang).trim();
    const matches=catalog.filter(p=>[p.name,p.capital,p.alias,p.id].join(' ').toLocaleLowerCase(lang).includes(q))
      .sort((a,b)=>Number(selected.has(b.id))-Number(selected.has(a.id))||a.name.localeCompare(b.name,lang));
    list.replaceChildren();
    for(const p of matches) {
      const row=el('label'),check=el('input'),img=new Image();
      check.type='checkbox';check.checked=selected.has(p.id);check.value=p.id;
      check.onchange=()=>{if(check.checked)selected.add(p.id);else selected.delete(p.id);refresh();};
      img.loading='lazy';img.src=geo.imageURL('postcard',p.id);img.alt='';
      row.append(check,img,p.name);list.append(row);
    }
    if(!matches.length)list.textContent=ui.noResults;
    list.scrollTop=0;refresh();
  }
  function choose(index='',shared=null) {
    const {decks}=geo.book();
    picker.replaceChildren(new Option(ui.newDeck,''));
    decks.forEach((d,i)=>picker.add(new Option(d.name,i)));
    picker.value=index;
    const deck=shared||decks[index];
    name.value=deck?.name||'';
    selected=new Set(deck?.ids||[]);
    topic.value=deck?.topic||'mix';
    search.value='';
    showList();
  }
  function edit(shared=null) {
    $('.setup').close();
    choose('',shared);
    editor.showModal();
  }
  for(const button of document.querySelectorAll('[data-decks]'))button.onclick=()=>edit();
  picker.onchange=()=>choose(picker.value);
  search.oninput=showList;
  topic.onchange=name.oninput=refresh;
  addSaved.onclick=()=>{for(const id of geo.saved())selected.add(id);search.value='';showList();};
  const deck=()=>({ids:[...selected],name:name.value.trim(),topic:topic.value});
  save.onclick=()=>{
    const book=geo.book(),index=picker.value===''?book.decks.length:Number(picker.value);
    book.decks[index]=deck();geo.saveBook(book);choose(String(index));
    info.textContent=geo.stats().persistent?ui.savedDeck:ui.storageError;
  };
  remove.onclick=()=>{
    if(!confirm(ui.deleteAsk))return;
    const book=geo.book();book.decks.splice(Number(picker.value),1);geo.saveBook(book);choose();
  };
  play.onclick=()=>{
    editor.close();
    document.dispatchEvent(new CustomEvent('playdeck',{detail:{...deck(),title:name.value.trim()||ui.decks}}));
  };
  copy.onclick=async()=>{
    const url=new URL('./',location.href);
    url.hash='deck='+[topic.value,...selected].join('.');
    try{await navigator.clipboard.writeText(url.href);info.textContent=ui.copiedDeck;}
    catch{fallback.hidden=false;fallback.value=url.href;fallback.select();}
  };
  function openLink() {
    if(location.hash==='#collections')return edit();
    if(!location.hash.startsWith('#deck='))return;
    const [subject,...ids]=location.hash.slice(6).split('.');
    if((subject==='mix'||geo.topics.includes(subject))&&ids.length&&ids.length<=catalog.length&&
        new Set(ids).size===ids.length&&ids.every(id=>byID.has(id))) {
      edit({topic:subject,ids,name:ui.sharedDeck});
    } else {edit();info.textContent=ui.invalid;}
  }
  window.addEventListener('hashchange',openLink);
  openLink();
})();
