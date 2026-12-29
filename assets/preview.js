(() => {
  const viewer = document.querySelector('.viewer');
  const viewport = viewer.querySelector('.viewport');
  const zoom = viewport.querySelector('button');
  const photo = zoom.querySelector('img');

  // The links still open the full-size images in browsers without dialog support.
  if (viewer.showModal) {
    for (const link of document.querySelectorAll('[data-screen]')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        document.getElementById('screen-title').textContent = link.dataset.screen;
        photo.src = link.href;
        photo.alt = link.querySelector('img').alt;
        zoom.setAttribute('aria-pressed', 'false');
        viewer.showModal();
      });
    }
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

  const pip = document.querySelector('.pip');
  const bird = pip.querySelector('img');
  const still = bird.src;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let clip, url;
  // A fresh object URL restarts the single-play WebP without another download.
  async function wave() {
    if (url) URL.revokeObjectURL(url);
    if (reduced.matches) {
      bird.src = still;
      pip.disabled = true;
      pip.removeAttribute('aria-label');
      pip.removeAttribute('title');
      return;
    }
    try {
      if (!clip) {
        const response = await fetch(pip.dataset.wave);
        if (!response.ok) return;
        clip = await response.blob();
      }
      if (reduced.matches) return;
      url = URL.createObjectURL(clip);
      bird.src = url;
      pip.disabled = false;
      pip.title = pip.dataset.label;
      pip.setAttribute('aria-label', pip.title);
    } catch {
      bird.src = still;
    }
  }
  pip.addEventListener('click', wave);
  reduced.addEventListener('change', wave);
  if (!reduced.matches) wave();
})();
