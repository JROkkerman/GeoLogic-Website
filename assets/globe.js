// Orthographic projection. Invert the visible hemisphere to sample the atlas,
 // then project landmarks forward using the same latitude and longitude.
(() => {
  const {byID,labels,landmarks}=geo;
  const $=s=>document.querySelector(s);
  const panel=$('.orb'),board=panel.querySelector('canvas'),ctx=board.getContext('2d');
  const flat=$('.world-stage'),spin=$('[data-spin]'),sun=$('[data-sun]');
  const rad=Math.PI/180,width=2880,height=width/2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const points=Object.entries(landmarks);
  let pitch=.36,yaw=.24,zoom=1,selected='IT',spinning=false,lighting=true;
  let shape,texture,frame,cache,drag,moving=false,scheduled=false,previous=0,markers=[],inView=true;
  const surface=document.createElement('canvas'),map=surface.getContext('2d',{willReadFrequently:true});
  const tag=id=>labels.landmarkNames[id]||labels.scenes[geo.featured.indexOf(id)];
  const coords=(lat,lon)=>[(180+lon)*width/360,(90-lat)*height/180];
  function makeTexture() {
    if(!shape||panel.hidden)return;
    const visited=geo.visits(),places=geo.activity().places;
    const levels=$('[data-layer=skill]').getAttribute('aria-pressed')==='true';
    const medals={gold:'#ffbc3a',silver:'#a6bad4',bronze:'#d98042'};
    map.setTransform(1,0,0,1,0,0);
    map.fillStyle='#247cbd';map.fillRect(0,0,width,height);
    map.strokeStyle='#e3faff44';map.lineWidth=1;
    for(let i=0;i<24;i++){
      map.beginPath();map.moveTo(i*120,0);map.lineTo(i*120,height);
      map.moveTo(0,i*120);map.lineTo(width,i*120);map.stroke();
    }
    const scale=width/36000;
    map.scale(scale,scale);
    map.strokeStyle='#337e87';map.lineWidth=1.5/scale;
    for(const [id,path] of shape){
      const p=byID.get(id);
      const color=levels?medals[geo.tier(places[id])]:visited.has(id)?'#27d6a5':null;
      map.fillStyle=id===selected?'#164be9':color||['#f5d490','#b9d995','#cce8b6','#f7bd83','#f4e3b5','#d7e3a9','#f2fafc'][p.area];
      map.fill(path,'evenodd');map.stroke(path);
    }
    map.resetTransform();
    const pix=map.getImageData(0,0,width,height),colors=pix.data;
    const now=new Date(),date=now.getTime()/86400000;
    // Approximate solar declination and subsolar longitude in UTC.
    const delta=23.44*rad*Math.sin(2*Math.PI*(date-Date.UTC(now.getUTCFullYear(),2,20)/86400000)/365.2422);
    const daylight=Float32Array.from({length:width},(_,x)=>Math.cos((x/width+date%1)*2*Math.PI));
    for(let y=0;y<height;y++){
      const lat=(.5-y/height)*Math.PI;
      const a=Math.sin(lat)*Math.sin(delta),b=Math.cos(lat)*Math.cos(delta);
      for(let x=0;x<width;x++){
        const i=(y*width+x)*4;
        const light=lighting?clamp(.5+(a+b*daylight[x])*3,0,1):1;
        colors[i]=colors[i]*(.15+.85*light);
        colors[i+1]=colors[i+1]*(.24+.76*light);
        colors[i+2]=colors[i+2]*(.36+.64*light)+18*(1-light);
      }
    }
    if(lighting)for(const p of geo.catalog)if(p.capital) {
      const [x,y]=coords(p.lat,p.lon),i=(Math.floor(y)*width+Math.floor(x))*4;
      if(colors[i+1]>95)continue;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const j=i+(dx+dy*width)*4;
        if(dx*dx+dy*dy<=4){colors[j]=255;colors[j+1]=191;colors[j+2]=89;}
      }
    }
    texture=new Uint32Array(colors.buffer);
    paint();
  }
  function invert(x,y){
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const a=Math.cos(pitch),b=Math.sin(pitch);
    return [Math.asin(clamp(y*a+z*b,-1,1))/rad,((yaw+Math.atan2(x,z*a-y*b))/rad%360+540)%360-180];
  }
  // Rotation reuses the latitude/longitude lookup until the tilt or zoom changes.
  function project(size) {
    const w=size,h=Math.max(1,Math.round(size*board.clientHeight/board.clientWidth));
    const r=Math.min(w,h)*.454*zoom;
    if(cache?.pitch===pitch&&cache.r===r&&cache.w===w&&cache.h===h)return;
    if(board.width!==w||board.height!==h){board.width=w;board.height=h;}
    frame=ctx.createImageData(w,h);
    const lookup=new Int32Array(w*h).fill(-1),a=Math.cos(pitch),b=Math.sin(pitch);
    for(let j=0;j<h;j++) {
      const y=(h/2-j-.5)/r;
      if(Math.abs(y)>1)continue;
      const span=r*Math.sqrt(1-y*y);
      for(let i=Math.max(0,Math.ceil(w/2-span-.5));i<Math.min(w,w/2+span-.5);i++){
        const x=(i+.5-w/2)/r,z=Math.sqrt(Math.max(0,1-x*x-y*y));
        const lat=Math.asin(clamp(y*a+z*b,-1,1));
        const u=Math.floor((.5+Math.atan2(x,z*a-y*b)/(2*Math.PI))*width)%width;
        const v=clamp(Math.floor((.5-lat/Math.PI)*height),0,height-1);
        lookup[j*w+i]=v*width+u;
      }
    }
    cache={w,h,r,lookup,pitch,pixels:new Uint32Array(frame.data.buffer)};
  }
  function paint() {
    if(panel.hidden||!texture||!board.clientWidth)return;
    const dpr=Math.min(window.devicePixelRatio||1.5,2);
    project(Math.min(moving?510:1370,Math.floor(board.clientWidth*dpr)));
    const {w,h,r,lookup,pixels}=cache;
    const offset=Math.round((yaw/(2*Math.PI)%1+1)*width)%width;
    for(let i=0;i<lookup.length;i++){
      const pos=lookup[i];
      if(pos>=0)pixels[i]=texture[pos+offset-(pos%width+offset>=width?width:0)];
    }
    ctx.putImageData(frame,0,0);
    const glow=ctx.createRadialGradient(w/2,h/2,r*.66,w/2,h/2,r);
    glow.addColorStop(0,'#0e326000');glow.addColorStop(.85,'#04163850');glow.addColorStop(1,'#91eaff92');
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(w/2,h/2,r,0,Math.PI*2);ctx.fill();
    const ratio=w/board.clientWidth;
    const position=(lat,lon)=>{
      const phi=lat*rad,lambda=lon*rad-yaw;
      const y=Math.sin(phi),z=Math.cos(phi)*Math.cos(lambda);
      if(z*Math.cos(pitch)+y*Math.sin(pitch)<=0)return;
      return [w/2+r*Math.cos(phi)*Math.sin(lambda),h/2-r*(y*Math.cos(pitch)-z*Math.sin(pitch))];
    };
    markers=[];
    const dot=(id,pos,highlight)=>{
      if(!pos)return;
      const [x,y]=pos;
      ctx.fillStyle=highlight?'#ffd35b':'#ffae35';ctx.strokeStyle='#fff';ctx.lineWidth=ratio*1.6;
      ctx.beginPath();ctx.arc(x,y,(highlight?7:4.7)*ratio,0,2*Math.PI);ctx.fill();ctx.stroke();
      markers.push({id,x,y});
    };
    for(const [id,[lat,lon]] of points)if(id!==selected)dot(id,position(lat,lon),false);
    const p=byID.get(selected);
    const pos=position(...(landmarks[selected]||[p.lat,p.lon]));
    if(pos){
      dot(selected,pos,true);
      const text=tag(selected)||p.name;
      ctx.font='bold '+14*ratio+'px "DM Sans",sans-serif';
      ctx.textAlign='center';ctx.lineWidth=4*ratio;ctx.lineJoin='round';
      ctx.strokeStyle='#082a53';ctx.fillStyle='white';
      const x=clamp(pos[0],w*.22,w*.78),y=pos[1]+24*ratio;
      if(Math.abs(x-pos[0])<50*ratio){
        ctx.strokeText(text,x,y,w*.43);ctx.fillText(text,x,y,w*.43);
      }
    }
  }
  function animate(now){
    scheduled=false;
    if(!spinning||!inView||panel.hidden||document.hidden)return;
    if(now-previous>=38){yaw+=Math.min(now-previous,80)*.00014;previous=now;paint();}
    loop();
  }
  function loop(){if(!scheduled){scheduled=true;requestAnimationFrame(animate);}}
  function turn(on){
    spin.setAttribute('aria-pressed',String(on));
    spinning=on;if(on)loop();
  }
  function center(id){
    const p=byID.get(id),[lat,lon]=landmarks[id]||[p.lat,p.lon];
    yaw=lon*rad;pitch=lat*rad;
  }
  async function toggle(show) {
    panel.hidden=!show;flat.hidden=show;
    $('[data-flat]').setAttribute('aria-pressed',String(!show));
    $('[data-orb]').setAttribute('aria-pressed',String(show));
    if(!show){turn(false);return;}
    if(!shape)try{
      const data=await geo.geometry();
      shape=Object.entries(data).map(([id,[path]])=>[id,new Path2D(path)]);
      surface.width=width;surface.height=height;
    }catch{toggle(false);return;}
    center(selected);makeTexture();
  }
  $('[data-flat]').onclick=()=>toggle(false);
  $('[data-orb]').onclick=()=>toggle(true);
  spin.onclick=()=>turn(!spinning);
  sun.onclick=()=>{lighting=!lighting;sun.setAttribute('aria-pressed',String(lighting));makeTexture();};
  function scale(factor){
    if(factor)zoom=clamp(zoom*factor,1,6);
    else {zoom=1;center(selected);turn(false);}
    paint();
  }
  [...$('.orb-zoom').children].forEach((b,i)=>b.onclick=()=>scale([1.5,1/1.5,0][i]));
  function choose(id){
    $('.lookup input').value='';
    geo.selectPlace(id);
  }
  for(const [id] of points){
    const button=document.createElement('button');
    button.textContent=tag(id);button.dataset.landmarkId=id;
    button.onclick=()=>choose(id);
    $('.orb-links').append(button);
  }
  document.addEventListener('atlaschoice',e=>{
    selected=e.detail;
    if(!panel.hidden){turn(false);center(selected);makeTexture();}
    for(const b of $('.orb-links').children)b.setAttribute('aria-pressed',String(selected===b.dataset.landmarkId));
    if(!panel.hidden&&landmarks[selected])$('.map-info a').href+='#landmark';
  });
  const updateLink=()=>{const link=$('.map-info a');link.hash=!panel.hidden&&landmarks[selected]?'landmark':'';};
  $('[data-flat]').addEventListener('click',updateLink);
  $('[data-orb]').addEventListener('click',updateLink);
  for(const b of document.querySelectorAll('[data-layer]'))b.addEventListener('click',makeTexture);
  board.onpointerdown=e=>{
    if(drag||!cache)return;
    turn(false);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    board.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moving&&Math.hypot(dx,dy)<4)return;
    moving=true;
    const k=cache.w/board.clientWidth/cache.r;
    yaw=drag.yaw-dx*k;pitch=clamp(drag.pitch+dy*k,-Math.PI/2,Math.PI/2);
    paint();
  };
  board.onpointercancel=()=>{moving=false;drag=null;paint();};
  board.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return;
    drag=null;
    if(moving){moving=false;paint();return;}
    const rect=board.getBoundingClientRect(),ratio=cache.w/rect.width;
    const px=(e.clientX-rect.x)*ratio,py=(e.clientY-rect.y)*ratio;
    const near=markers.map(m=>({...m,d:Math.hypot(m.x-px,m.y-py)})).sort((a,b)=>a.d-b.d)[0];
    if(near?.d<12*ratio)return choose(near.id);
    const x=(px-cache.w/2)/cache.r,y=(cache.h/2-py)/cache.r;
    if(x*x+y*y>1)return;
    const [u,v]=coords(...invert(x,y));
    const hit=shape.find(([,path])=>map.isPointInPath(path,u*36000/width,v*36000/width,'evenodd'));
    if(hit)choose(hit[0]);
  };
  board.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','Home'].includes(e.key))return;
    turn(false);e.preventDefault();
    if(!e.key.startsWith('Arrow'))return scale(e.key==='Home'?0:e.key==='-'?1/1.5:1.5);
    yaw+=({ArrowRight:1,ArrowLeft:-1}[e.key]||0)*.24/zoom;
    pitch=clamp(pitch+({ArrowUp:1,ArrowDown:-1}[e.key]||0)*.2/zoom,-Math.PI/2,Math.PI/2);
    paint();
  };
  let dirty=false;
  document.addEventListener('progresschange',()=>{
    if(panel.hidden||dirty)return;
    dirty=true;
    requestAnimationFrame(()=>{dirty=false;makeTexture();});
  });
  setInterval(()=>{if(!panel.hidden&&lighting&&inView&&!document.hidden)makeTexture();},60000);
  document.addEventListener('visibilitychange',loop);
  new ResizeObserver(paint).observe(board);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(inView)loop();}).observe(board);
  const follow=()=>{if(location.hash==='#globe'){toggle(true);$('#map').scrollIntoView();}};
  window.addEventListener('hashchange',follow);follow();
})();
