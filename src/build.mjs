import { readdirSync, statSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';

import { icons } from './icons.mjs';

const names = { en: 'English', nl: 'Nederlands', de: 'Deutsch', fr: 'Français', es: 'Español' };
const pages = { home: '', privacy: 'privacy/', support: 'support/' };
const read = file => readFileSync('src/' + file, 'utf8').trim();
// Give each changed stylesheet or script a fresh cache key on GitHub Pages.
function asset(name) {
  const file = 'assets/' + name;
  const version = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12);
  return file + '?v=' + version;
}

const layout = read('layout.html').replaceAll('{{links}}', read('links.html'));
const stylesheet = asset('site.css');
const preferencesScript = asset('preferences.js');
const guide = asset('guide.js');
const atlas = asset('atlas.js');
const phone = asset('travel.js');
const places = JSON.parse(read('places.json'));
const featured = 'IT JP CH GR FR BR EG KE AU PE CA IN'.split(' ');
const facts = JSON.parse(read('facts.json'));
const origin = 'https://jrokkerman.github.io/GeoLogic-Website/';
const urls = [];
const awards=asset('awards.js'),adventure=asset('adventure.js'),library=asset('library.js'),views=asset('views.js'),party=asset('party.js'),journeys=asset('journeys.js');
const games=asset('games.js'), hub=asset('hub.js'), globeScript=asset('globe.js');
const journal=asset('journal.js'), pinpoint=asset('pinpoint.js');
const world=asset('world.js'), mapQuiz=asset('map-quiz.js'), progress=asset('progress.js'), offlineScript=asset('offline.js');
const profiles=JSON.parse(read('profiles.json'));
const captions=JSON.parse(read('captions.json'));
const notes=JSON.parse(read('landmarks.json'));
const landmarks=JSON.parse(read('pins.json'));
const pagesOffline={};
const mapFile = asset('world.json');
const motion = asset('motion.js');
const templates = Object.fromEntries([...Object.keys(pages),'destination'].map(page => [page,layout
  .replace('{{content}}',read(page+'.html')).replace('{{discovery}}',read('discovery.html')).replace('{{hub}}',read('hub.html')).replace('{{library}}',read('library.html'))
  .replace('{{progressPanel}}',read('progress.html')).replace('{{mapView}}',read('map.html')).replace('{{quizDialogs}}',read('quiz.html'))
  .replace('{{phone}}',read('phone.html')).replace('{{gallery}}',read('gallery.html'))]));
const rad = n => n * Math.PI / 180;
function distance(p,q) {
  return Math.sin(rad(p.y-q.y)/2)**2 + Math.cos(rad(p.y))*Math.cos(rad(q.y))*Math.sin(rad(p.x-q.x)/2)**2;
}
const nearest = Object.fromEntries(places.map(({id}) =>
  [id,places.map(p=>p.id).filter(k=>k!==id).sort((a,b)=>distance(facts[id],facts[a])-distance(facts[id],facts[b])).slice(0,5)]));
for (const {id,quiz,capital} of places) {
  assert(facts[id] && (!quiz || capital));
  for (const dir of ['outlines',...(id.length===2?['flags']:[])]) assert(existsSync('assets/'+dir+'/'+id+'.svg'),id);
  assert(existsSync('assets/social/'+id+'.jpg'));
}
const capitals = JSON.parse(read('capitals.json'));
assert.equal(new Set(places.map(p => p.id)).size, 242);
for (const {id} of places) assert(existsSync('assets/cards/' + id + '.webp'), id);
for (const id of featured) {
  for (const suffix of ['', '-night']) {
    assert(existsSync('assets/maps/' + id + suffix + '.webp'), id);
    if (id !== 'IT' || suffix) assert(existsSync('assets/scenes/' + id + suffix + '.webp'), id);
  }
}
const reference = JSON.parse(read('locales/en.json'));
const regionsByLanguage=Object.keys(names).map(lang=>new Intl.DisplayNames(lang,{type:'region'}));
const github = 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection';
const mail = 'jarikokkerman@hotmail.nl';
const languageDir = lang => lang === 'en' ? '' : lang + '/';

// Locale files contain plain text, emphasized app labels and two fixed links.
function format(text, subject) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.+?)\]/g, '<a href="' + github + '">$1</a>')
    .replace('{email}', '<a href="mailto:' + mail + '?subject=' + subject + '">' + mail + '</a>');
}

for (const [lang, native] of Object.entries(names)) {
  const copy = JSON.parse(read('locales/' + lang + '.json'));
  function validate(value, ref, key) {
    if (typeof ref === 'string') {
      assert(typeof value === 'string' && value.trim(), lang + ' missing ' + key);
      const tokens = s => [...s.matchAll(/{\w+}/g)].map(m => m[0]).sort();
      assert.deepEqual(tokens(value), tokens(ref), lang + ' placeholders in ' + key);
      return;
    }
    assert.deepEqual(Object.keys(value).sort(), Object.keys(ref).sort(), lang + ' ' + key);
    for (const [k,v] of Object.entries(ref)) validate(value[k], v, key + '.' + k);
  }
  validate(copy, reference, lang);
  const strings = {};
  const markup = text => format(text, encodeURIComponent(copy.privacyMail));
  for (const [key, text] of Object.entries({...copy,...copy.travel})) {
    if (typeof text === 'string') strings[key] = markup(text);
  }
  const store = 'https://apps.apple.com/app/id1538766182';
  const check = file => assert(existsSync(file), 'Missing asset ' + file);
  const features = {
    explore: ['globe', 'JP', ['explore', 'night', 'postcards', 'japan']],
    learn: ['book', 'FR', ['learn', 'japanquiz', 'outline', 'corrections']],
    challenge: ['trophy', 'CH', ['challenge', 'profile']]
  };
  const tours = {};
  const featureCards = Object.entries(features).map(([name,[icon,art,slides]]) => {
    assert.equal(copy.tours[name].length, slides.length);
    tours[name] = {name:copy[name], slides:slides.map((slide,i) => {
      check('assets/screens/' + slide + '.webp');
      return [slide,...copy.tours[name][i]];
    })};
    return `<a href="#how-to-play" class="feature" data-tour="${name}">
        <img src="${languageDir(lang) ? '../' : './'}assets/cards/${art}.webp" alt="">
        <span class="badge">${icons[icon]}</span>
        <h2>${strings[name]}</h2><span class="open">${icons.arrow}</span>
      </a>`;
  }).join('\n      ');
  const steps = ['country','feedback','corrections'].map((screen,i) => {
    check('assets/screens/' + screen + '.webp');
    return `<details name="guide" data-image="${screen}" data-alt="${strings['stepAlt'+(i+1)]}"${!i?' open':''}>
          <summary><span>${i+1}</span>${strings['step'+(i+1)]}</summary>
          <p>${strings['copy'+(i+1)]}</p>
          <div class="phone"><img class="screen" src="${lang === 'en' ? './' : '../'}assets/screens/${screen}.webp" width="660" height="1435" loading="lazy" alt="${strings['stepAlt'+(i+1)]}"></div>
        </details>`;
  }).join('\n        ');
  const questions = copy.questions.map(([q,a],i) =>
    `<details${i===0?' open':''}><summary>${markup(q)}</summary><p>${markup(a)}</p></details>`
  ).join('\n        ');
  const region = new Intl.DisplayNames(lang, {type:'region'});
  const countries = {};
  for (const code of 'IT FR CH GR JP BR AU KE CA PE MX NL NZ IN TH'.split(' ')) {
    check('assets/cards/' + code + '.webp');
    countries[code] = region.of(code);
  }
  for (const code of ['AU','IT','BR','FR','GR','NL']) check('assets/quiz/' + code + '.svg');
  const continents = [...copy.quiz.continents, region.of('AQ')];
  const regions = continents.map((name,i) => `<option value="${i}">${markup(name)}</option>`).join('');
  const catalog = places.map(({id,name,capital,region:area,pin,quiz}) => {
    const localName = id.length === 2 ? region.of(id) : name;
    const translated = capitals[lang]?.[id] || capital;
    const role = ({'Government seat':'gov','Legislative capital':'legislative','Administrative capital':'admin',
      'Constitutional capital':'constitutional','Federal city':'seat','Capital island':'point'})[facts[id].role] || 'capital';
    return {id, name:localName, capital:translated, area, pin, quiz, role,
      lat:-facts[id].y,lon:facts[id].x,scene:lang==='en'?profiles[id].scene:captions[id][lang],
      near:facts[id].borders[0]||nearest[id][0], borders:facts[id].borders,
      names:[...new Set([name,...(id.length===2?regionsByLanguage.map(r=>r.of(id)):[])])],
      cities:[...new Set([capital,...Object.values(capitals).map(c=>c[id])].filter(Boolean))],
      alias:[localName!==name && name, translated!==capital && capital].filter(Boolean).join(' ')};
  });
  const assets = (lang === 'en' ? './' : '../') + 'assets/';
  function destination(id, menu) {
    const place = markup(region.of(id));
    const image = `<img alt="" src="${assets}cards/${id}.webp">`;
    return menu ? `<button data-place="${id}">${image}${place}${icons.chevron}</button>`
      : `<button data-destination="${id}" title="${place}" aria-label="${place}" aria-pressed="${id==='IT'}">${image}</button>`;
  }
  const destinations = featured.map(id => destination(id,false)).join('');
  const placeOptions = featured.map(id => destination(id,true)).join('');
  const compare=Object.fromEntries(catalog.map(({id})=>[id,{
    people:facts[id].population, land:facts[id].area,
    speech:profiles[id].languages.map(code=>new Intl.DisplayNames(lang,{type:'language'}).of(code)),
    currency:profiles[id].currency.map(code=>new Intl.DisplayNames(lang,{type:'currency'}).of(code)+' ('+code+')'),
    zones:profiles[id].zones
  }]));
  const appData = JSON.stringify({tours, countries, quiz:copy.quiz, catalog, featured, landmarks, compare, continents, mapFile, labels:copy.travel, again:copy.again}).replaceAll('<','\\u003c');

  const awardsMarkup=['first','ten','globeAward','ace','onFire'].map((key,i)=>
    '<span data-award="'+key+'">'+[icons.pin,icons.bookmark,icons.globe,icons.trophy,icons.fire][i]+strings[key]+'</span>').join('');
  const dataName='catalog-'+lang+'.js';
  writeFileSync('assets/'+dataName, 'window.geoCatalog='+appData+';\n');
  const dataScript=asset(dataName);
  const items = Object.fromEntries(catalog.map(p=>[p.id,p]));
  const number = new Intl.NumberFormat(lang,{maximumFractionDigits:2});
  const languagesOf=new Intl.DisplayNames(lang,{type:'language',fallback:'none'});
  const currencyOf=new Intl.DisplayNames(lang,{type:'currency'});
  const join=list=>new Intl.ListFormat(lang,{style:'long',type:'conjunction'}).format(list);
  function profile(id) {
    const p=items[id], f=facts[id];
    const neighbors=f.borders.length ? f.borders : nearest[id];
    const nearList=neighbors.map(k=>'<a href="../'+k.toLowerCase()+'/"><img loading="lazy" src="{{root}}assets/cards/'+k+'.webp" alt="">'+markup(items[k].name)+icons.chevron+'</a>').join('');
    const coords=number.format(Math.abs(f.y))+'° '+(f.y<0?'N':'S')+' · '+number.format(Math.abs(f.x))+'° '+(f.x<0?'W':'E');
    const fact=(key,value)=>value?'<div><dt>'+strings[key]+'</dt><dd>'+markup(value)+'</dd></div>':'';
    const factsList=fact(p.capital ? p.role : 'point',p.capital || f.reference)+
      fact('population',f.population && number.format(f.population))+fact('land',f.area && number.format(f.area)+' km²')+fact('coords',coords);
    const info=profiles[id];
    const tongues=info.languages.map(code=>languagesOf.of(code)||({zdj:'Shingazidja',wni:'Shindzuani'})[code]).filter(Boolean);
    const cash=info.currency.map(code=>currencyOf.of(code)+' ('+code+')');
    const clocks=info.zones.length?'<div class="time-list"><dt>'+strings.timeZone+'</dt><dd data-zones="'+info.zones.join(' ')+'">'+markup(info.zones.join(', '))+'</dd></div>':'';
    const extras='<dl>'+fact('languagesLabel',join(tongues))+fact('money',join(cash))+clocks+'</dl>';
    const other=Object.keys(facts).filter(k=>Math.abs(f.y-facts[k].y)<.5 && distance(f,facts[k])>.03)
      .sort((a,b)=>Math.abs(f.y-facts[a].y)-Math.abs(f.y-facts[b].y))[0];
    const km=other ? 12742*Math.asin(Math.min(1,Math.sqrt(distance(f,facts[other])))) : Math.abs(f.y)*111.195;
    const geoFact=markup((other?copy.travel.latitudePair:copy.travel.latitudeFact)
      .replace('{place}',other?items[other].name:'').replace('{km}',number.format(Math.round(km))));
    return {id,geoFact,extras,sceneNote:notes[id]?'<p>'+markup(notes[id][lang])+'</p>':'',sceneName:markup(lang==='en'?info.scene:captions[id][lang]),longitude:f.x,latitude:f.y,placeName:markup(p.name),regionName:markup(continents[p.area]),factsList,
      flagImage:id.length===2?'<img src="{{root}}assets/flags/'+id+'.svg" alt="">':'',
      nearTitle:f.borders.length?strings.borders:strings.near, nearList,
      title:markup(p.name)+' · '+strings.mapName+' · GeoLogic',
      description:markup([p.name,continents[p.area],p.capital,copy.travel.mapName,copy.travel.practice,'GeoLogic'].filter(Boolean).join(' · '))};
  }
  const home=languageDir(lang);
  const rootPrefix=home?'../':'./';
  const manifest={id:rootPrefix,start_url:'./',scope:rootPrefix,name:strings.homeMeta,short_name:'GeoLogic',
    lang,description:copy.homeDescription,theme_color:'#0757d5',background_color:'#f3f8ff',display:'standalone',
    icons:[192,512].map(size=>({src:rootPrefix+'assets/icon-'+size+'.png',type:'image/png',sizes:size+'x'+size})),
    shortcuts:[['daily','daily'],['practice','practice'],['journey','journey']].map(([key,path])=>({name:copy.travel[key],url:'./#'+path}))};
  mkdirSync(home||'.',{recursive:true});
  writeFileSync(home+'manifest.webmanifest',JSON.stringify(manifest,null,2)+'\n');
  pagesOffline[lang]=[home+'manifest.webmanifest','assets/'+dataName];
  for (const [page, path, id] of [...Object.entries(pages),...places.map(({id})=>['destination','places/'+id.toLowerCase()+'/',id])]) {
    const dir = languageDir(lang) + path;
    const base = '../'.repeat(path.split('/').length-1) || './';
    pagesOffline[lang].push(dir||'./');
    const canonical=origin+dir;
    urls.push(canonical);
    const social=origin+'assets/social/'+(id || 'preview')+'.jpg';
    const root = '../'.repeat(dir.split('/').length - 1) || './';
    const url = code => root + languageDir(code) + path;
    const alternates = Object.keys(names).map(code =>
      `<link rel="alternate" hreflang="${code}" href="${url(code)}">`
    ).join('\n  ');
    const languages = Object.entries(names).map(([code, name]) =>
      `<a href="${url(code)}" hreflang="${code}" lang="${code}"${lang === code ? ' aria-current="true"' : ''}>${name}</a>`
    ).join('\n          ');
    const current = name => page === name ? ' aria-current="page"' : '';
    const values = {
      ...strings, ...icons, offlineScript, awardsMarkup, canonical, social, featureCards, questions, steps, mail, appData, store, lang, native, page, code: lang.toUpperCase(), root, base, alternates, languages,
      stylesheet, preferencesScript, destinations, placeOptions, regions,
      title: strings[page + 'Meta'], description: strings[page + 'Description'],
      homeCurrent: current('home'), supportCurrent: current('support'), privacyCurrent: current('privacy'),
      supportSubject: encodeURIComponent(copy.supportMail),
      ...(id ? profile(id) : {}),
      guideScript: (page==='home' || id) ? (id?[dataScript,atlas,games,adventure,awards,mapQuiz,guide,world,progress]:[atlas,games,adventure,awards,views,mapQuiz,guide,phone,world,progress,motion,journal,pinpoint,hub,globeScript,library,party,journeys]).map(file => `<script defer src="${root}${file}"></script>`).join('\n  ') : ''
    };
    const html = templates[page]
      .replace(/{{(\w+)}}/g, (_, key) => {
        assert(Object.hasOwn(values, key), 'Unknown template key ' + key);
        return String(values[key]).replaceAll('{{root}}',root);
      }).replace(/^ +$/gm, '');
    for (const [, file] of html.matchAll(/(?:src|href)="(?:\.\.?\/)+(assets\/[^"?]+)/g)) check(file);
    mkdirSync(dir || '.', { recursive: true });
    writeFileSync(dir + 'index.html', html + '\n');
  }
}

writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Built',urls.length,'localized pages');

const common=readdirSync('assets',{recursive:true}).sort()
  .filter(f=>!f.startsWith('social/')&&!f.startsWith('catalog-')&&!f.endsWith('.txt')&&statSync('assets/'+f).isFile())
  .map(f=>'assets/'+f);
const release=createHash('sha256');
const disk=f=>f.endsWith('/')?f+'index.html':f;
for(const file of [...common,...Object.values(pagesOffline).flat()])release.update(file).update(readFileSync(disk(file)));
const size=Math.ceil([...common,...pagesOffline.en].reduce((n,f)=>n+statSync(disk(f)).size,0)/1e6);
writeFileSync('offline.json',JSON.stringify({version:release.digest('hex').slice(0,14),size,common,pages:pagesOffline},null,2)+'\n');
