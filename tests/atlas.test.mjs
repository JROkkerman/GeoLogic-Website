import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { existsSync } from 'node:fs';

const source = readFileSync('assets/atlas.js','utf8')+'\n'+readFileSync('assets/games.js','utf8')+'\n'+readFileSync('assets/adventure.js','utf8');
function atlas(path = '', storage = new Map(), blocked = false) {
  const page = readFileSync(path+'index.html','utf8');
  const data = page.match(/id="app-data">(.+?)<\/script>/)[1];
  return runInNewContext(source + '\ngeo', {
    document: {
      currentScript:{src:'https://example.com/assets/atlas.js'},
      querySelector:()=>({textContent:data}),
      dispatchEvent:()=>{}
    },
    window:{addEventListener:()=>{}},
    localStorage:{
      getItem:key=>{ if(blocked) throw Error(); return storage.get(key) ?? null; },
      setItem:(key,value)=>{ if(blocked) throw Error(); storage.set(key,value); }
    },
    URL,Event,atob,btoa
  });
}

test('the gallery contains each atlas entry once and each destination has a complete set of assets',()=>{
  const data = atlas();
  const images = readdirSync('assets/cards');
  assert.equal(data.catalog.length,242);
  assert.equal(data.byID.size,242);
  assert.equal(data.featured.length,12);
  for(const item of data.catalog) {
    assert.ok(images.includes(item.id+'.webp'));
    assert.ok(data.continents[item.area]);
    assert.ok(item.name);
  }
  for(const id of data.featured) {
    assert.ok(data.byID.get(id).pin.every(v=>v>0 && v<100));
    for(const suffix of ['','-night']) {
      const file=id+suffix+'.webp';
      assert.ok(readFileSync('assets/maps/'+file).length);
      assert.ok(readFileSync(file==='IT.webp'?'assets/amalfi.webp':'assets/scenes/'+file).length);
    }
  }
});

test('daily lineups and option order are consistent across five languages for two years',()=>{
  const locales = ['','nl/','de/','es/','fr/'].map(path=>atlas(path));
  let previous;
  for(let day=20600;day<21331;day++) {
    let expected;
    for(const data of locales) {
      const round = data.daily(day);
      assert.equal(round.length,5);
      assert.equal(new Set(round.map(q=>q.code)).size,5);
      assert.equal(new Set(round.map(q=>q.topic)).size,5);
      assert.equal(new Set(round.map(q=>data.byID.get(q.code).area)).size,5);
      const summary=JSON.stringify(round.map(q=>[q.code,q.topic,q.options.indexOf(q.answer)]));
      expected ??= summary;
      assert.equal(summary,expected);
      for(const q of round) {
        assert.ok(q.answer && q.options.includes(q.answer));
        assert.equal(q.options.length,4);
        assert.equal(new Set(q.options).size,4);
        assert.ok(q.options.every(Boolean));
        if(['postcard','flag','outline'].includes(q.topic)) {
          const folder={flag:'flags',outline:'outlines',postcard:'cards'}[q.topic];
          assert.ok(readFileSync('assets/'+folder+'/'+q.code+(q.topic==='postcard'?'.webp':'.svg')).length);
          assert.ok(data.quiz.clues[q.topic+q.code] || data.labels.imageClue);
        }
      }
    }
    assert.notEqual(expected,previous);
    previous=expected;
  }
});

test('streaks, best scores, missed days, repeat sessions and bookmarks',()=>{
  const storage=new Map();
  const data=atlas('',storage);
  const day=data.today(new Date(2028,1,28,23,59));
  assert.equal(data.dateText(day+1),'2028-02-29');
  assert.equal(data.today(new Date(2028,2,1,0,1)),day+2);
  assert.equal(data.stats(day).streak,0);
  data.finish(day,0);
  assert.equal(data.stats(day).today,0);
  data.finish(day,4);
  data.finish(day,3);
  assert.equal(data.stats(day).streak,1);
  assert.equal(data.stats(day).today,4);
  data.finish(day+1,3);
  assert.equal(data.stats(day+2).streak,2);
  assert.equal(data.stats(day+3).streak,0);
  data.finish(day+3,1);
  data.toggle('GR');
  const next=atlas('es/',storage);
  assert.equal(next.stats(day+3).record,2);
  assert.equal(next.stats(day+3).streak,1);
  assert.equal(next.stats(day+3).best,4);
  assert.ok(next.saved().has('GR'));
  next.toggle('GR');
  assert.equal(data.saved().size,0);
});

test('blocked storage keeps scores only in the current page',()=>{
  const data=atlas('',new Map(),true);
  data.finish(21100,5);
  assert.equal(data.stats(21100).best,5);
  assert.equal(data.stats(21100).persistent,false);
  data.toggle('JP');
  assert.ok(data.saved().has('JP'));
});

test('all supported question types and regions are available for personalized practice',()=>{
  const data=atlas();
  for(const [topic,count] of Object.entries({capital:211,flag:237,outline:242,continent:242,postcard:242})) {
    const all=data.practice('',topic,4,300);
    assert.equal(all.length,count);
    assert.equal(new Set(all.map(q=>q.code)).size,count);
    assert.ok(all.every(q=>q.options.includes(q.answer)));
  }
  for(const level of [3,4,6]) {
    const daily=data.daily(20990,level);
    assert.ok(daily.every(q=>q.options.length===level));
    const game=data.practice('4','mix',level,20);
    assert.equal(game.length,20);
    assert.ok(game.every(q=>data.byID.get(q.code).area===4 && q.options.length===level));
  }
  assert.equal(data.practice('6','capital',3,20).length,0);
  assert.equal(data.practice('6','outline',3,20).length,1);
});
test('all 242 pages per language have lessons, working links and preview art',()=>{
  const data=atlas();
  for(const item of data.catalog) {
    const lesson=data.localLesson(item.id);
    assert.ok(lesson.length>=3);
    assert.ok(lesson.every(q=>q.code===item.id && q.options.includes(q.answer)));
    for(const dir of ['','es/','nl/','de/','fr/']){
      const page=readFileSync(dir+'places/'+item.id.toLowerCase()+'/index.html','utf8');
      assert.ok(page.includes('data-place-id="'+item.id+'"'));
      assert.ok(page.includes('assets/social/'+item.id+'.jpg'));
      assert.ok(!page.includes('{{'));
    }
  }
  const world=JSON.parse(readFileSync('assets/world.json'));
  assert.ok(data.catalog.every(({id})=>world[id][0].startsWith('M')));
});
test('mistakes and passport stamps follow the place across languages and retries',()=>{
  const storage=new Map();
  const data=atlas('',storage);
  data.visit('NL','NL');
  const list=data.localLesson('JP');
  data.complete(list,list);
  const french=atlas('fr/',storage);
  assert.equal(french.visits().size,1);
  assert.equal(french.review().length,list.length);
  const review=french.review();
  assert.ok(review.some(q=>q.reverse));
  french.complete(review,[]);
  assert.equal(data.visits().size,2);
  assert.equal(data.review().length,0);
  assert.equal(data.stats().streak,0);
});
test('two full years reach the whole atlas in the daily challenge',()=>{
  const data=atlas();
  const places=new Set();
  for(let day=20600;day<21331;day++) for(const q of data.daily(day))places.add(q.code);
  assert.equal(places.size,242);
});

test('sitemap, internal links, canonical URLs and social images resolve on GitHub Pages',()=>{
  const base='https://jrokkerman.github.io/GeoLogic-Website/';
  const urls=[...readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(new Set(urls).size,1225);
  for(const url of urls) {
    const path=url.slice(base.length)+'index.html';
    const page=readFileSync(path,'utf8');
    assert.ok(page.includes('rel="canonical" href="'+url+'"'),path);
    const image=page.match(/property="og:image" content="(.+?)"/)[1];
    assert.ok(image.startsWith(base) && existsSync(image.slice(base.length)),image);
    for(const [,value] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const resolved=new URL(value,url);
      if(resolved.origin!==new URL(base).origin) continue;
      assert.ok(resolved.href.startsWith(base),resolved.href);
      const file=resolved.pathname.slice(new URL(base).pathname.length);
      assert.ok(existsSync(file+(file.endsWith('/')||!file?'index.html':'')),path+' '+file);
    }
  }
});

test('filtered continent practice asks for the place, including in mixed practice',()=>{
  const data=atlas();
  for(let area=0;area<=6;area++)for(const level of data.levels) {
    const list=data.practice(String(area),'continent',level,20);
    assert.ok(list.length);
    assert.equal(new Set(list.map(q=>q.answer)).size,list.length);
    for(const q of [...list,...data.practice(String(area),'mix',level,20).filter(q=>q.topic==='continent')]){
      assert.ok(q.regional);
      assert.equal(q.options.length,level);
      assert.equal(q.refs.filter(id=>data.byID.get(id).area===area).length,1);
      assert.equal(data.byID.get(q.code).name,q.answer);
    }
  }
});
test('daily records separate levels and preserve unranked streaks',()=>{
  const data=atlas('',new Map([['geologic.daily.v1','{"21000":5}']]));
  data.finish(21001,4,3);
  data.finish(21001,3,6);
  data.finish(21001,0,6);
  data.finish(21002,1,4);
  const stats=data.stats(21002,6);
  assert.equal(stats.record,3);
  assert.equal(stats.legacyBest,5);
  assert.equal(stats.best,3);
  assert.equal(stats.bests[3],4);
  assert.equal(stats.bests[4],1);
  assert.equal(stats.today,undefined);
});
test('friend links reproduce original choices, variants and order in all languages',()=>{
  const data=atlas();
  for(const list of [data.daily(20899,3),data.practice('4','mix',6,20),data.practice('','map',4,10),
      data.localLesson('FR'),data.expedition('safari')]) {
    const hash=data.encode(list,3);
    for(const path of ['','es/','nl/','de/','fr/']){
      const replay=atlas(path).decode(hash);
      assert.ok(replay);
      assert.equal(replay.score,3);
      assert.equal(data.encode(replay.list,replay.score),hash);
      for(const [i,q] of replay.list.entries())assert.equal(q.options.indexOf(q.answer),list[i].options.indexOf(list[i].answer));
    }
  }
  for(const hash of ['#play=bad','#play='+btoa('1.10.0-n-IT-FR-FR-FR'),'#play='+btoa('1.1.9-n-JP-X-Y-Z')])assert.equal(data.decode(hash),null);
});
test('mastery, scheduling and expedition rewards only change on completed rounds',()=>{
  const data=atlas();
  const day=data.today();
  const q=data.localLesson('JP');
  data.complete([q[0]],[q[0]],null,day-1);
  assert.equal(data.due(day-1).length,0);
  assert.equal(data.due(day).length,1);
  assert.equal(data.practice('','capital',3,5)[0].code,'JP');
  data.complete([q[0]],[],null,day);
  assert.equal(data.tier(data.activity().places.JP),'bronze');
  assert.equal(data.due(day+2).length,0);
  assert.equal(data.due(day+3).length,1);
  data.complete([q[0],q[1]],[],null,day+3);
  assert.equal(data.tier(data.activity().places.JP),'silver');
  assert.equal(data.due(day+10).length,1);
  data.complete(q,[],null,day+10);
  assert.equal(data.tier(data.activity().places.JP),'gold');
  assert.equal(data.due(day+24).length,1);
  data.complete(q,[],null,day+24);
  assert.equal(data.due(day+50).length,0);
  for(const route of data.routes) {
    const game=data.expedition(route.name);
    data.complete(game,[game[0]],route.name);
    assert.equal(data.expedition(route.name,null,0).length,1);
    assert.equal(data.expedition(route.name,game[0].code).length,1);
    data.complete([game[0]],[],route.name);
    assert.equal(data.activity().trips[route.name].length,5);
    assert.equal(new Set(route.stops).size,route.name==='eighty'?80:5);
    for(let i=5;i<route.stops.length;i+=5){
      const stage=data.expedition(route.name);
      assert.equal(stage.length,5);
      assert.ok(data.decode(data.encode(stage,5)));
      data.complete(stage,[],route.name);
    }
    assert.equal(data.activity().trips[route.name].length,route.stops.length);
  }
  assert.equal(data.stats().streak,0);
});
test('offline manifests only include project assets, localized pages and install icons',()=>{
  const snapshot=JSON.parse(readFileSync('offline.json'));
  for(const [lang,pages] of Object.entries(snapshot.pages)) {
    assert.equal(pages.filter(p=>p.includes('places/')).length,242);
    for(const file of [...pages,...snapshot.common]){
      assert.ok(!file.startsWith('/') && !file.includes('..'));
      assert.ok(existsSync(file.endsWith('/')?file+'index.html':file));
    }
    const manifest=JSON.parse(readFileSync((lang==='en'?'':lang+'/')+'manifest.webmanifest'));
    assert.equal(manifest.display,'standalone');
    assert.equal(manifest.lang,lang);
  }
});

test('mixed practice exhausts destinations before repeating, even with multiple reviews due',()=>{
  const data=atlas();
  const due=data.localLesson('NL');
  data.complete(due,due,null,data.today()-1);
  for(let i=0;i<500;i++){
    const list=data.practice('4','mix',4,i%2?10:20);
    assert.equal(new Set(list.map(q=>q.code)).size,list.length);
    assert.equal(list[0].code,'NL');
  }
  const ids=new Set(['JP','IT','AU']);
  const list=data.practice('','mix',4,6,ids);
  assert.equal(new Set(list.slice(0,3).map(q=>q.code)).size,3);
  assert.ok(list.every(q=>ids.has(q.code)));
  const flags=data.practice('','flag',4,20,ids);
  assert.equal(flags.length,ids.size);
});

test('recent knowledge can fall to zero while permanent stamps and medals survive',()=>{
  const data=atlas();
  const day=data.today();
  const list=data.localLesson('JP');
  data.complete(list,[],null,day-3);
  assert.equal(data.recall(data.activity().places.JP),100);
  for(let i=0;i<3;i++)data.complete(list,list);
  const item=data.activity().places.JP;
  assert.equal(item.correct,6);
  assert.equal(item.total,24);
  assert.equal(data.tier(item),'gold');
  assert.equal(data.recall(item),0);
  assert.equal(data.book().stamps.JP,day-3);
  assert.equal(data.book().awards.first,day-3);
  data.complete([list[0]],[]);
  assert.equal(data.recall(data.activity().places.JP),17);
});

test('first scores are per level, daily awards are dated only once',()=>{
  const data=atlas(),day=data.today();
  data.finish(day,0,4);data.finish(day,5,4);data.finish(day,2,6);
  assert.equal(data.stats(day,4).first,0);
  assert.equal(data.stats(day,4).today,5);
  assert.equal(data.stats(day,6).first,2);
  for(let i=1;i<=7;i++)data.finish(day+i,5,4);
  assert.equal(data.book().awards.ace,day);
  assert.equal(data.book().awards.onFire,day+6);
});

test('capital coordinates, all scene pins and great-circle distances work across the date line',()=>{
  const data=atlas();
  for(const p of data.catalog){
    assert.ok(Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180);
    assert.ok(data.byID.has(p.near)&&p.scene);
    assert.equal(data.km(p,p),0);
  }
  for(const code of data.featured){
    const [lat,lon]=data.landmarks[code];
    const distance=data.km({lat,lon},data.byID.get(code));
    assert.ok(distance>0&&distance<4000,code+' '+distance);
  }
  assert.equal(data.km({lat:0,lon:-179},{lat:0,lon:179}),222);
  assert.equal(data.km({lat:90,lon:0},{lat:-90,lon:180}),20015);
  assert.equal(data.pinPoints(0),1000);
  assert.ok(data.pinPoints(100)>data.pinPoints(200));
  assert.equal(data.pinPoints(20015),0);
});

test('backup moves progress across languages and rejects malformed data before writing',()=>{
  const a=atlas(),b=atlas('nl/');
  const day=a.today(),questions=a.expedition('alps');
  a.visit('NL','AU');a.toggle('LU');a.finish(day,2);
  a.complete(questions,[questions[0]],'alps');
  const book=a.book();
  book.attempts.push({key:a.encode(questions,0),score:2});
  book.decks.push({name:'Cities',ids:['NL','IT'],topic:'mix'});
  book.pinBest=1900;
  a.saveBook(book);
  const copy=JSON.parse(JSON.stringify(a.backup()));
  assert.ok(b.checkBackup(copy));
  b.restore(copy);
  assert.equal(JSON.stringify(a.backup()),JSON.stringify(b.backup()));
  const saved=JSON.stringify(b.backup());
  for(const corrupt of [
    v=>v[0].push('ZZ'),v=>v[4].push('constructor'),v=>v[6].trips.alps.push('EG'),
    v=>v[7].decks[0].topic='unknown',v=>v[7].pinBest=5001,v=>v[7].attempts[0].key='invalid',
    v=>v[7].awards.first='wrong',v=>v[2][4][day]=8,v=>v[5].push('map/JP/invalid')
  ]){
    const invalid=JSON.parse(saved);
    corrupt(invalid.values);
    assert.throws(()=>b.restore(invalid));
    assert.equal(JSON.stringify(b.backup()),saved);
  }
});

test('local players preserve legacy progress and restore only the active set of keys',()=>{
  const memory=new Map([['geologic.saved','["NL"]'],['geologic.daily.v1','{"21000":4}']]);
  const first=atlas('',memory);
  first.visit('FR');first.toggle('LU');first.record('typing',90,50);
  const old=JSON.stringify(first.backup());
  first.selectPlayer(1,{name:'Alex',avatar:'JP'});
  const next=atlas('es/',memory);
  assert.equal(next.active,1);
  assert.equal(next.saved().size,0);
  assert.equal(next.stats(21000).streak,0);
  assert.equal(next.visits().size,0);
  assert.equal(next.xp(),0);
  next.toggle('JP');next.finish(21000,3);next.record('borders',100,50);
  const copy=next.backup();
  next.toggle('IE'); next.restore(copy);
  assert.deepEqual([...next.saved()],['JP']);
  next.selectPlayer(0);
  assert.equal(JSON.stringify(atlas('',memory).backup()),old);
  assert.equal(first.stats(21000).legacyBest,4);
  first.selectPlayer(1);
  assert.equal(atlas('nl/',memory).book().records.borders,100);
});

test('translation, accent, transposition, alias and near-country checks for typed answers',()=>{
  const data=atlas();
  const capital=code=>({topic:'capital',code});
  const flag=code=>({topic:'flag',code});
  for(const [item,text] of [[capital('JP'),'Tokio'],[capital('JP'),'TkoYo'],[capital('GB'),'Londres'],
    [capital('BR'),'brasilia'],[capital('US'),'Washington DC'],[flag('NL'),'Niederlande'],
    [flag('US'),'USA'],[flag('ES'),'espana'],[flag('CI'),'Ivory Coast']])assert.ok(data.matches(item,text),text);
  for(const [item,text] of [[flag('NE'),'Nigeria'],[flag('IR'),'Iraq'],[flag('AT'),'Australia'],
    [capital('JP'),''],[capital('JP'),'Japan'],[capital('BR'),'Rio de Janeiro']])assert.ok(!data.matches(item,text),text);
  for(const p of data.catalog) {
    for(const word of p.names)assert.ok(data.matches(flag(p.id),word),word);
    for(const word of p.cities)assert.ok(data.matches(capital(p.id),word),word);
  }
});

test('lesson captions withhold answers for later questions in every language',()=>{
  for(const path of ['','es/','fr/','de/','nl/']){
    const data=atlas(path);
    for(const p of data.catalog){
      const lesson=data.localLesson(p.id);
      for(let i=0;i<lesson.length;i++){
        const future=lesson.slice(i+1);
        const caption=data.caption(p,future);
        if(future.some(q=>q.topic==='continent')) {
          assert.ok(!caption.split(' · ').slice(1).includes(data.continents[p.area]),path+p.id);
        }
      }
    }
    const jp=data.localLesson('JP');
    assert.ok(!data.caption(data.byID.get('AZ'),jp.slice(1)).includes(data.continents[5]));
  }
});

test('weekly games rotate on Mondays, match across languages and persist earned scores',()=>{
  const locales=['','nl/','de/','fr/','es/'].map(path=>atlas(path));
  const data=locales[0],monday=data.week(20815).monday;
  assert.equal(new Date(monday*86400000).getUTCDay(),1);
  const seen=new Set();
  for(let i=0;i<12;i++){
    const day=monday+i*7,week=data.week(day);
    seen.add(week.index);
    assert.equal(week.list.length,10);
    assert.equal(new Set(week.list.map(q=>q.code)).size,10);
    const hash=data.encode(week.list,8);
    for(const other of locales) {
      assert.equal(other.encode(other.week(day+6).list,8),hash);
      assert.ok(other.decode(hash));
    }
    data.record('weekly',80,0,week);
    data.record('weekly',60,0,week);
    assert.equal(data.book().weekly[day],8);
  }
  assert.equal(seen.size,12);
  assert.ok(data.checkBackup(data.backup()));
});

test('regional border game has symmetric legal edges and solvable shortest routes',()=>{
  const data=atlas();
  for(let level=0;level<3;level++)for(let n=0;n<40;n++) {
    const path=data.route(level);
    assert.ok(path.length>=[3,5,7][level]&&path.length<=[4,6,10][level]);
    assert.equal(path.length,new Set(path).size);
    assert.equal(path.length,data.paths(path.at(-1)).get(path[0]).length);
    for(let i=1;i<path.length;i++){
      assert.ok(data.byID.get(path[i]).borders.includes(path[i-1]));
      assert.equal(data.byID.get(path[i]).area,data.byID.get(path[0]).area);
    }
  }
  assert.ok(!data.neighbors('FR').includes('BR'));
  assert.equal(data.paths('NL').get('BE').length,2);
  assert.equal(data.paths('NL').get('ES').length,4);
});

test('pinpoint metrics use complete rounds and improve with decreasing distances',()=>{
  const data=atlas(),list=['JP','NL','FR','BR','IT'].map(id=>data.byID.get(id));
  assert.equal(data.pinStats(),null);
  for(const distance of [1200,400])data.pinHistory(list,list.map(()=>({distance,score:data.pinPoints(distance)})));
  const stats=data.pinStats();
  assert.equal(stats.count,10);assert.equal(stats.accuracy,50);
  assert.equal(stats.improvement,800);assert.equal(stats.mean,800);
  assert.equal(data.book().pinBest,5*data.pinPoints(400));
  const file=JSON.parse(JSON.stringify(data.backup()));
  assert.ok(data.checkBackup(file));file.values[7].pinLog[0].pins[1].km=-1;
  assert.ok(!data.checkBackup(file));
});

test('recommendations cover reviews, neglected topics and distant guesses without repeating places',()=>{
  const data=atlas(),day=data.today();
  const lesson=data.localLesson('JP');
  data.complete([lesson[0]],[lesson[0]],null,day-1);
  data.complete(data.localLesson('NL'),[],null,day-14);
  data.pinHistory(['BR','DE','FR','IT','AU'].map(id=>data.byID.get(id)),[2300,50,12,22,12].map(distance=>({distance,score:data.pinPoints(distance)})));
  const smart=data.recommendations();
  assert.equal(smart[0].code,'JP');
  assert.ok(smart.some(q=>q.code==='BR'&&q.topic==='map'));
  assert.ok(smart.some(q=>q.code==='NL'));
  assert.equal(new Set(smart.map(q=>q.code)).size,smart.length);
  assert.ok(data.checkBackup(data.backup()));
});

test('daily replays preserve old XP but award only 10, 2 and 0 per place and topic per day',()=>{
  const storage=new Map(),data=atlas('',storage),day=data.today(),list=data.daily(day,4);
  const old=data.activity();old.topics.outline={correct:15,total:21};
  storage.set('geologic.learning.v1',JSON.stringify(old));
  assert.equal(data.xp(),150);
  for(let i=0;i<10;i++)assert.equal(data.complete(list,[],null,day,'daily'),[50,10][i]||0);
  assert.equal(data.xp(),210);
  assert.equal(data.complete(list,[],null,day+1,'daily'),50);
  assert.equal(data.xp(),260);
  assert.equal(data.book().history[day].xp,60);
  assert.equal(data.book().history[day].rounds,10);
  assert.ok(data.checkBackup(data.backup()));
});

test('guided border routes cannot farm rewards or grant an unaided record or star',()=>{
  const data=atlas(),route=['NL','BE','FR'];
  let win=data.finishBorder(route,3,true);
  assert.equal(win.star,false);
  assert.equal(win.points,10);
  assert.equal(data.book().records.assisted,100);
  assert.equal(data.book().records.borders,undefined);
  assert.equal(data.finishBorder(route,3,true).points,0);
  win=data.finishBorder(route,3,false);
  assert.equal(win.star,true);
  assert.equal(win.points,40);
  assert.equal(data.book().records.borders,100);
  assert.equal(data.finishBorder(route,3,false).points,0);
  assert.equal(data.xp(),50);
  assert.ok(data.checkBackup(data.backup()));
});

test('weekly rotation avoids the previous ten targets for every theme, including the transition',()=>{
  const data=atlas(),translation=atlas('es/'),seen=new Map();
  for(let day=20815-35;day<=20815+210*7;day+=7){
    const event=data.week(day);
    const ids=event.list.map(q=>q.code);
    assert.equal(new Set(ids).size,10);
    if(seen.has(event.index))assert.deepEqual([...ids.filter(id=>seen.get(event.index).includes(id))],[]);
    seen.set(event.index,ids);
    assert.ok(translation.decode(data.encode(event.list,8)));
    assert.ok(event.list.every(q=>q.options.length===4&&new Set(q.options).size===4));
  }
  assert.equal(seen.size,12);
});

test('all conquest targets are playable, each continent pays once and trophy tiers reach platinum',()=>{
  const data=atlas();
  for(const ids of data.countries){
    assert.ok(ids.length);
    let total=0;
    for(const id of ids){
      const game=data.conquestQuiz(id);
      assert.equal(new Set(game.map(q=>q.topic)).size,3);
      assert.ok(game.every(q=>q.code===id&&q.options.includes(q.answer)));
      assert.ok(data.decode(data.encode(game,3)));
      total+=data.conquer(id);
    }
    assert.equal(total,100);
    assert.equal(data.conquer(ids.at(-1)),0);
    assert.ok(data.finished(ids,data.book()));
  }
  assert.equal(data.xp(),700);
  assert.equal(data.trophies().find(t=>t.key==='conquest').tier,4);
  assert.ok(data.checkBackup(data.backup()));
});

test('party players receive equal topics per round and distinct places without profile changes',()=>{
  const data=atlas();
  for(let n=2;n<=6;n++){
    const game=data.partyRound(n,10);
    assert.equal(game.length,10*n);
    assert.equal(new Set(game.map(q=>q.code)).size,10*n);
    for(let i=0;i<game.length;i+=n){
      const batch=game.slice(i,i+n);
      assert.equal(new Set(batch.map(q=>q.topic)).size,1);
      assert.ok(batch.every(q=>q.options.includes(q.answer)&&q.options.length===4&&q.answer));
    }
  }
  assert.equal(data.xp(),0);
  assert.equal(data.visits().size,0);
});

test('mysteries persist per local day across languages, deduct clues and guesses, then lock',()=>{
  const storage=new Map(),data=atlas('',storage),other=atlas('nl/',storage),day=data.today();
  const id=data.mystery().place.id;
  assert.notEqual(data.mystery(day+1).place.id,id);
  assert.equal(other.mystery().place.id,id);
  data.guess(null);data.guess('wrong');
  assert.equal(other.mystery().step,2);
  assert.equal(other.guess(id).score,3);
  assert.equal(data.guess(id).score,3);
  assert.equal(data.xp(),30);
  assert.ok(data.visits().has(id));
  assert.ok(data.checkBackup(data.backup()));
  const failed=atlas();
  for(let i=0;i<5;i++)failed.guess('wrong');
  assert.equal(failed.guess(id).score,0);
  assert.equal(failed.xp(),0);
});

test('yearbook aggregates only matching periods, counts saved places, and validates new backup fields',()=>{
  const data=atlas(),a=Date.UTC(2026,1,1)/86400000,list=data.localLesson('JP');
  data.toggle('JP');
  data.complete(list,list,null,a,'practice');data.complete(list,[],null,a+8,'practice');
  data.complete(list,[],null,a+40,'practice');
  const feb=data.yearbook('2026-02'),year=data.yearbook('2026');
  assert.equal(feb.rounds,2);assert.equal(year.rounds,3);
  assert.equal(feb.change,100);assert.equal(feb.xp,10*list.length);
  assert.equal(feb.favourites[0],'JP');assert.equal(feb.best,String(data.byID.get('JP').area));
  assert.equal(data.yearbook('2025').change,null);
  assert.ok(data.checkBackup(data.backup()));
  for(const bad of [{quizXP:-1},{conquests:{XX:a}},{preferences:{audio:'yes'}},{history:{[a]:{xp:5}}},{mysteries:{[a]:{step:8,score:9}}}]){
    const file=data.backup();Object.assign(file.values.at(-1),bad);
    assert.equal(data.checkBackup(file),false);
  }
});

test('scores earned before hint tracking remain visible as earlier records',()=>{
  const storage=new Map(),data=atlas('',storage),old=data.backup();
  const book=old.values.at(-1);
  delete book.history;
  book.records.borders=100;
  data.restore(old);
  assert.equal(data.book().records.legacyBorder,100);
  assert.equal(data.book().records.borders,undefined);
  data.finishBorder(['BE','FR','ES'],3,true);
  assert.equal(data.book().records.assisted,100);
  assert.equal(data.book().records.borders,undefined);
  assert.equal(data.book().records.legacyBorder,100);
  assert.ok(data.checkBackup(data.backup()));
});
