// Coordinates follow the app atlas: degrees east and south. Continue the
// Mercator tangent beyond 68° so both polar caps stay on the map.
const rad = Math.PI/180;
const mercator = y => Math.asinh(Math.tan(y*rad))/rad;
const edge = mercator(68), slope = 1/Math.cos(68*rad);
export function project(y) {
  return Math.abs(y)<=68 ? mercator(y) : Math.sign(y)*(edge+(Math.abs(y)-68)*slope);
}
const pole = project(90);
const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
const wrap = (x,near) => x+360*Math.round((near-x)/360);
const smooth = x => x*x*(3-2*x);
const mix = (a,b,t) => a+(b-a)*t;

// Same 80 great-circle segments, radius and flight clock as CityMap and
// CapitalFlight. Keep longitude continuous when passing the date line.
export function route(a,b) {
  const h = Math.sin((b.y-a.y)*rad/2)**2 + Math.cos(a.y*rad)*Math.cos(b.y*rad)*Math.sin((b.x-a.x)*rad/2)**2;
  const arc = 2*Math.asin(Math.sqrt(clamp(h,0,1)));
  const km = 6371*arc;
  const points = [{x:a.x,y:project(a.y)}];
  if (arc>1e-6 && arc<Math.PI-1e-6) {
    for(let i=1;i<80;i++) {
      const u = Math.sin((1-i/80)*arc), v = Math.sin(i*arc/80);
      const x = u*Math.cos(a.y*rad)*Math.cos(a.x*rad)+v*Math.cos(b.y*rad)*Math.cos(b.x*rad);
      const y = u*Math.cos(a.y*rad)*Math.sin(a.x*rad)+v*Math.cos(b.y*rad)*Math.sin(b.x*rad);
      const z = u*Math.sin(a.y*rad)+v*Math.sin(b.y*rad);
      points.push({x:wrap(Math.atan2(y,x)/rad,points.at(-1).x),y:project(Math.atan2(z,Math.hypot(x,y))/rad)});
    }
  }
  points.push({x:wrap(b.x,points.at(-1).x),y:project(b.y)});
  const duration = Math.min(3.6,2.55+km/10000);
  return {a,b,points,km,duration};
}

export function countryShape(path) {
  return path.replace(/([\d.]+),([\d.]+)/g,(_,x,y)=>
    (Number(x)/100-180).toFixed(4)+','+project(Number(y)/100-90).toFixed(4));
}

// Keep Safari's user activation for the context. A late download joins the
// current flight at the correct point and can never play over a new flight.
function cabin(toggle,unavailable) {
  let context, buffers, generation=0;
  const sources = new Set();
  function stop() {
    generation++;
    for (const source of sources) source.stop();
    sources.clear();
  }
  async function start(seconds,elapsed=0) {
    stop();
    if (!toggle.checked) return;
    const owner = generation;
    const clock = performance.now()/1000-elapsed;
    try {
      context ??= new AudioContext();
      await context.resume();
      buffers ??= Promise.all(['FlightChime','Propeller','Touchdown'].map(async name=>{
        const file = await fetch(new URL('./discovery/'+name+'.wav',import.meta.url));
        if (!file.ok) throw Error(file.status);
        return context.decodeAudioData(await file.arrayBuffer());
      }));
      const [chime,motor,landing] = await buffers;
      if (owner!==generation || document.hidden) return;
      const zero = context.currentTime-(performance.now()/1000-clock);
      function play(buffer,when,volume,rate=1,fade=false) {
        const begin = zero+when;
        const offset = Math.max(0,context.currentTime-begin)*rate;
        if (offset>=buffer.duration || (fade && context.currentTime>=zero+seconds)) return;
        const gain = context.createGain();
        gain.gain.value=volume;
        if (fade) {
          gain.gain.setValueAtTime(volume,zero+.82*seconds);
          gain.gain.linearRampToValueAtTime(0,zero+seconds-.02);
        }
        const source = context.createBufferSource();
        source.buffer=buffer;
        source.playbackRate.value=rate;
        source.connect(gain).connect(context.destination);
        sources.add(source);
        source.onended=()=>{sources.delete(source);gain.disconnect()};
        source.start(Math.max(context.currentTime,begin),offset);
      }
      if (seconds) {
        play(chime,0,.34);
        play(motor,.17*seconds,.18,clamp(motor.duration/(seconds*.8),.7,2),true);
      }
      play(landing,seconds,.32);
    } catch {
      buffers=null;
      if (owner===generation) { stop(); toggle.checked=false; unavailable(); }
    }
  }
  return {start,stop};
}

function samplePath(points,t) {
  const pos=clamp(t,0,1)*(points.length-1);
  const i=Math.min(Math.floor(pos),points.length-2);
  const a=points[i], b=points[i+1];
  return {x:mix(a.x,b.x,pos-i),y:mix(a.y,b.y,pos-i),angle:Math.atan2(b.y-a.y,b.x-a.x)};
}

// Only accept known, distinct endpoints. Shared links select a route but never start audio.
export function readRoute(value,places) {
  if(typeof value!=='string')return;
  const [a,b,...rest]=value.split('-');
  if(!rest.length && a!==b && places.has(a) && places.has(b))return [places.get(a),places.get(b)];
}
export function recentlyFlown(values,places) {
  if(!Array.isArray(values))return [];
  return [...new Set(values.filter(key=>readRoute(key,places)))].slice(0,3);
}

function createMap(section) {
  const get=selector=>section.querySelector(selector);
  const root=document.documentElement;
  const {destinations,labels}=JSON.parse(get('.map-data').content.textContent);
  const places=new Map(destinations.map(place=>[place.id,place]));
  const stage=get('.atlas-stage');
  const base=get('.earth'), overlay=get('.track');
  const terrain=base.getContext('2d'), ink=overlay.getContext('2d');
  const frame=get('.atlas-card'), error=get('.map-error');
  const from=get('[name=origin]'), to=get('[name=landing]'), swap=get('.reverse-flight');
  const action=get('.map-go'), distance=get('.map-distance'), toggle=get('.map-sound input');
  const banner=get('.flight-banner'), meter=banner.querySelector('progress');
  const status=get('.map-status'), pilot=get('.map-pilot');
  const openCard=get('.map-open'), lesson=get('.map-lesson'), fleet=get('.map-fleet');
  const recent=get('.map-history'), list=get('.route-list'), send=get('.map-share');
  const notice=get('.map-feedback span'), fallback=get('.map-feedback input');
  const historyKey='geologic.routes';
  let historyList=[],timer;
  try { historyList=recentlyFlown(JSON.parse(sessionStorage.getItem(historyKey)),places); } catch { /* Optional, tab-only history. */ }
  const pins=[...section.querySelectorAll('.map-pin')];
  const [plus,minus,world]=section.querySelectorAll('.map-zoom button');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dark=()=>root.dataset.theme==='dark';
  const sound=cabin(toggle,()=>{ status.textContent=labels.mapMuted; });
  const imageURL=path=>section.dataset.assets+path;
  const format=new Intl.NumberFormat(root.lang,{maximumFractionDigits:0});
  let width,height,dpr,view,worldArt,loaded=false;
  let flight,started,originView,animation,phase='ready',miles=false,drag;
  let routeFraction=0, screenLabels=[];
  const airborne=()=>phase==='running';
  const arrived=()=>phase==='landed';
  const placeFor=id=>places.get(id);
  const arrow=root.dir==='rtl'?' ← ':' → ';
  const distanceText=()=>format.format(flight.km*(miles?.621371:1))+(root.lang==='he'?(miles?' מייל':' ק״מ'):root.lang==='ar'?(miles?' ميل':' كم'):(miles?' mi':' km'));

  // Use the same Pip, paint and livery as the boarding pass. SVG IDs must
  // be local to this copy because the original lives in a closed dialog.
  const aircraft=document.querySelector('#boarding .aircraft');
  function copyPlane() {
    pilot.replaceChildren(copyAircraft(aircraft,'map-'));
    fleet.querySelector('span').textContent=aircraft.dataset.model || 'Scout';
    fleet.title=document.querySelector('.paint summary').textContent;
    fleet.setAttribute('aria-label',document.querySelector('.paint summary').textContent+' · '+fleet.querySelector('span').textContent);
  }
  copyPlane();
  new MutationObserver(copyPlane).observe(aircraft,{attributes:true,subtree:true,childList:true});

  for(const place of destinations){
    const text=place.name===place.pin ? place.name : place.name+' · '+place.pin;
    from.add(new Option(text,place.id));
    to.add(new Option(text,place.id));
  }
  to.add(new Option(labels.mapChoose,''),0);
  to.options[0].disabled=true;

  function size() {
    width=stage.clientWidth; height=stage.clientHeight;
    dpr=Math.min(devicePixelRatio||1,2);
    for(const ctx of [terrain,ink]){
      ctx.canvas.width=Math.round(width*dpr);
      ctx.canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    if (loaded) {
      for(const pin of pins)pin.labelWidth=0;
      view=arrived()?destinationView():fit();
      if(airborne())originView=view;
      draw();
    }
  }
  function limit(camera){
    const z=clamp(camera.z,height/(2*pole),96);
    const bound=Math.max(0,pole-height/(2*z));
    // A world overview can be much wider than the route. Expand the
    // longitude scale instead of repeating continents on a wide iPad.
    return {x:camera.x,y:clamp(camera.y,-bound,bound),z,sx:Math.max(z,width/360)};
  }
  function fit(){
    const xs=flight.points.map(p=>p.x),ys=flight.points.map(p=>p.y);
    const x=Math.min(...xs),y=Math.min(...ys);
    const dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
    const z=Math.min(56,(width-Math.min(220,width*.33))/Math.max(dx,.01),(height-146)/Math.max(dy,.01));
    return limit({x:x+dx/2,y:y+dy/2+12/z,z});
  }
  function destinationView(){
    const point=flight.points.at(-1);
    const span=clamp(flight.b.span*1.6,18,80);
    const z=Math.max(fit().z,clamp(Math.min(width,height*1.5)/span,5,30));
    return limit({x:point.x,y:point.y+22/z,z});
  }
  function panorama(){
    return limit({x:0,y:0,z:height/(2*pole)});
  }
  function pixel(p) {
    return {x:(p.x-view.x)*view.sx+width/2,y:(p.y-view.y)*view.z+height/2};
  }
  function pointAt(x,y){
    return {x:view.x+(x-width/2)/view.sx,y:view.y+(y-height/2)/view.z};
  }
  function pathTransform(ctx,copy) {
    ctx.translate(width/2+(copy-view.x)*view.sx,height/2-view.y*view.z);
    ctx.scale(view.sx,view.z);
  }
  function drawLand(){
    const night=dark();
    const left=pointAt(0,0).x,right=pointAt(width,0).x;
    const x0=360*Math.floor((left+180)/360);
    terrain.fillStyle=night?'#102e4a':'#6bc2ee';
    terrain.fillRect(0,0,width,height);
    for(let copy=x0;copy-180<right;copy+=360){
      const top=pixel({x:copy-180,y:-pole});
      terrain.drawImage(worldArt,top.x,top.y,360*view.sx+.25,2*pole*view.z);
      terrain.save();
      pathTransform(terrain,copy);
      terrain.lineJoin='round';
      terrain.lineWidth=.85/view.z;
      terrain.strokeStyle=night?'#9cdaed60':'#ffffffc0';
      for(const place of selectable) {
        if(place.maxX+copy<left||place.minX+copy>right||place.maxY<view.y-height/(2*view.z)||place.minY>view.y+height/(2*view.z))continue;
        terrain.stroke(place.path);
      }
      for(const place of [flight.a,flight.b]) {
        terrain.fillStyle=night?'#1778ecc9':'#1478e9da';
        terrain.fill(place.path,'evenodd');
        terrain.strokeStyle='#fff';
        terrain.lineWidth=1.6/view.z;
        terrain.stroke(place.path);
      }
      terrain.restore();
    }
    plus.disabled=view.z>=96;
    minus.disabled=view.z<=panorama().z+.001;
    stage.classList.toggle('magnified',view.z>fit().z*1.05);
    drawLabels(night);
  }
  function drawLabels(night) {
    const compact=width<550;
    const blocked=[[0,0,66,156],[width-110,0,width,66]];
    for(const p of [flight.points[0],flight.points.at(-1)]){
      const {x,y}=pixel(p);
      blocked.push([x-70,y-35,x+70,y+35]);
    }
    for (let i=0;i<flight.points.length;i+=5) {
      const {x,y}=pixel(flight.points[i]);
      blocked.push([x-22,y-20,x+22,y+20]);
    }
    screenLabels=[];
    terrain.font='600 '+(compact?10:12)+'px -apple-system,system-ui,sans-serif';
    terrain.lineWidth=2.8;
    terrain.strokeStyle=night?'#123041c9':'#f1fff0b0';
    terrain.fillStyle=night?'#b9dbe5':'#3e665e';
    terrain.textAlign='center';
    terrain.textBaseline='middle';
    for (const place of priority) {
      if(place===flight.a || place===flight.b || place.span*view.z<28)continue;
      const {x,y}=pixel({x:wrap(place.cx,view.x),y:place.cy});
      if (x<0||y<16||x>width||y>height-16)continue;
      const w=terrain.measureText(place.name).width/2+8;
      if(x<w||x+w>width||w*1.4>place.span*view.z)continue;
      if(blocked.some(([l,t,r,b])=>x+w>=l&&x-w<=r&&y+12>=t&&y-12<=b))continue;
      terrain.strokeText(place.name,x,y);
      terrain.fillText(place.name,x,y);
      screenLabels.push({x,y,w,place});
      blocked.push([x-w,y-14,x+w,y+14]);
    }
  }
  function drawRoute(){
    const points=flight.points;
    const moving=airborne();
    ink.clearRect(0,0,width,height);
    const step=routeFraction*(points.length-1);
    const location=samplePath(points,routeFraction);
    const xy=pixel(location);
    const path=(first,last,extra)=>{
      ink.beginPath();
      ink.moveTo(xy.x,xy.y);
      for(let i=first;i!==last;i+=extra){
        const {x,y}=pixel(points[i]);ink.lineTo(x,y);
      }
    };
    ink.lineJoin=ink.lineCap='round';
    function line(colour,size){ink.lineWidth=size;ink.strokeStyle=colour;ink.stroke()}
    // At the world scale the arc can leave one edge and re-enter at
    // the other. Draw the adjacent copies, clipped by the canvas.
    const wrapWidth=360*view.sx;
    const copies=Math.round((view.x-location.x)/360);
    for(let i=copies-1;i<=copies+1;i++){
      ink.save();
      ink.translate(i*wrapWidth,0);
      path(Math.floor(step)+1,points.length,1);
      ink.setLineDash([.2,7]);
      line('#fff',5);line('#073b86',3.3);
      ink.setLineDash([]);
      if(routeFraction>0){
        path(Math.floor(step),-1,-1);
        line('#ffffffdc',5.5);line('#075de0',3.2);
      }
      ink.restore();
    }
    // A parked pilot previews the route. In flight, turn with the bearing
    // but keep Pip upright when heading west.
    const pose=phase==='ready'?samplePath(points,.27):location;
    const pos=pixel({x:wrap(pose.x,view.x),y:pose.y}),west=Math.cos(pose.angle)<0;
    const pitch=clamp(Math.atan2(Math.sin(pose.angle),Math.abs(Math.cos(pose.angle))),-.55,.55);
    // Even a hop between neighbouring city-states has visible lift.
    const short=Math.max(0,1-flight.km/175);
    if(short>0)pos.y-=short*(moving?Math.sin(routeFraction*Math.PI)*62:56);
    pilot.hidden=arrived();
    pilot.style.transform='translate3d('+pos.x+'px,'+(pos.y-(moving?5:12))+'px,0) translate(-50%,-50%) scaleX('+(west?-1:1)+') rotate('+pitch+'rad)';
    const ends=[points[0],points.at(-1)].map(p=>pixel({x:wrap(p.x,view.x),y:p.y}));
    for(const [i,pin] of pins.entries()){
      const {x,y}=ends[i];
      pin.hidden=x<-12||x>width+12||y<-12||y>height+12 || (i===0 && (arrived() || (Math.abs(ends[1].x-x)<30&&Math.abs(ends[1].y-y)<25)));
      if(!pin.hidden && !pin.labelWidth)pin.labelWidth=pin.querySelector('span').offsetWidth;
      // Keep the entire name on small displays even at the edge of the map.
      const half=(pin.labelWidth||0)/2+5;
      const leftEdge=y<145 && x<width/2 ? 56+half : half;
      const shift=clamp(x,leftEdge,width-half)-x;
      pin.style.setProperty('--shift',shift+'px');
      pin.style.transform='translate3d('+x+'px,'+y+'px,0)';
      const other=ends[1-i];
      const topClear=y>56 && !(x>width-145 && y<103) && !(x<72+half && y<192);
      const above=y>height-50 || (topClear && other.y>y+18 && !arrived());
      pin.classList.toggle('above',above);
    }
  }
  function draw(){
    if(!loaded)return;
    drawLand();
    drawRoute();
  }

  function showDistance(){
    distance.textContent=distanceText();
    distance.setAttribute('aria-label',distance.textContent+' · '+labels.mapUnits);
  }
  distance.onclick=()=>{miles=!miles;showDistance()};
  function routeKey(){return flight.a.id+'-'+flight.b.id}
  function showRecent(show){
    recent.setAttribute('aria-expanded',String(show));
    list.hidden=!show;
  }
  recent.onclick=()=>showRecent(list.hidden);
  function renderRecent(){
    showRecent(false);
    recent.hidden=!historyList.length;
    list.querySelector('div').replaceChildren(...historyList.map(key=>{
      const [a,b]=readRoute(key,places);
      const button=document.createElement('button');
      button.type='button';
      button.textContent=a.name+arrow+b.name;
      button.setAttribute('aria-label',labels.replayFlight+' · '+button.textContent);
      button.onclick=()=>{
        if(airborne())return;
        prepare(a,b);
        action.focus({preventScroll:true});
        fly();
      };
      return button;
    }));
  }
  function saveRoutes(keys){
    historyList=recentlyFlown(keys,places);
    try {sessionStorage.setItem(historyKey,JSON.stringify(historyList))} catch { /* Keep in memory. */ }
    renderRecent();
  }
  get('.clear-routes').onclick=()=>{saveRoutes([]);fleet.focus()};
  renderRecent();

  function routeLink(){
    const url=new URL(section.dataset.discoveryUrl);
    url.searchParams.set('route',routeKey());
    url.hash='discovery';
    return {title:'GeoLogic · '+flight.a.name+arrow+flight.b.name,url:url.href};
  }
  const canShare=payload=>typeof navigator.share==='function' && (!navigator.canShare || navigator.canShare(payload));
  send.onclick=async()=>{
    const payload=routeLink();
    fallback.hidden=true;
    notice.textContent='';
    try{
      if(canShare(payload))return await navigator.share(payload);
      await navigator.clipboard.writeText(payload.url);
      if(payload.url!==routeLink().url)return;
      notice.textContent=labels.copied;
      clearTimeout(timer);
      timer=setTimeout(()=>{notice.textContent=''},2600);
    }catch(error){
      if(error.name==='AbortError'||payload.url!==routeLink().url)return;
      fallback.value=payload.url;
      fallback.hidden=false;
      fallback.focus();
      fallback.select();
    }
  };
  function controls(){
    const running=airborne();
    from.value=arrived()?flight.b.id:flight.a.id;
    to.value=arrived()?'':flight.b.id;
    for(const choice of to.options)choice.disabled=!choice.value||choice.value===from.value;
    for(const input of [from,to]){
      input.disabled=running;
      input.previousElementSibling.textContent=places.get(input.value)?.name || labels.mapChoose;
    }
    swap.disabled=recent.disabled=fleet.disabled=running;
    showRecent(false);
    const shareLabel=canShare(routeLink())?labels.shareRoute:labels.copyLink;
    send.title=shareLabel;
    send.setAttribute('aria-label',shareLabel+' · '+flight.a.name+arrow+flight.b.name);
    send.querySelector('span').textContent=shareLabel;
    openCard.hidden=!arrived();
    openCard.dataset.destination=flight.b.id;
    openCard.setAttribute('aria-label',labels.openPostcard+' · '+flight.b.name);
    lesson.hidden=!arrived();
    lesson.onclick=()=>location.assign(document.body.dataset.base+'places/'+flight.b.id.toLowerCase()+'/');
    action.querySelector('span').textContent=running?labels.mapSkip:arrived()?labels.replayFlight:labels.mapFly;
    frame.classList.toggle('flying',running);
    frame.classList.toggle('landed',arrived());
    showDistance();
    banner.hidden=phase==='ready';
    meter.hidden=!running;
    const label=banner.querySelector('strong');
    const card=banner.querySelector('img');
    card.hidden=!arrived();
    if(arrived())card.src=imageURL('cards/'+flight.b.id+'.webp');
    const routeName=flight.a.name+arrow+flight.b.name;
    const place=flight.b.name+(flight.b.pin!==flight.b.name?' · '+flight.b.pin:'');
    label.textContent=arrived()?place:routeName;
    const heading=arrived()?labels.mapArrived:running?labels.mapDepart:labels.mapReady;
    banner.querySelector('small').textContent=heading;
    status.textContent=heading+' · '+label.textContent+' · '+distanceText();
    base.setAttribute('aria-label',routeName+' · '+distanceText());
  }
  function prepare(a,b,previous){
    if(a===b||!a||!b)return;
    sound.stop();
    fallback.hidden=true;
    notice.textContent='';
    phase='ready';
    flight=route(a,b);
    routeFraction=0;
    for(const [i,p] of [a,b].entries()) {
      const pin=pins[i],img=pin.querySelector('img');
      img.hidden=p.id.length!==2;
      if(!img.hidden)img.src=imageURL('flags/'+p.id+'.svg');
      pin.querySelector('b').textContent=p.pin;
      pin.labelWidth=0;
    }
    controls();
    if (loaded){ view=previous || fit();draw(); }
  }
  function land(skip=false){
    cancelAnimationFrame(animation);
    if(skip)sound.stop();
    phase='landed';
    saveRoutes([routeKey(),...historyList]);
    routeFraction=1;
    view=destinationView();
    controls();
    draw();
  }
  function tween(a,b,t) {
    const z=Math.exp(mix(Math.log(a.z),Math.log(b.z),t));
    const weight=b.z<a.z?t*b.z/z:1-(1-t)*a.z/z;
    return limit({x:mix(a.x,b.x,weight),y:mix(a.y,b.y,weight),z});
  }
  function animate(now){
    const t=clamp((now-started)/(flight.duration*1000),0,1);
    if(t>=1)return land();
    const text=t<.18?labels.mapDepart:t>.82?labels.mapLand:labels.mapAir;
    const phaseName=banner.querySelector('small');
    if(phaseName.textContent!==text)phaseName.textContent=text;
    meter.value=t;
    routeFraction=smooth(clamp((t-.18)/.64,0,1));
    const mid=fit();
    const pin=samplePath(flight.points,routeFraction);
    // Keep the plane in view on portrait screens and long polar routes.
    const dx=(width-116)/(2*mid.sx), dy=(height-175)/(2*mid.z);
    mid.x=clamp(mid.x,pin.x-dx,pin.x+dx);
    mid.y=clamp(mid.y,pin.y-dy,pin.y+dy);
    const camera=t<.18?tween(originView,mid,smooth(t/.18)):
      t>.82?tween(mid,destinationView(),smooth((t-.82)/.18)):mid;
    const moved=view.x!==camera.x || view.y!==camera.y || view.z!==camera.z;
    view=camera;
    if(moved)drawLand();
    drawRoute();
    animation=requestAnimationFrame(animate);
  }
  function fly(){
    if(!loaded)return;
    if(airborne())return land(true);
    sound.start(reduced.matches?0:flight.duration);
    if(reduced.matches)return land();
    phase='running';
    routeFraction=0;
    started=performance.now();
    originView={...view,x:wrap(view.x,flight.points[0].x)};
    controls();
    animate(started);
  }
  action.onclick=fly;
  from.onchange=()=>{
    const a=placeFor(from.value);
    const b=placeFor(to.value);
    const alternative=flight.a!==a ? flight.a : flight.b;
    prepare(a,b && b!==a ? b : alternative);
  };
  to.onchange=()=>prepare(placeFor(from.value),placeFor(to.value));
  swap.onclick=()=>prepare(flight.b,flight.a);
  toggle.onchange=()=>{
    if(!toggle.checked)sound.stop();
    else if(airborne())sound.start(flight.duration,(performance.now()-started)/1000);
  };
  function pause(){
    sound.stop();
    if(airborne())land(true);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',pause);
  reduced.addEventListener('change',()=>{if(reduced.matches)pause()});
  new MutationObserver(()=>{if(document.querySelector('dialog[open]'))pause()})
    .observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});

  function navigate(camera){
    if(airborne())land(true);
    view=limit(camera);
    draw();
  }
  plus.onclick=()=>navigate({...view,z:view.z*1.65});
  minus.onclick=()=>navigate({...view,z:Math.max(panorama().z,view.z/1.65)});
  world.onclick=()=>navigate(panorama());
  function hit(x,y){
    for(const label of screenLabels)if(Math.abs(label.x-x)<=label.w && Math.abs(label.y-y)<11)return label.place;
    const p=pointAt(x,y);
    const lon=wrap(p.x,0);
    // Hit testing uses the same projected shapes and a unit transform,
    // independent of the screen's backing pixel ratio.
    terrain.save();
    terrain.resetTransform();
    const found=selectable.find(place=>lon>=place.minX && lon<=place.maxX && p.y>=place.minY && p.y<=place.maxY &&
      terrain.isPointInPath(place.path,lon,p.y,'evenodd'));
    terrain.restore();
    if(found)return found;
    let nearest,range=13;
    for(const place of selectable) {
      if(place.span*view.z>40)break;
      const d=Math.hypot((wrap(place.x,p.x)-p.x)*view.sx,(project(place.y)-p.y)*view.z);
      if(d<range){range=d;nearest=place}
    }
    return nearest;
  }
  function tap(x,y){
    const current=placeFor(from.value);
    const on=el=>{
      const rect=el.getBoundingClientRect(),box=base.getBoundingClientRect();
      return x>=rect.left-box.left && x<=rect.right-box.left && y>=rect.top-box.top && y<=rect.bottom-box.top;
    };
    if(!arrived() && (on(pilot)||on(pins[1].querySelector('span'))))return fly();
    const endpoint=pixel({x:wrap(flight.b.x,view.x),y:project(flight.b.y)});
    if(!arrived()&&Math.hypot(x-endpoint.x,y-endpoint.y)<14)return fly();
    const destination=hit(x,y);
    if(!destination || current===destination)return;
    prepare(current,destination,view);
    fly();
  }
  base.onpointerdown=e=>{
    if(!loaded || airborne() || e.button!==0 || !e.isPrimary)return;
    base.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,view,active:false};
  };
  base.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)<6&&!drag.active)return;
    drag.active=true;
    navigate({x:drag.view.x-dx/view.sx,y:drag.view.y-dy/view.z,z:view.z});
  };
  base.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const moved=drag.active;
    drag=null;
    const rect=base.getBoundingClientRect();
    if(!moved)tap(e.clientX-rect.left,e.clientY-rect.top);
  };
  base.onlostpointercapture=base.onpointercancel=()=>{drag=null};

  let selectable,priority;
  function geometry(data) {
    for(const [key,[path,x,y,span]] of Object.entries(data)){
      const place=placeFor(key);
      const shape=countryShape(path);
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const [,sx,sy] of shape.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)){
        minX=Math.min(minX,+sx);maxX=Math.max(maxX,+sx);
        minY=Math.min(minY,+sy);maxY=Math.max(maxY,+sy);
      }
      Object.assign(place,{path:new Path2D(shape),cx:x/100-180,cy:project(y/100-90),span:span/100,minX,maxX,minY,maxY});
    }
    selectable=destinations.slice().sort((a,b)=>a.span-b.span);
    priority=selectable.slice().sort((a,b)=>a.rank-b.rank || b.span-a.span);
  }
  async function loadArt(){
    const img=new Image();
    img.src=dark()?section.dataset.night:section.dataset.day;
    await img.decode();
    return img;
  }
  async function load(){
    frame.setAttribute('aria-busy','true');
    frame.inert=true;
    error.hidden=true;
    try{
      const data=await Promise.all([loadArt(),fetch(section.dataset.world).then(response=>response.json())]);
      worldArt=data[0];
      geometry(data[1]);
      size();
      loaded=true;
      const shared=readRoute(new URL(location.href).searchParams.get('route'),places);
      prepare(...(shared || [placeFor('IT'),placeFor('JP')]));
      frame.inert=false;
      frame.setAttribute('aria-busy','false');
      new ResizeObserver(size).observe(stage);
      new MutationObserver(async()=>{
        const night=dark();
        try {
          const image=await loadArt();
          if(dark()===night){worldArt=image;draw()}
        }catch { /* The current map is still usable offline. */ }
      }).observe(root,{attributes:true,attributeFilter:['data-theme']});
    }catch{
      frame.setAttribute('aria-busy','false');
      error.hidden=false;
    }
  }
  section.hidden=false;
  if(location.hash==='#discovery')section.scrollIntoView({behavior:'instant'});
  get('.map-error button').onclick=load;
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      observer.disconnect();
      load();
    }
  },{rootMargin:'320px'});
  observer.observe(section);
}

if(typeof document!=='undefined')createMap(document.getElementById('discovery'));
