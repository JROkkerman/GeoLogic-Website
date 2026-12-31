// Run before the stylesheet so a returning visitor sees their theme immediately.
(() => {
  const root = document.documentElement;
  const themeKey = 'geologic.theme';
  const languageKey = 'geologic.language';
  const outfitKey = 'geologic.outfit';
  const flightKey = 'geologic.flights';
  const outfits = ['aviator','paperPlane','starlight','travelCase','postCap','summitCrown'];
  const links = [...document.querySelectorAll('link[hreflang]')];
  const alternates = new Map(links.map(link => [link.hreflang, link.href]));

  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Storage is optional. */ }
  }

  // Retire old preview links without losing a saved postcard destination.
  const legacy = new URL(location.href);
  const params = legacy.searchParams;
  if (params.get('device')==='watch') {
    params.delete('device');
    params.delete('fold');
  }
  if (['watch','watch-screen','messages'].includes(params.get('preview'))) {
    if (params.get('preview')==='messages' && params.has('card')) params.set('preview','postcards');
    else params.delete('preview');
  }
  if (params.get('preview')==='room') params.set('preview','boarding');
  if (params.get('preview')==='seal') params.set('preview','passport');
  params.delete('decor');
  if (params.has('sticker')) params.delete('sticker');
  if (legacy.href!==location.href) history.replaceState(history.state,'',legacy);

  // Respect an explicit choice without guessing a locale on a first visit.
  if (root.lang === 'en' && navigator.onLine !== false) {
    const lang = read(languageKey);
    if (lang && lang !== 'en' && alternates.has(lang) && !document.referrer.startsWith(location.origin + '/')) {
      const url = new URL(alternates.get(lang));
      url.search = location.search;
      url.hash = location.hash;
      location.replace(url);
      return;
    }
  }

  const system = matchMedia('(prefers-color-scheme: dark)');
  let mode;
  function applyTheme(choice) {
    mode = ['light', 'dark'].includes(choice) ? choice : 'system';
    const dark = mode === 'system' ? system.matches : mode === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#081728' : '#ffffff';
    for (const option of document.querySelectorAll('.picker [data-mode]')) {
      option.setAttribute('aria-pressed', String(mode === option.dataset.mode));
    }
  }

  // Keep the selected device on internal navigation without storing device data.
  function linkDevice(device) {
    if (!['iphone','ipad','duo'].includes(device)) return;
    for (const link of document.querySelectorAll('header a, footer a')) {
      const url = new URL(link.href);
      url.searchParams.set('device',device);
      if (device === 'duo' && new URL(location.href).searchParams.get('fold') === 'closed') {
        url.searchParams.set('fold','closed');
      }
      link.href = url.href;
    }
  }
  function applyOutfit(item) {
    const outfit = outfits.includes(item) ? item : '';
    root.dataset.outfit = outfit;
    const picture = document.querySelector('picture[data-outfits]');
    if (!picture) return;
    const source = picture.querySelector('source'), image = picture.querySelector('img');
    source.dataset.normal ||= source.srcset;
    image.dataset.normal ||= image.src;
    const base = picture.dataset.outfits + outfit;
    source.srcset = outfit ? base + '-wave.webp' : source.dataset.normal;
    image.src = outfit ? base + '.webp' : image.dataset.normal;
  }
  applyOutfit(read(outfitKey));
  document.addEventListener('outfitchange', event => {
    applyOutfit(event.detail);
    save(outfitKey,root.dataset.outfit);
  });
  const loadFlights = () => {
    root.dataset.flights = read(flightKey) || '{}';
  };
  loadFlights();
  document.addEventListener('flightschange',event=>{
    root.dataset.flights = JSON.stringify(event.detail);
    save(flightKey,root.dataset.flights);
  });
  applyTheme(read(themeKey));
  system.addEventListener('change', () => applyTheme(mode));
  document.addEventListener('DOMContentLoaded', () => {
    linkDevice(new URL(location.href).searchParams.get('device'));
    applyOutfit(root.dataset.outfit);
    applyTheme(mode);
    for (const menu of document.querySelectorAll('.appearance')) menu.hidden = false;
    const menus = document.querySelectorAll('.picker');
    function closeMenus(except) {
      for (const menu of menus) {
        if (menu !== except) menu.open = false;
      }
    }
    document.addEventListener('click', event => {
      const option = event.target.closest('.picker [data-mode]');
      if (option) {
        applyTheme(option.dataset.mode);
        save(themeKey, mode);
        option.closest('.picker').querySelector('summary').focus();
      }
      const choice = event.target.closest('.languages a');
      if (choice) {
        save(languageKey, choice.hreflang);
        const current=new URL(location.href);
        const destination=new URL(choice.href);
        if(current.searchParams.has('route') && document.getElementById('discovery')){
          destination.searchParams.set('route',current.searchParams.get('route'));
        }
        destination.hash=location.hash;
        choice.href=destination.href;
      }
      closeMenus(event.target.closest('summary')?.closest('.picker'));
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      document.querySelector('.picker[open] summary')?.focus();
      closeMenus();
    });
    document.addEventListener('focusin', event => closeMenus(event.target.closest('.picker')));
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        closeMenus();
        applyTheme(read(themeKey) || mode);
        applyOutfit(read(outfitKey));
      }
    });
    window.addEventListener('storage', event => {
      if (event.key === themeKey || event.key === null) applyTheme(event.newValue);
      if (event.key === outfitKey || event.key === null) applyOutfit(event.newValue);
      if (event.key === flightKey || event.key === null) {
        loadFlights();
        document.dispatchEvent(new Event('flightsloaded'));
      }
    });
  });
})();
