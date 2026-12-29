(() => {
  const root = document.documentElement;
  const showcase = document.querySelector('.showcase');
  const choices = [...document.querySelectorAll('input[name=device]')];
  const screens = [...document.querySelectorAll('[data-screen]')];
  const viewer = document.querySelector('.viewer');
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
    url.searchParams.set('device', device);
    payload = {title:document.title + ' · ' + label, url:url.href};
    shareLink.value = payload.url;
    nativeShare = typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare(payload));
    share.title = (nativeShare ? shareLabel : share.dataset.copy) + ' · ' + label;
    share.setAttribute('aria-label', share.title);
    for (const link of document.querySelectorAll('.languages a')) link.search = url.search;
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
  const fullScreen = viewer.querySelector('.full-screen');
  const postcard = document.querySelector('.postcard');
  const cardImage = postcard.querySelector('.postcard-body > img');
  const gift = postcard.querySelector('.souvenir');
  const sendCard = postcard.querySelector('.send-card');
  const cardLabel = sendCard.title;
  const cardStatus = postcard.querySelector('.card-status');
  const cardLink = postcard.querySelector('.card-url');
  let activeCard;

  function openPreview(dialog) {
    dialog.showModal();
    dialog.scrollTop = 0;
    pause();
    if (dialog === journal) showFlight();
    if (dialog === wardrobe) dressPip();
  }

  for (const sheet of document.querySelectorAll('.sheet')) {
    if (!sheet.showModal) continue;
    for (const trigger of document.querySelectorAll('button[aria-controls="' + sheet.id + '"]')) {
      trigger.disabled = false;
      trigger.hidden = false;
    }
  }

  // The passport toolbar is available in both the thumbnail and its zoomed copy.
  document.addEventListener('click', event => {
    const trigger = event.target.closest('button[aria-haspopup="dialog"][aria-controls]');
    if (trigger) openPreview(document.getElementById(trigger.getAttribute('aria-controls')));
  });

  for (const dialog of document.querySelectorAll('.sheet,.postcard')) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', updateMotion);
  }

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

  function showCard(stamp) {
    const {country,scene,fact,stamp:id} = stamp.dataset;
    const url = new URL(canonical);
    url.searchParams.set('postcard', id);
    const link = {title:'GeoLogic · ' + country, url:url.href};
    const canShare = typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(link));
    activeCard = {link,canShare};
    cardLink.value = link.url;
    cardLink.hidden = true;
    cardStatus.textContent = '';
    cardImage.src = stamp.href;
    cardImage.alt = scene;
    document.getElementById('postcard-title').textContent = country;
    document.getElementById('postcard-fact').textContent = fact;
    gift.querySelector('h3').textContent = stamp.dataset.gift;
    const [regular,gold] = gift.querySelectorAll('img');
    regular.src = new URL('../previews/gift-' + id + '.webp', stamp.href);
    gold.src = new URL('../previews/gift-' + id + '-gold.webp', stamp.href);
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
    for (const stamp of document.querySelectorAll('[data-stamp]')) stamp.setAttribute('aria-haspopup', 'dialog');
    document.addEventListener('click', event => {
      const stamp = event.target.closest('[data-stamp]');
      if (!stamp || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showCard(stamp);
    });
    postcard.addEventListener('close', () => {
      if (postcard.open) return;
      activeCard = null;
      cardImage.removeAttribute('src');
      const url = new URL(location.href);
      if (url.searchParams.has('postcard')) {
        url.searchParams.delete('postcard');
        history.replaceState(history.state, '', url);
      }
    });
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
      const file = link.dataset.light.replace('.webp', dark ? '-dark.webp' : '.webp');
      link.setAttribute('href', file);
      const active = link.classList.contains('device') ? link.dataset.view === selected() : storyVisible;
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
    document.getElementById('screen-title').textContent = link.dataset.screen;
    fullScreen.querySelector('.stamps')?.remove();
    if (link.dataset.view === 'passport') fullScreen.append(stamps.cloneNode(true));
    photo.src = link.href;
    photo.alt = link.dataset.alt;
    zoom.setAttribute('aria-pressed', 'false');
    if (!viewer.open) {
      viewer.showModal();
      pause();
    }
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
    viewer.addEventListener('close', () => {
      if (viewer.open) return;
      if (document.activeElement === document.body && opened?.classList.contains('device')) {
        document.querySelector('.device[data-view="' + selected() + '"]').focus({preventScroll:true});
      }
      fullScreen.querySelector('.stamps')?.remove();
      opened = null;
      photo.removeAttribute('src');
    });
    viewer.addEventListener('click', event => {
      if (event.target === viewport || event.target === viewer) viewer.close();
    });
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
    updateShare();
    updateScreens();
    if (viewer.open) show(screens.find(link => link.dataset.view === selected()));
    if (!viewer.open) play('nod');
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
      if (!event.isPrimary || event.button !== 0 || event.target.closest('.pip')) return;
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

  const pip = document.querySelector('.pip');
  const bird = pip.querySelector('img');
  const still = bird.src;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
    pip.disabled = reduced.matches;
    if (reduced.matches) {
      pip.removeAttribute('aria-label');
      pip.removeAttribute('title');
    } else {
      pip.title = pip.dataset.label;
      pip.setAttribute('aria-label', pip.title);
    }
    if (reduced.matches || document.hidden || !visible || document.querySelector('dialog[open]')) {
      pause();
    } else if (!greeted) {
      greeted = true;
      play('wave');
    } else {
      scheduleBlink();
    }
  }
  pip.addEventListener('click', () => play('wave'));
  reduced.addEventListener('change', () => { greeted = false; updateMotion(); });
  document.addEventListener('visibilitychange', updateMotion);
  viewer.addEventListener('close', updateMotion);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(pip);

  const wardrobe = document.getElementById('wardrobe');
  function dressPip() {
    const choice = wardrobe.querySelector('input:checked');
    const room = wardrobe.querySelector('.dressing-room');
    room.querySelector('img').src = choice.nextElementSibling.src;
    room.querySelector('h3').textContent = choice.getAttribute('aria-label');
    room.querySelector('p').textContent = choice.dataset.note;
  }
  wardrobe.addEventListener('change', dressPip);

  // Replay the app's curved route with a 9 × 5 sheet of SwiftUI flight frames.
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
  async function showFlight() {
    stopFlight();
    const request = flightRequest;
    const choice = journal.querySelector('input:checked');
    for (const route of journal.querySelectorAll('[data-route]')) route.hidden = route.dataset.route !== choice.value;
    replay.hidden = reduced.matches;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,420,238);
    const [map,still,frames] = await Promise.all([loadArt(choice.dataset.map),loadArt(canvas.dataset.still),
      reduced.matches || document.hidden ? null : loadArt(canvas.dataset.frames)]);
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
        const i = Math.floor(t*45);
        ctx.drawImage(frames,136*(i%9),144*Math.floor(i/9),136,144,x-34,y-66,68,72);
        animation = requestAnimationFrame(draw);
      } else if (still) ctx.drawImage(still,x-34,y-66,68,72);
    }
    draw(start);
  }
  journal.addEventListener('change',showFlight);
  journal.addEventListener('close',stopFlight);
  replay.addEventListener('click',showFlight);
  reduced.addEventListener('change', () => { if (journal.open) showFlight(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && journal.open) showFlight(); });

  // Only an ID from the translated page can open a shared postcard.
  const params = new URL(location.href).searchParams;
  const incoming = params.get('postcard');
  const preview = [...document.querySelectorAll('.sheet')].find(dialog => dialog.id === params.get('preview'));
  if (incoming && postcard.showModal) {
    const stamp = [...document.querySelectorAll('[data-stamp]')].find(link => link.dataset.stamp === incoming);
    if (stamp) showCard(stamp);
  } else if (preview?.showModal) {
    openPreview(preview);
    preview.addEventListener('close', () => {
      const url = new URL(location.href);
      url.searchParams.delete('preview');
      history.replaceState(history.state, '', url);
    }, {once:true});
  }
})();
