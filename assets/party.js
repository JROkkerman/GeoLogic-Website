(() => {
  const {labels:ui}=geo;
  const $=s=>document.querySelector(s),form=$('.party-settings'),slots=$('.player-slots');
  const live=$('.party-live'),card=$('.party-question'),podium=$('.podium');
  const title=$('.party-question h3'),options=$('.party-options'),next=$('[data-turn]');
  const fields=form.elements,players=geo.profiles().players.slice();
  players.unshift(...players.splice(geo.active,1));
  const el=(tag,text='')=>{const node=document.createElement(tag);node.textContent=text;return node;};
  let team,questions,turn;
  function seats(){
    const n=Number(fields.size.value);
    while(slots.children.length>n)slots.lastElementChild.remove();
    while(slots.children.length<n){
      const i=slots.children.length;
      const slot=el('div'),select=el('select'),name=el('input');
      const number=ui.playersLabel+' · '+(i+1);
      const label=el('label',number);
      for(const [index,p] of players.entries())select.add(new Option(p.name||ui.explorer,index));
      select.add(new Option(ui.guest,'guest'));
      select.value=i<players.length?String(i):'guest';
      name.placeholder=ui.guest+' '+(i+1);
      name.setAttribute('aria-label',name.placeholder);
      name.maxLength=26;name.autocomplete='off';
      select.onchange=()=>{name.hidden=select.value!=='guest';};
      select.onchange();
      label.append(select);slot.append(label,name);slots.append(slot);
    }
  }
  fields.size.onchange=seats;
  seats();
  function standings(){
    $('.party-standings').replaceChildren(...team.map(({name,score},i)=>{
      const item=el('div',name);
      if(turn<questions.length&&i===turn%team.length)item.className='current';
      item.append(el('b',score));return item;
    }));
  }
  function finish(){
    geo.cue('award');
    card.hidden=true;podium.hidden=false;
    const ranked=team.slice().sort((a,b)=>b.score-a.score);
    podium.replaceChildren(el('h3',ui.podium));
    for(const {name,score} of ranked){
      const rank=ranked.findIndex(p=>p.score===score)+1;
      const row=el('div');row.dataset.rank=rank;
      row.append(el('b',rank),el('strong',name),el('span',score+' / '+fields.rounds.value));
      podium.append(row);
    }
    podium.tabIndex=-1;podium.focus({preventScroll:true});
  }
  const image=$('.party-question img'),message=$('.party-question p');
  function pass(){
    standings();
    if(turn===questions.length)return finish();
    const player=team[turn%team.length],round=Math.floor(turn/team.length)+1;
    $('.party-question .kicker').textContent=ui.roundLabel+' '+round+' / '+fields.rounds.value;
    image.src=geo.imageURL('postcard',player.avatar);
    image.alt='';image.className='';
    title.textContent=ui.passTo+' · '+player.name;
    options.replaceChildren();message.textContent='';
    next.hidden=false;next.textContent=ui.start;next.onclick=ask;
    title.focus({preventScroll:true});
  }
  function ask(){
    const {topic,code,answer,options:answers}=questions[turn];
    const p=geo.byID.get(code);
    const prompt=topic==='capital'&&p.role!=='capital'?ui.seatQuestion:ui[topic+'Query']||geo.quiz[topic];
    title.textContent=prompt.replace('{place}',p.name);
    image.src=geo.imageURL(topic,code);image.className=topic;
    image.alt=geo.quiz.clues[topic+code]||'';
    next.hidden=true;
    for(const value of answers){
      const button=el('button',value);
      button.onclick=()=>{
        const right=value===answer;
        if(right)team[turn%team.length].score++;
        for(const node of options.children){
          node.disabled=true;
          if(node.textContent===answer)node.className='right';
          else if(node===button)node.className='wrong';
        }
        geo.cue(right?'right':'wrong');
        message.textContent=right?geo.quiz.correct:geo.quiz.incorrect.replace('{answer}',answer);
        standings();
        next.hidden=false;next.textContent=turn+1===questions.length?ui.podium:geo.quiz.next;
        next.onclick=()=>{turn++;pass();};
        next.focus({preventScroll:true});
      };
      options.append(button);
    }
    title.focus({preventScroll:true});
  }
  form.onsubmit=e=>{
    e.preventDefault();
    team=Array.from(slots.children,(slot,i)=>{
      const value=slot.querySelector('select').value,input=slot.querySelector('input');
      const guest={name:input.value.trim()||input.placeholder,avatar:geo.featured[(i+2)%geo.featured.length]};
      const p=value==='guest'?guest:players[value];
      return {name:p.name||ui.explorer,avatar:p.avatar,score:0};
    });
    const error=$('.party-settings p');
    if(new Set(team.map(p=>p.name.toLocaleLowerCase())).size!==team.length){error.textContent=ui.uniqueName;return;}
    error.textContent='';
    questions=geo.partyRound(team.length,Number(fields.rounds.value));turn=0;
    form.hidden=true;live.hidden=false;card.hidden=false;podium.hidden=true;
    pass();live.scrollIntoView({block:'nearest'});
  };
  $('[data-end]').onclick=()=>{
    if(turn<questions.length&&!confirm(ui.quitMatch))return;
    live.hidden=true;form.hidden=false;questions=team=null;
    podium.replaceChildren();$('.party-standings').replaceChildren();title.textContent='';
    slots.replaceChildren();seats();
  };
})();
