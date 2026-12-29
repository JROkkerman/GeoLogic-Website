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

  // Keep each stamp as a real link, even when the dialog cannot open.
  const postcard = document.querySelector('.postcard');
  const stamps = document.querySelector('.stamps');
  const fullScreen = viewer.querySelector('.full-screen');
  if (postcard.showModal) {
    for (const stamp of stamps.children) stamp.setAttribute('aria-haspopup', 'dialog');
    document.addEventListener('click', event => {
      const stamp = event.target.closest('[data-stamp]');
      if (!stamp || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = postcard.querySelector('img');
      image.src = stamp.href;
      image.alt = stamp.dataset.scene;
      document.getElementById('postcard-title').textContent = stamp.dataset.country;
      document.getElementById('postcard-fact').textContent = stamp.dataset.fact;
      postcard.showModal();
      pause();
    });
    postcard.addEventListener('click', event => {
      if (event.target === postcard) postcard.close();
    });
    postcard.addEventListener('close', () => {
      postcard.querySelector('img').removeAttribute('src');
      updateMotion();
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
    if (reduced.matches || document.hidden || !visible || viewer.open || postcard.open) return;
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
    if (reduced.matches || document.hidden || !visible || viewer.open || postcard.open) {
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
})();
