(() => {
  const {labels,byID,asset,continents}=geo;
  const $=sel=>document.querySelector(sel);
  const local=$('[data-place-id]')?.dataset.placeId;
  const href=id=>document.body.dataset.base+'places/'+id.toLowerCase()+'/';
  const svg=$('.earth'), panel=$('.map-info'), stage=$('.world-stage');
  const label=$('.map-label');
  const controls=$('.zoom-bar');
  const initial=location.hash.match(/^#map-([A-Z]{2,3})$/)?.[1];
  let chosen=local || (byID.has(initial)?initial:'IT'), shapes;
  if(!local && byID.has(initial)) $('#map').scrollIntoView({behavior:'instant'});
  let x=18000, y=9000, zoom=1;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function redraw() {
    const width=36000/zoom,height=18000/zoom;
    x=clamp(x,width/2,36000-width/2);
    y=clamp(y,height/2,18000-height/2);
    svg.setAttribute('viewBox',[x-width/2,y-height/2,width,height].join(' '));
    const size=local?Math.min(635,Math.max(300,215000/(svg.clientWidth||480))):205;
    svg.style.setProperty('--pin',String(size/zoom));
    $('[data-zoom=in]').disabled=zoom>=100;
    $('[data-zoom=out]').disabled=zoom<=1;
    label.hidden=true;
  }
  function focus(id) {
    if (!shapes) return;
    const [,cx,cy,extent]=shapes[id];
    x=cx; y=cy;
    zoom=clamp(11200/Math.max(1,extent),1.25,44);
    redraw();
  }
  function rank(learning) {
    const badge=$('.place-rank');
    const tier=geo.tier(learning[chosen]);
    badge.dataset.tier=tier;
    const recall=geo.recall(learning[chosen]);
    badge.textContent=[labels[tier],recall===null?null:labels.recall+' '+recall+'%'].filter(Boolean).join(' · ');
    badge.hidden=!tier && recall===null;
  }
  for(const button of document.querySelectorAll('[data-layer]'))button.onclick=()=>{
    for(const other of document.querySelectorAll('[data-layer]'))other.setAttribute('aria-pressed',String(other===button));
    const show=button.dataset.layer==='skill';
    svg.classList.toggle('skills-map',show);
    $('.legend').hidden=!show;
  };
  function select(id, center=false) {
    chosen=id;
    const item=byID.get(id);
    if(panel) {
      rank(geo.activity().places);
      $('.map-art').src=asset('cards/'+id+'.webp');
      $('.map-info .kicker').textContent=continents[item.area];
      $('.map-info h3').textContent=item.name;
      $('[data-city]').textContent=item.capital ? labels[item.role]+' · '+item.capital : '';
      $('.map-info a').href=href(id);
    }
    for (const node of svg.querySelectorAll('[data-id]')) node.classList.toggle('picked',node.dataset.id===id);
    if(center) focus(id);
    if(panel)document.dispatchEvent(new CustomEvent('atlaschoice',{detail:id}));
  }
  if(panel)geo.selectPlace=id=>select(id,true);
  function drawJournal() {
    const visited=geo.visits();
    const learning=geo.activity().places;
    for(const shape of svg.querySelectorAll('[data-id]'))shape.dataset.tier=geo.tier(learning[shape.dataset.id]);
    if(panel)rank(learning);
    for(const shape of svg.querySelectorAll('[data-id]')) shape.classList.toggle('seen',visited.has(shape.dataset.id));
    if(local) {
      const button=$('[data-keep]');
      const saved=geo.saved().has(local);
      button.hidden=false;
      button.setAttribute('aria-pressed',String(saved));
      button.setAttribute('aria-label',saved ? labels.unsave : labels.save);
      button.onclick=()=>geo.toggle(local);
      return;
    }
    $('.stamp-total').textContent=visited.size+' / '+geo.catalog.length;
    $('.book-cover progress').value=visited.size;
    const stats=geo.stats();
    const areas=new Set([...visited].map(id=>byID.get(id).area));
    const earned={first:visited.size>=1,ten:visited.size>=10,globeAward:areas.size>=6,ace:stats.perfect,onFire:stats.record>=7};
    for (const badge of document.querySelectorAll('[data-award]')) {
      const active=earned[badge.dataset.award];
      badge.classList.toggle('earned',active);
      badge.title=active ? labels.achieved : labels.locked;
      badge.querySelector('time')?.remove();
      const day=geo.book().awards[badge.dataset.award];
      if(active && day!==undefined) {
        const time=document.createElement('time');
        time.dateTime=geo.dateText(day);
        time.textContent=new Date(day*86400000).toLocaleDateString(document.documentElement.lang,{timeZone:'UTC'});
        badge.append(time);
      }
      badge.setAttribute('aria-label',badge.textContent+' · '+badge.title);
    }
  }
  if(local) geo.visit(local);
  drawJournal();
  select(chosen);
  document.addEventListener('progresschange',drawJournal);
  window.addEventListener('pageshow',drawJournal);

  function render(data) {
    shapes=data;
    const layer=document.createDocumentFragment(), islands=[];
    for(const [id,[path,cx,cy,extent]] of Object.entries(data)) {
      const node=document.createElementNS(svg.namespaceURI,'path');
      node.setAttribute('d',path);
      node.setAttribute('data-id',id);
      node.setAttribute('aria-label',byID.get(id).name);
      layer.append(node);
      if(extent<300) {
        const marker=document.createElementNS(svg.namespaceURI,'circle');
        marker.setAttribute('cx',cx); marker.setAttribute('cy',cy);
        marker.setAttribute('data-id',id);
        marker.setAttribute('aria-label',byID.get(id).name);
        islands.push(marker);
      }
    }
    layer.append(...islands);
    if(local) {
      const pin=$('[data-place-id]').dataset;
      const cx=(180+Number(pin.lon))*100,cy=(90+Number(pin.lat))*100;
      const city=document.createElementNS(svg.namespaceURI,'circle');
      city.setAttribute('class','city-pin');
      city.setAttribute('cx',cx);city.setAttribute('cy',cy);
      const text=document.createElementNS(svg.namespaceURI,'text');
      text.setAttribute('x',cx); text.setAttribute('y',cy);
      text.setAttribute('class','city-name');
      text.textContent=byID.get(local).capital || '';
      layer.append(city,text);
      const scene=geo.landmarks[local];
      if(scene) {
        const area=$('.landmark-switch'),capital=$('[data-capital]'),spot=$('[data-landmark]');
        const place=byID.get(local), [lat,lon]=scene;
        const name=labels.landmarkNames[local]||labels.scenes[geo.featured.indexOf(local)];
        area.hidden=false;
        capital.textContent=place.capital;
        spot.textContent=name;
        const distance=geo.km(place,{lat,lon});
        area.querySelector('p').textContent=place.capital+' ↔ '+name+' · '+distance.toLocaleString(document.documentElement.lang)+' km';
        function locate(landmark) {
          x=landmark?(lon+180)*100:cx;
          y=landmark?(90-lat)*100:cy;
          zoom=clamp(6700/Math.max(1,distance),4,100);
          city.setAttribute('cx',x); city.setAttribute('cy',y);
          text.setAttribute('x',x); text.setAttribute('y',y);
          text.textContent=landmark?name:place.capital;
          city.classList.toggle('scenic',landmark);
          capital.setAttribute('aria-pressed',String(!landmark));
          spot.setAttribute('aria-pressed',String(landmark));
          redraw();
        }
        const near=$('[data-near-quiz]');
        near.hidden=false;
        const nearby=[...geo.catalog].sort((a,b)=>geo.km({lat,lon},a)-geo.km({lat,lon},b))
          .filter(p=>p.id!==local).slice(0,4);
        const list=$('.near-list');
        const original=[...list.children], heading=$('.detail-map h2'), title=heading.textContent;
        function switchPlace(landmark) {
          locate(landmark);
          heading.textContent=landmark?labels.near:title;
          if(!landmark) {list.replaceChildren(...original);return;}
          list.replaceChildren(...nearby.map(p=>{
            const link=document.createElement('a'), image=new Image();
            link.href=href(p.id);image.src=asset('cards/'+p.id+'.webp');image.alt='';
            link.append(image,p.name+' · '+geo.km({lat,lon},p).toLocaleString(document.documentElement.lang)+' km');
            return link;
          }));
        }
        capital.onclick=()=>switchPlace(false);
        spot.onclick=()=>switchPlace(true);
        near.onclick=()=>document.dispatchEvent(new CustomEvent('playdeck',{detail:{
          ids:[local,...nearby.map(p=>p.id)],topic:'mix',title:name
        }}));
      }
    }
    svg.replaceChildren(layer);
    drawJournal();
    select(chosen,!!local || !!initial);
    if(local && geo.landmarks[local] && location.hash==='#landmark')$('[data-landmark]').click();
    redraw();
    stage.classList.add('ready');
    if(local)new ResizeObserver(redraw).observe(svg);
  }
  async function load() {
    try {
      render(await geo.geometry());
    } catch {
      const retry=document.createElement('button');
      retry.className='button secondary map-retry';
      retry.textContent=labels.resetMap;
      retry.onclick=()=>{retry.remove();load();};
      stage.append(retry);
    }
  }
  load();
  function scale(factor,clientX,clientY) {
    const before=zoom;
    zoom=clamp(zoom*factor,1,100);
    const rect=svg.getBoundingClientRect();
    if(clientX!==undefined) {
      const size=Math.max(36000/rect.width,18000/rect.height);
      x+=(clientX-rect.x-rect.width/2)*size*(1/before-1/zoom);
      y+=(clientY-rect.y-rect.height/2)*size*(1/before-1/zoom);
    }
    redraw();
  }
  controls.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.zoom;
    if(action==='reset') { zoom=1;redraw(); }
    else if(action) scale(action==='in'?1.8:1/1.8);
  });
  svg.addEventListener('keydown',e=>{
    if (['+','=','-','Home'].includes(e.key)) {
      e.preventDefault();
      if(e.key==='Home') {zoom=1;redraw();}
      else scale(e.key==='-'?.6:1.6);
    } else if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      x+=({'ArrowLeft':-1,'ArrowRight':1}[e.key]||0)*3000/zoom;
      y+=({'ArrowUp':-1,'ArrowDown':1}[e.key]||0)*2000/zoom;
      redraw();
    }
  });
  svg.addEventListener('wheel',e=>{
    if (!e.ctrlKey && document.activeElement!==svg) return;
    e.preventDefault(); scale(Math.exp(-e.deltaY*.003),e.clientX,e.clientY);
  },{passive:false});
  const pointers=new Map();
  let dragged=false;
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0) return;
    dragged=pointers.size>0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,id:e.target.dataset.id});
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove',e=>{
    const point=pointers.get(e.pointerId), rect=svg.getBoundingClientRect();
    if (!point) {
      const item=byID.get(e.target.dataset.id);
      label.hidden=!item || e.pointerType!=='mouse';
      if(item) {
        label.textContent=item.name;
        label.style.left=clamp(e.clientX-rect.left,75,rect.width-75)+'px';
        label.style.top=Math.max(35,e.clientY-rect.top-12)+'px';
      }
      return;
    }
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    if (!dragged && Math.hypot(dx,dy)<5) return;
    dragged=true;
    const other=[...pointers.values()].find(p=>p!==point);
    if(other) {
      const was=Math.hypot(point.x-other.x,point.y-other.y);
      if(was>0) scale(Math.hypot(e.clientX-other.x,e.clientY-other.y)/was,(e.clientX+other.x)/2,(e.clientY+other.y)/2);
    } else {
      const size=Math.max(36000/rect.width,18000/rect.height)/zoom;
      x-=dx*size; y-=dy*size; redraw();
    }
    point.x=e.clientX; point.y=e.clientY;
  });
  svg.addEventListener('pointerleave',()=>label.hidden=true);
  svg.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
  svg.addEventListener('pointerup',e=>{
    const id=pointers.get(e.pointerId)?.id;
    pointers.delete(e.pointerId);
    if(!dragged && id) {
      if(!local) input.value='';
      if(local && id!==local) location.assign(href(id));
      else select(id);
    }
  });
  if(!panel) return;
  const input=$('.lookup input'), results=$('.matches');
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
  function find() {
    const q=fold(input.value);
    const rows=geo.catalog.map(p=>{
      const terms=[p.name,p.capital,p.id,p.alias].filter(Boolean).map(fold);
      const score=terms.includes(q)?0:terms.some(t=>t.startsWith(q))?1:terms.some(t=>t.includes(q))?2:3;
      return {p,score};
    }).filter(row=>row.score<3).sort((a,b)=>a.score-b.score);
    results.replaceChildren();
    for(const {p} of rows.slice(0,8)) {
      const button=document.createElement('button');
      button.textContent=[p.name,p.capital].filter(Boolean).join(' · ');
      button.onclick=()=>{
        select(p.id,true); input.value=p.name; results.hidden=true;
      };
      results.append(button);
    }
    if(!rows.length) results.textContent=labels.noResults;
    results.hidden=!q;
  }
  input.addEventListener('input',find);
  input.addEventListener('focus',find);
  $('.lookup').addEventListener('keydown',e=>{
    if(e.key==='Escape') results.hidden=true;
    if(e.key==='Enter' && e.target===input && !results.hidden) results.firstElementChild?.click();
    if(e.key==='ArrowDown' && !results.hidden) {
      e.preventDefault(); (e.target===input?results.firstElementChild:e.target.nextElementSibling)?.focus();
    }
    if(e.key==='ArrowUp') {e.preventDefault(); (e.target.previousElementSibling||input).focus();}
  });
  for (const event of ['focusin','click']) document.addEventListener(event,e=>{
    if(!e.target.closest('.lookup')) results.hidden=true;
  });
})();
