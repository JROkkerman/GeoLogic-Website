(() => {
  const {byID,labels:ui,svg,routes}=geo;
  const $=s=>document.querySelector(s),strip=$('.route-strip'),plot=$('.route-plot');
  const back=$('[data-stage-back]'),forward=$('[data-stage-next]');
  const el=(tag,text='')=>{const node=document.createElement(tag);node.textContent=text;return node;};
  const image=id=>{const img=new Image();img.src=geo.imageURL('postcard',id);img.alt='';return img;};
  let route,stage=0,drawId=0;
  const start=stop=>document.dispatchEvent(new CustomEvent('playroute',{detail:{name:route.name,stage,stop}}));
  function pin(id,i,done){
    const button=el('button',String(stage*5+i+1)),name=byID.get(id).name;
    button.title=name;
    button.setAttribute('aria-label',name+' · '+ui.start);
    button.classList.toggle('done',done.includes(id));
    button.onclick=()=>start(id);
    return button;
  }
  async function chart(stops,done){
    const ticket=++drawId;
    try{
      const data=await geo.geometry();
      if(ticket!==drawId)return;
      // Unwrap each leg around the previous longitude for Pacific crossings.
      const points=[];
      for(const id of stops){
        const p=byID.get(id);
        let x=100*(180+p.lon),y=100*(90-p.lat);
        if(points.length)x+=36000*Math.round((points.at(-1)[0]-x)/36000);
        points.push([x,y]);
      }
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const left=Math.min(...xs),top=Math.min(...ys);
      const width=Math.max(...xs)-left,height=Math.max(...ys)-top;
      const aspect=plot.clientWidth/Math.max(1,plot.clientHeight)||2;
      const w=Math.max(700,width*1.35,height*aspect*1.45),h=w/aspect;
      const x=left+(width-w)/2,y=top+(height-h)/2;
      const world=svg('svg',{viewBox:[x,y,w,h].join(' '),'aria-hidden':'true'});
      const group=svg('g');
      const ids=new Set(stops);
      for(const [id,[path]] of Object.entries(data))group.append(svg('path',{d:path,class:ids.has(id)?'destination':''}));
      world.append(group);
      if(x<0||x+w>36000){
        const copy=group.cloneNode(true);copy.setAttribute('transform','translate('+(x<0?-36000:36000)+' 0)');world.append(copy);
      }
      world.append(svg('polyline',{points:points.map(p=>p.join(',')).join(' ')}));
      const placed=[];
      const buttons=points.map(([cx,cy],i)=>{
        const button=pin(stops[i],i,done);
        const X=(cx-x)/w*plot.clientWidth,Y=(cy-y)/h*plot.clientHeight;
        let px=X,py=Y;
        // Move close markers apart while leaving a leader line to their exact position.
        for(let j=0;j<90&&placed.some(([a,b])=>Math.hypot(a-px,b-py)<42);j++){
          px=Math.max(21,Math.min(plot.clientWidth-21,X+Math.cos(j*2.4)*(42+j)));
          py=Math.max(21,Math.min(plot.clientHeight-21,Y+Math.sin(j*2.4)*(42+j)));
        }
        placed.push([px,py]);
        if(px!==X||py!==Y)world.append(svg('line',{x1:cx,y1:cy,x2:x+px*w/plot.clientWidth,y2:y+py*h/plot.clientHeight}));
        button.style.left=px+'px';button.style.top=py+'px';
        return button;
      });
      plot.replaceChildren(world,...buttons);
    }catch{plot.textContent=ui.offlineError;}
  }
  function show(){
    if(document.body.dataset.view!=='expeditions')return;
    const target=routes.find(r=>location.hash==='#expeditions-'+r.name)||routes[0];
    const trips=geo.activity().trips,done=trips[target.name]||[];
    if(target!==route){
      route=target;
      stage=Math.max(0,Math.floor(route.stops.findIndex(id=>!done.includes(id))/5));
    }
    const stages=Math.ceil(route.stops.length/5);
    const stops=route.stops.slice(stage*5,stage*5+5);
    strip.replaceChildren(...routes.map(r=>{
      const a=el('a'),count=trips[r.name]?.length||0;
      a.append(image(r.cover),el('b',ui[r.name]),el('span',count===r.stops.length?'★':count+' / '+r.stops.length));
      a.href='#expeditions-'+r.name;
      if(r===route)a.setAttribute('aria-current','true');
      return a;
    }));
    const selected=strip.querySelector('[aria-current]');
    if(strip.scrollWidth>strip.clientWidth)
      strip.scrollLeft+=selected.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-selected.offsetWidth)/2;
    $('.route-banner img').src=geo.imageURL('postcard',route.cover);
    $('.route-banner h3').textContent=ui[route.name];
    $('.route-banner span').textContent=done.length+' / '+route.stops.length+(done.length===route.stops.length?' · ★ '+ui.earnedBadge:'');
    back.parentElement.hidden=stages===1;
    back.disabled=stage===0;forward.disabled=stage===stages-1;
    $('.stage-controls span').textContent=ui.stageLabel+' '+(stage+1)+' / '+stages;
    $('.route-links').replaceChildren(...stops.map((id,i)=>{
      const item=el('div'),a=el('a',byID.get(id).name);a.href='places/'+id.toLowerCase()+'/';
      item.append(pin(id,i,done),a);if(done.includes(id))item.append(' ✓');
      return item;
    }));
    chart(stops,done);
  }
  back.onclick=()=>{stage--;show();};
  forward.onclick=()=>{stage++;show();};
  $('[data-route-play]').onclick=()=>start(null);
  document.addEventListener('viewchange',show);
  document.addEventListener('progresschange',show);
  if(window.ResizeObserver)new ResizeObserver(()=>{if(plot.clientWidth&&route)chart(route.stops.slice(stage*5,stage*5+5),geo.activity().trips[route.name]||[]);}).observe(plot);
  show();
})();
