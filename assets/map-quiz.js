(() => {
  let world;
  geo.geometry=()=>world??=fetch(geo.asset(geo.mapFile.replace('assets/',''))).then(response=>{
    if(!response.ok)throw Error('Map unavailable');
    return response.json();
  }).catch(error=>{world=null;throw error;});
  const svgTag=(tag,attrs={})=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  };
  geo.mapQuiz=async(root,item,submit)=>{
    const data=await geo.geometry();
    const ids=item.refs;
    if(!root.isConnected || root.hidden)return;
    const canvas=svgTag('svg',{'aria-hidden':'true',preserveAspectRatio:'none'});
    const frame=document.createElement('div');
    frame.className='pinboard';
    frame.append(canvas);

    // If the candidates straddle the date line, put the Pacific in the middle.
    const xs=ids.map(id=>data[id][1]);
    const shifted=xs.map(n=>n<18000?n+36000:n);
    const span=a=>Math.max(...a)-Math.min(...a);
    const wrap=span(shifted)+7500<span(xs);
    const land=svgTag('g');
    canvas.append(land);
    for(const [id,[path]] of Object.entries(data)) {
      const area=svgTag('path',{d:path});
      land.append(area);
      if(ids.includes(id)){
        area.classList.add('candidate');

        area.dataset.pick=ids.indexOf(id);
      }
    }
    if(wrap) {
      const copy=land.cloneNode(true);
      copy.setAttribute('transform','translate(36000 0)');
      canvas.append(copy);
    }
    canvas.onclick=e=>{
      if(!dragged && e.target.dataset.pick!==undefined)submit(Number(e.target.dataset.pick));
    };
    const points=ids.map((id,i)=>[wrap?shifted[i]:xs[i],data[id][2]]);
    const marker=points.map(([x,y],i)=>{
      const line=svgTag('line',{x1:x,y1:y});
      const pin=document.createElement('button');
      pin.type='button';
      pin.tabIndex=-1;
      pin.textContent='ABCDEF'[i];
      pin.className='game-dot';
      pin.onclick=()=>submit(i);
      canvas.append(line);frame.append(pin);
      return {line,pin};
    });
    const controls=document.createElement('div');
    controls.className='game-zoom';
    for(const [text,label,scale] of [['+',geo.labels.moreZoom,1.8],['−',geo.labels.lessZoom,1/1.8],['⟲',geo.labels.resetMap,0]]){
      const button=document.createElement('button');
      button.type='button';button.textContent=text;button.setAttribute('aria-label',label);
      button.onclick=()=>{zoom=scale ? Math.max(1,Math.min(16,zoom*scale)) : 1;if(zoom===1)dx=dy=0;paint();};
      controls.append(button);
    }
    root.replaceChildren(frame,controls);
    const bounds=axis=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))];
    const [left,right]=bounds(0),[top,bottom]=bounds(1);
    let zoom=1, dx=0, dy=0, start, dragged=false, units;
    function paint() {
      const W=frame.clientWidth,H=frame.clientHeight;
      if(!W || !H)return;
      const margin=36;
      units=Math.max((right-left)/(W-margin*2),(bottom-top)/(H-margin*2),4000/W,2400/H)/zoom;
      const width=units*W,height=units*H;
      const x=(left+right-width)/2+dx,y=(top+bottom-height)/2+dy;
      canvas.setAttribute('viewBox',[x,y,width,height].join(' '));
      const placed=[];
      points.forEach(([px,py],i)=>{
        const {pin,line}=marker[i];
        const a=(px-x)/units,b=(py-y)/units;
        pin.hidden=a<0||b<0||a>W||b>H;
        line.style.display=pin.hidden?'none':'';
        if(pin.hidden)return;
        let u=a,v=b;
        for(let k=0;k<200;k++) {
          const r=7*Math.sqrt(k),angle=2.4*k;
          u=Math.max(18,Math.min(W-18,a+Math.cos(angle)*r));
          v=Math.max(18,Math.min(H-18,b+Math.sin(angle)*r));
          if(placed.every(([ox,oy])=>Math.hypot(u-ox,v-oy)>40))break;
        }
        placed.push([u,v]);
        line.setAttribute('x2',x+u*units);line.setAttribute('y2',y+v*units);
        pin.style.left=u+'px';pin.style.top=v+'px';
      });
    }
    canvas.onpointerdown=e=>{
      dragged=false;
      start={x:e.clientX,y:e.clientY,a:dx,b:dy};
    };
    canvas.onpointermove=e=>{
      if(!start)return;
      const a=e.clientX-start.x,b=e.clientY-start.y;
      if(!dragged && Math.hypot(a,b)<6)return;
      if(!dragged)canvas.setPointerCapture(e.pointerId);
      dragged=true;
      dx=Math.min(18000,Math.max(-18000,start.a-a*units));
      dy=Math.min(9000,Math.max(-9000,start.b-b*units));
      paint();
    };
    canvas.onpointerup=canvas.onpointercancel=()=>{start=null;};
    paint();
    const observer=new ResizeObserver(()=>{if(!frame.isConnected)observer.disconnect();else paint();});
    observer.observe(frame);
    const mark=selected=>{
      zoom=1;dx=dy=0;paint();
      ids.forEach((id,i)=>{
        const {pin}=marker[i];
        pin.disabled=true;
        const state=id===item.code?'right':id===selected?'wrong':'dim';
        canvas.querySelectorAll('[data-pick="'+i+'"]').forEach(node=>node.classList.add(state));
        pin.classList.add(state);
      });
    };
    mark.locations=ids.map(id=>data[id].slice(1,3)).map(([x,y])=>Math.abs(90-y/100).toFixed(2)+'° '+(y>9000?'S':'N')+' · '+Math.abs(x/100-180).toFixed(2)+'° '+(x<18000?'W':'E'));
    return mark;
  };
})();
