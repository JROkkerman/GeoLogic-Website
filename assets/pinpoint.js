(() => {
  const {labels:ui,byID}=geo;
  const game=document.querySelector('.pin-game');
  const get=selector=>game.querySelector(selector);
  const title=get('h2'),board=get('svg[role=application]'),stage=get('.pin-stage');
  const status=get('[role=status]'),next=get('[data-pin-confirm]'),share=get('[data-pin-share]');
  const controls=get('.game-zoom'),summary=get('[data-pin-results]'),counter=get('[data-pin-count]');
  const lang=document.documentElement.lang;
  const number=n=>n.toLocaleString(lang);
  const possible=geo.catalog.filter(p=>p.quiz&&p.role==='capital');
  const node=(type,props)=>{
    const el=document.createElementNS(board.namespaceURI,type);
    for(const [key,value] of Object.entries(props))el.setAttribute(key,value);
    return el;
  };
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const xy=p=>[(180+p.lon)*100,(90-p.lat)*100];
  let targets,index,answers,guess,locked,zoom,cx,cy,origin,opponent,land,marks,token=0;
  let points=0;
  const rematch=get('[data-pin-replay]');
  rematch.onclick=()=>start(targets,opponent);
  const coords=p=>Math.abs(p.lat).toFixed(2)+'° '+(p.lat<0?'S':'N')+' · '+Math.abs(p.lon).toFixed(2)+'° '+(p.lon<0?'W':'E');
  function paint() {
    const w=36000/zoom,h=w/2;
    cx=clamp(cx,w/2,36000-w/2);cy=clamp(cy,h/2,18000-h/2);
    board.setAttribute('viewBox',[cx-w/2,cy-h/2,w,h].join(' '));
    for(const mark of marks.querySelectorAll('circle'))mark.setAttribute('r',mark.dataset.radius/zoom);
    controls.children[0].disabled=zoom===64;
    controls.children[1].disabled=zoom===1;
  }
  function scale(factor) {
    zoom=factor===0?1:clamp(zoom*factor,1,64);
    if(factor>1&&guess)[cx,cy]=xy(guess);
    paint();
  }
  [...controls.children].forEach((button,i)=>button.onclick=()=>scale([2,.5,0][i]));
  function marker(p,cls,radius) {
    const [x,y]=xy(p);
    marks.append(node('circle',{cx:x,cy:y,'data-radius':radius,class:cls}));
  }
  function drop(lon,lat,focus=false) {
    if(locked)return;
    guess={lon:clamp(lon,-180,180),lat:clamp(lat,-90,90)};
    if(focus)[cx,cy]=xy(guess);
    marks.replaceChildren();marker(guess,'guess',310);paint();
    status.textContent=ui.pinGuess+' · '+coords(guess);
    next.disabled=false;
  }
  board.onkeydown=e=>{
    if(locked)return;
    if(['+','=','-','Home'].includes(e.key)) {
      e.preventDefault();scale(e.key==='Home'?0:e.key==='-'?.5:2);return;
    }
    const step=(e.shiftKey?1:6)/zoom;
    const movement={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,step],ArrowDown:[0,-step],Enter:[0,0]}[e.key];
    if(!movement)return;
    e.preventDefault();
    drop((guess?.lon??cx/100-180)+movement[0],(guess?.lat??90-cy/100)+movement[1],true);
  };
  board.onpointerdown=e=>{
    if(e.button!==0||origin)return;
    origin={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy};
    board.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{
    if(e.pointerId!==origin?.id)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
    if(Math.hypot(dx,dy)>5)origin.drag=true;
    if(!origin.drag)return;
    const unit=36000/(zoom*board.getBoundingClientRect().width);
    cx=origin.cx-dx*unit;cy=origin.cy-dy*unit;paint();
  };
  board.onpointercancel=()=>{origin=null;};
  board.onpointerup=e=>{
    if(origin?.id!==e.pointerId)return;
    const click=!origin.drag;
    origin=null;
    if(!click||locked)return;
    const rect=board.getBoundingClientRect();
    drop(cx/100-180+360*(e.clientX-rect.x-rect.width/2)/rect.width/zoom,
      90-cy/100-180*(e.clientY-rect.y-rect.height/2)/rect.height/zoom);
  };
  function question() {
    const p=targets[index];
    locked=false;guess=origin=null;
    title.textContent=ui.pinTask.replace('{city}',p.capital);
    counter.textContent=(index+1)+' / 5 · '+number(points)+' '+ui.points;
    status.textContent=ui.pinHelp;
    marks.replaceChildren();cx=18000;cy=9000;zoom=1;paint();
    next.textContent=ui.pinLock;next.disabled=true;
    title.focus({preventScroll:true});game.scrollTop=0;
  }
  function reveal() {
    locked=true;
    const p=targets[index], distance=geo.km(p,guess),score=geo.pinPoints(distance);
    geo.cue(score>=500?'right':'wrong');
    answers.push({distance,score});points+=score;
    const [x,y]=xy(guess),[a,b]=xy(p);
    const wrap=Math.abs(a-x)>18000;
    const shift=a>x?-36000:36000;
    const line=(from,to)=>marks.prepend(node('line',{x1:from,y1:y,x2:to,y2:b,pathLength:1}));
    line(x,wrap?a+shift:a);
    if(wrap)line(x-shift,a);
    marker(p,'target',390);
    cx=(x+a)/2;cy=(y+b)/2;
    zoom=clamp(Math.min(26500/Math.abs(a-x),12500/Math.abs(b-y)),1,42);
    paint();
    title.textContent=p.capital+' · '+p.name;
    status.textContent=number(distance)+' km · +'+number(score)+' '+ui.points+' · '+coords(p);
    counter.textContent=(index+1)+' / 5 · '+number(points)+' '+ui.points;
    next.textContent=index===4?geo.quiz.results:geo.quiz.next;
  }
  function results() {
    stage.hidden=true;summary.hidden=false;share.hidden=false;
    geo.pinHistory(targets,answers);
    const history=geo.book();
    rematch.hidden=false;
    title.textContent=number(points)+' / '+number(5000);
    counter.textContent=ui.best+' · '+number(history.pinBest);
    status.textContent=opponent===null?ui.closest+' · '+number(Math.min(...answers.map(a=>a.distance)))+' km':
      ui.versus+' '+number(opponent)+' · '+(points>opponent?ui.won:points===opponent?ui.draw:ui.lost);
    summary.replaceChildren();
    answers.forEach(({distance,score},i)=>{
      const row=document.createElement('div'),image=new Image(),label=document.createElement('span'),value=document.createElement('b');
      image.src=geo.imageURL('postcard',targets[i].id);image.alt='';
      label.textContent=targets[i].capital+' · '+number(distance)+' km';
      value.textContent='+'+number(score);
      row.append(image,label,value);summary.append(row);
    });
    next.textContent=ui.newRound;
    title.focus({preventScroll:true});game.scrollTop=0;
  }
  next.onclick=()=>{
    if(!summary.hidden)return start();
    if(!locked)return reveal();
    if(++index<5)question();else results();
  };
  share.onclick=async()=>{
    const url=new URL('./',location.href);
    url.hash='pin='+[points,...targets.map(p=>p.id)].join('.');
    const text='GeoLogic · '+ui.pinTitle+' · '+title.textContent;
    if(navigator.share)try{await navigator.share({text,url:url.href});return;}catch(e){if(e.name==='AbortError')return;}
    const value=text+'\n'+url.href;
    try{await navigator.clipboard.writeText(value);share.textContent=ui.copied;}
    catch{const box=get('textarea');box.hidden=false;box.value=value;box.select();}
  };
  async function start(list=geo.shuffle(possible).slice(0,5),score=null) {
    const request=++token;
    targets=list;opponent=score;index=points=0;answers=[];locked=true;
    next.disabled=true;rematch.hidden=share.hidden=summary.hidden=get('textarea').hidden=true;
    share.textContent=ui.share;
    stage.hidden=true;counter.textContent='1 / 5';title.textContent=ui.pinTitle;
    status.textContent='…';
    if(!game.open)game.showModal();
    try {
      const world=await geo.geometry();
      if(request!==token||!game.open)return;
      if(!land) {
        land=node('g',{});marks=node('g',{});
        for(const [path] of Object.values(world))land.append(node('path',{d:path}));
        board.append(land,marks);
      }
      stage.hidden=false;question();
      if(score!==null)status.textContent=ui.versus+' '+number(score)+' · '+ui.pinHelp;
    } catch { status.textContent=ui.offlineError; }
  }
  document.querySelector('[data-pin-game]').onclick=()=>start();
  function follow(){
    if(location.hash==='#pinpoint')return start();
    if(!location.hash.startsWith('#pin='))return;
    const [score,...ids]=location.hash.slice(5).split('.');
    if(/^\d{1,4}$/.test(score)&&Number(score)<=5000&&ids.length===5&&new Set(ids).size===5&&
      ids.every(id=>possible.includes(byID.get(id))))start(ids.map(id=>byID.get(id)),Number(score));
  }
  window.addEventListener('hashchange',follow);
  follow();
})();
