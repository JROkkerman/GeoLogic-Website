import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { icons } from './icons.mjs';
import { atlasPages } from './atlas.mjs';
import { discoveryData,localPlaces } from './discovery.mjs';
import { boardingPass } from './boarding.mjs';
import { guidePaths,pageInfo } from './guides.mjs';
import { speech } from './speech.mjs';

const origin = 'https://jrokkerman.github.io/GeoLogic-Website/';
const store = 'https://apps.apple.com/app/id1538766182';
const github = 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection';
const mail = 'jarikokkerman@hotmail.nl';
const names = { en:'English', nl:'Nederlands', de:'Deutsch', fr:'Français', es:'Español', ja:'日本語', ko:'한국어', ar:'العربية', he:'עברית' };
const pages = { home:'', privacy:'privacy/', support:'support/', ...guidePaths, directory:'places/' };
const hashes=new Map();
const read = file => readFileSync('src/' + file, 'utf8').trim();
const languageDir = lang => lang==='en' ? '' : lang+'/';
const layout = read('layout.html').replace(/^( *){{(links|modes)}}$/gm, (_,indent,part)=>
  read(part+'.html').split('\n').map(line=>indent+line.trim()).join('\n'));
const templates = Object.fromEntries([...Object.keys(pages),'place'].map(page => [page,layout.replace('{{content}}',read((['IT','FR','NL'].includes(page)?'lesson':page)+'.html')).replace('{{boarding}}',read('boarding.html'))
  .replace('{{discovery}}',read('discovery.html'))
  .replace('{{guideFooter}}',read('guide-footer.html'))
  .replace('{{storeFooter}}',read('guide-footer.html').slice(read('guide-footer.html').indexOf('<aside')))
  .replaceAll('{{sheetBar}}',read('sheet-bar.html'))]));
const places = JSON.parse(read('places.json'));
const atlasScript=asset('atlas.js');
// Each sample stamp belongs to one of the app’s seven continent collections.
const samples = {EG:'002', JP:'142', NL:'150', US:'003', BR:'005', AU:'009', AQ:'AQ'};
// Build 57's Souvenir.forPlace and PipItem.masteryGoal for the sample passport.
const souvenirs = {EG:'tile', NL:'tile', ES:'tile', IT:'tile', FR:'tag', JP:'globe', US:'tag',
  BR:'trail', AU:'compass', AQ:'globe'};
const looks = {postCap:0, paperPlane:0, aviator:1, starlight:3, travelCase:5, summitCrown:10};
const groups = {gettingStarted:[0,1,2], learning:[3,4,5,6], appleFeatures:[7,8,9], purchases:[10]};
const italy=JSON.parse(read('italy.json'));
assert.equal(new Set(italy.map(area=>area.id)).size,20);
// Same 420 × 238 projection as FlightPath in the app. Each map has its own
// origin, quadratic control point and destination, in that order.
const flights = [
  ['NL','EG',3280,'145 92 210 22 275 202'],
  ['EG','JP',9567,'46 155.5 210 68.5 374 138.5'],
  ['JP','AU',7951,'202.7 92 282 22 217.3 202']
];
const totals = Object.groupBy(places, place=>place.region);
const collections = Object.entries(samples).map(([id,region])=>{
  const group = places.find(place=>place.id===id).region;
  return {id,region,count:totals[group].length};
});
assert.equal(collections.reduce((sum,c)=>sum+c.count,0),242);
const urls = [];
const captions=JSON.parse(read('captions.json'));
const profiles=JSON.parse(read('profiles.json'));
const blink=asset('pip-blink.webp'), nod=asset('pip-nod.webp');

function asset(name) {
  const file = 'assets/' + name;
  if(!hashes.has(file))hashes.set(file,createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,12));
  return file+'?v='+hashes.get(file);
}
const stylesheet=asset('site.css'), preferencesScript=asset('preferences.js');
const planeFrames=asset('previews/flight.webp'),planeMovie=asset('previews/rome-tokyo.mp4'),planePoster=asset('previews/rome-tokyo.webp');
const favicons={favicon:asset('favicon.svg'),favicon16:asset('favicon-16.png'),
  favicon32:asset('favicon-32.png'),favicon64:asset('favicon-64.png')};
const discovery = {mapScript:asset('discovery.mjs'),atlasFile:asset('world.json'),
  dayMap:asset('discovery/day.webp'),nightMap:asset('discovery/night.webp')};
const guideScript=asset('guide.js'), boardingScript=asset('boarding.js');
const postcardScript=asset('postcards.js');
const previewScript=asset('preview.js'), wave=asset('pip-wave.webp'), appIcon=asset('app-icon.png');
function write(dir,html){
  mkdirSync(dir||'.',{recursive:true});
  writeFileSync(dir+'index.html',html.replace(/[ \t]+$/gm,'')+'\n');
}

for(const [lang,native] of Object.entries(names)){
  const rtl=lang==='ar'||lang==='he';
  const copy=JSON.parse(read('locales/'+lang+'.json'));
  const spoken = speech(lang);
  const subject=encodeURIComponent(copy.privacyMail);
  const region=({en:'en-us',ja:'ja-jp',ko:'ko-kr',ar:'ar-sa',he:'he-il'})[lang] || lang+'-'+lang;
  const restoreURL='https://support.apple.com/'+region+'/108096';
  const format=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
    .replace(/\[(.+?)\]/g,'<a href="'+github+'">$1</a>')
    .replace('{email}','<a href="mailto:'+mail+'?subject='+subject+'">'+mail+'</a>');
  const strings={};
  for(const [key,value] of Object.entries(copy)){
    if(['questions','roles','localNames','placeNames'].includes(key))continue;
    assert.equal(typeof value,'string');
    assert.ok(value.trim(),lang+' '+key);
    strings[key]=format(value);
  }
  const policy={policyISODate:strings.policyISODate||'2026-12-31',policyVersion:strings.policyVersion||strings.preview};
  for(const key of ['cloudHeading','sharingHeading','appleHeading','purchasePolicy','supportPolicy']){
    const content=key.endsWith('Heading')?`<h3><strong>${strings[key]}</strong></h3>`:`<p>${strings[key]}</p>`;
    policy[key]=strings[key]?'\n        '+content:'';
  }
  const restoreGuide=`<a href="${restoreURL}">${strings.restoreGuide}</a>`;
  const answers=copy.questions.map(([q,a],i)=>{
    const answer=format(a).replace('{restore}',restoreGuide);
    return `<details${i===0?' open':''}><summary>${format(q)}</summary><p>${answer}</p></details>`;
  });
  assert.deepEqual(Object.values(groups).flat().sort((a,b)=>a-b),Object.keys(answers).map(Number));
  const questions=Object.entries(groups).map(([key,indices])=>
    `<section class="faq-group"><h3>${strings[key]}</h3>\n          ${indices.map(i=>answers[i]).join('\n          ')}\n        </section>`
  ).join('\n        ');
  const home=languageDir(lang);
  // The simulator's Collected tab lists the most recent visits first.
  const stampOrder=['EG','JP','IT','FR','NL','BR','AU','US'];
  const country=new Intl.DisplayNames(lang,{type:'region'});
  const local=localPlaces(places,country,lang);
  const atlas=atlasPages({destinations:local,lang,copy,homeURL:origin+home,origin,icons,atlasScript});
  const mapData=discoveryData(local,copy);
  const flightOptions=boardingPass(local,copy,format);
  const assets=(home?'../':'./')+'assets/';
  const destinations=Object.keys(souvenirs).sort((a,b)=>country.of(a).localeCompare(country.of(b),lang));
  const postcardOptions=destinations.map(id=>`<option value="${id}">${format(country.of(id))}</option>`).join('');
  const accessories=Object.keys(looks).map(id=>'<option value="'+id+'">'+strings[id]+'</option>').join('');
  const continents=['002','005','003','009','150','142','AQ'];
  const cardRegions=JSON.stringify(Object.fromEntries(destinations.map(id=>{
    const region=places.find(p=>p.id===id).region;
    return [id,country.of(continents[region])];
  }))).replaceAll('&','&amp;').replaceAll('<','&lt;');
  const postcard=(id,content='',description='')=>{
    const scene=format(lang==='en'?profiles[id].scene:captions[id][lang]);
    const name=format(country.of(id));
    const label=strings.openPostcard+' · '+name;
    const gift=strings[souvenirs[id]];
    assert.ok(gift && strings['fact'+id],id);
    for (const suffix of ['', '-gold']) assert.ok(existsSync('assets/previews/gift-'+id+suffix+'.webp'));
    return `<a href="${assets}cards/${id}.webp" data-stamp="${id}" data-country="${name}" data-scene="${scene}" data-fact="${strings['fact'+id]}" data-gift="${gift}" aria-label="${description}${label}" title="${label}">${content}</a>`;
  };
  const stops=flights.map(([,id,,points])=>
    `<label><input class="sr-only" type="radio" name="flight" value="${id}" data-path="${points}" data-map="${assets}previews/trip-${id}.webp"${id==='JP'?' checked':''}>
              <img src="${assets}previews/gift-${id}.webp" width="72" height="75" loading="lazy" alt="">
              <span>${country.of(id)}</span></label>`).join('\n            ');
  const routeLabels=flights.map(([from,id,distance])=>
    `<div data-route="${id}" hidden><strong>${country.of(from)} → ${country.of(id)}</strong>
              <span>${distance.toLocaleString(lang)} km</span>
              ${postcard(id,strings.openPostcard)}</div>`).join('\n            ');
  const outfits=Object.entries(looks).map(([item,count])=>{
    const note=count===0?strings.unlocked:count===1?strings.masterOne:strings.masterMany.replace('{n}',count);
    for(const clip of ['','-wave','-blink','-nod'])assert.ok(existsSync('assets/previews/outfits/'+item+clip+'.webp'));
    return `<label title="${strings[item]}"><input class="sr-only" type="radio" name="look" value="${item}" aria-label="${strings[item]}" data-note="${note}">
              <img src="${assets}previews/look-${item}.webp" width="54" height="56" loading="lazy" alt=""></label>`;
  }).join('\n            ');
  const stamps=stampOrder.map((id,i)=>postcard(id).replace('<a ',i>=4?'<a hidden ':'<a ')).join('\n            ');
  // The wider preview includes the two additional sample postcards.
  const spread=['FR','IT','JP','NL','EG','BR','US','AU','ES','AQ'].map(id=>{
    const art=`<img src="${assets}previews/stamp-${id}.webp" width="102" height="102" loading="lazy" alt="">`;
    return postcard(id,art+'<span>'+country.of(id)+'</span>');
  }).join('\n              ');
  const regions=collections.map(({id,region,count})=>{
    const name=country.of(region);
    const total=count===1?strings.oneStamp:strings.stampCount.replace('{n}',count);
    const reward=strings['scarf'+id];
    const row=`<img src="${assets}previews/stamp-${id}.webp" width="72" height="72" loading="lazy" alt="">
                <span><strong>${name}</strong><span>${total} · ${reward}</span></span>
                <img src="${assets}previews/pip-${id}.webp" width="66" height="69" loading="lazy" alt="">`;
    return '<li>'+postcard(id,row,[name,total,reward,''].join(' · '))+'</li>';
  }).join('\n            ');
  // Only the active thumbnail is loaded by the viewer. Keep usable links and
  // a system-aware picture for visitors browsing without JavaScript.
  const screen=(cls,id,label,alt)=>{
    const prefix=assets+'screens/';
    const lounge=['iphone','ipad','duo'].includes(id);
    const file=(lounge?'lounge':lang==='nl'?'nl':'en')+'-'+id;
    const light=file+'.webp', dark=lounge?light:file+'-dark.webp';
    for(const src of [light,dark]){
      assert.ok(existsSync('assets/screens/'+src),src);
      assert.ok(existsSync('assets/screens/small/'+src),src);
    }
    const revision=id==='passport'?'?v=104':'';
    const cover=id==='duo'?` data-cover="${prefix}lounge-cover.webp" data-compact="${strings.coverAlt}"`:'';
    return `<a class="${cls}" href="${prefix}${light}${revision}" data-screen="${label}" data-view="${id}"${lounge?' data-lounge':''} data-alt="${alt}"${cover} aria-label="${strings.enlarge} · ${label}">
          <noscript><picture><source media="(prefers-color-scheme: dark)" srcset="${prefix}small/${dark}${revision}"><img src="${prefix}small/${light}${revision}" alt="${alt}" loading="lazy"></picture></noscript>
          <span class="expand">${icons.expand}</span>
        </a>`;
  };
  const routes=[...Object.entries(pages),...local.map(p=>['place','places/'+p.id.toLowerCase()+'/',p])];
  for(const [page,path,destination] of routes){
    const dir=home+path,root='../'.repeat(dir.split('/').length-1)||'./',base='../'.repeat(path.split('/').length-1)||'./';
    const url=code=>origin+languageDir(code)+path;
    const canonical=url(lang);
    const info=destination?atlas.profile(destination,root,base):page==='directory'?atlas.directory(root):pageInfo({page,lang,base,root,origin,homeURL:origin+home,canonical,store,copy,format,italy});
    const alternates=[...Object.keys(names),'x-default'].map(code=>
      '<link rel="alternate" hreflang="'+code+'" href="'+url(code==='x-default'?'en':code)+'">').join('\n  ');
    const current=name=>name===page?' aria-current="page"':'';
    const languages=Object.entries(names).map(([code,name])=>
      '<a href="'+root+languageDir(code)+path+'" hreflang="'+code+'" lang="'+code+'"'+(code===lang?' aria-current="true"':'')+'>'+name+'</a>').join('\n          ');
    const values={...strings,...policy,...discovery,discoveryData:mapData,...icons,...favicons,lang,direction:rtl?' dir="rtl"':'',native,stamps,spread,regions,stops,routeLabels,outfits,code:lang.toUpperCase(),page,root,base,questions,canonical,
      alternates,languages,mail,store,stylesheet,preferencesScript,previewScript,planeFrames,planeMovie,planePoster,wave,blink,nod,appIcon,badgeLang:lang,badgeWidth:({ja:109,ko:130,fr:127,he:116})[lang]||120,
      postcardScript,accessories,cardRegions,postcardOptions,boardingScript,...flightOptions,...spoken,iceMovie:asset('voice/meet.mp4'),icePoster:asset('voice/ice.webp'),iceTrack:asset('voice/'+lang+'.vtt'),
      phoneScreen:screen('device phone','iphone','iPhone',strings.exploreAlt),
      tabletScreen:screen('device tablet','ipad','iPad',strings.tabletAlt),
      duoScreen:screen('device duo','duo','iPhone Duo',strings.duoAlt),
      passportScreen:screen('passport','passport',strings.passport,strings.passportAlt),
      ...info,guideScript,supportSubject:encodeURIComponent(copy.supportMail),
      placesCurrent:current('directory')||current('place'),homeCurrent:current('home'),privacyCurrent:current('privacy'),supportCurrent:current('support')};
    const html=templates[page].replace(/{{(\w+)}}/g,(_,key)=>{
      assert.ok(Object.hasOwn(values,key),lang+' missing '+key);
      return values[key];
    });
    for(const [,file] of html.matchAll(/(?:src|href)="(?:\.\.?\/)+(assets\/[^"?]+)/g))assert.ok(existsSync(file),file);
    assert.ok(!html.includes('{{')&&!html.includes('{email}')&&!html.includes('{restore}'));
    write(dir,rtl?html.replaceAll('→','←').replaceAll(' km</',lang==='he'?' ק״מ</':' كم</'):html);
    urls.push(canonical);
  }

}
// Both submissions use the same public routes, never preview states or old redirects.
assert.equal(new Set(urls).size,urls.length);
writeFileSync('sitemap.txt',urls.join('\n')+'\n');
writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Built '+urls.length+' pages in '+Object.keys(names).length+' languages.');
