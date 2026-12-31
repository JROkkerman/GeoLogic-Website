import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const base = 'https://jrokkerman.github.io/GeoLogic-Website/';
const store = 'https://apps.apple.com/app/id1538766182';
const read = file=>readFileSync(file,'utf8');
const pages = ['','support/','privacy/','discovery/','learn/italy/','learn/netherlands/','learn/france/'];
const languages = ['en','nl','de','fr','es'];
const folder = lang=>lang==='en'?'':lang+'/';
const index = dir=>read(dir+'index.html');
const places = JSON.parse(read('src/places.json'));
const paths = languages.flatMap(lang=>pages.map(page=>folder(lang)+page));

test('XML and text sitemaps list the same canonical URLs without duplicate or preview states',()=>{
  const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
  assert.equal(read('sitemap.txt'),urls.join('\n')+'\n');
  assert.equal(new Set(urls).size,urls.length);
  assert.deepEqual(urls.sort(),paths.map(path=>base+path).sort());
});

test('every internal page link, fragment, image and stylesheet resolves under the project prefix',()=>{
  for(const path of paths){
    const html=index(path);
    assert.ok(html.includes('rel="canonical" href="'+base+path+'"'));
    const image=html.match(/property="og:image" content="(.+?)"/)[1];
    assert.ok(image.startsWith(base)&&existsSync(image.slice(base.length)));
    for(const [,value] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
      const target=new URL(value,base+path);
      if(target.origin!==new URL(base).origin)continue;
      assert.ok(target.href.startsWith(base),target.href);
      const file=target.pathname.slice(new URL(base).pathname.length);
      const resolved=file+(file.endsWith('/')||!file?'index.html':'');
      assert.ok(existsSync(resolved),path+' '+resolved);
      if(target.hash)assert.ok(read(resolved).includes('id="'+target.hash.slice(1)+'"'),value);
    }
  }
  for(const [,url] of read('assets/site.css').matchAll(/url\(["']?([^)"']+)["']?\)/g)){
    assert.ok(existsSync('assets/'+url),url);
  }
});

test('pages load only the controls they use, leaving old browser progress alone',()=>{
  for(const dir of paths){
    const html=index(dir);
    const home=languages.some(lang=>folder(lang)===dir);
    const map=dir.endsWith('discovery/'),lesson=dir.includes('learn/');
    assert.equal((html.match(/<script src=|<script type="module"/g)||[]).length,home?5:map?4:lesson?2:1);
    assert.equal(html.includes('assets/guide.js?v='),map||lesson);
    assert.equal(html.includes('assets/postcards.js?v='),home);
    assert.equal(html.includes('assets/boarding.js?v='),home||map);
    assert.equal(html.includes('assets/discovery.mjs?v='),home||map);
    assert.doesNotMatch(html,/Apple Watch|watchOS|iMessage|sticker|assets\/(watch|companions)|aria-controls="messages"/i);
    assert.equal(html.includes('assets/preview.js?v='),home);
    for(const mode of ['system','light','dark'])assert.ok(html.includes('data-mode="'+mode+'"'));
    assert.match(html,/assets\/preferences\.js\?v=/);
    assert.doesNotMatch(html,/webmanifest|data-game|id="app-data"|#play|#journey|serviceWorker|{{|undefined/);
  }
  assert.match(read('assets/preferences.js'),/prefers-color-scheme: dark/);
  assert.doesNotMatch(read('assets/preview.js'),/localStorage|https?:/);
  assert.doesNotMatch(read('assets/preferences.js'),/serviceWorker|removeItem\(|localStorage\.clear|geologic\.(?!theme|language|outfit|flights)/);
});

for(const lang of languages){
  const dir=folder(lang);
  const copy=JSON.parse(read('src/locales/'+lang+'.json'));
  test(lang+' page navigation, translations and Apple links',()=>{
    for(const page of pages){
      const html=index(dir+page);
      assert.ok(html.includes('<html lang="'+lang+'">'));
      assert.ok(html.includes('name="apple-itunes-app" content="app-id=1538766182"'));
      assert.equal(html.split('href="'+store+'"').length,2);
      assert.ok(!html.split('<footer')[1].includes(store));
      assert.equal((html.match(/<h1\b/g)||[]).length,1);
      const compact=html.split('<details class="picker compact">')[1].split('</header>')[0];
      assert.match(compact,/class="languages" name="settings"/);
      assert.match(compact,/class="appearance" name="settings"/);
      assert.equal((compact.match(/data-mode=/g)||[]).length,3);
      assert.equal((compact.match(/hreflang=/g)||[]).length,languages.length);
      if(page!=='privacy/')assert.ok(html.includes('Pip'));
      for(const alt of languages){
        assert.ok(html.includes('hreflang="'+alt+'" href="'+base+folder(alt)+page+'"'));
        const value=html.match(new RegExp('<a href="([^"]+)" hreflang="'+alt+'"'))[1];
        assert.equal(new URL(value,base+dir+page).href,base+folder(alt)+page);
      }
    }
  });
  test(lang+' homepage distinguishes the preview and shipping app, with three accessible screen choices',()=>{
    const html=index(dir);
    assert.ok(html.includes('assets/pip.webp'));
    assert.match(html,/<h1 id="headline"><span class="eyebrow">[^<]*GeoLogic 5[^<]*<\/span>/);
    assert.match(copy.intro,/GeoLogic/);
    const release=html.match(/<p id="release">([\s\S]*?)<\/p>/)[1];
    assert.match(html,/<p class="summary">[^<]*242[^<]*<\/p>/);
    assert.doesNotMatch(html.split('<dialog')[0],/Game Center|data-view="welcome"/);
    assert.ok(html.includes('aria-controls="leagues" disabled>'+copy.tourTitle+'</button>'));
    assert.ok(html.includes('<p>'+copy.tourText+'</p>'));
    assert.ok(html.includes(copy.widgetText));
    assert.doesNotMatch(html,/iCloud/);
    const requirements=html.match(/<p class="requirements">([\s\S]*?)<\/p>/)[1];
    assert.ok(requirements.includes(copy.price)&&requirements.includes(copy.compatibility));
    assert.match(requirements,/iOS 16\+.*iPadOS 16\+/);
    assert.ok(html.indexOf('id="release"')<html.indexOf('href="'+store+'"'));
    assert.ok(release.includes(copy.release));
    assert.match(release,/<strong>[^<]*4\.2\.0[^<]*<\/strong>/);
    assert.match(release,/GeoLogic 5/);
    assert.match(release,/4\.2\.0/);assert.match(release,/Pip/);
    assert.ok(html.includes('href="'+store+'" aria-describedby="release"'));
    assert.ok(html.includes('assets/store/'+lang+'.svg'));
    assert.match(read('assets/store/'+lang+'.svg'),/<svg[^>]*viewBox=/);
    const screens=[
      ['iphone','phone'],
      ['ipad','tablet'],
      ['duo','duo']
    ];
    assert.equal((html.match(/type="radio" name="device"/g)||[]).length,screens.length);
    assert.ok(html.includes('aria-label="iPhone Duo"'));
    for(const [device,cls] of screens){
      assert.ok(html.includes('type="radio" name="device" value="'+device+'"'));
      const block=html.split('<a class="device '+cls+'"')[1].split('</a>')[0];
      const asset='assets/screens/lounge-'+device+'.webp';
      assert.ok(block.includes('data-view="'+device+'"'));
      assert.ok(block.includes('small/lounge-'+device+'.webp') && block.includes('data-lounge'));
      assert.ok(block.includes('<noscript><picture>'));
      assert.ok(block.split('data-screen=')[0].includes(asset));
      assert.match(block,/alt="[^"]+"/);
      if(device==='duo')assert.match(block,/iPhone Duo/);
      if(device==='ipad')assert.ok(block.includes(copy.tabletAlt));
    }
    for(const id of ['quiz','passport']){
      assert.ok(html.includes('data-view="'+id+'"'));
      assert.ok(html.includes('assets/screens/'+(id==='passport' && lang!=='nl'?'en':lang)+'-'+id+'.webp'));
    }
    for(const clip of ['wave','blink','nod'])assert.ok(html.includes('data-'+clip+'="'));
    assert.match(html,/class="viewer" aria-labelledby="screen-title"/);
    assert.match(html,/id="whats-new">[^<]*GeoLogic 5/);
    assert.match(html,/class="next"[\s\S]*<h2>[^<]*Pip/);
    assert.ok(html.includes(copy.quizAlt) && html.includes(copy.intro));
    assert.match(html,/data-wave="[^"]*assets\/pip-wave\.webp\?v=/);
  });
  test(lang+' Pip facts match the device previews and visible passport stamps',()=>{
    const html=index(dir);
    assert.ok(html.includes('<span>'+copy.factAQ+'</span>'));
    const stamps=html.split('<div class="stamps">')[1].split('</div>')[0].match(/<a [^>]+data-stamp="[^"]+"[^>]*>/g);
    const order=['EG','JP','IT','FR','NL','BR','AU','US'];
    assert.equal(stamps.filter(tag=>!tag.includes(' hidden')).length,4);
    assert.ok(html.includes('data-turn="-1" aria-label="'+copy.pageBack+'"'));
    assert.ok(html.includes('data-turn="1" aria-label="'+copy.pageNext+'"'));
    assert.equal(stamps.length,order.length);
    for(const [i,id] of order.entries()){
      assert.ok(stamps[i].includes('assets/cards/'+id+'.webp" data-stamp="'+id+'"'));
      assert.ok(stamps[i].includes('data-fact="'+copy['fact'+id]+'"'));
      assert.match(stamps[i],/data-scene="[^"]+"/);
      assert.match(stamps[i],/aria-label="[^"]+"/);
    }
    assert.match(html,/<dialog class="postcard" aria-labelledby="postcard-title" aria-describedby="postcard-fact">/);
  });
  test(lang+' widget, activity and reward previews use the app’s artwork',()=>{
    const html=index(dir);
    for(const id of ['widgets','rewards']){
      assert.ok(html.includes('aria-controls="'+id+'"'));
      assert.ok(html.includes('id="'+id+'" aria-labelledby="'+id+'-title"'));
    }
    const widgets=html.split('id="widgets"')[1].split('</dialog>')[0];
    for(const name of ['daily','book','facts','lock'])assert.ok(widgets.includes('assets/previews/'+lang+'-'+name+'.webp'));
    assert.ok(widgets.includes(copy.factsWidget+' · '+copy.factJP));
    assert.ok(widgets.includes('assets/previews/island.webp')&&widgets.includes('Dynamic Island'));
    const list=html.split('<ul class="regions">')[1].split('</ul>')[0];
    const regions=[...list.matchAll(/<li>(.*?)<\/li>/gs)].map(m=>m[1]);
    const counts={EG:59,JP:53,NL:50,US:38,BR:14,AU:27,AQ:1};
    assert.equal(regions.length,7);
    for(const [code,n] of Object.entries(counts)){
      const row=regions.find(item=>item.includes('data-stamp="'+code+'"'));
      assert.ok(row.includes('assets/previews/stamp-'+code+'.webp'));
      assert.ok(row.includes('assets/previews/pip-'+code+'.webp'));
      assert.ok(row.includes('assets/cards/'+code+'.webp'));
      assert.ok(row.includes(copy['fact'+code])&&row.includes(copy['scarf'+code]));
      assert.ok(row.includes(n===1?copy.oneStamp:copy.stampCount.replace('{n}',n)));
    }
    assert.ok(html.includes('assets/previews/pip-world.webp')&&html.includes(copy.globeNote));
    const images=html.match(/<img [^>]*assets\/previews\/[^>]+>/g);
    assert.equal(images.length,41);
    for(const image of images)assert.ok(image.includes('loading="lazy"'));
    assert.ok(html.includes('class="send-card" aria-label="'+copy.sendCard+'"'));
  });
  test(lang+' practice uses the app’s Italy question and the Facts widget cycles through five cards',()=>{
    const html=index(dir);
    const practice=html.split('id="practice"')[1].split('</dialog>')[0];
    assert.ok(html.includes('aria-controls="practice" disabled>'+copy.practiceTitle));
    assert.ok(practice.includes('<legend>'+copy.questionItaly+'</legend>'));
    assert.deepEqual([...practice.matchAll(/<span>[ABCD]<\/span>([^<]+)<\/button>/g)].map(m=>m[1]),
      [copy.london,copy.vilnius,copy.rome,copy.bern]);
    assert.equal(practice.match(/data-correct/g).length,1);
    assert.ok(practice.includes('data-correct><span>C</span>'+copy.rome));
    assert.ok(practice.includes(copy.factIT)&&practice.includes(copy.tryAgain));
    const facts=[...html.matchAll(/data-fact-id="([A-Z]+)" data-src="[^"]*assets\/previews\/([^"]+)" hidden>([^<]+)<\/span>/g)];
    assert.deepEqual(facts.map(m=>m[1]),['JP','IT','NL','EG','FR']);
    for (const [,id,file,caption] of facts) {
      assert.equal(file,id==='JP'?lang+'-facts.webp':'facts-'+lang+'-'+id+'.webp');
      assert.ok(existsSync('assets/previews/'+file));
      assert.ok(caption.includes(copy['fact'+id]));
    }
  });
  test(lang+' passport has ten sample destinations and every dialog has a localized Share action',()=>{
    const html=index(dir);
    const spread=html.split('<div class="spread">')[1].split('</div>')[0];
    const ids=[...spread.matchAll(/data-stamp="(\w+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,10);
    for (const id of ids)assert.ok(spread.includes('assets/previews/stamp-'+id+'.webp'));
    const dialogs=[...html.matchAll(/<dialog (.*?)>([\s\S]*?)<\/dialog>/g)];
    assert.equal(dialogs.length,15);
    for(const [,attrs,body] of dialogs){
      const card=attrs.includes('class="postcard"');
      assert.ok(body.includes(card?'class="send-card"':'class="send-preview"'));
      assert.ok(body.includes('aria-label="'+(card?copy.sendCard:copy.sharePreview)+'"'));
      assert.equal(body.split('method="dialog"').length,2);
    }
    assert.ok(html.includes(copy.restorePip)&&html.includes(copy.outfitHelp));
    assert.ok(index(dir+'privacy/').includes(copy.sitePreference));
  });
  test(lang+' travel journal, wardrobe and weekly XP examples',()=>{
    const html=index(dir);
    for(const id of ['journal','wardrobe','leagues']){
      assert.ok(html.includes('aria-controls="'+id+'"'));
      assert.ok(html.includes('id="'+id+'" aria-labelledby="'+id+'-title"'));
    }
    assert.match(html,/class="case-button" [^>]*aria-controls="journal"/);
    const flights=[...html.matchAll(/name="flight" value="(\w+)" data-path="([^"]+)" data-map="([^"]+)"/g)];
    assert.deepEqual(flights.map(m=>m[1]),['EG','JP','AU']);
    for(const [,id,points,map] of flights){
      assert.ok(html.includes('data-route="'+id+'"'));
      assert.ok(map.endsWith('trip-'+id+'.webp') && existsSync(new URL(map,'file:///'+dir).pathname.slice(1)));
      const xy=points.split(' ').map(Number);
      assert.equal(xy.length,6);
      assert.ok(xy.every((n,i)=>n>=0&&n<=(i%2?238:420)));
    }
    for(const name of ['arrival','flight'])assert.ok(existsSync('assets/previews/'+name+'.webp'));
    const looks=[...html.matchAll(/name="look" value="(\w+)" aria-label="([^"]+)" data-note="([^"]+)"/g)];
    assert.deepEqual(looks.map(m=>m[1]),['postCap','paperPlane','aviator','starlight','travelCase','summitCrown']);
    for(const [,name,title] of looks)assert.equal(title,copy[name]);
    assert.deepEqual(looks.map(m=>m[3]),[copy.unlocked,copy.unlocked,copy.masterOne,...[3,5,10].map(n=>copy.masterMany.replace('{n}',n))]);
    for(const [,id,gift] of html.matchAll(/data-stamp="(\w+)" [^>]*data-gift="([^"]+)"/g)){
      assert.ok(gift);
      for(const suffix of ['','-gold'])assert.ok(existsSync('assets/previews/gift-'+id+suffix+'.webp'));
    }
    const week=html.split('<ol class="week">')[1].split('</ol>')[0];
    assert.equal(week.match(/<li>/g).length,7);
    assert.equal([...week.matchAll(/<strong>(\d+)<\/strong>/g)].reduce((sum,m)=>sum+Number(m[1]),0),475);
    assert.ok(html.includes(copy.weekExample));
    assert.ok(html.includes(copy.ranked)&&html.includes(copy.leagueRules));
  });
  test(lang+' boarding pass links three courses, eight paints and five plane designs',()=>{
    const html=index(dir);
    assert.doesNotMatch(html,/aria-controls="room"|id="room"|set-window|guide-IT|data-view="seal"/);
    const sheet=html.split('id="boarding"')[1].split('</dialog>')[0];
    assert.equal(sheet.match(/name="paint"/g).length,8);
    assert.equal(sheet.split('name="stripe"')[1].split('</select>')[0].match(/<option/g).length,5);
    assert.ok(sheet.includes(copy.startLesson));
    const {regions,labels}=JSON.parse(sheet.match(/<template>(.*?)<\/template>/)[1].replaceAll('&amp;','&'));
    assert.deepEqual(Object.keys(regions),['IT','NL','FR']);
    for(const [id,pairs] of Object.entries(regions)){
      assert.equal(pairs.length,12);
      const prompts=pairs.flatMap(([place,city])=>[
        labels['ask'+id].replace('{place}',place),labels['reverse'+id].replace('{city}',city)
      ]);
      assert.equal(new Set(prompts).size,24);
      assert.ok(prompts.every(title=>!title.includes('{')));
    }
    assert.ok(labels.goal.includes('{n}') && labels.goal.includes('{total}'));
    assert.ok(labels.testYourself && labels.reveal);
    assert.ok(html.includes((lang==='nl'?'nl':'en')+'-passport.webp?v=104'));
    assert.deepEqual([...sheet.matchAll(/name="model" value="(\w+)"/g)].map(m=>m[1]),
      ['Scout','Mariner','Courier','Swift','Heritage','Voyager']);
    assert.ok(index(dir+'support/').includes(copy.questions[15][1]));
    assert.equal(copy.pilotNames.split('|').length,10);
    for(const tier of copy.pilotNames.split('|'))assert.ok(html.includes('<li>'+tier+'</li>'));
    assert.ok(html.includes('<h3>'+copy.pilotNames.split('|')[4]+'</h3>'));
    assert.match(html,/class="globe-button" [^>]*aria-controls="rewards"/);
  });
  test(lang+' Duo opens and closes in the departure lounge in both the showcase and the viewer',()=>{
    const html=index(dir);
    assert.equal(html.match(/class="fold-control"/g).length,2);
    assert.ok(html.includes('data-open="'+copy.openDuo+'" data-close="'+copy.closeDuo+'"'));
    assert.ok(html.includes('lounge-cover.webp" data-compact="'+copy.coverAlt+'"'));
    assert.ok(html.includes('lounge-duo.webp" data-screen="iPhone Duo"'));
    for (const folder of ['','small/']) {
      assert.ok(existsSync('assets/screens/'+folder+'lounge-cover.webp'));
    }
  });
  test(lang+' guided Italy path teaches eight checks with distinct answers across five lessons',()=>{
    const html=index(dir);
    const {lessons,labels}=JSON.parse(html.match(/<template class="path-copy">(.+?)<\/template>/)[1].replaceAll('&amp;','&'));
    assert.deepEqual(lessons.map(l=>l.layer),['location','regions','cities','rivers','mountains']);
    const checks=lessons.flatMap(l=>l.questions);
    assert.equal(checks.length,8);
    assert.equal(new Set(checks.map(q=>q.prompt)).size,8);
    for(const lesson of lessons){
      assert.equal(lesson.title,copy[lesson.layer+'Label']);
      assert.ok(lesson.tip);
      assert.ok(lesson.task && lesson.task===copy[lesson.layer+'Task']);
      for (const id of lesson.focus) assert.ok(html.includes('value="'+id+'"'));
    }
    for(const q of checks)assert.equal(new Set(q.answers).size,3);
    assert.equal(checks.find(q=>q.prompt===copy.questionItaly).answers[0],copy.rome);
    assert.equal(labels.boardingPass,copy.boardingPass);
    assert.ok(html.includes('aria-controls="path"'));
  });
  test(lang+' city, river and summit markers have matching native selector options',()=>{
    const html=index(dir);
    for(const [layer,count] of [['cities',8],['rivers',2],['mountains',4]]){
      const features=Array.from(html.matchAll(new RegExp('data-layer="'+layer+'" data-feature="(\\w+)"','g')),m=>m[1]);
      assert.equal(new Set(features).size,count);
      for(const id of features)assert.ok(html.includes('value="'+id+'" data-layer="'+layer+'" data-note="'));
    }
  });
  test(lang+' study areas pair with a localized capital and a keyboard choice',()=>{
    const study=index(dir).split('id="study"')[1].split('</dialog>')[0];
    const areas=[...study.matchAll(/data-area="(IT-\d\d)" d="M[^"]+Z"/g)].map(m=>m[1]);
    const options=[...study.matchAll(/<option value="(IT-\d\d)" data-seat="([^"]+)">([^<]+)<\/option>/g)];
    assert.equal(new Set(areas).size,20);
    assert.deepEqual(options.map(m=>m[1]).sort(),areas.sort());
    assert.equal(options.find(m=>m[1]==='IT-62')[2],copy.rome);
    assert.equal(options.find(m=>m[1]==='IT-65')[2],'L’Aquila');
    assert.ok(study.includes(copy.tapRegion));
  });
  test(lang+' on-demand map video, weekly awards and sample Game Center ties',()=>{
    const html=index(dir);
    const film=html.match(/<video [^>]+>/)[0];
    assert.match(film,/controls playsinline muted preload="none"/);
    assert.doesNotMatch(film,/autoplay|loop/);
    assert.ok(film.includes('rome-tokyo.mp4')&&film.includes(copy.flightCaption));
    assert.ok(existsSync('assets/previews/rome-tokyo.webp'));
    const league=html.split('id="leagues"')[1].split('</dialog>')[0];
    for (const [metal,rank] of [['gold',1],['silver',2],['bronze',3]]) {
      assert.ok(league.includes('<strong>'+copy[metal]+'</strong><span>#'+rank+'</span>'));
    }
    assert.ok(league.includes('<caption>'+copy.sampleFriends+'</caption>'));
    assert.deepEqual([...league.matchAll(/<td>(\d+)<\/td>/g)].map(m=>m[1]),['1','1','3']);
  });
  test(lang+' share and copy actions start with the localized canonical URL',()=>{
    const html=index(dir);
    assert.ok(html.includes('class="share" aria-label="'+copy.share+'"'));
    assert.ok(html.includes('data-copy="'+copy.copyLink+'" data-copied="'+copy.copied+'"'));
    assert.ok(html.includes('class="share-status" role="status"'));
    const link=html.match(/<input class="share-link"[^>]+value="([^"]+)"/)[1];
    assert.equal(link,base+dir);
  });
  test(lang+' support and privacy cover the current app, preview and contact options',()=>{
    const support=index(dir+'support/'),privacy=index(dir+'privacy/');
    for(const html of [support,privacy]){
      assert.match(html,/mailto:jarikokkerman@hotmail\.nl\?subject=/);
      assert.match(html,/4\.2\.0/);
      assert.match(html,/GeoLogic 5/);
      assert.match(html,/iCloud/);
    }
    assert.match(support,/iPadOS 16/);
    const region=lang==='en'?'en-us':lang+'-'+lang;
    assert.ok(support.includes('href="https://support.apple.com/'+region+'/108096">'+copy.restoreGuide+'</a>'));
    assert.doesNotMatch(support,/\{restore\}/);
    assert.match(support,/GeoLogic\+/);
    assert.equal(copy.questions.length,23);
    const groups=[...support.matchAll(/<section class="faq-group"><h3>(.*?)<\/h3>([\s\S]*?)<\/section>/g)];
    assert.deepEqual(groups.map(m=>m[1]),[copy.gettingStarted,copy.learning,copy.appleFeatures,copy.purchases]
      .map(s=>s.replaceAll('&','&amp;')));
    assert.deepEqual(groups.map(m=>m[2].match(/<summary>/g).length),[4,13,5,1]);
    assert.match(support,/iOS 26.*iPadOS 26/);
    assert.ok(support.includes(copy.questions[21][1]));
    assert.ok(privacy.includes(copy.postcardData) && privacy.includes(copy.webPostcard));
    assert.ok(privacy.includes(copy.pathSync) && privacy.includes(copy.webProgress));
    assert.ok(support.includes(copy.questions[17][1]) && support.includes(copy.questions[18][1]));
    assert.ok(privacy.includes(copy.mapPrivacy) && support.includes(copy.questions[22][1]));
    assert.ok(privacy.includes(copy.friendPrivacy) && privacy.includes(copy.sitePreference));
    assert.ok(support.includes(copy.questions[16][1]));
    for (const fraction of ['10/12','15/18','20/24']) assert.ok(support.includes(fraction));
    assert.ok(privacy.includes(copy.widgetPrivacy) && privacy.includes(copy.activityPrivacy));
    assert.ok(privacy.includes(copy.journalPrivacy) && privacy.includes(copy.siteSamples));
    assert.ok(support.includes(copy.factsWidget) && support.includes('Game Center'));
    assert.ok(support.includes(copy.globeTitle) && support.includes('242'));
    assert.ok(privacy.includes(copy.syncStatus) && support.includes(copy.syncStatus));
    assert.match(support,/4\.2\.0[^<]+GeoLogic 5/);
    for(const [question] of copy.questions)assert.ok(support.includes('<summary>'+question+'</summary>'));
    assert.ok(privacy.includes(copy.notifications));
    assert.ok(privacy.includes(copy.gamePrivacy));
    assert.ok(privacy.includes('Game Center')&&privacy.includes('docs.github.com/'));
  });
  test(lang+' old atlas bookmarks redirect directly to the localized app homepage',()=>{
    assert.equal(places.length,242);
    for(const {id} of places){
      const path=dir+'places/'+id.toLowerCase()+'/';
      const html=index(path);
      assert.ok(html.includes('name="robots" content="noindex"'));
      assert.doesNotMatch(html,/<script|app-data|<dialog/);
      const dest=html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)[1];
      assert.equal(new URL(dest,base+path).href,base+dir);
      assert.ok(html.includes('href="'+dest+'"'));
    }
  });
}

const pipArt=['pip',...['postCap','paperPlane','starlight','travelCase','summitCrown'].map(name=>'previews/outfits/'+name)];
test('the plane and each pilot outfit use a four by three frame sheet',()=>{
  const outfits=pipArt.slice(1).map(path=>path.replace('outfits/','outfits/plane-'));
  for(const name of ['previews/flight',...outfits]){
    const bytes=readFileSync('assets/'+name+'.webp');
    assert.equal(bytes.toString('ascii',12,16),'VP8X');
    assert.equal(bytes.readUIntLE(24,3)+1,176*4);
    assert.equal(bytes.readUIntLE(27,3)+1,136*3);
  }
});
for(const name of pipArt)for(const clip of ['wave','nod','blink'])test('Pip animation plays once with a still fallback · '+name+' '+clip,()=>{
  assert.ok(existsSync('assets/'+name+'.webp'));
  const data=readFileSync('assets/'+name+'-'+clip+'.webp');
  assert.ok(data.length<400*1024);
  assert.equal(data.toString('ascii',8,12),'WEBP');
  let loops, frames=0, duration=0;
  // Read the loop count and every frame delay from the actual WebP container.
  for(let offset=12;offset<data.length;){
    const type=data.toString('ascii',offset,offset+4);
    const length=data.readUInt32LE(offset+4);
    if(type==='ANIM')loops=data.readUInt16LE(offset+12);
    if(type==='ANMF'){
      frames++;
      duration+=data.readUIntLE(offset+20,3);
    }
    offset+=8+length+(length%2);
  }
  assert.equal(loops,1);
  assert.ok(frames>1 && duration>0 && duration<3000);
  if(name!=='pip') {
    const [count,delay]={wave:[36,63],nod:[14,65],blink:[7,45]}[clip];
    assert.equal(frames,count);
    assert.equal(duration,count*delay);
  }
  assert.match(read('assets/preview.js'),/prefers-reduced-motion: reduce/);
  for(const lang of languages){
    const support=index(folder(lang)+'support/');
    assert.match(support,/prefers-reduced-motion: no-preference/);
    assert.ok(support.includes('assets/pip-hello.webp'));
  }
});

test('departure lounge captures and localized quiz and passport screens have compact WebP thumbnails',()=>{
  for (const device of ['iphone','ipad','duo','cover']) {
    const file = 'lounge-'+device+'.webp';
    const original = readFileSync('assets/screens/'+file);
    const thumb = readFileSync('assets/screens/small/'+file);
    for(const bytes of [original,thumb]) assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.ok(thumb.length<original.length && thumb.length<120*1024);
  }
  for(const view of ['quiz','passport','passport-2']){
    const sources=view==='quiz'?languages:['en','nl'];
    const images=sources.flatMap(lang=>['','-dark'].map(suffix=>{
      const file=lang+'-'+view+suffix+'.webp';
      const original=readFileSync('assets/screens/'+file);
      const thumb=readFileSync('assets/screens/small/'+file);
      assert.equal(thumb.toString('ascii',8,12),'WEBP');
      assert.ok(thumb.length<original.length && thumb.length<120*1024,file);
      return original;
    }));
    for(const [i,image] of images.entries()){
      assert.equal(image.toString('ascii',8,12),'WEBP');
      assert.ok(images.slice(0,i).every(other=>!other.equals(image)));
    }
  }
});

test('all pages reference the current Pip favicon in vector and tab-sized PNG formats',()=>{
  const icons=[16,32,64].map(size=>['favicon-'+size+'.png','image/png',size+'x'+size]);
  icons.push(['favicon.svg','image/svg+xml','any']);
  for(const [name,type,sizes] of icons){
    const file='assets/'+name;
    const bytes=readFileSync(file);
    if(type==='image/png'){
      const size=Number(sizes.split('x')[0]);
      assert.equal(bytes.readUInt32BE(16),size);
      assert.equal(bytes.readUInt32BE(20),size);
    }else{
      assert.match(bytes.toString(),/<svg [^>]+viewBox="0 0 64 64"/);
    }
    const version=createHash('sha256').update(bytes).digest('hex').slice(0,12);
    for(const dir of paths){
      const tag=index(dir).match(new RegExp('<link rel="icon" href="([^"]+)" type="'+type.replace('+','\\+')+'" sizes="'+sizes+'">'));
      assert.ok(tag,dir+' '+name);
      assert.equal(new URL(tag[1],base+dir).href,base+file+'?v='+version);
    }
  }
});

test('all pages use the Pip app icon and the new sharing preview',()=>{
  for(const path of paths){
    const html=index(path);
    assert.doesNotMatch(html,/terrain\.svg/);
    assert.equal(html.split('assets/app-icon.png?v=').length,4);
    assert.doesNotMatch(html,/assets\/pip-icon\.png/);
    assert.match(html,/rel="apple-touch-icon" href="[^"]+app-icon\.png\?v=[a-f0-9]+" sizes="180x180"/);
    const lang=html.match(/<html lang="(\w+)"/)[1];
    const topic=path.endsWith('discovery/')?'world':path.includes('italy/')?'IT':path.includes('netherlands/')?'NL':path.includes('france/')?'FR':'pip';
    const image=base+'assets/social/guides/'+lang+'-'+topic+'.jpg';
    assert.ok(html.includes('property="og:image" content="'+image+'"'));
    assert.ok(html.includes('name="twitter:image" content="'+image+'"'));
    const bytes=readFileSync(image.slice(base.length));
    const offset=bytes.indexOf(Buffer.from([0xff,0xc0]));
    assert.ok(offset>0);
    assert.equal(bytes.readUInt16BE(offset+5),630);
    assert.equal(bytes.readUInt16BE(offset+7),1200);
  }
  for(const [name,size] of [['app-icon',180],['icon-192',192],['icon-512',512]]){
    const png=readFileSync('assets/'+name+'.png');
    assert.equal(png.readUInt32BE(16),size);
    assert.equal(png.readUInt32BE(20),size);
  }
});

test('all pages use the system font without downloading a web font',()=>{
  assert.match(read('assets/site.css'),/--font-sans:\s*-apple-system,\s*BlinkMacSystemFont,\s*system-ui/);
  for(const path of paths)assert.doesNotMatch(index(path),/as="font"|\.woff2/);
});
