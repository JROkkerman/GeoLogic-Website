(() => {
  const {tours, quiz: labels, labels: ui, asset} = geo;
  const tour = document.querySelector('.tour');
  const quiz = document.querySelector('.quiz');
  let group, slide;

  for (const step of document.querySelectorAll('.guide details')) {
    step.addEventListener('toggle', () => {
      if (!step.open) return;
      const image = document.querySelector('.guide .screen');
      image.src = asset('screens/' + step.dataset.image + '.webp');
      image.alt = step.dataset.alt;
      if (step.matches(':focus-within') && step.getBoundingClientRect().top < 0) {
        step.scrollIntoView({block:'start'});
      }
    });
  }

  if (!quiz.showModal) return;
  for (const modal of document.querySelectorAll("dialog")) {
    modal.querySelector('.dismiss').addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => {
      if (e.target !== modal) return;
      const bounds = modal.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) modal.close();
    });
  }

  if (tour) {
  function showSlide(index) {
    const count = group.slides.length;
    slide = (index + count) % count;
    const [image, title, caption] = group.slides[slide];
    tour.querySelector('img').src = asset('screens/' + image + '.webp');
    tour.querySelector('.kicker').textContent = group.name;
    tour.querySelector('h2').textContent = title;
    tour.querySelector('p').textContent = caption;
    tour.querySelector('.counter').textContent = (slide + 1) + ' / ' + count;
  }

  for (const link of document.querySelectorAll('[data-tour]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      e.preventDefault();
      group = tours[link.dataset.tour];
      showSlide(link.closest('.display') && document.documentElement.dataset.theme === 'dark' ? 1 : 0);
      tour.showModal();
    });
  }
  tour.querySelector('.previous').onclick = () => showSlide(slide - 1);
  tour.querySelector('.next').onclick = () => showSlide(slide + 1);
  tour.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showSlide(slide + 1);
    if (e.key === 'ArrowLeft') showSlide(slide - 1);
  });
  let touchStart;
  tour.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; }, {passive:true});
  tour.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(dx) > 60) showSlide(slide - Math.sign(dx));
  });

  }
  const prompt = quiz.querySelector('#prompt');
  const art = quiz.querySelector('img');
  const choices = quiz.querySelector('.answers');
  const feedback = quiz.querySelector('.feedback');
  const next = quiz.querySelector('.continue');
  const again = quiz.querySelector('.again');
  const status = quiz.querySelector('.scoreline');
  const dailyScore = quiz.querySelector('.daily-score');
  const share = dailyScore.querySelector('[data-share]');
  const note = dailyScore.querySelector('.share-note');
  const fallback = dailyScore.querySelector('textarea');
  const setup=document.querySelector('.setup');
  const form=setup.querySelector('form');
  const config=form.elements;
  const local=document.querySelector('[data-place-id]')?.dataset.placeId;
  const download=quiz.querySelector('[data-download]');
  let questions, missed, current, challengeDay, shareSummary, card, replay, level, isDaily;
  const mapBox=quiz.querySelector('.quiz-map');
  const roundInfo=quiz.querySelector('.round-info');
  const opponent=setup.querySelector('.opponent');
  const bestLine=setup.querySelector('.config-best');
  const modeName=n=>({3:ui.beginner,4:ui.regular,6:ui.expert})[n];
  let generation=0,shareURL,invite,competing,trip,markMap,deckTitle,retrying;
  const explanation=quiz.querySelector('.explain'), match=quiz.querySelector('.match-result');
  const normalAgain=again.textContent;
  const typing=quiz.querySelector('.type-form'),entry=typing.querySelector('input');
  let special='',weekly=null,typed=false;
  function explain(item,index) {
    const place=geo.byID.get(item.code);
    const chosen=geo.byID.get(item.refs[index]);
    const picture=t=>['flag','outline','postcard'].includes(t);
    const future=questions.slice(current+1);
    const safe=p=>p&&!future.some(q=>q.code===p.id);
    const pair=item.topic==='flag' && ['NL','LU'].includes(place.id)&&!future.some(q=>['NL','LU'].includes(q.code));
    const compare=pair ? geo.byID.get(place.id==='NL'?'LU':'NL') : chosen;
    const caption=p=>geo.caption(p,future);
    explanation.replaceChildren();
    if(picture(item.topic)) {
      for(const p of new Set([place,compare])) {
        if(!p||(p!==place&&!safe(p)))continue;
        const figure=document.createElement('figure'),image=new Image(),label=document.createElement('figcaption');
        image.src=geo.imageURL(item.topic,p.id);image.alt='';
        label.textContent=(p===place?'✓ ':'')+p.name;
        figure.append(image,label);
        explanation.append(figure);
      }
    }
    const note=document.createElement('p');
    const nearby=geo.byID.get(place.near);
    const fact=item.topic==='postcard'?place.scene:
      item.topic==='capital'&&safe(chosen)&&chosen!==place?caption(chosen):
      safe(nearby)?ui.near+' · '+nearby.name:ui.latitudeFact.replace('{km}',Math.round(Math.abs(place.lat)*111.195));
    note.textContent=pair?ui.flagTip:caption(place)+'  •  '+fact;
    explanation.append(note);
    explanation.hidden=false;
  }
  const fresh=()=>{special='';weekly=null;typed=false;trip=null;invite=null;competing=false;isDaily=false;deckTitle=null;retrying=false;};
  function showBest(){
    const n=Number(config.level.value);
    const stats=geo.stats(geo.today(),n);
    bestLine.hidden=!isDaily;
    bestLine.textContent=ui.best+' · '+modeName(n)+'   '+(stats.best??'–')+'/5';
  }

  function reviews() {
    const size=geo.mistakes().length;
    for(const button of document.querySelectorAll('[data-review]')) {
      button.hidden=!size || (setup.contains(button) && (isDaily || !!invite));
      button.querySelector('span').textContent='('+size+')';
    }
  }
  function availability() {
    showBest();
    const total=isDaily ? 5 : geo.practice(config.region.value,config.topic.value,4,Number(config.count.value)).length;
    const hint=setup.querySelector('.limit');
    hint.hidden=isDaily || total>=Number(config.count.value);
    hint.textContent=ui.available+' · '+total;
    setup.querySelector('.launch').disabled=!total;
  }
  function configure(daily) {
    fresh();
    isDaily=daily;
    setup.querySelector('[data-decks]').hidden=daily;
    opponent.textContent='';
    opponent.hidden=true;
    setup.querySelector('.config-grid').hidden=false;
    config.topic.value='mix';
    config.region.value='';
    if(daily) config.level.value=String(geo.stats().level);
    setup.querySelector('h2').textContent=daily?ui.daily:ui.practiceTitle;
    setup.querySelector('[data-route]').hidden=!daily;
    setup.querySelectorAll('[data-custom]').forEach(node=>node.hidden=daily);
    setup.querySelector('img').src=asset('cards/'+(daily?'CH':'PE')+'.webp');
    availability();
    reviews();
    setup.showModal();
  }
  form.onchange=availability;
  form.onsubmit=e=>{
    e.preventDefault();
    level=Number(config.level.value);
    setup.close();
    if(invite){
      const friend=invite;
      replay=()=>{competing=true;start(friend.list);};
    } else if(isDaily) {
      const day=geo.today();
      replay=()=>start(geo.daily(day,level),day);
    } else {
      replay=()=>start(geo.practice(config.region.value,config.topic.value,level,Number(config.count.value)));
    }
    replay();
  };
  document.addEventListener('progresschange',reviews);
  window.addEventListener('pageshow',reviews);
  for(const button of document.querySelectorAll('[data-review]')) button.onclick=()=>{
    if(setup.open) setup.close();
    fresh();
    const list=geo.review();
    if(!list.length) return;
    replay=()=>start(list);
    replay();
  };
  reviews();

  function start(list, day=null) {
    if(!list.length) return;
    generation++;
    roundInfo.textContent='';
    match.hidden=true;match.replaceChildren();match.classList.remove('won');
    again.textContent=normalAgain;
    challengeDay=day;
    dailyScore.hidden=true;
    quiz.classList.toggle('daily',day!==null);
    questions=list;
    missed=[];
    current=0;
    if(!quiz.open) quiz.showModal();
    showQuestion();
  }
  function clue(topic,code) {
    const place=geo.byID.get(code);
    if(questions.slice(current+1).some(q=>q.topic==='continent'&&q.code===code))return ui['t'+topic[0].toUpperCase()+topic.slice(1)];
    return labels.clues[topic+code] || ui.imageClue.replace('{region}',geo.continents[place.area]).replace('{letter}',place.name[0]);
  }
  function showQuestion() {
    explanation.hidden=true;
    const item=questions[current];
    const {topic,code,answer,options,reverse}=item;
    const place=geo.byID.get(code);
    quiz.dataset.type=reverse?'picture':topic;
    const daily=challengeDay!==null;
    const map=topic==='map';
    markMap=null;
    mapBox.hidden=!map;
    mapBox.replaceChildren();
    roundInfo.textContent=trip ? ui[trip]+' · '+place.name : competing ? ui.sharedRound+' · '+ui.versus+' '+invite.score+'/'+questions.length : deckTitle||'';
    const visual=['flag','outline','postcard'].includes(topic);
    art.src=reverse ? geo.imageURL(topic==='postcard'?'outline':'postcard',code) : geo.imageURL(topic,code);
    const conceal=questions.slice(current+1).some(q=>q.code===code&&q.topic==='postcard')&&(!visual||reverse);
    art.classList.toggle('neutral-art',conceal);
    if(conceal)art.src=asset('icon-192.png');
    art.alt=visual && !reverse ? clue(topic,code) : '';
    if(map)art.alt='';
    if(art.alt) prompt.setAttribute('aria-describedby','visual-clue');
    else prompt.removeAttribute('aria-describedby');
    status.textContent=(daily?ui.daily:labels.question)+' · '+(current+1)+' / '+questions.length;
    let phrase=ui[topic+'Query'] || labels[topic];
    if(item.regional)phrase=ui.pickRegion.replace('{region}',geo.continents[place.area]);
    if(topic==='capital' && place.role!=='capital') phrase=ui.seatQuestion;
    if(reverse) phrase=ui['picture'+topic[0].toUpperCase()+topic.slice(1)];
    prompt.textContent=phrase.replace('{place}',place.name);
    feedback.textContent='';
    next.disabled=true;
    next.textContent=current===questions.length-1 ? labels.results : labels.next;
    next.onclick=()=>++current<questions.length ? showQuestion() : results();
    again.hidden=true;
    choices.replaceChildren();
    typing.hidden=!typed;
    choices.hidden=typed;
    if(typed) {
      entry.value='';
      entry.disabled=false;
      for(const b of typing.querySelectorAll('button'))b.disabled=false;
      function submit(pass) {
        if(!next.disabled||(!pass&&!entry.value.trim()))return;
        const right=!pass&&geo.matches(item,entry.value);
        if(!right)missed.push(item);
        feedback.textContent=right?labels.correct+' · '+answer:labels.incorrect.replace('{answer}',answer);
        entry.disabled=true;
        for(const b of typing.querySelectorAll('button'))b.disabled=true;
        geo.cue(right?'right':'wrong');
        explain(item,-1);
        next.disabled=false;next.focus();
      }
      typing.onsubmit=e=>{e.preventDefault();submit(false);};
      typing.querySelector('[type=button]').onclick=()=>submit(true);
      entry.focus({preventScroll:true});quiz.scrollTop=0;
      return;
    }
    for(const [i,option] of options.entries()) {
      const button=document.createElement('button');
      const letter=document.createElement('span');
      letter.textContent='ABCDEF'[i];
      button.append(letter);
      if(map) button.setAttribute("aria-label","ABCDEF"[i]);
      else if(reverse) {
        const image=new Image();
        image.src=geo.imageURL(topic,option);
        image.alt=clue(topic,option);
        button.append(image);
      } else button.append(option);
      button.onclick=()=>{
        if(!next.disabled) return;
        const correct=option===answer;
        if(!correct) missed.push(item);
        for(const [j,choice] of [...choices.children].entries()) {
          choice.disabled=true;
          if(options[j]===answer) {
            choice.classList.add('correct');
            choice.firstChild.textContent='✓';
          } else if(choice===button) {
            choice.classList.add('incorrect');
            choice.firstChild.textContent='×';
          }
        }
        const expected=reverse || map ? 'ABCDEF'[options.indexOf(answer)] : answer;
        feedback.textContent=correct ? labels.correct : labels.incorrect.replace('{answer}',expected);
        if(map) {
          markMap?.(option);
          feedback.textContent+=' · '+(correct?place.name:geo.byID.get(option).name+' → '+place.name);
        }
        geo.cue(correct?'right':'wrong');
        explain(item,i);
        next.disabled=false;
        next.focus();
      };
      choices.append(button);
    }
    if(map) {
      feedback.textContent=ui.mapHelp;
      choices.querySelectorAll('button').forEach(btn=>btn.disabled=true);
      const token=generation;
      geo.mapQuiz(mapBox,item,i=>choices.children[i]?.click()).then(mark=>{
        if(token!==generation || questions?.[current]!==item)return;
        markMap=mark;
        choices.querySelectorAll('button').forEach((btn,i)=>{
          btn.disabled=false;
          btn.setAttribute('aria-label','ABCDEF'[i]+' · '+mark.locations[i]);
        });
      }).catch(()=>{
        if(token!==generation || questions?.[current]!==item)return;
        feedback.textContent=ui.offlineError;
        const retry=document.createElement('button');
        retry.className='text-link';
        retry.textContent=ui.resetMap;retry.onclick=showQuestion;
        mapBox.replaceChildren(retry);
      });
    }
    prompt.focus({preventScroll:true});
    quiz.scrollTop=0;
  }
  async function scorecard(id, points, date, streak, mode, daily, marks, title, comparison) {
    const picture=new Image();
    picture.src=asset('cards/'+id+'.webp');
    const logo=new Image();
    logo.src=asset('terrain.svg');
    await Promise.all([picture.decode(),logo.decode(),document.fonts.ready]);
    const canvas=document.createElement('canvas');
    canvas.width=1200; canvas.height=1260;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#061d43';ctx.fillRect(0,0,1200,1260);
    const scale=Math.max(1200/picture.width,710/picture.height);
    const w=picture.width*scale,h=picture.height*scale;
    ctx.drawImage(picture,(1200-w)/2,(710-h)/2,w,h);
    const shade=ctx.createLinearGradient(0,362,0,706);
    shade.addColorStop(0,'#061d4300');shade.addColorStop(1,'#061d43');
    ctx.fillStyle=shade;ctx.fillRect(0,362,1200,348);
    ctx.fillStyle='#061d43';ctx.fillRect(0,706,1200,560);
    function line(text,x,y,size,color='#ffffff',width=1050) {
      ctx.font='750 '+size+'px "DM Sans", sans-serif';
      ctx.fillStyle=color;
      ctx.fillText(text,x,y,width);
    }
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.roundRect(65,60,346,85,42);ctx.fill();
    ctx.drawImage(logo,84,75,56,56);
    line('GeoLogic',153,119,49,'#064dd9');
    line(title,70,675,70);
    if(comparison) {
      line(ui.yours,76,765,38,'#a2cdff',485);
      line(ui.versus,645,765,38,'#a2cdff',485);
      line(points+' / '+marks.length,70,888,108,'#fff',480);
      line(comparison.score+' / '+marks.length,640,888,108,'#fff',480);
    } else line(points+' / '+marks.length,65,883,marks.length>=10 ? 133:178,'white',522);
    // Show the sequence of correct answers without revealing the solution.
    const spacing=marks.length>10?48:Math.min(96,492/marks.length);
    const perRow=Math.min(10,marks.length);
    if(!comparison)marks.forEach((correct,i)=>{
      const x=1120-(perRow-.5-i%perRow)*spacing;
      const y=marks.length>10?794+Math.floor(i/10)*60:820;
      ctx.fillStyle=correct?'#69e7bd':'#ffb19a';
      ctx.beginPath();ctx.arc(x,y,spacing*.4,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#082547';ctx.lineWidth=spacing*.075;
      ctx.lineCap=ctx.lineJoin='round';
      ctx.beginPath();
      const d=spacing*.15;
      if(correct) {
        ctx.moveTo(x-d*1.14,y);ctx.lineTo(x-d*.28,y+d*.8);ctx.lineTo(x+d*1.16,y-d*.8);
      } else {
        ctx.moveTo(x-d,y-d);ctx.lineTo(x+d,y+d);
        ctx.moveTo(x+d,y-d);ctx.lineTo(x-d,y+d);
      }
      ctx.stroke();
    });
    line([date,mode].filter(Boolean).join('   ·   '),76,967,43,'#a2cdff');
    ctx.fillStyle='#3c5880'; ctx.fillRect(76,1040,1048,2);
    line(comparison ? comparison.result : daily ? ui.streak+'   '+streak : ui.visited+'   '+geo.visits().size,76,1150,48,'#fff5b7',512);
    ctx.textAlign='right'; line('jrokkerman.github.io/GeoLogic-Website',1120,1146,26,'#d7eaff',494);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob) throw Error();
    return new File([blob],'GeoLogic-'+date+'.png',{type:'image/png'});
  }

  function results() {
    quiz.dataset.type='results';
    typing.hidden=true;choices.hidden=false;
    explanation.hidden=true;
    mapBox.hidden=true;
    mapBox.replaceChildren();
    markMap=null;
    roundInfo.textContent='';
    const count=questions.length-missed.length;
    const id=questions.find(q=>q.topic==='postcard')?.code || questions[0].code;
    art.classList.remove('neutral-art');
    art.src=asset('cards/'+id+'.webp');
    art.alt='';
    prompt.removeAttribute('aria-describedby');
    status.textContent=count+' / '+questions.length;
    prompt.textContent=labels.score.replace('{points}',count).replace('{total}',questions.length);
    choices.replaceChildren();
    feedback.textContent=missed.length?'':labels.perfect;
    again.textContent=competing?ui.rematch:normalAgain;
    next.textContent=missed.length?labels.retry:again.textContent;
    next.onclick=()=>{
      if(missed.length) {competing=false;retrying=true;start(missed);}
      else {retrying=false;replay();}
    };
    again.hidden=!missed.length;
    again.onclick=()=>{retrying=false;replay();};
    const daily=challengeDay!==null;
    const day=daily ? challengeDay : geo.today();
    const category=competing?'friend':trip?'trip':daily?'daily':special||
      (questions.every(q=>q.topic==='map')?'map':'practice');
    const previous=geo.activity().trips[trip]?.length||0;
    let gained=geo.complete(questions,missed,trip,geo.today(),category);
    if(special==='conquest'){
      again.hidden=true;
      next.textContent=missed.length?labels.retry:ui.conquest;
      next.onclick=missed.length?replay:()=>quiz.close();
      if(!missed.length){
        gained+=geo.conquer(id);
        roundInfo.textContent=ui.conquest+' · '+geo.byID.get(id).name+' ✓';
      }
    }
    feedback.textContent=[feedback.textContent,'+'+gained+' XP'].filter(Boolean).join(' · ');
    let comparison,attempt='';
    if(competing) {
      const result=count===invite.score?ui.draw:count>invite.score?ui.won:ui.lost;
      const history=geo.book(),key=geo.encode(questions,0).replace('#play=',typed?'#type=':'#play=');
      const first=history.attempts.find(r=>r.key===key);
      if(!first){
        history.attempts.push({key,score:count});
        history.attempts=history.attempts.slice(-200);
        geo.saveBook(history);
      }
      attempt=first?ui.replayLabel+' · '+ui.firstTry+' '+first.score+'/'+questions.length:ui.firstTry;
      comparison={result,score:invite.score};
      prompt.textContent=result;
      roundInfo.textContent=ui.sharedRound+' · '+attempt;
      match.hidden=false;
      match.classList.toggle('won',count>invite.score);
      for(const [label,value] of [[ui.yours,count],[ui.versus,invite.score]]) {
        const cell=document.createElement('div'),num=document.createElement('b');
        num.textContent=value+' / '+questions.length;
        cell.append(label,num);match.append(cell);
      }
    }
    if(trip) {
      const route=geo.routes.find(r=>r.name===trip);
      const amount=geo.activity().trips[trip]?.length||0;
      if(previous<amount&&amount===route.stops.length)geo.cue('trip');
      roundInfo.textContent=ui[trip]+' · '+amount+'/'+route.stops.length+
        (amount===route.stops.length?' · '+ui.earnedBadge:'');
    }
    if(daily) {
      const prior=geo.stats(day,level);
      attempt=prior.today===undefined?ui.firstTry:ui.replayLabel+(prior.first===undefined?'':' · '+ui.firstTry+' '+prior.first+'/5');
      roundInfo.textContent=attempt;
      geo.finish(day,count,level);
    }
    if(!retrying) {
      geo.record(category,Math.round(count*100/questions.length),0,weekly);
      if(weekly)roundInfo.textContent=weekly.title+' · '+(count>=8?'★ '+ui.earnedBadge:ui.weekHint);
    }
    const {streak,persistent}=geo.stats(day);
    const date=geo.dateText(day);
    const mode=[typed?ui.typing:modeName(questions[0].options.length),attempt].filter(Boolean).join(' · ');
    const title=competing?ui.sharedRound:trip?ui[trip]:daily?ui.daily:retrying?ui.retryLabel:special?deckTitle:deckTitle?ui.decks:ui.practice;
    quiz.querySelector('[data-stat=best]').textContent=(geo.stats(day,level).best??'–')+'/5';
    if(daily) status.textContent=ui.daily+' · '+date+' · '+mode;
    dailyScore.hidden=false;
    dailyScore.querySelector('.score-stats').hidden=!daily;
    fallback.hidden=true;
    note.textContent=persistent?'':ui.storageError;
    shareSummary=daily ? ui.shareText.replace('{date}',date).replace('{score}',count).replace('{streak}',streak)+' · '+mode
      : ['GeoLogic',title,date,count+'/'+questions.length,
          comparison && ui.versus+' '+comparison.score+'/'+questions.length,comparison?.result,attempt].filter(Boolean).join(' · ');
    shareURL=new URL(document.body.dataset.base+geo.encode(questions,count).replace('#play=',typed?'#type=':'#play='),location.href);
    shareURL.search='';
    const key=generation;
    card=null;
    download.hidden=false;
    download.disabled=share.disabled=true;
    scorecard(id,count,date,streak,mode,daily,questions.map(q=>!missed.includes(q)),title,comparison).then(file=>{
      if(key===generation) {card=file; download.disabled=false;}
    }).catch(()=>{if(key===generation) download.hidden=true;})
      .finally(()=>{if(key===generation) share.disabled=false;});
    prompt.focus({preventScroll:true});
    quiz.scrollTop=0;
  }

  quiz.addEventListener('close',()=>{
    if(quiz.open)return;
    generation++;
    questions=missed=card=null;
    choices.replaceChildren();
    feedback.textContent='';
  });
  download.onclick=()=>{
    if(!card) return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(card);
    link.download=card.name;
    document.body.append(link);
    link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  quiz.querySelector('[data-copy-link]').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(shareURL.href);
      note.textContent=ui.linkCopied;fallback.hidden=true;
    } catch {
      note.textContent=ui.copyLink;fallback.hidden=false;
      fallback.value=shareURL.href;fallback.select();
    }
  };
  share.onclick=async()=>{
    const url=shareURL;
    const summary=shareSummary+'\n'+url.href;
    if(navigator.share) {
      try {
        const files=card && navigator.canShare?.({files:[card]}) ? {files:[card]} : {};
        await navigator.share({title:'GeoLogic',text:shareSummary,url:url.href,...files});
        return;
      } catch(error) {if(error.name==='AbortError') return;}
    }
    try {
      await navigator.clipboard.writeText(summary);
      note.textContent=ui.copied;
    } catch {
      note.textContent=ui.copy;
      fallback.hidden=false;
      fallback.value=summary;
      fallback.select();
    }
  };
  document.addEventListener('playdeck',e=>{
    fresh();
    const {ids,topic,title}=e.detail;
    deckTitle=title;
    replay=()=>start(geo.practice('',topic,4,Math.min(ids.length,20),new Set(ids)));
    replay();
  });
  if(local) {
    const button=document.querySelector('[data-lesson]');
    button.hidden=false;
    button.onclick=()=>{
      fresh();
      replay=()=>start(geo.localLesson(local));
      replay();
    };
  } else {
    for(const button of document.querySelectorAll('[data-daily],[data-quiz]')) {
      button.hidden=false;
      button.onclick=()=>configure(button.hasAttribute('data-daily'));
    }
    for (const link of document.querySelectorAll('a[href$="#practice"]')) {
      link.addEventListener('click',event=>{
        if(event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        document.querySelector('.compact').open=false;
        configure(false);
      });
    }
    function mapGame() {
      configure(false);
      config.topic.value='map';
      availability();
    }
    document.querySelector('[data-map-game]').onclick=mapGame;
    document.addEventListener('playroute',e=>{
      fresh();
      const route=typeof e.detail==='string'?{name:e.detail}:e.detail;
      trip=route.name;
      replay=()=>start(geo.expedition(trip,route.stop,route.stage));
      replay();
    });
    document.addEventListener('conquestquiz',e=>{
      fresh();
      special='conquest';
      deckTitle=ui.conquest;
      replay=()=>start(geo.conquestQuiz(e.detail));
      replay();
    });
    document.addEventListener('recall',()=>{
      fresh();
      const list=geo.review(true);
      replay=()=>start(list);
      if(list.length) replay();
    });
    document.addEventListener('specialgame',e=>{
      fresh();
      special=e.detail;
      typed=special==='typing';
      if(special==='weekly')weekly=geo.week();
      deckTitle=weekly?.title||({smart:ui.smartGame,typing:ui.typing,friend:ui.sharedRound})[special];
      replay=()=>{
        if(weekly)return start(weekly.list);
        if(special==='smart')return start(geo.recommendations());
        if(special==='friend')return start(geo.practice('','mix',4,5));
        const pool=geo.shuffle(geo.catalog.filter(p=>p.quiz&&p.id.length===2));
        const types=['capital','flag','outline','postcard'];
        start(pool.slice(0,10).map((p,i)=>geo.question(types[i%4],p,4)));
      };
      replay();
    });
    function followLink() {
      if(quiz.open || setup.open)return;
      if(location.hash==='#map-quiz')return mapGame();
      if(['#daily','#practice'].includes(location.hash)) configure(location.hash==='#daily');
      if(!/^#(play|type)=/.test(location.hash))return;
      configure(false);
      setup.querySelector('[data-decks]').hidden=true;
      typed=location.hash.startsWith('#type=');
      invite=geo.decode(location.hash.replace('#type=','#play='));
      if(typed&&invite?.list.some(q=>q.reverse||q.regional||!['capital','postcard','flag','outline'].includes(q.topic)))invite=null;
      opponent.hidden=false;
      if(!invite) {typed=false;opponent.textContent=ui.invalid;return;}
      setup.querySelector('h2').textContent=ui.sharedRound;
      setup.querySelector('.config-grid').hidden=true;
      setup.querySelector('[data-review]').hidden=true;
      setup.querySelector('.limit').hidden=true;
      config.level.value=String(invite.list[0].options.length);
      opponent.textContent=ui.versus+' '+invite.score+'/'+invite.list.length+' · '+(typed?ui.typing:modeName(invite.list[0].options.length))+'. '+ui.sameRound;
    }
    window.addEventListener('hashchange',followLink);
    followLink();
  }
})();
