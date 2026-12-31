// Render the site's social card layouts from the local artwork. Run with
// Playwright and WebKit installed. The Pages build uses the exported JPEGs.
const {webkit} = require('playwright');
const {readFileSync,mkdirSync} = require('node:fs');
const {pathToFileURL} = require('node:url');
const root = pathToFileURL(process.cwd()+'/assets/').href;
const read = file=>readFileSync(file,'utf8');
const file = name=>'<img alt="" src="'+root+name+'">';
const plane=read('src/boarding.html').match(/<svg class="aircraft".*?<\/svg>/s)[0]
  .replace('{{root}}assets/',''+root);
const styles=`
* { box-sizing:border-box }
body { margin:0; color:white; background:#0b2548; font:700 56px/1 -apple-system,system-ui,sans-serif; letter-spacing:-.04em }
.scene,.scene>img,.shade { width:100%; height:100%; position:absolute; inset:0; object-fit:cover }
.shade { background:linear-gradient(90deg,rgba(0,22,57,.8),rgba(4,26,62,.45) 49%,transparent 86%) }
.brand { display:flex; align-items:center; gap:20px; position:absolute; top:67px; left:76px; font-size:50px }
.brand img { width:80px; border-radius:19px; box-shadow:0 6px 22px #05224258 }
h1 { margin:0; position:absolute; left:76px; bottom:82px; width:720px; text-wrap:balance; font-size:84px; line-height:1.04; letter-spacing:-.048em; text-shadow:0 3px 20px #021b3b40 }
div.pip img { position:absolute; right:40px; bottom:24px; width:478px; filter:drop-shadow(0 10px 24px #00356468) }
.world .scene img { transform:scale(1.7); transform-origin:58% 38% }
.world .shade { background:linear-gradient(90deg,#002358df,#02467b96 48%,#007daa0a) }
.aircraft { --body:#ffe6ad; --wings:#008e96; --tail:#12386a; position:absolute; width:370px; right:64px; top:124px; filter:drop-shadow(0 12px 10px #04325a66); transform:rotate(-8deg) }
.aircraft :is(.floats,.biplane,.sport,.cargo,.windows,.jets) { display:none }
.route { position:absolute; right:0; bottom:0; width:560px; height:340px }
.flag { position:absolute; right:64px; bottom:75px; width:151px; height:151px; transform:rotate(8deg); filter:drop-shadow(0 6px 14px #01254c77) }
.flag img { width:100%;height:100%;object-fit:contain }
`;
(async()=>{
  mkdirSync('assets/social/guides',{recursive:true});
  const browser=await webkit.launch();
  try{
    const page=await browser.newPage({viewport:{width:1200,height:630}});
    await page.goto(root+'../src/links.html');
    for(const lang of ['en','nl','de','fr','es']){
      const copy=JSON.parse(read('src/locales/'+lang+'.json'));
      for(const id of ['pip','world','IT','NL','FR']){
        const bg=id==='world'?'discovery/day.webp':'social/'+(id==='pip'?'IT':id)+'.jpg';
        const feature=id==='pip'?'<div class="pip">'+file('pip-hello.webp')+'</div>':id==='world'?
          '<svg class="route" viewBox="0 0 560 340"><path d="M25 273 Q260 -5 590 105" fill="none" stroke="#fff" stroke-dasharray="14 14" stroke-width="8"/><circle cx="25" cy="273" r="15" fill="#1255cb" stroke="white" stroke-width="8"/></svg>'+plane:
          '<div class="flag">'+file('previews/stamp-'+id+'.webp')+'</div>';
        const title=id==='pip'?copy.meet:copy[id+'Title'];
        await page.setContent('<!DOCTYPE html><html lang="'+lang+'"><style>'+styles+'</style><body class="'+id+'"><div class="scene">'+file(bg)+'</div><div class="shade"></div><div class="brand">'+file('app-icon.png')+'GeoLogic</div><h1>'+title+'</h1>'+feature+'</body></html>');
        await page.evaluate(async()=>{
          await Promise.all([...document.images].map(img=>img.decode()));
          const title=document.querySelector('h1');
          for(let size=84;size>=54 && (title.offsetHeight>312||title.scrollWidth>title.offsetWidth);size-=2) title.style.fontSize=size+'px';
          if(!title.textContent || title.scrollWidth>title.offsetWidth) throw Error('Title does not fit');
        });
        await page.screenshot({path:'assets/social/guides/'+lang+'-'+id+'.jpg',quality:85});
      }
    }
  } finally {await browser.close()}
})()
