(() => {
  const script=new URL(document.currentScript.src);
  const root=new URL('../',script);
  const button=document.querySelector('[data-pack]');
  const extra=document.querySelector('[data-install]');
  const bar=document.querySelector('.offline-actions progress');
  const status=document.querySelector('.pack-status');
  const lang=document.documentElement.lang;
  const prefix='geologic-web:'+root.pathname+':'+lang+':';
  const base=new URL(document.body.dataset.base,location.href);
  const complete=new URL('offline-ready',base).href;
  const ui=button ? geo.labels : {};
  let install;
  window.addEventListener('beforeinstallprompt',event=>{
    if(!extra)return;
    event.preventDefault();install=event;extra.hidden=false;
  });
  if(extra) extra.onclick=async()=>{
    if(!install)return;
    await install.prompt();
    await install.userChoice;
    install=null;extra.hidden=true;
  };
  function blocked() {
    if(!button)return;
    button.hidden=true;status.textContent=ui.offlineBlocked;
  }
  if(!('serviceWorker' in navigator) || !('caches' in window))return blocked();
  async function prepare() {
    await navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname,updateViaCache:'none'});
    if(!button)return;
    await navigator.serviceWorker.ready;
    const find=async()=> (await caches.keys()).filter(name=>name.startsWith(prefix));
    const label=button.querySelector('span');
    const fresh={cache:'no-store',headers:{'X-GeoLogic-Pack':'1'}};
    let manifest;
    try {
      const response=await fetch(new URL('offline.json',root),fresh);
      if(response.ok)manifest=await response.json();
    } catch { /* The visitor can still manage a saved download. */ }
    const names=await find();
    let loaded=false;
    for(const name of names) {
      if(manifest && name!==prefix+manifest.version)continue;
      if(await (await caches.open(name)).match(complete))loaded=true;
    }
    function display() {
      label.textContent=loaded ? ui.removeOffline : ui.getOffline+(manifest?' · '+manifest.size+' MB':'');
      status.textContent=loaded?ui.readyOffline:'';
      button.disabled=false;bar.hidden=true;
    }
    display();
    button.onclick=async()=>{
      button.disabled=true;
      try {
        if(loaded) {
          for(const name of await find())await caches.delete(name);
          loaded=false;display();return;
        }
        if(!manifest) {
          manifest=await (await fetch(new URL('offline.json',root),fresh)).json();
        }
        const name=prefix+manifest.version;
        const pack=await caches.open(name);
        const files=[...manifest.common,...manifest.pages[lang]];
        bar.max=files.length;bar.value=0;bar.hidden=false;
        const existing=new Set((await pack.keys()).map(key=>key.url));
        let cursor=0, failed=false;
        const worker=async()=>{
          while(!failed && cursor<files.length) {
            const url=new URL(files[cursor++],root);
            if(!url.href.startsWith(root.href))throw Error();
            if(!existing.has(url.href)) {
              let saved=false;
              for(let i=0;i<3 && !saved;i++){
                try {
                  const response=await fetch(url,fresh);
                  if(!response.ok || response.redirected)throw Error();
                  await pack.put(url,response);
                  saved=true;
                } catch { if(i<2)await new Promise(r=>setTimeout(r,700*(i+1))); }
              }
              if(!saved){failed=true;break;}
            }
            bar.value++;
            status.textContent=Math.floor(bar.value/bar.max*100)+'%';
          }
        };
        await Promise.all(Array.from({length:6},worker));
        if(failed || bar.value!==files.length)throw Error();
        await pack.put(complete,new Response(lang));
        for(const other of await find())if(other!==name)await caches.delete(other);
        loaded=true;display();
      } catch {
        display();status.textContent=ui.offlineError;
      }
    };
  }
  prepare().catch(blocked);
})();
