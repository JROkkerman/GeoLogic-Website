// Shared by the phone, gallery and quiz. Keep the website's progress separate from the app.
const geo = (() => {
  const data = window.geoCatalog || JSON.parse(document.querySelector('#app-data').textContent);
  const byID = new Map(data.catalog.map(place => [place.id, place]));
  const base = document.currentScript.src;
  const asset = path => new URL(path, base).href;
  const savedKey = 'geologic.saved';
  const scoresKey = 'geologic.daily.v1';
  const levelsKey='geologic.levels.v1', activityKey='geologic.learning.v1';
  const levels=[3,4,6];
  const memory = new Map();
  let persistent = true;

  function read(key) {
    if (persistent) {
      try { return JSON.parse(localStorage.getItem(key)); } catch { persistent = false; }
    }
    return memory.get(key);
  }

  function write(key, value, notify=true) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { persistent = false; }
    if (notify) document.dispatchEvent(new Event('progresschange'));
  }
  window.addEventListener('storage', e => {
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
    log[day]=Math.max(log[day] ?? 0,points);
    write(levelsKey,{...records,[level]:log,last:level});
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
      perfect:legacyBest===5 || Object.values(bests).includes(5),today:todayScores[selected],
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
    {name:'med',cover:'GR',stops:['ES','TN','MT','GR','EG']}
  ];
  function visits() {
    const ids = read(journal);
    return new Set(Array.isArray(ids) ? ids.filter(id=>byID.has(id)) : []);
  }
  function visit(...ids) {
    const items = visits(), count = items.size;
    for (const id of ids) if (byID.has(id)) items.add(id);
    if (items.size !== count) write(journal,[...items]);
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
  function due(day=today()) {
    return Object.entries(activity().schedule).filter(([k,v])=>validKey(k) && v.day<=day)
      .sort((a,b)=>a[1].day-b[1].day).map(([k])=>k);
  }
  // An immediate retry clears the mistake list. Later successful recalls advance the schedule.
  const intervals=[1,3,7,14];
  function complete(list, missed, trip, day=today()) {
    const info=activity(), items=new Set(mistakes()), earned=visits();
    const update=(record,key,right)=>{
      const row=record[key]??={correct:0,total:0};
      row.total++;
      if(right)row.correct++;
      return row;
    };
    for(const q of list) {
      const key=keyOf(q), right=!missed.includes(q);
      const row=update(info.places,q.code,right);
      update(info.topics,q.topic,right);
      update(info.days,day,right);
      if(!right) {
        items.add(key);
        info.schedule[key]={step:0,day:day+1};
        continue;
      }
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
    for(const key of Object.keys(info.days))if(+key<day-365)delete info.days[key];
    write(queue,[...items],false);
    write(journal,[...earned],false);
    write(activityKey,info);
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
  function practice(region,topic,level,count) {
    const priority=new Set(due());
    const groups=(topic==='mix'?topics:[topic]).map(t=>{
      const regional=region!=='' && t==='continent';
      return shuffle(pools[t].filter(p=>region==='' || p.area===Number(region))).map(p=>
        ({t,p,regional,due:priority.has(keyOf({topic:t,code:p.id,regional}))})
      ).sort((a,b)=>Number(a.due)-Number(b.due));
    }).filter(g=>g.length);
    const result=[];
    while(groups.some(g=>g.length) && result.length<count) {
      const pending=groups.filter(g=>g.at(-1)?.due);
      for(const deck of shuffle(pending.length?pending:groups)) {
        if(!deck.length || result.length===count)continue;
        const {t,p,regional}=deck.pop();
        result.push(question(t,p,level,Math.random,false,regional));
      }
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
  function expedition(name) {
    const route=routes.find(r=>r.name===name);
    const done=activity().trips[name]||[];
    return route.stops.flatMap((id,i)=>{
      if(done.length<route.stops.length && done.includes(id))return [];
      const topic=['map','flag','capital','outline','postcard'][i];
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
  return {...data,byID,asset,saved,toggle,today,dateText,stats,finish,shuffle,daily,topics,levels,
    visits,visit,mistakes,complete,practice,review,localLesson,imageURL,activity,tier,due,routes,expedition,encode,decode};
})();
