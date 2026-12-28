(() => {
  const {byID, labels, catalog, continents, featured, asset, shuffle} = geo;
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const device = $('.interactive');
  const phone = selector => $(selector,device);
  const gallery = $('#postcards');
  const viewer = $('.viewer');
  if (!viewer.showModal) return;

  const imagePath = id => asset('cards/'+id+'.webp');
  const nameOfSeat = id => labels[byID.get(id).role];
  const theme = () => document.documentElement.dataset.theme === 'dark' ? '-night' : '';
  const flag = id => String.fromCodePoint(...[...id].map(c=>127397+c.charCodeAt(0)));
  const currentPlace = () => byID.get(selected);
  const mapImage = phone('.atlas-map');
  let selected = 'IT';
  let activeTab = 'explore';
  let sceneRequest = 0;
  let lessonIndex = 0;

  function scoreLabels() {
    const stats = geo.stats();
    const levelName=({3:labels.beginner,4:labels.regular,6:labels.expert})[stats.level];
    for (const node of all('[data-current-level]'))node.textContent=labels.best+' · '+levelName;
    for (const node of all('[data-stat]')) {
      const field = node.dataset.stat;
      const score = stats[field];
      node.textContent = ['today','best'].includes(field) ? (score ?? '–') + '/5' : score;
    }
    phone('[data-daily] span').textContent = stats.today === undefined ? labels.start : geo.again;
    setSaveButton(phone('.save-place'),selected);
  }

  function setSaveButton(button,id) {
    const on = geo.saved().has(id);
    button.setAttribute('aria-pressed',String(on));
    button.title = on ? labels.unsave : labels.save;
    button.setAttribute('aria-label', button.title);
  }

  // Decode the new scene before fading it in. Only the most recent selection can win.
  async function paint() {
    const request = ++sceneRequest;
    const suffix = theme();
    const id = selected;
    const scene = $('.scene');
    const src = asset(id === 'IT' && !suffix ? 'amalfi.webp' : 'scenes/'+id+suffix+'.webp');
    const map = asset('maps/'+id+suffix+'.webp');
    if (scene.lastElementChild.src === src && mapImage.src === map) return;
    const landscape = new Image();
    const atlasMap = new Image();
    landscape.alt = '';
    landscape.src = src;
    atlasMap.src = map;
    try {
      await Promise.all([landscape.decode(),atlasMap.decode()]);
    } catch {
      if (request === sceneRequest) mapImage.src = map;
      return;
    }
    if (request !== sceneRequest) return;
    mapImage.src = map;
    landscape.className = 'arriving';
    const old = scene.lastElementChild;
    scene.append(landscape);
    setTimeout(() => old.remove(), 480);
  }

  function place(id) {
    selected = id;
    const strip=$('.destinations');
    const chosen=$('[data-destination='+id+']');
    strip.scrollLeft = chosen.offsetLeft - (strip.clientWidth-chosen.offsetWidth)/2;
    $('.hero').dataset.place=id;
    const {name,capital,pin} = currentPlace();
    for (const btn of all('[data-destination]')) {
      btn.setAttribute('aria-pressed',String(btn.dataset.destination === id));
    }
    $('.location').href='places/'+id.toLowerCase()+'/#landmark';
    $('.location span').textContent = labels.scenes[featured.indexOf(id)] + ', ' + name;
    phone('.place-menu span').textContent = name;
    const marker = phone('.marker');
    marker.style.left = pin[0]+'%';
    marker.style.top = pin[1]+'%';
    phone('.marker-flag').textContent = flag(id);
    phone('.marker strong').textContent = capital;
    phone('.mini-art img').src = imagePath(id);
    phone('.mini-art b').textContent = name;
    phone('.mini-detail small').textContent = nameOfSeat(id);
    phone('.mini-detail b').textContent = capital;
    setSaveButton(phone('.save-place'),id);
    paint();
    tab('explore');
  }

  function tab(name) {
    activeTab = name;
    for (const el of all('[data-panel]')) el.hidden = el.dataset.panel !== name;
    for (const btn of all('[data-tab]')) btn.setAttribute('aria-pressed',String(btn.dataset.tab === (name === 'choose' ? 'explore' : name)));
    if (name==='learn') {
      lessonIndex = featured.indexOf(selected);
      lesson();
    }
    if (name==='challenge' || name==='profile') scoreLabels();
  }

  function lesson() {
    const {id, name, capital} = byID.get(featured[lessonIndex]);
    phone('.lesson-art').src = imagePath(id);
    phone('.lesson-question').textContent = name + ' · ' + nameOfSeat(id) + ' ?';
    const box = phone('.mini-answers');
    box.replaceChildren();
    phone('.learn-next').disabled = true;
    const others = shuffle(featured.filter(code=>code!==id)).slice(0,3);
    for(const code of shuffle([...others,id])) {
      const choice = document.createElement('button');
      choice.textContent = byID.get(code).capital;
      choice.onclick = () => {
        geo.cue(code===id?'right':'wrong');
        for (const option of box.children) {
          option.disabled = true;
          if (option.textContent === capital) {
            option.textContent = '✓ ' + capital;
            option.classList.add('right');
          } else if (option===choice) {
            option.textContent = '× ' + choice.textContent;
            option.classList.add('wrong');
          }
        }
        phone('.lesson-question').textContent = name + ' · ' + capital + ' · ' + continents[byID.get(id).area];
        phone('.learn-next').disabled = false;
        phone('.learn-next').focus({preventScroll:true});
      };
      box.append(choice);
    }
  }

  phone('.learn-next').onclick = () => {
    lessonIndex = (lessonIndex+1)%featured.length;
    lesson();
    phone('.mini-answers button').focus({preventScroll:true});
  };
  phone('.practice').onclick = () => tab('learn');
  phone('.map').onclick = phone('.place-menu').onclick = () => tab('choose');
  phone('.save-place').onclick = () => geo.toggle(selected);
  phone('[data-inspect]').onclick = () => showCard(selected,featured);
  phone('[data-saved]').onclick = () => jumpToCards(true);
  phone('.phone-link').onclick = e => { e.preventDefault(); jumpToCards(false); };
  for (const btn of all('[data-tab]')) btn.onclick = () => tab(btn.dataset.tab);
  for (const btn of all('[data-place]')) btn.onclick = () => place(btn.dataset.place);
  for (const btn of all('[data-destination]')) btn.onclick = () => place(btn.dataset.destination);
  for (const [selector,delta] of [['.back-place',-1],['.forward-place',1]]) {
    const button=$(selector);
    button.hidden=false;
    button.onclick=()=>place(featured[(featured.indexOf(selected)+delta+featured.length)%featured.length]);
  }
  device.addEventListener('keydown', e => {
    if (e.key === 'Escape' && activeTab === 'choose') {
      tab('explore');
      phone('.place-menu').focus();
    }
  });

  function swipe(node, shift) {
    let start;
    node.addEventListener('touchstart', e => { start = e.touches.length===1 ? e.touches[0] : null; }, {passive:true});
    node.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX-start.clientX;
      const dy = e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(dy)) shift(dx<0 ? 1 : -1);
      start = null;
    });
  }
  swipe(phone('.explore-view'), delta=>place(featured[(featured.indexOf(selected)+delta+featured.length)%featured.length]));
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

  const search = $('.catalog-search input',gallery);
  const region = $('.filters select');
  const savedFilter = $('.saved-filter');
  const list = $('.postcards');
  const more = $('.more');
  const language = document.documentElement.lang;
  const fold = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const index = catalog.map(p=>({
    id:p.id, name:p.name,
    terms:[p.name,p.capital,p.alias].filter(Boolean).map(fold)
  })).sort((a,b)=>a.name.localeCompare(b.name,language));
  function relevance(row, query) {
    if (row.terms.includes(query)) return 0;
    if (row.id.toLowerCase()===query) return 1;
    if (row.terms.some(term=>term.startsWith(query))) return 2;
    return 3;
  }
  let savedOnly = false;
  let matches = [];
  let route = [];
  let cardID;

  function jumpToCards(onlySaved) {
    search.value = region.value = '';
    savedOnly = onlySaved;
    refresh();
    geo.navigate('postcards');
    (onlySaved ? savedFilter : search).focus({preventScroll:true});
  }

  function refresh(keepCount = false) {
    const count = keepCount ? Math.max(8,list.childElementCount) : 8;
    const query = fold(search.value);
    const saved = geo.saved();
    matches = index.filter(row=> {
      const item = byID.get(row.id);
      return (!savedOnly || saved.has(row.id)) &&
        (!region.value || String(item.area)===region.value) &&
        (!query || row.terms.some(term=>term.includes(query)) || row.id.toLowerCase()===query);
    });
    // A precise local name like German “Island” should precede partial English aliases.
    if (query) matches.sort((a,b)=>relevance(a,query)-relevance(b,query));
    matches = matches.map(x=>x.id);
    $('.total').textContent = matches.length+' / '+catalog.length;
    savedFilter.setAttribute('aria-pressed',String(savedOnly));
    $('.empty').hidden = matches.length > 0;
    $('.empty p').textContent = savedOnly && !saved.size ? labels.noSaved : labels.noResults;
    list.replaceChildren();
    append(count);
  }

  function append(amount) {
    const start = list.childElementCount;
    const ids = geo.saved();
    for (const id of matches.slice(start,start+amount)) {
      const item = byID.get(id);
      const button = document.createElement('button');
      const img = new Image();
      const title = document.createElement('span');
      img.alt = '';
      img.loading = 'lazy';
      img.src = imagePath(id);
      title.textContent = item.name;
      button.dataset.card = id;
      button.append(img,title);
      if (ids.has(id)) button.append($('svg',savedFilter).cloneNode(true));
      button.onclick = () => showCard(id,matches);
      list.append(button);
    }
    more.hidden = list.childElementCount>=matches.length;
  }

  function showCard(id,ids) {
    cardID = id;
    route = ids;
    const item = byID.get(id);
    $('.postcard-art').src = imagePath(id);
    $('#card-title').textContent = item.name;
    $('.kicker',viewer).textContent = continents[item.area];
    $('.card-heading p').textContent = item.capital ? nameOfSeat(id)+' · '+item.capital : '';
    $('.counter',viewer).textContent = (route.indexOf(id)+1)+' / '+route.length;
    $('.controls',viewer).hidden = route.length<2;
    $('.place-link').href='places/'+id.toLowerCase()+'/';
    $('.visit').hidden = !featured.includes(id);
    setSaveButton($('.save-place',viewer),id);
    if (!viewer.open) viewer.showModal();
  }
  function advance(delta) {
    if(route.length>1)showCard(route[(route.indexOf(cardID)+delta+route.length)%route.length],route);
  }
  $('.visit').onclick = () => {
    viewer.close();
    place(cardID);
    geo.navigate('home');
    phone('.place-menu').focus({preventScroll:true});
  };
  $('.save-place',viewer).onclick = () => geo.toggle(cardID);
  $('.previous',viewer).onclick = () => advance(-1);
  $('.next',viewer).onclick = () => advance(1);
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight')advance(1);
    if(e.key==='ArrowLeft')advance(-1);
  });
  swipe($('.postcard-art'),advance);
  search.addEventListener('input',()=>refresh());
  region.onchange = () => refresh();
  savedFilter.onclick = () => {savedOnly=!savedOnly; refresh();};
  $('.empty button').onclick = () => jumpToCards(false);
  more.onclick = () => {
    const start = list.childElementCount;
    append(12);
    list.children[start]?.focus({preventScroll:true});
  };
  function updateProgress() {
    scoreLabels();
    if (viewer.open) setSaveButton($('.save-place',viewer),cardID);
    if (savedOnly) refresh(true);
    else {
      const saved = geo.saved();
      for (const btn of list.children) {
        const icon = $('svg',btn);
        if (!saved.has(btn.dataset.card)) icon?.remove();
        else if (!icon) btn.append($('svg',savedFilter).cloneNode(true));
      }
    }
  }
  document.addEventListener('progresschange',updateProgress);
  window.addEventListener('pageshow',updateProgress);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) scoreLabels();});
  setInterval(scoreLabels,60000);
  place(selected);
  scoreLabels();
  refresh();
  $('.static-preview').hidden = true;
  device.hidden = $('.destinations').hidden = gallery.hidden = false;
  if (location.hash==='#postcards') gallery.scrollIntoView({behavior:'instant'});
})();
