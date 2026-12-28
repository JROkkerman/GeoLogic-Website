// Shared by the phone, gallery and quiz. Keep the website's progress separate from the app.
const geo = (() => {
  const data = window.geoCatalog || JSON.parse(document.querySelector('#app-data').textContent);
  const byID = new Map(data.catalog.map(place => [place.id, place]));
  const base = document.currentScript.src;
  const asset = path => new URL(path, base).href;
  const savedKey = 'geologic.saved';
  const scoresKey = 'geologic.daily.v1';
  const memory = new Map();
  let persistent = true;

  function read(key) {
    if (persistent) {
      try { return JSON.parse(localStorage.getItem(key)); } catch { persistent = false; }
    }
    return memory.get(key);
  }

  function write(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { persistent = false; }
    document.dispatchEvent(new Event('progresschange'));
  }
  window.addEventListener('storage', e => {
    if (e.key === scoresKey || e.key === savedKey || !e.key) document.dispatchEvent(new Event('progresschange'));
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

  function scores() {
    const obj = read(scoresKey);
    return Object.fromEntries(Object.entries(obj || {}).filter(([day, score]) =>
      /^\d{5}$/.test(day) && Number.isInteger(score) && score >= 0 && score <= 5));
  }

  function finish(day, points) {
    const log = scores();
    log[day] = Math.max(log[day] ?? 0, points);
    write(scoresKey, log);
  }

  function stats(day = today()) {
    const log = scores();
    let streak = 0, record = 0, best = null, last;
    for (const date of Object.keys(log).map(Number).sort((a,b) => a-b)) {
      if (date > day) continue;
      streak = date === last + 1 ? streak + 1 : 1;
      record = Math.max(record, streak);
      best = Math.max(best ?? 0, log[date]);
      last = date;
    }
    if (last < day-1) streak = 0;
    return {streak, record, best, today:log[day], saved:saved().size, persistent};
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
  const topics = ['capital','flag','continent','outline','postcard'];
  const allowed = (p, t) => t === 'capital' ? p.quiz : t !== 'flag' || p.id.length === 2;
  const pools = Object.fromEntries(topics.map(t=>[t, data.catalog.filter(p=>allowed(p,t))]));
  function visits() {
    const ids = read(journal);
    return new Set(Array.isArray(ids) ? ids.filter(id=>byID.has(id)) : []);
  }
  function visit(...ids) {
    const items = visits(), count = items.size;
    for (const id of ids) if (byID.has(id)) items.add(id);
    if (items.size !== count) write(journal,[...items]);
  }
  function mistakes() {
    const items=read(queue);
    return Array.isArray(items) ? items.filter(key=>{
      if (typeof key!=='string') return false;
      const [topic,id]=key.split('/');
      return topics.includes(topic) && byID.has(id) && allowed(byID.get(id),topic);
    }) : [];
  }
  function complete(list, missed) {
    const items=new Set(mistakes());
    for(const q of list) {
      const key=q.topic+'/'+q.code+(q.reverse?'/image':'');
      if (missed.includes(q)) items.add(key);
      else items.delete(key);
    }
    write(queue,[...items]);
    visit(...list.filter(q=>!missed.includes(q)).map(q=>q.code));
  }
  const imageURL=(topic,id)=>asset(topic==='flag'?'flags/'+id+'.svg':topic==='outline'?'outlines/'+id+'.svg':'cards/'+id+'.webp');
  const flagFamilies = ['FR TF PM WF','US UM','GB SH','NO BV SJ','AU HM','FI AX','NZ CK','NL BQ','MC ID','RO TD'];
  function question(topic, p, level=4, random=Math.random, reverse=false) {
    const code=p.id;
    const value=place=>reverse ? place.id : topic==='capital' ? place.capital : place.name;
    const answer=topic==='continent' ? data.continents[p.area] : value(p);
    let pool;
    if(topic==='continent') {
      pool=shuffle(data.continents.filter(x=>x!==answer),random);
    } else {
      const family=topic==='flag' && flagFamilies.find(group=>group.split(' ').includes(code));
      const others=pools[topic].filter(v=>v.id!==code && (!family || !family.split(' ').includes(v.id)));
      const candidates=shuffle(others,random);
      if (level===6) candidates.sort((a,b)=>Number(b.area===p.area)-Number(a.area===p.area));
      if (level===3) candidates.sort((a,b)=>Number(a.area===p.area)-Number(b.area===p.area));
      pool=[...new Set(candidates.map(value).filter(x=>x!==answer))];
    }
    const options=shuffle([...pool.slice(0,level-1),answer],random);
    return {topic,code,answer,options,reverse};
  }
  function seeded(key) {
    let n=key*7919 % 2147483647;
    return ()=> (n=n*48271%2147483647)/2147483647;
  }
  // Each six-day block rotates the topics through all six inhabited continents.
  // Rotate each topic's regional deck independently, in the same order in every locale.
  const decks=topics.map((topic,i)=>Array.from({length:6},(_,area)=>
    shuffle(pools[topic].filter(p=>p.area===area),seeded(71+i*6+area))));
  function daily(day, level=4) {
    const cycle=Math.floor(day/6);
    const regions=shuffle([0,1,2,3,4,5],seeded(cycle+10));
    const questions=topics.map((topic,i)=>{
      const deck=decks[i][regions[(day+i)%6]];
      const target=day%97===0 && i===[1,3,4][Math.floor(day/97)%3] ? byID.get('AQ') : deck[cycle%deck.length];
      return question(topic,target,level,seeded(day*10+i+1));
    });
    return shuffle(questions,seeded(day+1));
  }
  function practice(region, topic, level, count) {
    const groups = (topic==='mix'?topics:[topic]).map(t=>
      shuffle(pools[t].filter(p=>region==='' || p.area===Number(region))).map(p=>[t,p])
    ).filter(group=>group.length);
    const result=[];
    while (groups.some(group=>group.length) && result.length<count) {
      for (const deck of shuffle(groups)) {
        if (!deck.length || result.length===count) continue;
        const [t,p]=deck.pop();
        result.push(question(t,p,level));
      }
    }
    return result;
  }
  function localLesson(id) {
    const place=byID.get(id);
    return topics.filter(t=>allowed(place,t)).map(t=>question(t,place,4,Math.random,
      ['outline','flag','postcard'].includes(t)));
  }
  function review() {
    return mistakes().slice(0,20).map(key=>{
      const [t,id,image]=key.split('/');
      return question(t,byID.get(id),4,Math.random,!!image);
    });
  }
  return {...data, byID, asset, saved, toggle, today, dateText, stats, finish, shuffle, daily,
    visits, visit, mistakes, complete, practice, review, localLesson, imageURL};
})();
