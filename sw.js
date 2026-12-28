// Scope this worker and its cache lookups to this GitHub Pages project.
const root=self.registration.scope;
const prefix='geologic-web:'+new URL(root).pathname+':';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function cached(request) {
  const url=new URL(request.url);
  const key=url.pathname.replace(/index\.html$/,'');
  const names=(await caches.keys()).filter(n=>n.startsWith(prefix)).reverse();
  for(const name of names) {
    const cache=await caches.open(name);
    const match=await cache.match(new URL(key,url.origin),{ignoreSearch:true});
    if(match)return match;
  }
  return Response.error();
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(root)||request.headers.has('X-GeoLogic-Pack'))return;
  event.respondWith((async()=>{
    if(self.navigator.onLine===false)return cached(request);
    try {
      const response=await fetch(request);
      if(response.status<500)return response;
    } catch { /* A saved pack works without a connection. */ }
    return cached(request);
  })());
});
