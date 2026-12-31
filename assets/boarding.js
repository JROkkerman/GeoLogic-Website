// Namespace SVG references for each inline thumbnail and the moving map plane.
function copyAircraft(aircraft,prefix){
  const clone=aircraft.cloneNode(true);
  for(const node of clone.querySelectorAll('[id]'))node.id=prefix+node.id;
  for(const node of clone.querySelectorAll('use,[clip-path],[fill^="url"]')){
    for(const key of ['href','clip-path','fill']){
      const attr=node.getAttribute(key);
      if((attr?.startsWith('#') && key==='href') || attr?.startsWith('url(#'))
        node.setAttribute(key,attr.replace('#','#'+prefix));
    }
  }
  return clone;
}

// The ticket, lesson and stamp exam share one native dialog and one history entry.
function createBoardingPass({root,reduced,shuffle,refreshRoute}) {
  const sheet = document.getElementById('boarding');
  const get = selector => sheet.querySelector(selector);
  const {regions,labels} = JSON.parse(get('template').content.textContent);
  const levels = [
    {name:labels.firstVisit},
    {name:labels.bronze,target:10,total:12},
    {name:labels.silver,target:15,total:18},
    {name:labels.gold,target:20,total:24}
  ];
  const format = (label,n,total) => label.replace('{n}',n).replace('{total}',total);
  const title = get('h2');
  const departures = get('.departures');
  const destination = get('[name=arrival]');
  const choices = [...destination.options];
  const studio = get('.paint');
  const stripe = get('[name=stripe]');
  const colours = [...get('.swatches').querySelectorAll('input')];
  const plane = get('.aircraft');
  const classic = plane.querySelector('#fuselage').getAttribute('d');
  const fleet = [...studio.querySelectorAll('input[name=model]')];
  const shapes = {
    Swift:'M13 68 Q113 51 157 78 Q159 86 104 90 L16 85Z',
    Voyager:'M15 68Q78 48 129 62Q160 71 158 84Q157 102 55 95L15 79Z',
    Courier:'M15 67Q71 57 122 61Q139 62 141 87Q143 100 59 98L15 81Z'
  };
  function model(svg,name) {
    svg.dataset.model=name;
    svg.querySelector('path[id$="fuselage"]').setAttribute('d',shapes[name]||classic);
  }
  for(const input of fleet){
    const sample=copyAircraft(plane,input.value+'-');
    model(sample,input.value);
    const [paint,wings,tail]=({
      Scout:['#ffe6ad','#008e96','#12386a'],Mariner:['#69caff','#1479a5','#063968'],
      Courier:['#ffad38','#ffbd5c','#164875'],Swift:['#7593fc','#516de7','#162c60'],
      Heritage:['#f14750','#ffa634','#b51a41'],Voyager:['#fff0c2','#329df6','#12386a']
    })[input.value];
    sample.style.cssText='--body:'+paint+';--wings:'+wings+';--tail:'+tail;
    input.after(sample);
  }
  const launch = get('.takeoff');
  const academy = get('.academy');
  const counter = get('.progress-label span');
  const deck = get('.deck');
  const card = get('.flip-card');
  const turn = get('.turn');
  const start = get('.exam-start');
  const exam = get('.exam');
  const finish = get('.exam-end');
  const status = exam.querySelector('p');
  const next = exam.querySelector('button');
  const sample = document.querySelector('[data-sample]');
  const detail = document.querySelector('[data-postcard]');
  const state = {borders:{}};
  const valid = id => Object.hasOwn(regions,id);
  const name = id => choices.find(option=>option.value===id).text;
  let id, index, recalling, flight;
  function save() {
    document.dispatchEvent(new CustomEvent('flightschange',{detail:state}));
  }
  function restore() {
    let saved;
    try { saved = JSON.parse(root.dataset.flights); } catch { saved = null; }
    state.borders = {};
    for (const key of Object.keys(regions)) {
      const rank = saved?.borders?.[key];
      if (Number.isInteger(rank) && levels[rank]) state.borders[key] = rank;
    }
    state.last = valid(saved?.last) ? saved.last : 'IT';
    (fleet.find(input=>input.value===saved?.model) || fleet[0]).checked=true;
    stripe.value = saved?.stripe;
    if (!stripe.value) stripe.selectedIndex = 0;
    (colours.find(input=>input.value===saved?.paint) || colours[0]).checked = true;
    paint();
    updatePassport();
  }
  function paint() {
    state.model = fleet.find(input=>input.checked).value;
    model(plane,state.model);
    state.stripe = stripe.value;
    state.paint = colours.find(input=>input.checked).value;
    plane.style.setProperty('--body',state.paint);
    plane.style.setProperty('--wings',({racing:'#32acfa',wave:'#e54c91',mail:'#32acfa'})[stripe.value] || '#008e96');
    plane.style.setProperty('--tail',({racing:'#e82c3d',wave:'#6546d6',mail:'#e82c3d'})[stripe.value] || '#12386a');
    plane.dataset.design = stripe.value;
    plane.querySelector('.stripe').setAttribute('d',stripe.value === 'wave'
      ? 'M19 74 C55 103 80 66 124 76' : stripe.value === 'racing' ? 'M19 74 L124 79' : 'M19 74 Q83 98 124 72');
  }
  studio.onchange = () => { paint(); save(); };

  function progress(container,key) {
    const rank = state.borders[key] ?? 0;
    const items = levels.map(({name:label,total,target},i)=>{
      const item = document.createElement('span');
      item.dataset.rank = i;
      const image = new Image(64,64);
      image.src = sheet.dataset.assets+'previews/stamp-'+key+'.webp';
      image.alt = '';
      image.loading = 'lazy';
      item.append(image,label);
      if (i===rank) item.setAttribute('aria-current','step');
      if (total) {
        const requirement = document.createElement('small');
        requirement.textContent = target+'/'+total;
        item.append(requirement);
      }
      return item;
    });
    container.replaceChildren(...items);
    container.setAttribute('role','group');
    container.setAttribute('aria-label',name(key)+' · '+levels[rank].name);
  }
  function updatePassport() {
    if(sample)progress(sample,state.last);
    for (const link of document.querySelectorAll('.stamps [data-stamp],.spread [data-stamp]')) {
      const key = link.dataset.stamp;
      if (!valid(key)) continue;
      const rank = state.borders[key];
      link.setAttribute('aria-label',link.title+(rank===undefined?'':' · '+levels[rank].name));
      if (rank===undefined) delete link.dataset.rank;
      else link.dataset.rank = rank;
    }
  }
  function route(key) {
    id = valid(key) ? key : state.last;
    destination.value = id;
    get('.boarding-route strong').textContent = name(id);
    get('.boarding-route b span').textContent = id;
  }
  destination.onchange = () => { route(destination.value); refreshRoute(); };
  function focus(element=title) {
    sheet.scrollTop = 0;
    element.focus({preventScroll:true});
  }
  function cancel() {
    if (flight) {
      flight.onfinish = null;
      flight.cancel();
    }
    flight = null;
    departures.classList.remove('flying');
    departures.inert = false;
  }
  function show({to,paint=false,lesson=false}={}) {
    cancel();
    route(to);
    departures.classList.toggle('paint-only',paint);
    if (lesson && valid(to)) return land();
    studio.open = paint;
    academy.hidden = true;
    departures.hidden = false;
    title.textContent = paint ? get('.paint summary').textContent : labels.boardingPass;
  }
  get('.fleet-done').onclick=()=>get('.sheet-bar form').requestSubmit();
  function returnToPass() { show({to:id}); focus(); }
  get('.other-flight').onclick = returnToPass;
  function land() {
    cancel();
    state.last = id;
    state.borders[id] ??= 0;
    save();
    updatePassport();
    departures.hidden = true;
    academy.hidden = false;
    title.textContent = name(id);
    review();
  }
  launch.onclick = () => {
    if (reduced.matches || !plane.animate) return land();
    departures.classList.add('flying');
    departures.inert = true;
    focus();
    flight = plane.animate([
      {transform:'translate(0,0)'},
      {transform:'translate(29%,0) rotate(-3deg)',offset:.42},
      {transform:'translate(185%,-93%) rotate(-24deg) scale(.66)'}
    ],{duration:1250,easing:'ease-in',fill:'forwards'});
    flight.onfinish = () => { if (flight && sheet.open) land(); };
  };
  reduced.addEventListener('change',()=>{ if (flight && reduced.matches) land(); });

  function showCard() {
    const [place,city] = regions[id][index];
    counter.textContent = format(labels.steps,index+1,regions[id].length);
    card.querySelector('span').textContent = labels['cards'+id];
    card.querySelector('h3').textContent = recalling ? labels['ask'+id].replace('{place}',place) : place;
    const answer = card.querySelector('strong');
    answer.textContent = city;
    answer.hidden = recalling;
    card.classList.toggle('testing',recalling);
    turn.textContent = recalling ? labels.reveal : labels.testYourself;
    get('.advance').disabled = recalling;
  }
  turn.onclick = () => {
    recalling = !recalling;
    showCard();
    if (!reduced.matches) card.animate?.([{transform:'perspective(600px) rotateY(-80deg)'},{transform:'none'}],{duration:280,easing:'ease-out'});
  };
  get('.advance').onclick = () => {
    index = (index+1)%regions[id].length;
    showCard();
  };
  function review() {
    deck.hidden = start.hidden = false;
    get('.other-flight').hidden = false;
    exam.hidden = finish.hidden = true;
    index = 0;
    recalling = false;
    card.querySelector('img').src = sheet.dataset.assets+'cards/'+id+'.webp';
    showCard();
    progress(start.querySelector('.border-progress'),id);
    const rank = Math.min(state.borders[id]+1,3);
    const level = levels[rank];
    start.querySelector('p').textContent = level.name+' · '+format(labels.goal,level.target,level.total);
    start.querySelector('button').textContent = labels.beginFinal;
    start.querySelector('button').onclick = () => startExam(rank);
    focus();
  }
  finish.querySelector('.review-cards').onclick = review;
  // Each pair supplies two different prompts. Silver and gold add reverse recall.
  function startExam(rank) {
    const level = levels[rank];
    const pairs = regions[id];
    const forward = pairs.map(([place,city])=>({prompt:labels['ask'+id].replace('{place}',place),answer:city,column:1}));
    const reverse = pairs.map(([place,city])=>({prompt:labels['reverse'+id].replace('{city}',city),answer:place,column:0}));
    const questions = shuffle([...forward,...shuffle(reverse).slice(0,level.total-pairs.length)]);
    const bar = exam.querySelector('progress');
    const question = exam.querySelector('h3');
    const options = exam.querySelector('.answers');
    let hits = 0;
    deck.hidden = start.hidden = finish.hidden = true;
    exam.hidden = false;
    bar.max = level.total;
    function ask(i) {
      next.hidden = true;
      bar.value = i;
      counter.textContent = level.name+' · '+format(labels.questionCount,i+1,level.total);
      status.textContent = format(labels.goal,level.target,level.total);
      const {prompt,answer,column} = questions[i];
      question.textContent = prompt;
      const others = shuffle(pairs.map(pair=>pair[column]).filter(text=>text!==answer)).slice(0,2);
      options.replaceChildren();
      for (const text of shuffle([answer,...others])) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        options.append(button);
        button.onclick = () => {
          if (!next.hidden) return;
          const right = text===answer;
          if (right) hits++;
          for (const option of options.children) {
            option.setAttribute('aria-disabled','true');
            if (option.textContent===answer) option.dataset.result = 'right';
            else if (option===button) option.dataset.result = 'wrong';
          }
          bar.value = i+1;
          status.textContent = (right?labels.correct:labels.missed.replace('{answer}',answer))+' · '+format(labels.score,hits,i+1);
          next.hidden = false;
          const done = i+1===level.total;
          next.textContent = done ? labels.seeScore : labels.nextCheck;
          next.onclick = () => done ? result(rank,hits) : ask(i+1);
          next.focus();
        };
      }
      focus(question);
    }
    ask(0);
  }
  function result(rank,hits) {
    const level = levels[rank];
    const passed = hits >= level.target;
    exam.hidden = true;
    finish.hidden = false;
    if (passed) {
      state.borders[id] = Math.max(state.borders[id]||0,rank);
      save();
      updatePassport();
    }
    counter.textContent = format(labels.score,hits,level.total);
    const heading = finish.querySelector('h3');
    heading.textContent = passed ? labels.earnedBorder.replace('{level}',level.name) : labels.tryFinal;
    finish.querySelector('p').textContent = format(labels.goal,level.target,level.total);
    progress(finish.querySelector('.border-progress'),id);
    get('.other-flight').hidden = passed && rank===3;
    const button = finish.querySelector('.lesson-next');
    button.textContent = passed ? (rank===3 ? labels.boardingPass : labels.beginFinal+' · '+levels[rank+1].name) : labels.tryFinal;
    button.onclick = () => passed && rank===3 ? returnToPass() : startExam(passed ? rank+1 : rank);
    focus(heading);
  }

  restore();
  document.addEventListener('flightsloaded',restore);
  return {show,cancel,valid,link(url){
    if (departures.classList.contains('paint-only')) {
      url.searchParams.set('paint','1');
      return;
    }
    url.searchParams.set('to',id);
    if (!academy.hidden) url.searchParams.set('lesson','1');
  },postcard(key){
    detail.hidden = !valid(key);
    if (!detail.hidden) progress(detail,key);
  }};
}
