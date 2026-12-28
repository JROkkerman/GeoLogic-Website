// Shared by the phone, gallery and quiz. Keep the website's progress separate from the app.
const geo = (() => {
  const data = window.geoCatalog || JSON.parse(document.querySelector('#app-data').textContent);
  const byID = new Map(data.catalog.map(place => [place.id, place]));
  const base = document.currentScript.src;
  const asset = path => new URL(path, base).href;
  // The original, unprefixed keys always belong to the first explorer.
  let persistent=true;
  const profilesKey='geologic.players.v1';
  const original={active:0,players:[{name:'',avatar:'IT'}]};
  function profiles() {
    try {
      const file=JSON.parse(localStorage.getItem(profilesKey));
      if(file?.players?.[file.active])return file;
    } catch { persistent=false; }
    return original;
  }
  const active=profiles().active;
  const prefix=active?'geologic.p'+active+'.':'';
  function selectPlayer(index,player) {
    const file=profiles();
    if(!Number.isInteger(index)||index<0||index>file.players.length)throw Error();
    if(player) {
      if(!player.name.trim()||player.name.length>26||!data.featured.includes(player.avatar))throw Error();
      file.players[index]={name:player.name.trim(),avatar:player.avatar};
    }
    if(!file.players[index])throw Error();
    file.active=index;
    localStorage.setItem(profilesKey,JSON.stringify(file));
  }
  const savedKey = 'geologic.saved';
  const scoresKey = 'geologic.daily.v1';
  const levelsKey='geologic.levels.v1', activityKey='geologic.learning.v1';
  const firstKey='geologic.first.v1', bookKey='geologic.journal.v2';
  const levels=[3,4,6];
  const memory = new Map();

  function read(key) {
    if (persistent) {
      try { return JSON.parse(localStorage.getItem(prefix+key)); } catch { persistent = false; }
    }
    return memory.get(key);
  }

  function write(key, value, notify=true) {
    memory.set(key, value);
    try { localStorage.setItem(prefix+key, JSON.stringify(value)); } catch { persistent = false; }
    if (notify) document.dispatchEvent(new Event('progresschange'));
  }
  // Never apply another tab's profile to an in-progress round.
  const syncProfile=()=>{if(profiles().active!==active)window.location.reload();};
  window.addEventListener('pageshow',syncProfile);
  window.addEventListener('storage', e => {
    if(e.key===profilesKey||!e.key)syncProfile();
    if (!e.key || e.key.startsWith('geologic.')) document.dispatchEvent(new Event('progresschange'));
  });

  function saved() {
    const ids = read(savedKey);
    return new Set(Array.isArray(ids) ? ids.filter(id => byID.has(id)) : []);
  }

  function toggle(id) {
    const ids = saved();
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    write(savedKey, [...ids]);
  }

  // Local calendar days represented as integer ordinals, independent of DST.
  function today(now = new Date()) {
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  }
  const dateText = day => new Date(day * 86400000).toISOString().slice(0, 10);

  // Legacy days still count towards streaks, but never become ranked scores.
  function validScores(obj) {
    return Object.fromEntries(Object.entries(obj || {}).filter(([day, score]) =>
      /^\d{5}$/.test(day) && Number.isInteger(score) && score >= 0 && score <= 5));
  }
  function finish(day, points, level=4) {
    if (!levels.includes(level) || !Number.isInteger(points) || points<0 || points>5) return;
    const records=read(levelsKey) || {};
    const log=validScores(records[level]);
    if(log[day]===undefined) {
      const first=read(firstKey)||{};
      (first[level]??={})[day]=points;
      write(firstKey,first,false);
    }
    log[day]=Math.max(log[day] ?? 0,points);
    const before=stats(day);
    write(levelsKey,{...records,[level]:log,last:level},false);
    const history=book();
    if(!before.perfect && points===5)history.awards.ace??=day;
    if(before.record<7 && stats(day).record>=7)history.awards.onFire??=day;
    saveBook(history);
  }
  function stats(day=today(), level) {
    const records=read(levelsKey) || {};
    const selected=level || records.last || 4;
    const legacy=validScores(read(scoresKey));
    const days=new Set(Object.keys(legacy).map(Number));
    const bests={};
    const todayScores={};
    for (const n of levels) {
      const log=validScores(records[n]);
      bests[n]=null;
      for(const key of Object.keys(log)) {
        if(+key>day) continue;
        days.add(+key);
        bests[n]=Math.max(bests[n]??0,log[key]);
      }
      todayScores[n]=log[day];
    }
    let streak=0, record=0, last;
    for(const date of [...days].sort((a,b)=>a-b)) {
      if(date>day)continue;
      streak=date===last+1?streak+1:1;
      record=Math.max(record,streak);
      last=date;
    }
    if(last<day-1)streak=0;
    const old=Object.values(legacy);
    const legacyBest=old.length ? Math.max(...old) : null;
    return {streak,record,bests,level:selected,best:bests[selected],legacyBest,
      perfect:legacyBest===5 || Object.values(bests).includes(5),today:todayScores[selected],first:read(firstKey)?.[selected]?.[day],
      saved:saved().size,persistent,days};
  }

  function shuffle(list, random = Math.random) {
    const items = [...list];
    for (let i=items.length-1;i>0;i--) {
      const j = Math.floor(random()*(i+1));
      [items[i],items[j]] = [items[j],items[i]];
    }
    return items;
  }

  const journal = 'geologic.passport.v1', queue = 'geologic.review.v1';
  const dailyTopics=['capital','flag','continent','outline','postcard'];
  const topics=[...dailyTopics,'map'];
  const allowed=(p,t)=>t==='capital'?p.quiz:t!=='flag'||p.id.length===2;
  const pools=Object.fromEntries(topics.map(t=>[t,data.catalog.filter(p=>allowed(p,t))]));
  const routes=[
    {name:'alps',cover:'CH',stops:['FR','CH','IT','AT','SI']},
    {name:'safari',cover:'KE',stops:['KE','TZ','ZM','BW','ZA']},
    {name:'med',cover:'GR',stops:['ES','TN','MT','GR','EG']},
    {name:'silk',cover:'CN',stops:['CN','KG','UZ','IR','TR']},
    {name:'caribbean',cover:'CU',stops:['CU','JM','DO','PR','BB']},
    {name:'nordic',cover:'NO',stops:['DK','NO','SE','FI','IS']},
    {name:'amazon',cover:'BR',stops:['EC','PE','BO','CO','BR']},
    {name:'eighty',cover:'JP',stops:'PT ES FR GB IE IS NO SE FI EE LV LT PL DE NL BE CH AT CZ HU RO GR TR GE AM AZ KZ UZ IN NP BT BD TH KH VN MY SG ID PH TW JP KR AU NZ FJ WS TO CL AR UY BR PY BO PE EC CO PA CR NI HN GT MX US CA CU JM DO TT CV SN GH MA EG ET KE TZ ZM ZW BW ZA'.split(' ')}
  ];
  function visits() {
    const ids = read(journal);
    return new Set(Array.isArray(ids) ? ids.filter(id=>byID.has(id)) : []);
  }
  function book() {
    const stored=read(bookKey);
    const log={stamps:{},awards:{},attempts:[],decks:[],pinBest:null,pinLog:[],records:{},weekly:{},bonus:0,history:{},conquests:{},mysteries:{},replays:{},badges:{},preferences:{},...stored};
    // Earlier rounds didn't store hint usage, so keep that best score in its own row.
    if(!stored?.history&&log.records.borders!==undefined){
      log.records.legacyBorder=log.records.borders;
      delete log.records.borders;
    }
    return log;
  }
  const saveBook=(value,notify=true)=>write(bookKey,value,notify);
  function recordDates(earned,day=today(),history=book()) {
    const prior=visits();
    for(const id of earned) if(!prior.has(id))history.stamps[id]=day;
    const awardsFor=list=>({first:list.size>=1,ten:list.size>=10,
      globeAward:new Set([...list].map(id=>byID.get(id).area)).size>=6});
    const old=awardsFor(prior);
    for(const [name,active] of Object.entries(awardsFor(earned))) {
      if(active && !old[name])history.awards[name]??=day;
    }
    saveBook(history,false);
  }
  function visit(...ids) {
    const items = visits(), count = items.size;
    for (const id of ids) if (byID.has(id)) items.add(id);
    if (items.size !== count) { recordDates(items); write(journal,[...items]); }
  }
  const keyOf=q=>[q.topic,q.code,q.reverse?'image':q.regional?'region':''].filter(Boolean).join('/');
  function validKey(key) {
    if(typeof key!=='string') return false;
    const [topic,id]=key.split('/');
    return topics.includes(topic) && byID.has(id) && allowed(byID.get(id),topic);
  }
  function mistakes() {
    const items=read(queue);
    return Array.isArray(items)?items.filter(validKey):[];
  }
  function activity() {
    const raw=read(activityKey)||{};
    return {days:raw.days||{},places:raw.places||{},topics:raw.topics||{},schedule:raw.schedule||{},trips:raw.trips||{}};
  }
  function tier(item) {
    const skills=item?.skills?.length || 0;
    return skills>=4?'gold':skills>=2?'silver':skills?'bronze':'';
  }
  // Permanent medals and the most recent answer per topic are independent.
  function recall(row) {
    const values=Object.values(row?.latest||{});
    return values.length ? Math.round(values.filter(Boolean).length*100/values.length) : null;
  }
  function due(day=today()) {
    return Object.entries(activity().schedule).filter(([k,v])=>validKey(k) && v.day<=day)
      .sort((a,b)=>a[1].day-b[1].day).map(([k])=>k);
  }
  // An immediate retry clears the mistake list. Later successful recalls advance the schedule.
  const intervals=[1,3,7,14];
  function ledger(history,day=today()){
    return history.history[day]??={rounds:0,xp:0,places:{},areas:{},modes:{}};
  }
  // An old journal has only cumulative topic counts. Keep that XP as a baseline.
  function experience(history=book(),info=activity()) {
    return history.bonus+(history.quizXP??Object.values(info.topics).reduce((sum,t)=>sum+t.correct*10,0));
  }
  function credit(history,day,key,amount) {
    const log=history.replays[day]??={};
    const delta=Math.max(0,amount-(log[key]||0));
    log[key]=(log[key]||0)+delta;
    for(const d of Object.keys(history.replays))if(+d<day-7)delete history.replays[d];
    return delta;
  }
  function complete(list, missed, trip, day=today(), mode='practice') {
    const info=activity(), items=new Set(mistakes()), earned=visits();
    const history=book(),entry=ledger(history,day);
    history.quizXP??=experience(history,info)-history.bonus;
    entry.rounds++;
    entry.modes[mode]=(entry.modes[mode]||0)+1;
    let gained=0;
    const update=(record,key,right)=>{
      const row=record[key]??={correct:0,total:0};
      row.total++;
      if(right)row.correct++;
      return row;
    };
    for(const q of list) {
      const key=keyOf(q), right=!missed.includes(q);
      const row=update(info.places,q.code,right);
      (row.latest??={})[q.topic]=right;
      (row.dates??={})[q.topic]=day;
      update(info.topics,q.topic,right);
      update(info.days,day,right);
      entry.places[q.code]=(entry.places[q.code]||0)+1;
      update(entry.areas,byID.get(q.code).area,right);
      if(!right) {
        items.add(key);
        info.schedule[key]={step:0,day:day+1};
        continue;
      }
      const taskKey=q.topic+'/'+q.code;
      const previous=history.replays[day]?.[taskKey]||0;
      gained+=credit(history,day,taskKey,previous?12:10);
      earned.add(q.code);
      items.delete(key);
      row.skills=[...new Set([...(row.skills||[]),q.topic])];
      const task=info.schedule[key];
      if(task && task.day<=day) {
        const step=task.step+1;
        if(step>=intervals.length)delete info.schedule[key];
        else info.schedule[key]={step,day:day+intervals[step]};
      }
      if(trip && routes.some(r=>r.name===trip && r.stops.includes(q.code))) {
        info.trips[trip]=[...new Set([...(info.trips[trip]||[]),q.code])];
      }
    }
    history.quizXP+=gained;
    entry.xp+=gained;
    recordDates(earned,day,history);
    write(queue,[...items],false);
    write(journal,[...earned],false);
    write(activityKey,info);
    return gained;
  }
  const imageURL=(topic,id)=>asset(topic==='flag'?'flags/'+id+'.svg':topic==='outline'?'outlines/'+id+'.svg':'cards/'+id+'.webp');
  const flagFamilies = ['FR TF PM WF','US UM','GB SH','NO BV SJ','AU HM','FI AX','NZ CK','NL BQ','MC ID','RO TD'];
  // Keep the option IDs alongside localized text so a shared round is language-independent.
  function buildItem(topic,code,refs,reverse=false,regional=false) {
    const place=byID.get(code);
    function value(id) {
      if(topic==='map' || reverse) return id;
      if(topic==='continent' && !regional) return data.continents[Number(id)];
      const target=byID.get(id);
      return topic==='capital'?target.capital:target.name;
    }
    const answer=value(topic==='continent'&&!regional ? String(place.area) : code);
    return {topic,code,reverse,regional,refs,options:refs.map(value),answer};
  }
  function question(topic,p,level=4,random=Math.random,reverse=false,regional=false) {
    const code=p.id;
    let choices,answer=code;
    if(topic==='continent' && !regional) {
      answer=String(p.area);
      choices=shuffle(data.continents.map((_,i)=>String(i)).filter(id=>id!==answer),random);
    } else {
      const family=topic==='flag' && flagFamilies.find(group=>group.split(' ').includes(code));
      const others=pools[topic].filter(v=>v.id!==code && (!regional || v.area!==p.area) &&
        (!family || !family.split(' ').includes(v.id)));
      const candidates=shuffle(others,random);
      if(level===6) candidates.sort((a,b)=>Number(b.area===p.area)-Number(a.area===p.area));
      if(level===3) candidates.sort((a,b)=>Number(a.area===p.area)-Number(b.area===p.area));
      const seen=new Set([topic==='capital'?p.capital:p.name]);
      choices=candidates.filter(v=>{
        const text=topic==='capital'?v.capital:v.name;
        if(seen.has(text))return false;
        seen.add(text);return true;
      }).map(v=>v.id);
    }
    return buildItem(topic,code,shuffle([...choices.slice(0,level-1),answer],random),reverse,regional);
  }
  function seeded(key) {
    let n=key*7919 % 2147483647;
    return ()=> (n=n*48271%2147483647)/2147483647;
  }
  // Each six-day block rotates the topics through all six inhabited continents.
  // Rotate each topic's regional deck independently, in the same order in every locale.
  const decks=dailyTopics.map((topic,i)=>Array.from({length:6},(_,area)=>
    shuffle(pools[topic].filter(p=>p.area===area),seeded(71+i*6+area))));
  function daily(day, level=4) {
    const cycle=Math.floor(day/6);
    const regions=shuffle([0,1,2,3,4,5],seeded(cycle+10));
    const questions=dailyTopics.map((topic,i)=>{
      const deck=decks[i][regions[(day+i)%6]];
      const target=day%97===0 && i===[1,3,4][Math.floor(day/97)%3] ? byID.get('AQ') : deck[cycle%deck.length];
      return question(topic,target,level,seeded(day*10+i+1));
    });
    return shuffle(questions,seeded(day+1));
  }
  function practice(region,topic,level,count,ids=null) {
    const priority=new Set(due());
    const groups=(topic==='mix'?topics:[topic]).map(t=>{
      const regional=region!=='' && t==='continent';
      return shuffle(pools[t].filter(p=>(!ids || ids.has(p.id)) && (region==='' || p.area===Number(region)))).map(p=>
        ({t,p,regional,due:priority.has(keyOf({topic:t,code:p.id,regional}))})
      ).sort((a,b)=>Number(a.due)-Number(b.due));
    }).filter(g=>g.length);
    const result=[], used=new Set(), rotation=new Set();
    while(result.length<count) {
      // Visit every target before reusing one in a small regional deck.
      let candidates=groups.map(deck=>({deck,index:deck.findLastIndex(q=>!used.has(q.p.id))}))
        .filter(c=>c.index>=0);
      if(!candidates.length) {
        if(!groups.some(deck=>deck.length))break;
        used.clear();
        continue;
      }
      const pending=candidates.filter(({deck,index})=>deck[index].due);
      if(pending.length)candidates=pending;
      if(candidates.every(c=>rotation.has(c.deck)))rotation.clear();
      const [{deck,index}]=shuffle(candidates.filter(c=>!rotation.has(c.deck)));
      const [{t,p,regional}]=deck.splice(index,1);
      rotation.add(deck);
      used.add(p.id);
      result.push(question(t,p,level,Math.random,false,regional));
    }
    return result;
  }
  function localLesson(id) {
    const place=byID.get(id);
    return topics.filter(t=>allowed(place,t)).map(t=>question(t,place,4,Math.random,
      ['outline','flag','postcard'].includes(t)));
  }
  function review(scheduled=false,place) {
    if(place)return localLesson(place);
    return (scheduled?due():mistakes()).slice(0,20).map(key=>{
      const [t,id,variant]=key.split('/');
      return question(t,byID.get(id),4,Math.random,variant==='image',variant==='region');
    });
  }
  function expedition(name,stop=null,stage=null) {
    const route=routes.find(r=>r.name===name);
    const done=activity().trips[name]||[];
    const stops=stage===null?route.stops:route.stops.slice(stage*5,stage*5+5);
    const replay=stops.every(id=>done.includes(id));
    const pending=stops.filter(id=>stop?id===stop:replay||!done.includes(id));
    return pending.slice(0,5).flatMap(id=>{
      const i=route.stops.indexOf(id);
      let topic=['map','flag','capital','outline','postcard'][i%5];
      if(!allowed(byID.get(id),topic))topic='outline';
      return [question(topic,byID.get(id),4,Math.random,['flag','outline','postcard'].includes(topic))];
    });
  }
  // Only geography identifiers, answer order and the sender's score are shared.
  function encode(list,score) {
    const body=list.map(q=>[topics.indexOf(q.topic),q.reverse?'i':q.regional?'r':'n',q.code,...q.refs].join('-')).join('.');
    return '#play='+btoa('1.'+score+'.'+body).replaceAll('=','');
  }
  function decode(hash) {
    if(!/^#play=[A-Za-z0-9+/]{4,1100}$/.test(hash))return null;
    try {
      const [version,points,...rows]=atob(hash.slice(6)).split('.');
      if(version!=='1' || !rows.length || rows.length>20 || !/^\d{1,2}$/.test(points) || +points>rows.length)return null;
      const list=[];
      for(const row of rows) {
        const [index,mode,code,...refs]=row.split('-');
        const topic=topics[index],place=byID.get(code);
        const reverse=mode==='i',regional=mode==='r';
        if(!/^\d$/.test(index)||!topic||!place||!allowed(place,topic)||!['i','n','r'].includes(mode))return null;
        if(reverse && !['flag','outline','postcard'].includes(topic) || regional && topic!=='continent')return null;
        if(!levels.includes(refs.length) || new Set(refs).size!==refs.length)return null;
        if(topic==='continent' && !regional) {
          if(!refs.includes(String(place.area)) || !refs.every(id=>/^[0-6]$/.test(id)))return null;
        } else if(!refs.includes(code) || !refs.every(id=>byID.has(id) && allowed(byID.get(id),topic) &&
            (!regional || id===code || byID.get(id).area!==place.area)))return null;
        const q=buildItem(topic,code,refs,reverse,regional);
        if(new Set(q.options).size!==refs.length)return null;
        list.push(q);
      }
      return {list,score:+points};
    } catch {return null;}
  }
  function km(a,b) {
    const rad=Math.PI/180;
    const h=Math.sin((b.lat-a.lat)*rad/2)**2+
      Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;
    return Math.round(12742*Math.asin(Math.min(1,Math.sqrt(h))));
  }
  const pinPoints=distance=>Math.round(1000*Math.exp(-distance/1600));

  // Import only known website progress. Never import arbitrary browser storage.
  const keys=[savedKey,scoresKey,levelsKey,firstKey,journal,queue,activityKey,bookKey];
  const storageKeys=keys.map(k=>prefix+k);
  function backup() {
    return {format:'GeoLogic/1',date:dateText(today()),values:[
      [...saved()],validScores(read(scoresKey)),read(levelsKey)||{},read(firstKey)||{},
      [...visits()],mistakes(),activity(),book()
    ]};
  }
  function checkBackup(file) {
    const number=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max;
    const day=k=>/^\d{5}$/.test(k);
    const ids=id=>byID.has(id);
    const arr=(list,valid)=>Array.isArray(list)&&list.every(valid);
    const unique=(list,valid)=>arr(list,valid)&&new Set(list).size===list.length;
    const dict=(o,valid)=>o && typeof o==='object' && !Array.isArray(o) &&
      Object.entries(o).every(([k,v])=>valid(k,v));
    const fields=(o,names)=>dict(o,k=>names.includes(k));
    const scores=o=>dict(o,(k,v)=>day(k)&&number(v,5));
    const counts=row=>number(row?.total)&&number(row.correct,row.total);
    const topic=t=>topics.includes(t);
    const allowedKey=k=>validKey(k) && /^(capital|postcard|map|flag|continent|outline)\/[A-Z]{2,3}(\/(region|image))?$/.test(k);
    if(file?.format!=='GeoLogic/1'||!Array.isArray(file.values)||file.values.length!==keys.length)return false;
    const [savedIDs,legacy,logs,first,visits,errors,a,b]=file.values;
    return !!(unique(savedIDs,ids)&&unique(visits,ids)&&scores(legacy)&&unique(errors,allowedKey)&&
      dict(logs,(k,v)=>k==='last'?levels.includes(v):levels.map(String).includes(k)&&scores(v))&&
      dict(first,(k,v)=>levels.map(String).includes(k)&&scores(v))&&
      fields(a,['days','topics','places','schedule','trips'])&&
      dict(a.days,(k,v)=>day(k)&&counts(v))&&dict(a.topics,(k,v)=>topic(k)&&counts(v))&&
      dict(a.places,(k,v)=>ids(k)&&counts(v)&&(!('skills' in v)||unique(v.skills,topic))&&
        (!('latest' in v)||dict(v.latest,(t,r)=>topic(t)&&typeof r==='boolean'))&&
        (!('dates' in v)||dict(v.dates,(t,d)=>topic(t)&&number(d,99999))))&&
      dict(a.schedule,(k,v)=>allowedKey(k)&&number(v?.step,3)&&number(v.day,99999))&&
      dict(a.trips,(k,v)=>routes.some(r=>r.name===k&&unique(v,id=>r.stops.includes(id))))&&
      fields(b,['stamps','awards','attempts','decks','pinBest','pinLog','records','weekly','bonus','history','conquests','mysteries','replays','badges','preferences','quizXP'])&&
      (!('pinLog' in b)||arr(b.pinLog,r=>number(r?.day,99999)&&arr(r.pins,p=>ids(p?.id)&&number(p.km,20016))&&r.pins.length===5))&&
      (!('bonus' in b)||number(b.bonus))&&
      (!('quizXP' in b)||number(b.quizXP))&&
      (!('history' in b)||dict(b.history,(d,e)=>day(d)&&number(e?.rounds)&&number(e.xp)&&
        dict(e.places,(id,v)=>ids(id)&&number(v))&&dict(e.areas,(k,v)=>/^[0-6]$/.test(k)&&counts(v))&&
        dict(e.modes,(k,v)=>/^[a-z]{2,18}$/.test(k)&&k!=='constructor'&&number(v))))&&
      (!('replays' in b)||dict(b.replays,(d,log)=>day(d)&&dict(log,(k,v)=>/^[A-Za-z/.-]{1,60}$/.test(k)&&number(v,100))))&&
      (!('conquests' in b)||dict(b.conquests,(id,d)=>ids(id)&&number(d,99999)))&&
      (!('badges' in b)||dict(b.badges,(k,d)=>/^[a-z]+[1-4]$/.test(k)&&number(d,99999)))&&
      (!('mysteries' in b)||dict(b.mysteries,(d,v)=>day(d)&&number(v?.step,4)&&(v.score===null||number(v.score,5))))&&
      (!('preferences' in b)||dict(b.preferences,(k,v)=>['audio','vibration'].includes(k)&&typeof v==='boolean'))&&
      (!('records' in b)||dict(b.records,(k,v)=>['daily','practice','typing','weekly','smart','friend','borders','legacyBorder','assisted','trip','map','conquest','mystery'].includes(k)&&number(v,100)))&&
      (!('weekly' in b)||dict(b.weekly,(k,v)=>day(k)&&number(v,10)))&&
      dict(b.stamps,(k,v)=>ids(k)&&number(v,99999))&&
      dict(b.awards,(k,v)=>['first','ten','globeAward','ace','onFire'].includes(k)&&number(v,99999))&&
      arr(b.attempts,r=>typeof r?.key==='string'&&number(r.score,20)&&r.score<=decode(r.key.replace('#type=','#play='))?.list.length)&&
      arr(b.decks,d=>typeof d?.name==='string'&&d.name.trim()&&d.name.length<=48&&
        (d.topic==='mix'||topic(d.topic))&&unique(d.ids,ids)&&d.ids.length)&&
      (b.pinBest===null||number(b.pinBest,5000)));
  }
  function restore(file) {
    if(!checkBackup(file)||!persistent)throw Error('Invalid or unavailable');
    const before=storageKeys.map(k=>localStorage.getItem(k));
    let i=0;
    try {
      for(;i<keys.length;i++)localStorage.setItem(storageKeys[i],JSON.stringify(file.values[i]));
    } catch(error) {
      while(i-->0) {
        if(before[i]===null)localStorage.removeItem(storageKeys[i]);
        else localStorage.setItem(storageKeys[i],before[i]);
      }
      throw error;
    }
    keys.forEach((key,i)=>memory.set(key,file.values[i]));
    document.dispatchEvent(new Event('progresschange'));
  }
  return {...data,byID,asset,experience,ledger,credit,profiles,selectPlayer,active,question,seeded,buildItem,saved,toggle,today,dateText,stats,finish,shuffle,daily,topics,levels,
    visits,visit,recall,book,saveBook,backup,restore,checkBackup,km,pinPoints,mistakes,complete,practice,review,localLesson,imageURL,activity,tier,due,routes,expedition,encode,decode};
})();
