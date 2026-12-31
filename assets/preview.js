(() => {
  const root = document.documentElement;
  const showcase = document.querySelector('.showcase');
  const choices = [...document.querySelectorAll('input[name=device]')];
  const screens = [...document.querySelectorAll('[data-screen]')];
  const viewer = document.querySelector('.viewer');
  const pathPreview = document.getElementById('path');
  const viewport = viewer.querySelector('.viewport');
  const zoom = viewport.querySelector('button');
  const photo = zoom.querySelector('img');
  let opened;

  // iPadOS can request desktop pages and identify itself as a touch-capable Mac.
  // Choose only on arrival. Later resizes must preserve the visitor's selection.
  const ipad = /iPad/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !/iPhone/.test(navigator.userAgent));
  const requested = new URL(location.href).searchParams.get('device');
  const initial = choices.find(input => input.value === requested) ||
    choices.find(input => input.value === (ipad ? 'ipad' : 'iphone'));
  initial.checked = true;
  let explicitDevice = initial.value === requested;
  const duo = showcase.querySelector('.duo');
  const foldButton = showcase.querySelector('.fold-control');
  const fullFold = viewer.querySelector('.fold-control');
  let folded = new URL(location.href).searchParams.get('fold') === 'closed';
  function compactDuo() {
    return selected() === 'duo' && folded;
  }
  function setDevice(url) {
    url.searchParams.set('device',selected());
    if (compactDuo()) url.searchParams.set('fold','closed');
    else url.searchParams.delete('fold');
  }
  function showFoldControls() {
    foldButton.hidden = selected() !== 'duo';
    fullFold.hidden = opened !== duo;
    for (const button of [foldButton,fullFold]) {
      button.querySelector('span').textContent = folded ? foldButton.dataset.open : foldButton.dataset.close;
    }
  }

  const share = document.querySelector('.share');
  const shareLink = document.querySelector('.share-link');
  const status = document.querySelector('.share-status');
  const canonical = shareLink.value;
  const shareLabel = share.title;
  let feedback, payload, nativeShare;
  function clearFeedback() {
    clearTimeout(feedback);
    status.textContent = '';
    shareLink.hidden = true;
  }
  function updateShare() {
    clearFeedback();
    const device = selected();
    const label = screens.find(link => link.dataset.view === device).dataset.screen;
    const url = new URL(canonical);
    setDevice(url);
    payload = {title:document.title + ' · ' + label, url:url.href};
    shareLink.value = payload.url;
    nativeShare = typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare(payload));
    share.title = (nativeShare ? shareLabel : share.dataset.copy) + ' · ' + label;
    share.setAttribute('aria-label', share.title);
    root.dataset.device = compactDuo() ? 'cover' : device;
    showFoldControls();
    // Keep auto-detection out of crawlable navigation. Share links still capture the screen.
    if (explicitDevice) {
      for (const link of document.querySelectorAll('header a, footer a')) link.search = url.search;
    }
  }
  updateShare();
  share.hidden = false;
  share.addEventListener('click', async () => {
    clearFeedback();
    const current = payload;
    try {
      if (nativeShare) {
        await navigator.share(current);
        return;
      }
      await navigator.clipboard.writeText(current.url);
      if (current !== payload) return;
      status.textContent = share.dataset.copied;
      feedback = setTimeout(() => { status.textContent = ''; }, 2500);
    } catch (error) {
      if (error.name === 'AbortError' || current !== payload) return;
      shareLink.hidden = false;
      shareLink.focus();
      shareLink.select();
    }
  });

  // A postcard can open above either the passport viewer or the collection list.
  const stamps = document.querySelector('.stamps');
  let albumPage=0;
  const fullScreen = viewer.querySelector('.full-screen');
  const postcard = document.querySelector('.postcard');
  const cardImage = postcard.querySelector('.postcard-body > img');
  const gift = postcard.querySelector('.souvenir');
  const sendCard = postcard.querySelector('.send-card');
  const cardLabel = sendCard.title;
  const cardStatus = postcard.querySelector('.card-status');
  const cardLink = postcard.querySelector('.card-url');
  let activeCard;

  // One visible dialog per history entry. Retain the parent’s actual DOM,
  // focus and scroll position when following a stamp or opening the wardrobe.
  const trail = [];
  let restoring = false, goingBack = false;
  const routeKeys = ['page','lesson','paint','preview','postcard','fact','flight','look','to','region','layer','place','card'];
  function clearRoute(url) {
    for (const key of routeKeys) url.searchParams.delete(key);
    return url;
  }
  function previewURL(dialog, base) {
    const url = clearRoute(new URL(base));
    if (dialog === postcard) {
      url.searchParams.set('postcard', activeCard.id);
      return url;
    }
    const type = dialog === viewer ? opened.dataset.view : dialog.id;
    setDevice(url);
    url.searchParams.set('preview', type === 'book' ? 'passport' : type);
    if ((type==='book'||type==='passport') && albumPage) url.searchParams.set('page','2');
    if (dialog.id === 'postcards') postcards.link(url);
    if (dialog === wardrobe) {
      url.searchParams.set('look',wardrobe.querySelector(':checked')?.value || 'original');
    }
    if (dialog === journal) url.searchParams.set('flight',journal.querySelector(':checked').value);
    if (dialog === widgets) url.searchParams.set('fact',facts[factIndex].dataset.factId);
    if (dialog.id === 'boarding') boarding.link(url);
    if (dialog === study) {
      if (layer.value !== 'regions') url.searchParams.set('layer',layer.value);
      if (region.value) url.searchParams.set(layer.value === 'regions' ? 'region' : 'place',region.value);
    }
    return url;
  }
  function refreshRoute() {
    const dialog = trail.at(-1)?.dialog;
    if (!dialog || dialog === postcard) return;
    const url = previewURL(dialog,location.href);
    if (url.href !== location.href) history.replaceState(history.state,'',url);
    const button = dialog.querySelector('.send-preview');
    button.title = (typeof navigator.share === 'function' ? button.dataset.label : share.dataset.copy)
      + ' · ' + dialog.querySelector('h2').textContent;
    button.setAttribute('aria-label',button.title);
    dialog.querySelector('.preview-url').hidden = true;
    dialog.querySelector('.preview-feedback').textContent = '';
  }
  function openPreview(dialog,card) {
    silence();
    if (dialog.id === 'book' && !dialog.querySelector('[data-stamp]')) {
      for(const selector of ['.spread','.page-tools']){
        dialog.querySelector(selector).replaceWith(document.querySelector('.wide-book '+selector).cloneNode(true));
      }
    }
    const parent = trail.at(-1);
    if (parent) {
      parent.scroll = parent.dialog.scrollTop;
      parent.focus = document.activeElement;
      parent.dialog.close();
    }
    const level = restoring ? history.state.geoPreview : (parent?.level || 0) + 1;
    trail.push({dialog,level});
    dialog.showModal();
    if (dialog.id === 'postcards') postcards.show(card);
    dialog.scrollTop = 0;
    pause();
    if (dialog === journal) showFlight();
    if (dialog === wardrobe) dressPip();
    if (dialog === practice) resetQuestion();
    if (dialog === pathPreview) showPath();
    if (dialog.id === 'boarding') boarding.show(card);
    if (dialog === mapFlight) movie.poster = movie.dataset.poster;
    if (dialog === meet) prepareGreeting();
    if (!restoring) history.pushState({geoPreview:level},'',previewURL(dialog,location.href));
    refreshRoute();
  }
  function requestBack(event) {
    event.preventDefault();
    if (goingBack || !trail.length) return;
    goingBack = true;
    history.back();
  }
  window.addEventListener('popstate', event => {
    goingBack = false;
    const level = event.state?.geoPreview || 0;
    const current = trail.at(-1)?.level || 0;
    if (level > current) {
      restoring = true;
      openIncoming(new URL(location.href).searchParams);
      restoring = false;
      return;
    }
    if (level === current) return;
    silence();
    while (trail.length && trail.at(-1).level > level) {
      const {dialog} = trail.pop();
      if (dialog.id === 'postcards') postcards.clear();
      if (dialog.id === 'boarding') boarding.cancel();
      dialog.close();
      if (dialog === viewer) {
        fullScreen.querySelector('.stamps')?.remove();
        photo.removeAttribute('src');
        opened = null;
      }
      if (dialog === postcard) {
        activeCard = null;
        cardImage.removeAttribute('src');
      }
    }
    const parent = trail.at(-1);
    if (parent) {
      parent.dialog.showModal();
      parent.dialog.scrollTop = parent.scroll;
      parent.focus?.focus({preventScroll:true});
      if (parent.dialog === journal) showFlight(false);
      refreshRoute();
    } else if (level) {
      // A reload can leave a valid history entry without an in-memory parent.
      restoring = true;
      openIncoming(new URL(location.href).searchParams);
      restoring = false;
    } else {
      updateMotion();
      rememberDevice();
    }
  });

  for (const dialog of document.querySelectorAll('dialog')) {
    if (!dialog.showModal) continue;
    for (const trigger of document.querySelectorAll('button[aria-controls="' + dialog.id + '"]')) {
      trigger.disabled = false;
      if (!trigger.matches('.card-lesson,.map-lesson')) trigger.hidden = false;
    }
    dialog.addEventListener('cancel',requestBack);
    dialog.addEventListener('submit',requestBack);
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target === viewport) requestBack(event);
    });
    const button = dialog.querySelector('.send-preview');
    if (!button) continue;
    button.dataset.label = button.getAttribute('aria-label');
    const message = dialog.querySelector('.preview-feedback');
    const fallback = dialog.querySelector('.preview-url');
    let timer;
    button.addEventListener('click',async () => {
      const link = {title:'GeoLogic · ' + dialog.querySelector('h2').textContent,
        url:previewURL(dialog,canonical).href};
      message.textContent = '';
      fallback.hidden = true;
      try {
        if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(link))) {
          await navigator.share(link);
          return;
        }
        await navigator.clipboard.writeText(link.url);
        clearTimeout(timer);
        message.textContent = share.dataset.copied;
        timer = setTimeout(() => { message.textContent = ''; },2500);
      } catch (error) {
        if (error.name === 'AbortError' || !dialog.open) return;
        fallback.value = link.url;
        fallback.hidden = false;
        fallback.focus();
        fallback.select();
      }
    });
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest('button[aria-haspopup="dialog"][aria-controls]');
    if (trigger) {
      const dialog = document.getElementById(trigger.getAttribute('aria-controls'));
      if (dialog === wardrobe) selectLook(root.dataset.outfit);
      if (dialog.id === 'boarding') {
        return openPreview(dialog,{paint:trigger.hasAttribute('data-paint'),to:trigger.dataset.lesson,lesson:!!trigger.dataset.lesson});
      }
      openPreview(dialog,trigger.classList.contains('customize') ? activeCard.id : undefined);
      // Only a deliberate tap can start the greeting. Shared links stay paused.
      if (dialog === meet && !reduced.matches) greeting.play().catch(()=>{});
    }
  });

  // Prepare a JPEG while the postcard is visible. Sharing must start directly
  // from a tap to keep Safari's user activation. No image is uploaded here.
  async function preparePicture(card, id) {
    try {
      await cardImage.decode();
      if (activeCard !== card) return;
      const canvas = document.createElement('canvas');
      canvas.width = cardImage.naturalWidth;
      canvas.height = cardImage.naturalHeight;
      canvas.getContext('2d').drawImage(cardImage, 0, 0);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.94));
      if (!blob || activeCard !== card) return;
      const file = new File([blob], 'GeoLogic-' + id + '.jpg', {type:blob.type});
      if (navigator.canShare({files:[file]})) card.file = file;
    } catch { /* Link sharing remains available if image export fails. */ }
    finally { if (activeCard === card) sendCard.disabled = false; }
  }

  const mapSection = document.getElementById('discovery');
  const {destinations} = JSON.parse(mapSection.querySelector('.map-data').content.textContent);
  const atlas = new Map(destinations.map(item=>[item.id,item]));
  const profile = postcard.querySelector('.card-profile');
  const cardLesson = postcard.querySelector('.card-lesson');
  function showCard(id) {
    const place = atlas.get(id);
    if (!place) return;
    const {name:country,scene,pin,area,continent,capital} = place;
    const stamp = cards.get(id);
    const picture = new URL(mapSection.dataset.assets+'cards/'+id+'.webp',document.baseURI);
    profile.replaceChildren();
    function row(name,value) {
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=name;
      dd.textContent=value;
      profile.append(dt,dd);
    }
    row(capital ? profile.dataset.capital : profile.dataset.reference,pin);
    if (area) row(profile.dataset.area,area.toLocaleString(root.lang)+' km²');
    cardLesson.hidden=!boarding.valid(id);
    cardLesson.dataset.lesson=id;
    postcard.querySelector('.customize').hidden=!stamp;
    const url = new URL(canonical);
    url.searchParams.set('postcard', id);
    const link = {title:'GeoLogic · ' + country, url:url.href};
    const canShare = typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(link));
    activeCard = {link,canShare,id};
    boarding.postcard(id);
    cardLink.value = link.url;
    cardLink.hidden = true;
    cardStatus.textContent = '';
    cardImage.src = picture.href;
    cardImage.alt = scene;
    document.getElementById('postcard-title').textContent = country;
    document.getElementById('postcard-fact').textContent = stamp?.dataset.fact || scene+' · '+continent;
    gift.hidden=!stamp;
    if (stamp) {
      gift.querySelector('h3').textContent = stamp.dataset.gift;
      const [regular,gold] = gift.querySelectorAll('img');
      regular.src = new URL('../previews/gift-' + id + '.webp', picture);
      gold.src = new URL('../previews/gift-' + id + '-gold.webp', picture);
    }
    sendCard.title = (canShare ? cardLabel : share.dataset.copy) + ' · ' + country;
    sendCard.setAttribute('aria-label', sendCard.title);
    sendCard.disabled = canShare && typeof navigator.canShare === 'function';
    openPreview(postcard);
    if (sendCard.disabled) preparePicture(activeCard, id);
  }

  sendCard.addEventListener('click', async () => {
    const card = activeCard;
    cardLink.hidden = true;
    cardStatus.textContent = '';
    try {
      if (card.canShare) {
        await navigator.share(card.file ? {files:[card.file]} : card.link);
      } else {
        await navigator.clipboard.writeText(card.link.url);
        if (activeCard === card) cardStatus.textContent = share.dataset.copied;
      }
    } catch (error) {
      if (error.name === 'AbortError' || activeCard !== card) return;
      cardLink.hidden = false;
      cardLink.focus();
      cardLink.select();
    }
  });

  if (postcard.showModal) {
    const arrival=mapSection.querySelector('.map-open');
    arrival.onclick=()=>showCard(arrival.dataset.destination);
    for (const stamp of document.querySelectorAll('[data-stamp]')) stamp.setAttribute('aria-haspopup', 'dialog');
    document.addEventListener('click', event => {
      const stamp = event.target.closest('[data-stamp]');
      if (!stamp || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showCard(stamp.dataset.stamp);
    });
  }

  // Open the same selection when Overview is reached from Support or Privacy.
  function rememberDevice() {
    const url = new URL(location.href);
    setDevice(url);
    if (url.href !== location.href) {
      history.replaceState(history.state,'',url);
    }
    updateShare();
    updateScreens();
  }

  function selected() {
    return choices.find(input => input.checked).value;
  }

  // Keep the full-size file on the link. Only request the visible thumbnails.
  for (const link of screens) {
    link.dataset.light = link.getAttribute('href');
    link.draggable = false;
    const image = new Image();
    image.draggable = false;
    image.alt = link.dataset.alt;
    image.decoding = 'async';
    if (link.classList.contains('device')) image.fetchPriority = 'high';
    link.prepend(image);
  }

  function updateScreens() {
    const dark = root.dataset.theme === 'dark';
    for (const link of screens) {
      const cover = link === duo && folded;
      let source = cover ? link.dataset.cover : link.dataset.light;
      if(link.dataset.view==='passport' && albumPage) source=source.replace('-passport.webp','-passport-2.webp');
      const file = source.replace('.webp', dark && !link.hasAttribute('data-lounge') ? '-dark.webp' : '.webp');
      link.setAttribute('href', file);
      if (link === duo) {
        link.querySelector('img').alt = cover ? link.dataset.compact : link.dataset.alt;
        if (opened === link) photo.alt = link.querySelector('img').alt;
      }
      const active = link.classList.contains('device') ? link.dataset.view === selected()
        : storyVisible && (selected() === 'iphone' || compactDuo());
      if (!active) continue;
      const image = link.querySelector('img');
      const thumbnail = file.replace('/screens/', '/screens/small/');
      if (image.getAttribute('src') !== thumbnail) image.src = thumbnail;
    }
    if (opened && viewer.open && photo.src !== opened.href) photo.src = opened.href;
  }

  let storyVisible = false;
  const story = new IntersectionObserver(([entry]) => {
    storyVisible = entry.isIntersecting;
    if (storyVisible) updateScreens();
  }, {rootMargin:'360px 0px'});
  story.observe(document.querySelector('.pip-screens'));
  new MutationObserver(updateScreens).observe(root, {attributeFilter:['data-theme']});
  updateScreens();
  window.addEventListener('pageshow', () => {
    updateScreens();
    updateShare();
  });

  function show(link) {
    opened = link;
    showFoldControls();
    document.getElementById('screen-title').textContent = link.dataset.screen;
    fullScreen.querySelector('.stamps')?.remove();
    if (link.dataset.view === 'passport') fullScreen.append(stamps.cloneNode(true));
    photo.src = link.href;
    photo.alt = link.querySelector('img').alt;
    zoom.setAttribute('aria-pressed', 'false');
    if (!viewer.open) openPreview(viewer);
    else refreshRoute();
  }

  if (viewer.showModal) {
    for (const link of screens) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        show(link);
      });
    }
    zoom.addEventListener('click', event => {
      const bounds = photo.getBoundingClientRect();
      const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
      const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
      const enlarge = zoom.getAttribute('aria-pressed') === 'false';
      zoom.setAttribute('aria-pressed', String(enlarge));
      if (enlarge) {
        zoom.style.setProperty('--zoom-width', Math.round(bounds.width * 1.7) + 'px');
        viewport.scrollLeft = x * photo.width - viewport.clientWidth / 2;
        viewport.scrollTop = y * photo.height - viewport.clientHeight / 2;
      }
    });
  }

  function step(direction) {
    const index = choices.findIndex(input => input.checked);
    const next = choices[(index + direction + choices.length) % choices.length];
    // The device controls are inert while the dialog is open.
    next.checked = true;
    next.dispatchEvent(new Event('change', {bubbles:true}));
  }

  for (const input of choices) input.addEventListener('change', () => {
    explicitDevice = true;
    if (viewer.open) {
      updateShare();
      updateScreens();
      show(screens.find(link => link.dataset.view === selected()));
    } else {
      rememberDevice();
      play('nod');
    }
  });

  function canBrowse() {
    return opened?.classList.contains('device') && zoom.getAttribute('aria-pressed') === 'false';
  }
  viewer.addEventListener('keydown', event => {
    if (!canBrowse() || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Preserve vertical page scrolling, pinch gestures and panning while zoomed.
  for (const area of [showcase, viewport]) {
    let start, swiped;
    area.addEventListener('pointerdown', event => {
      start = null;
      swiped = false;
      if (!event.isPrimary || event.button !== 0 || event.target.closest('.pip,.fold-control')) return;
      if (area === viewport && !canBrowse()) return;
      start = event;
      event.target.setPointerCapture(event.pointerId);
    });
    area.addEventListener('pointercancel', () => { start = null; });
    area.addEventListener('pointerup', event => {
      if (start?.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.clientX, dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < Math.max(42, Math.abs(dy) * 1.4)) return;
      swiped = true;
      step(dx < 0 ? 1 : -1);
    });
    area.addEventListener('click', event => {
      if (!swiped || !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
      swiped = false;
    }, true);
  }

  // The phone shows the two actual captured pages. The iPad and Duo
  // spread uses the same controls with five interactive stamps per page.
  function displayAlbum(page,area) {
    const direction=page-albumPage;
    albumPage=page;
    for(const book of document.querySelectorAll('.stamps,.spread')) {
      const phone=book.classList.contains('stamps');
      const controls=phone?book:book.nextElementSibling;
      const count=phone?4:5;
      for(const [i,link] of [...book.querySelectorAll('[data-stamp]')].entries()) {
        link.hidden=Math.floor(i/count)!==page;
        link.draggable=false;
      }
      if(!controls?.querySelector('[data-turn]'))continue;
      controls.hidden=false;
      for(const button of controls.querySelectorAll('[data-turn]')){
        button.hidden=false;
        button.setAttribute('aria-disabled',String(page===0 ? button.dataset.turn==='-1' : button.dataset.turn==='1'));
      }
      controls.querySelector('span').textContent=(page+1)+' / 2';
    }
    updateScreens();
    if(!area)return;
    if(viewer.open || document.getElementById('book').open)refreshRoute();
    const sheet=area.querySelector('.spread') || area.querySelector('img');
    if(!reduced.matches && sheet?.animate){
      sheet.animate([{transform:'perspective(800px) rotateY('+direction*28+'deg)',opacity:.5},{transform:'none',opacity:1}],
        {duration:270,easing:'ease-out'});
    }
  }
  displayAlbum(0);
  for(const area of document.querySelectorAll('.stamp-book,.wide-book,#book .sheet-content,.full-screen')){
    let start,swiped;
    const available=()=>area!==fullScreen || (opened?.dataset.view==='passport' && zoom.getAttribute('aria-pressed')==='false');
    function turn(by){
      const page=albumPage+by;
      if(page>=0 && page<=1)displayAlbum(page,area);
    }
    area.addEventListener('keydown',event=>{
      if(!available() || !['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();
      turn(event.key==='ArrowRight'?1:-1);
    });
    area.addEventListener('pointerdown',event=>{
      start=null;
      swiped=false;
      if(!available() || !event.isPrimary || event.button!==0)return;
      start=event;
      event.target.setPointerCapture(event.pointerId);
    });
    area.addEventListener('pointercancel',()=>{start=null});
    area.addEventListener('pointerup',event=>{
      if(start?.pointerId!==event.pointerId)return;
      const dx=event.clientX-start.clientX,dy=event.clientY-start.clientY;
      start=null;
      if(Math.abs(dx)<Math.max(32,Math.abs(dy)*1.5))return;
      swiped=true;
      turn(dx<0?1:-1);
    });
    area.addEventListener('click',event=>{
      if(swiped && event.detail){
        event.preventDefault();
        event.stopPropagation();
        swiped=false;
        return;
      }
      const arrow=event.target.closest('[data-turn]');
      if(arrow)turn(Number(arrow.dataset.turn));
    },true);
  }

  const pip = document.querySelector('.pip');
  const bird = pip.querySelector('img');
  let still = bird.src;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The two inside panels meet at the spine. The cover is the back of the
  // moving panel. Keep both captures out of the accessibility tree mid-turn.
  function foldDuo() {
    const image = duo.querySelector('img');
    const previous = image.src;
    folded = !folded;
    showcase.querySelector('.hinge')?.remove();
    if (viewer.open) {
      updateShare();
      updateScreens();
      show(duo);
      return;
    }
    rememberDevice();
    if (reduced.matches || !image.animate) return;
    const hinge = document.createElement('span');
    hinge.className = 'hinge';
    hinge.setAttribute('aria-hidden','true');
    const inner = folded ? previous : image.src;
    const outer = folded ? image.src : previous;
    const wing = document.createElement('span');
    hinge.style.backgroundImage = 'url("' + inner + '")';
    wing.style.setProperty('--inside','url("' + inner + '")');
    wing.style.setProperty('--outside','url("' + outer + '")');
    hinge.append(wing);
    showcase.append(hinge);
    const timing = {duration:540,easing:'ease-in-out',direction:folded?'normal':'reverse',fill:'both'};
    hinge.animate([{transform:'none'},{transform:'translateX(-50%) scale(1.05)'}],timing);
    const turn = wing.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],timing);
    turn.onfinish = () => hinge.remove();
  }
  for (const button of [foldButton,fullFold]) button.addEventListener('click',foldDuo);
  const clips = new Map();
  let visible = false, greeted = false, timer, url, sequence = 0;

  function pause() {
    clearTimeout(timer);
    sequence++;
    if (url) URL.revokeObjectURL(url);
    url = null;
    bird.src = still;
  }

  function scheduleBlink() {
    clearTimeout(timer);
    if (!reduced.matches && visible && !document.hidden) {
      timer = setTimeout(() => play('blink'), 8000 + Math.random() * 5000);
    }
  }

  // Each short animation plays once. Replays reuse the blob already in memory.
  async function play(name) {
    if (reduced.matches || document.hidden || !visible || document.querySelector('dialog[open]')) return;
    clearTimeout(timer);
    const request = ++sequence;
    if (!clips.has(name)) {
      clips.set(name, fetch(pip.dataset[name]).then(response => {
        if (!response.ok) throw new Error('Missing animation');
        return response.blob();
      }));
    }
    try {
      const clip = await clips.get(name);
      if (request !== sequence || viewer.open) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(clip);
      bird.src = url;
    } catch {
      clips.delete(name);
      if (request === sequence) bird.src = still;
    } finally {
      if (request === sequence) scheduleBlink();
    }
  }

  function updateMotion() {
    if (reduced.matches || document.hidden || !visible || document.querySelector('dialog[open]')) {
      pause();
    } else if (!greeted) {
      greeted = true;
      play('wave');
    } else {
      scheduleBlink();
    }
  }
  reduced.addEventListener('change', () => { greeted = false; updateMotion(); });
  document.addEventListener('visibilitychange', updateMotion);
  viewer.addEventListener('close', updateMotion);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(pip);

  const practice = document.getElementById('practice');
  const answers = [...practice.querySelectorAll('.answers button')];
  const coach = practice.querySelector('.coach p');
  const retry = practice.querySelector('.retry');
  function resetQuestion() {
    stopLine();
    for (const answer of answers) {
      answer.removeAttribute('aria-disabled');
      answer.removeAttribute('data-result');
    }
    coach.textContent = coach.dataset.prompt;
    retry.hidden = true;
  }
  for (const answer of answers) answer.addEventListener('click', () => {
    if (answer.hasAttribute('aria-disabled')) return;
    stopLine();
    const correct = answer.hasAttribute('data-correct');
    answer.dataset.result = correct ? 'right' : 'wrong';
    coach.textContent = correct ? coach.dataset.yes : answer.lastChild.textContent + ' · ' + coach.dataset.no;
    react(coach.parentElement,correct);
    answer.setAttribute('aria-disabled','true');
    if (correct) {
      for (const option of answers) option.setAttribute('aria-disabled','true');
      retry.hidden = false;
    }
  });
  retry.addEventListener('click', () => {
    resetQuestion();
    answers[0].focus();
  });

  // One picture per fact. Fetch the next localized widget only on request.
  const widgets = document.getElementById('widgets');
  const factButton = widgets.querySelector('.facts-widget');
  const facts = [...widgets.querySelectorAll('[data-fact-id]')];
  const factImage = factButton.querySelector('img');
  const factLabel = factImage.alt.split(' · ')[0];
  let factIndex = 0;
  function showFact(index) {
    factIndex = index;
    const fact = facts[index];
    factImage.src = fact.dataset.src;
    factImage.alt = factLabel + ' · ' + fact.textContent;
    document.getElementById('read-fact').textContent = fact.textContent;
  }
  factButton.addEventListener('click', () => {
    showFact((factIndex+1)%facts.length);
    refreshRoute();
  });

  const wardrobe = document.getElementById('wardrobe');
  const looks = [...wardrobe.querySelectorAll('input[name=look]')];
  const resetOutfit = wardrobe.querySelector('.reset-outfit');
  const defaults = {still:bird.src,alt:bird.alt,wave:pip.dataset.wave,nod:pip.dataset.nod,blink:pip.dataset.blink};
  function showOutfit() {
    const item = looks.find(input => input.value === root.dataset.outfit);
    const base = item && pip.dataset.outfits + item.value;
    for (const action of ['wave','nod','blink']) {
      pip.dataset[action] = item ? base + '-' + action + '.webp' : defaults[action];
    }
    still = item ? base + '.webp' : defaults.still;
    bird.alt = item ? 'Pip · ' + item.getAttribute('aria-label') : defaults.alt;
    practice.querySelector('.coach img').src = still;
    document.querySelector('#boarding .runway .aircraft image').setAttribute('href',still);
    clips.clear();
    greeted = false;
    pause();
    updateMotion();
  }
  function dressPip() {
    const choice = looks.find(input => input.checked);
    const room = wardrobe.querySelector('.dressing-room');
    room.querySelector('img').src = choice ? choice.nextElementSibling.src : defaults.still;
    room.querySelector('h3').textContent = choice ? choice.getAttribute('aria-label') : room.dataset.original;
    room.querySelector('p').textContent = choice ? choice.dataset.note : room.dataset.note;
    resetOutfit.hidden = !choice && !root.dataset.outfit;
  }
  function selectLook(look) {
    for (const input of looks) input.checked = input.value === look;
  }
  function wearLook(item) {
    document.dispatchEvent(new CustomEvent('outfitchange',{detail:item}));
    dressPip();
    refreshRoute();
  }
  wardrobe.addEventListener('click', event => {
    if (event.target.matches('input[name=look]')) wearLook(event.target.value);
  });
  resetOutfit.addEventListener('click', () => {
    selectLook('');
    wearLook('');
    looks[0].focus();
  });
  new MutationObserver(showOutfit).observe(root,{attributeFilter:['data-outfit']});
  selectLook(root.dataset.outfit);
  showOutfit();

  // Replay the app's curved route with a 4 × 3 sheet of native propeller frames.
  // Maps and frames are requested only after the visitor opens the journal.
  const journal = document.getElementById('journal');
  const canvas = journal.querySelector('canvas');
  const replay = journal.querySelector('.replay');
  const art = new Map();
  let animation, flightRequest = 0;
  function loadArt(src) {
    if (!art.has(src)) {
      const img = new Image();
      img.src = src;
      art.set(src, img.decode().then(() => img).catch(() => {
        art.delete(src);
        return null;
      }));
    }
    return art.get(src);
  }
  function stopFlight() {
    ++flightRequest;
    cancelAnimationFrame(animation);
  }
  async function showFlight(animate = true) {
    stopFlight();
    const request = flightRequest;
    const choice = journal.querySelector('input:checked');
    for (const route of journal.querySelectorAll('[data-route]')) route.hidden = route.dataset.route !== choice.value;
    replay.hidden = reduced.matches;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,420,238);
    const pilot = looks.find(input => input.value === root.dataset.outfit);
    const sheet = pilot ? pip.dataset.outfits + 'plane-' + pilot.value + '.webp' : canvas.dataset.frames;
    const [map,still,frames] = await Promise.all([loadArt(choice.dataset.map),loadArt(pilot ? pip.dataset.outfits + pilot.value + '.webp' : canvas.dataset.still),
      !animate || reduced.matches || document.hidden ? null : loadArt(sheet)]);
    if (request !== flightRequest || !journal.open) return;
    const [ax,ay,cx,cy,bx,by] = choice.dataset.path.split(' ').map(Number);
    const start = performance.now();
    function draw(now) {
      const t = frames ? Math.max(0,Math.min(1, (now-start)/2250)) : 1;
      const f = t*t*(3-2*t);
      // Split the quadratic at Pip's current position to trace the travelled portion.
      const qx = ax+(cx-ax)*f, qy = ay+(cy-ay)*f;
      const x = qx+(cx+(bx-cx)*f-qx)*f, y = qy+(cy+(by-cy)*f-qy)*f;
      ctx.clearRect(0,0,420,238);
      if (map) ctx.drawImage(map,0,0,420,238);
      ctx.beginPath();
      ctx.moveTo(ax,ay);
      ctx.quadraticCurveTo(cx,cy,bx,by);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffffab';
      ctx.setLineDash([4,5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(ax,ay);
      ctx.quadraticCurveTo(qx,qy,x,y);
      ctx.strokeStyle = '#ffda30';
      ctx.lineWidth = 3;
      ctx.stroke();
      for (const [px,py,color] of [[ax,ay,'white'],[bx,by,'#ffda30']]) {
        ctx.beginPath();
        ctx.arc(px,py,6,0,Math.PI*2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'white';
        ctx.stroke();
      }
      if (t < 1) {
        const i = Math.floor((now-start)*31*12/(2000*Math.PI)) % 12;
        ctx.drawImage(frames,176*(i%4),136*Math.floor(i/4),176,136,x-44,y-64,88,68);
        animation = requestAnimationFrame(draw);
      } else if (still) ctx.drawImage(still,x-34,y-66,68,72);
    }
    draw(start);
  }
  journal.addEventListener('change', () => { showFlight(); refreshRoute(); });
  journal.addEventListener('close', () => { if (!journal.open) stopFlight(); });
  replay.addEventListener('click', () => showFlight());
  reduced.addEventListener('change', () => { if (journal.open) showFlight(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && journal.open) showFlight(); });


  // The actual Explore recording plays only through the user's video controls.
  const mapFlight = document.getElementById('flight');
  const movie = mapFlight.querySelector('video');
  mapFlight.addEventListener('close', () => movie.pause());

  const study = document.getElementById('study');
  const map = study.querySelector('.study-map');
  const layer = study.querySelector('.layer-list select');
  const region = study.querySelector('.places-list select');
  const options = [...region.options].slice(1);
  const placeholder = region.options[0];
  const result = study.querySelector('.study-result');
  const startOver = study.querySelector('.study-reset');
  const explored = new Set();
  const labelPoints = {
    'IT-62':[150,140], 'IT-82':[176,286], rome:[156,153], bologna:[131,75],
    po:[113,59], tiber:[180,139], matterhorn:[65,30], etna:[218,277]
  };

  function paintMap(svg,mode,focus,visited) {
    svg.dataset.mapLayer = mode;
    for (const shape of svg.querySelectorAll('[data-area],[data-feature]')) {
      const id = shape.dataset.area || shape.dataset.feature;
      const active = (shape.dataset.layer || 'regions') === mode;
      shape.classList.toggle('seen',active && Boolean(visited?.has(id)));
      shape.classList.toggle('current',active && focus.includes(id));
    }
    // Keep place names on the teaching map only. The study map reveals one at a time.
    if (svg !== map) {
      svg.querySelectorAll('text').forEach(label=>label.remove());
      for (const id of focus) {
        const [x,y] = labelPoints[id];
        const label = document.createElementNS(svg.namespaceURI,'text');
        label.setAttribute('x',x);
        label.setAttribute('y',y);
        label.textContent = options.find(o=>o.value === id).text;
        svg.append(label);
      }
    }
  }
  function reveal(id) {
    region.value = id;
    const option = region.selectedOptions[0];
    if (!option || !option.value) region.value = '';
    else explored.add(id);
    paintMap(map,layer.value,[region.value],explored);
    result.querySelector('h3').textContent = region.value ? option.text : '';
    result.querySelector('p').hidden = !option?.dataset.seat;
    result.querySelector('strong').textContent = option?.dataset.seat || '';
    result.querySelector('.place-note').textContent = option?.dataset.note || '';
    result.querySelector('b').textContent = [...region.options].filter(o=>explored.has(o.value)).length;
    result.querySelector('em').textContent = region.options.length-1;
    startOver.hidden = !region.value;
    if (study.open) refreshRoute();
  }
  function setLayer(mode,id = '') {
    layer.value = mode;
    if (!layer.value) layer.value = 'regions';
    study.querySelector('.layer-list span').textContent = layer.selectedOptions[0].text;
    region.replaceChildren(placeholder,...options.filter(o=>(o.dataset.layer || 'regions') === layer.value));
    reveal(id);
  }
  map.addEventListener('click', event => {
    const target = event.target.closest('[data-area],[data-feature]');
    if (target) reveal(target.dataset.feature || target.dataset.area);
  });
  layer.addEventListener('change', () => setLayer(layer.value));
  region.addEventListener('change', () => reveal(region.value));
  startOver.addEventListener('click', () => {
    for (const item of region.options) explored.delete(item.value);
    reveal('');
    region.focus();
  });
  setLayer('regions');

  const {lessons,labels} = JSON.parse(pathPreview.querySelector('template').content.textContent);
  const layout = pathPreview.querySelector('.lesson-layout');
  const artwork = layout.querySelector('.lesson-art');
  const illustration = map.cloneNode(true);
  artwork.append(illustration);
  const panel = layout.querySelector('.lesson-body');
  const lessonTools = layout.querySelector('.lesson-tools');
  const next = layout.querySelector('.lesson-next');
  const progress = layout.querySelector('progress');
  const counter = layout.querySelector('.progress-label span');
  const studyLink = layout.querySelector('[aria-controls=study]');
  let lessonIndex = 0;
  function showPath() {
    if (!panel.childElementCount) teach();
  }
  function moveToStep() {
    pathPreview.scrollTop = 0;
    panel.querySelector('h3')?.focus({preventScroll:true});
  }
  function heading(title) {
    stopLine();
    lessonTools.hidden = true;
    const h = document.createElement('h3');
    h.tabIndex = -1;
    h.textContent = title;
    panel.replaceChildren(h);
  }
  function guidance(text) {
    const coach = document.createElement('div');
    coach.className = 'coach';
    const guide = practice.querySelector('.coach img').cloneNode();
    guide.src = still;
    const message = document.createElement('p');
    message.textContent = text;
    coach.append(guide,message);
    panel.append(coach);
  }
  function action(label,fn) {
    next.hidden = false;
    next.textContent = label;
    next.onclick = fn;
  }
  function illustrate(lesson) {
    const location = !lesson || lesson.layer === 'location';
    artwork.querySelector('picture').hidden = !location;
    illustration.classList.toggle('concealed',location);
    if (!location) paintMap(illustration,lesson.layer,lesson.focus);
    studyLink.hidden = !lesson;
    if (lesson) studyLink.onclick = () => setLayer(location?'regions':lesson.layer,lesson.focus[0]);
  }
  function teach() {
    const lesson = lessons[lessonIndex];
    stopLine();
    artwork.classList.remove('trying');
    illustration.querySelector('[data-result]')?.removeAttribute('data-result');
    artwork.querySelector('.europe-test')?.remove();
    artwork.onclick = null;
    pathPreview.classList.remove('checking');
    illustrate(lesson);
    progress.max = lessons.length;
    progress.value = lessonIndex;
    counter.textContent = count(labels.steps,lessonIndex+1,lessons.length);
    heading(lesson.title);
    guidance(lesson.tip);
    lessonTools.hidden = false;
    action(labels.checkStep,startRound);
    moveToStep();
  }
  function count(label,n,total) {
    return label.replace('{n}',n).replace('{total}',total);
  }
  function shuffle(items) {
    const order = items.slice();
    for (let i=order.length-1; i>0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
    return order;
  }
  function startRound() {
    const lesson = lessons[lessonIndex];
    const questions = lesson.questions;
    pathPreview.classList.add('checking');
    studyLink.hidden = true;
    progress.max = questions.length;
    function ask(index) {
      next.hidden = true;
      progress.value = index;
      counter.textContent = count(labels.questionCount,index+1,questions.length);
      const {prompt,answers} = questions[index];
      heading(prompt);
      const list = document.createElement('div');
      list.className = 'answers';
      panel.append(list);
      for (const answer of shuffle(answers)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = answer;
        list.append(button);
        button.addEventListener('click', () => {
          if (button.hasAttribute('aria-disabled')) return;
          const right = answer === answers[0];
          progress.value = index+1;
          for (const option of list.children) {
            option.setAttribute('aria-disabled','true');
            if (option.textContent === answers[0]) option.dataset.result = 'right';
            else if (option === button) option.dataset.result = 'wrong';
          }
          guidance(right ? labels.correct : labels.missed.replace('{answer}',answers[0]));
          react(panel.querySelector('.coach'),right);
          if (!right) action(labels.tryStep,teach);
          else if (index+1 < questions.length) action(labels.nextCheck,()=>ask(index+1));
          else if (lessonIndex+1 < lessons.length) action(labels.nextStep,()=>{ lessonIndex++; teach(); });
          else action(labels.boardingPass,()=>{
            lessonIndex = 0;
            teach();
            openPreview(document.getElementById('boarding'),{to:'IT'});
          });
          next.focus({preventScroll:true});
          next.scrollIntoView({block:'nearest'});
        });
      }
      moveToStep();
    }
    ask(0);
  }
  const cards = new Map([...document.querySelectorAll('.wide-book [data-stamp]')].map(link => [link.dataset.stamp,link]));

  // Match incoming links only against choices and artwork on this page.
  // No media is loaded on arrival. The native player also provides captions
  // in fullscreen, and a still poster and transcript for Reduce Motion.
  const meet = document.getElementById('meet');
  const greeting = meet.querySelector('video');
  const iceCaption = meet.querySelector('.ice-caption');
  const iceTrack = greeting.querySelector('track');
  function showCaption() {
    const track = iceTrack.track;
    const cue = track.mode==='hidden' && track.activeCues?.[0];
    iceCaption.textContent = cue && !greeting.ended ? cue.text : iceCaption.dataset.intro;
  }
  // Keep the text clear of Pip and the player's transport controls inline.
  // Safari on iPhone can use its own fullscreen presentation.
  function fullscreenCaptions(full) {
    if (iceTrack.track.mode==='disabled') return;
    iceTrack.track.mode = full ? 'showing' : 'hidden';
    showCaption();
  }
  iceTrack.track.addEventListener('cuechange',showCaption);
  greeting.addEventListener('ended',showCaption);
  greeting.addEventListener('webkitbeginfullscreen',()=>fullscreenCaptions(true));
  greeting.addEventListener('webkitendfullscreen',()=>fullscreenCaptions(false));
  document.addEventListener('fullscreenchange',()=>{
    if (meet.open) fullscreenCaptions(document.fullscreenElement===greeting);
  });
  function prepareGreeting() {
    if (!greeting.hasAttribute('src')) {
      greeting.poster = greeting.dataset.poster;
      iceTrack.src = iceTrack.dataset.src;
      greeting.src = greeting.dataset.src;
      iceTrack.track.mode = 'hidden';
    }
    greeting.currentTime = 0;
    iceCaption.textContent = iceCaption.dataset.intro;
    meet.querySelector('details').open = reduced.matches;
  }

  const voiceData = document.querySelector('.voice-data');
  const words = voiceData.dataset;
  const lines = JSON.parse(voiceData.content.textContent);
  const sound = {voice:false,effects:false};
  const speech = new Audio(), effect = new Audio();
  effect.volume = .4;
  let stopLine = ()=>{};
  function silence() {
    stopLine();
    greeting.pause();
    for (const button of document.querySelectorAll('.speaker[aria-expanded=true]')) button.click();
  }
  window.addEventListener('pagehide',silence);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) silence(); });
  reduced.addEventListener('change',silence);

  for (const sheet of [practice,pathPreview]) {
    const actions = sheet.querySelector('.preview-actions');
    actions.prepend(document.querySelector('.sound-controls').content.cloneNode(true));
    const button = actions.querySelector('.speaker');
    const settings = actions.querySelector('.sound-panel');
    settings.id = sheet.id+'-audio';
    button.setAttribute('aria-controls',settings.id);
    button.addEventListener('click',()=>{
      settings.hidden = !settings.hidden;
      button.setAttribute('aria-expanded',String(!settings.hidden));
    });
    function dismiss(event) {
      if (!settings.hidden && !settings.contains(event.target) && !button.contains(event.target)) button.click();
    }
    sheet.addEventListener('click',dismiss);
    sheet.addEventListener('focusin',dismiss);
    sheet.addEventListener('cancel',event=>{
      if (settings.hidden) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      button.click();
      button.focus();
    },true);
    settings.addEventListener('change',event=>{
      const {name,checked} = event.target;
      sound[name] = checked;
      if (!sound.voice) speech.muted = true;
      if (!sound.effects) effect.pause();
      for (const input of document.querySelectorAll('.sound-panel input')) input.checked = sound[input.name];
      for (const icon of document.querySelectorAll('.speaker')) icon.classList.toggle('audible',sound.voice || sound.effects);
    });
  }

  function react(container,right,cue) {
    speak(container,right?'13':'14',null,cue || (right?'MapGood':'MapRetry'));
  }
  function speak(container,key,demo=null,cue='MapPick') {
    stopLine();
    const {cuts,text,frames} = lines[key];
    const pose = key==='13'?'yes':key==='14'?'retry':'show';
    const portrait = container.querySelector('img');
    const face = document.createElement('canvas');
    face.width = 132;
    face.height = 138;
    face.setAttribute('aria-hidden','true');
    const caption = document.createElement('span');
    caption.className = 'pip-caption';
    // Announce a full line once, independently of the visible cue changes.
    caption.setAttribute('aria-hidden','true');
    const spoken = document.createElement('span');
    spoken.className = 'sr-only';
    spoken.textContent = text.join(' ');
    const message = container.querySelector('p');
    const original = document.createElement('span');
    original.className = demo || container.parentElement.querySelector('.practice-pick') ? 'pip-tip' : 'pip-feedback';
    original.append(...message.childNodes);
    message.append(original,spoken,caption);
    portrait.after(face);
    const ctx = face.getContext('2d');
    let sprite, frame, last = -1, index = -1, ended = false;
    let start = performance.now(), audible = sound.voice;
    const finish = ()=>{
      ended = true;
      cancelAnimationFrame(frame);
      speech.pause();
      effect.pause();
      face.remove();
      caption.remove();
      spoken.remove();
      if (original.parentElement===message) message.replaceChildren(...original.childNodes);
      demo?.clear();
      stopLine = ()=>{};
    };
    stopLine = finish;
    if (!reduced.matches && ctx) {
      const outfit = looks.find(item=>item.value===root.dataset.outfit)?.value || 'pip';
      loadArt(words.base+outfit+'-'+pose+'.webp').then(img=>{ if (!ended) sprite = img; });
    }
    if (sound.effects) {
      effect.src = words.base+cue+'.wav';
      effect.play().catch(()=>{});
    }
    function silentClock() {
      if (ended) return;
      start = performance.now()-speech.currentTime*1000;
      audible = false;
    }
    if (audible) {
      speech.muted = false;
      speech.src = words.base+'PipLine'+key+'.wav';
      speech.play().catch(silentClock);
    }

    // Follow the recording, including stalls. Silent practice uses the same
    // timeline without a network request or access to any input device.
    function tick(now) {
      const time = audible ? speech.currentTime : Math.max(0,(now-start)/1000);
      if (audible && speech.error) silentClock();
      if (audible ? speech.ended : time>=frames.length/30) return finish();
      const cut = cuts.findLastIndex(t=>t<=time);
      if (cut!==index) {
        caption.textContent = text[cut];
        index = cut;
      }
      demo?.draw(time);
      if (sprite) {
        const mouth = Number(frames[Math.floor(time*30)] || 0);
        const cell = Math.min(23,Math.floor(time*12))*4+mouth;
        if (cell!==last) {
          ctx.clearRect(0,0,132,138);
          ctx.drawImage(sprite,(cell%8)*132,Math.floor(cell/8)*138,132,138,0,0,132,138);
          face.classList.add('painted');
          last = cell;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  // Reuse the study map for both the demonstration and unscored practice.
  const demos = {
    location:['07','IT'], regions:['08','IT-62'], cities:['09','bologna'],
    rivers:['10','po'], mountains:['11','matterhorn']
  };
  function demonstrate(lesson) {
    const {layer,focus} = lesson;
    const [,id] = demos[layer];
    const marker = document.createElementNS(illustration.namespaceURI,'circle');
    const river = illustration.querySelector('[data-feature=po] path');
    const picture = artwork.querySelector('picture');
    const fixed = reduced.matches;
    const clamp = value=>fixed ? 1 : Math.max(0,Math.min(1,value));
    let route;
    if (layer==='location') {
      picture.classList.add('flag');
    } else {
      paintMap(illustration,layer,layer==='cities'?focus:[id]);
      marker.classList.add('marker');
      marker.setAttribute('r',layer==='regions'?20:12);
      illustration.append(marker);
      if (layer==='rivers') {
        // The source is two polylines from the same junction. Join them
        // west to east so the dot follows the Po downstream.
        const [west,east] = river.getAttribute('d').slice(1).split('M');
        route = river.cloneNode();
        route.setAttribute('d','M'+west.split(' ').reverse().join(' ')+' '+east);
        route.classList.add('trace');
        river.after(route);
      }
    }
    const length = route?.getTotalLength();
    return {
      draw(time) {
        if (layer==='location') return;
        let x=156,y=167;
        if (layer==='cities') {
          const fraction = clamp((time-2.15)/1.62);
          x -= 25*fraction;
          y -= 78*fraction;
        } else if (route) {
          const distance = length*clamp(time/2.6);
          route.setAttribute('stroke-dasharray',distance+' '+length);
          ({x,y} = route.getPointAtLength(distance));
        } else if (layer==='mountains') {
          x = 49;
          y = 46;
        }
        marker.setAttribute('cx',x);
        marker.setAttribute('cy',y);
        if (!fixed) marker.setAttribute('r',(layer==='regions'?20:12)+3*Math.sin(time*5));
      },
      clear() {
        marker.remove();
        route?.remove();
        picture.classList.remove('flag');
        if (layer!=='location') paintMap(illustration,layer,focus);
      }
    };
  }
  lessonTools.querySelector('.show-me').addEventListener('click',()=>{
    stopLine();
    const lesson = lessons[lessonIndex];
    speak(panel.querySelector('.coach'),demos[lesson.layer][0],demonstrate(lesson));
  });

  // Use only outlines from the same map, leaving the flag and labels off.
  // The list remains usable even if the image cannot be retrieved.
  async function blankEurope(svg) {
    try {
      const file = await fetch(artwork.querySelector('img').src);
      if (!file.ok) return;
      const doc = new DOMParser().parseFromString(await file.text(),'image/svg+xml');
      const group = document.createElementNS(svg.namespaceURI,'g');
      group.setAttribute('transform','scale(.75 1) translate(-19250 -4750)');
      for (const shape of doc.querySelectorAll('path[data-country]')) {
        const path = document.createElementNS(svg.namespaceURI,'path');
        path.setAttribute('d',shape.getAttribute('d'));
        path.dataset.country = shape.dataset.country;
        group.append(path);
      }
      svg.append(group);
    } catch { /* The place picker works offline. */ }
  }

  lessonTools.querySelector('.try-map').addEventListener('click',()=>{
    const lesson = lessons[lessonIndex];
    const mode = lesson.layer, europe = mode==='location';
    const [,target] = demos[mode];
    stopLine();
    lessonTools.hidden = true;
    studyLink.hidden = true;
    counter.textContent = words.practice;
    artwork.classList.add('trying');
    const list = document.createElement('select');
    list.setAttribute('aria-label',words.pick);
    list.add(new Option(words.choose,''));
    let svg = illustration;
    if (europe) {
      artwork.querySelector('picture').hidden = true;
      svg = document.createElementNS(illustration.namespaceURI,'svg');
      svg.classList.add('europe-test');
      svg.setAttribute('viewBox','-2700 -1000 5400 2000');
      svg.setAttribute('preserveAspectRatio','xMidYMid slice');
      svg.setAttribute('aria-hidden','true');
      artwork.append(svg);
      blankEurope(svg);
      const countries = new Intl.DisplayNames(root.lang,{type:'region'});
      const nearby = ['IT','AT','FR','HR','CH','SI','GR','DE'];
      nearby.map(id=>new Option(countries.of(id),id))
        .sort((a,b)=>a.text.localeCompare(b.text,root.lang)).forEach(o=>list.add(o));
    } else {
      paintMap(svg,mode,[]);
      for (const option of options) {
        if ((option.dataset.layer || 'regions')===mode) list.add(new Option(option.text,option.value));
      }
    }
    heading(lesson.task);
    guidance(words.pick);
    const prompt = panel.querySelector('.coach p');
    const answer = document.createElement('label');
    answer.className = 'region-list practice-pick';
    const choice = document.createElement('span');
    choice.textContent = words.choose;
    choice.setAttribute('aria-hidden','true');
    answer.append(choice,list);
    panel.querySelector('.coach').before(answer);
    function pick(id) {
      if (!id) return;
      stopLine();
      const right = id===target;
      const previous = svg.querySelector('[data-result]');
      previous?.removeAttribute('data-result');
      const shape = [...svg.querySelectorAll('[data-country],[data-feature],[data-area]')]
        .find(s=>(s.dataset.country || s.dataset.feature || s.dataset.area)===id);
      if (shape) shape.dataset.result = right?'right':'wrong';
      list.value = id;
      const name = list.selectedOptions[0]?.text || new Intl.DisplayNames(root.lang,{type:'region'}).of(id);
      choice.textContent = name;
      prompt.textContent = name+' · '+(right ? labels.correct : lines['14'].text[1]);
      react(prompt.parentElement,right);
      if (right) {
        list.disabled = true;
        artwork.onclick = null;
        artwork.classList.remove('trying');
        next.focus({preventScroll:true});
      }
    }
    list.addEventListener('change',()=>pick(list.value));
    artwork.onclick = event=>{
      const hit = event.target.closest('[data-country],[data-feature],[data-area]');
      if (hit) pick(hit.dataset.country || hit.dataset.feature || hit.dataset.area);
    };
    action(words.back,teach);
    moveToStep();
  });

  const boarding = createBoardingPass({root,reduced,shuffle,refreshRoute});
  const postcards = createPostcards({root,loadArt,places:cards,refreshRoute});
  function openIncoming(params) {
    const incoming = params.get('postcard');
    const type = params.get('preview');
    if(type==='passport') displayAlbum(params.get('page')==='2'?1:0);
    if (incoming) {
      showCard(incoming);
      return;
    }
    const screen = screens.find(link => link.dataset.view === type);
    if (screen && !(type === 'passport' && selected() !== 'iphone' && !compactDuo())) {
      if (screen.classList.contains('device')) {
        explicitDevice = true;
        if (screen === duo) folded = params.get('fold') === 'closed';
        choices.find(option => option.value === type).checked = true;
        updateScreens();
        updateShare();
      }
      show(screen);
      return;
    }
    const panel = [...document.querySelectorAll('.sheet')].find(dialog => dialog.id === (type==='passport'?'book':type));
    if (!panel) return;
    if (panel === journal) {
      const flight = [...journal.querySelectorAll('[name=flight]')].find(input => input.value === params.get('flight'));
      if (flight) flight.checked = true;
    }
    if (panel === widgets) {
      const index = facts.findIndex(fact => fact.dataset.factId === params.get('fact'));
      if (index >= 0) showFact(index);
    }
    if (panel === wardrobe && params.has('look')) selectLook(params.get('look'));
    if (panel === study) setLayer(params.get('layer') || 'regions',params.get('region') || params.get('place') || '');
    openPreview(panel,panel.id === 'boarding' ? {to:params.get('to'),lesson:params.get('lesson')==='1',paint:params.get('paint')==='1'} : params.get('card'));
  }
  if (viewer.showModal) {
    const params = new URL(location.href).searchParams;
    if (params.has('preview') || params.has('postcard')) {
      restoring = Boolean(history.state?.geoPreview);
      if (!restoring) history.replaceState(history.state,'',clearRoute(new URL(location.href)));
      openIncoming(params);
      restoring = false;
    }
  }
})();
