// Game rules shared by the hub, the quiz and destination pages.
(() => {
  const {byID,catalog,shuffle,question,labels}=geo;
  const aliases={
    GB:['UK','United Kingdom','Great Britain','Verenigd Koninkrijk'],US:['USA','United States of America','US','VS','EEUU'],
    AE:['UAE'],NL:['Holland','The Netherlands'],CI:['Ivory Coast'],CZ:['Czech Republic'],
    TR:['Turkey','Türkiye'],CV:['Cape Verde'],MM:['Burma'],KR:['Republic of Korea'],
    VA:['Vatican'],CD:['DR Congo','DRC'],CG:['Republic of the Congo'],TL:['East Timor']
  };
  const cities={US:['Washington','Washington DC'],UA:['Kyiv','Kiev'],CN:['Peking','Beijing'],
    MX:['Mexico City','Ciudad de México'],BR:['Brasilia'],KR:['Seoul','Seoel'],VN:['Ha Noi'],
    IN:['New Delhi','Nueva Delhi','Neu Delhi'],EG:['Cairo','Kairo','Le Caire','El Cairo'],
    BF:['Uagadugú','Ouagadougou'],DJ:['Yibuti','Dschibuti'],HT:['Puerto Príncipe'],CM:['Yaundé'],
    EE:['Tallin'],KG:['Biskek','Bichkek','Bischkek'],KH:['Nom Pen','Phnom Penh'],KW:['Kuwait','Kuwait-Stadt','Ciudad de Kuwait'],
    TJ:['Douchanbé','Duschanbe','Dusambé'],TM:['Asjabad','Achgabat','Aschgabat'],UZ:['Taskent','Tachkent','Taschkent'],
    SO:['Mogadiscio','Mogadischu'],SI:['Liubliana','Laibach'],TT:['Puerto España'],ST:['Santo Tomé'],
    MG:['Tananarive'],MD:['Kischinau','Kishinev'],NP:['Katmandú','Katmandou'],OM:['Mascate','Maskat'],
    MN:['Oulan-Bator','Ulan Bator','Ulán Bator'],MM:['Naipyidó','Nay Pyi Taw'],KI:['Tarawa Sur','Zuid-Tarawa'],
    KP:['Pjöngjang','Pionyang'],PG:['Puerto Moresby'],QA:['Doha','Doha Stadt'],AZ:['Bakú','Bakou','Baku'],
    TH:['Bangkok','Krung Thep'],RU:['Moscow','Moskva','Moscou','Moskau','Moscú','Moskou']};
  const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/ß/g,'ss').replace(/ø/g,'o')
    .replace(/ł/g,'l').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/[^\p{L}\p{N}]/gu,'');
  function close(a,b) {
    if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
    let i=0;
    while(a[i]===b[i]&&i<a.length)i++;
    if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  }
  const dictionary={};
  function matches(q,text) {
    const city=q.topic==='capital',input=normalize(text);
    if(!input)return false;
    if(!dictionary[city]) {
      const entries=new Map();
      for(const p of catalog) {
        const words=city?[...p.cities,...(cities[p.id]||[])]:[...p.names,...(aliases[p.id]||[])];
        for(const word of words){
          const key=normalize(word);
          if(!entries.has(key))entries.set(key,new Set());
          entries.get(key).add(p.id);
        }
      }
      dictionary[city]=entries;
    }
    const words=dictionary[city];
    if(words.has(input))return words.get(input).has(q.code);
    const candidates=new Set();
    for(const [word,ids] of words)if(close(input,word))for(const id of ids)candidates.add(id);
    return candidates.size===1&&candidates.has(q.code);
  }
  // Withhold facts and comparisons that could give away a later question.
  function caption(p,future) {
    const pending=future.filter(q=>q.code===p.id);
    return [p.name,!future.some(q=>q.topic==='continent'&&byID.get(q.code).area===p.area)&&geo.continents[p.area],
      p.capital&&!pending.some(q=>q.topic==='capital')&&labels[p.role]+' · '+p.capital].filter(Boolean).join(' · ');
  }
  const classic=[
    ['FJ','FJ TO WS KI VU TV MH PW FM SB PG GU CK NU','postcard'],
    ['AT','FR DE GB IT ES PT NL AT SE NO CZ PL IE GR DK RO FI HU IS','capital'],
    ['NL','NL LU IE CI PL ID AU NZ GR UY BE DE','flag'],
    ['KE','EG KE MA ET ZA ZW TZ NA ZM BW SN GH MG TN','postcard'],
    ['JP','JP KR VN IN TH NP PK BD CN MN PH LA MY LK','map'],
    ['PE','AR BO BR CL CO EC GY PE PY SR UY VE','outline']
  ];
  const area=(ids,quiz=false)=>catalog.filter(p=>ids.includes(p.area)&&p.id.length===2&&(!quiz||p.quiz)).map(p=>p.id);
  const expanded=[
    ['FJ','AS CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PN PW SB TO TV VU WF WS'.split(' '),'postcard'],
    ['AT',area([4],true),'capital'],
    ['NL','NL LU IE CI PL ID AU NZ GR UY BE DE RO TD NO IS FI SE DK CH US MY CO EC IT MX HU BG SI SK CR TH'.split(' '),'flag'],
    ['KE',area([0]),'postcard'],
    ['JP',area([5]),'map'],
    ['PE',area([1,2]),'outline'],
    ['CA',area([2],true),'capital'],
    ['IT',area([4]),'map'],
    ['IN',area([5]),'flag'],
    ['EG',area([0],true),'capital'],
    ['AU',area([3]),'outline'],
    ['BR',area([1,2]),'postcard']
  ];
  // Keep the published Dec 28, 2026 round and its previously earned badges.
  const transition=20815;
  function week(day=geo.today()) {
    const monday=day-(day+3)%7;
    const old=monday<=transition;
    const offset=(monday-transition)/7-1;
    const index=old?Math.floor(monday/7)%classic.length:(offset+4)%expanded.length;
    const [cover,places,topic]=(old?classic:expanded)[index];
    const random=geo.seeded(monday+519);
    const pool=old?places.split(' '):places;
    let targets;
    if(old)targets=shuffle(pool,random).slice(0,10);
    else {
      // Deal ten consecutive entries from a stable, circular deck for each theme.
      const deck=shuffle(pool,geo.seeded(4201+index));
      if(index<classic.length){
        const prev=transition-((3-index+6)%6)*7;
        const seen=new Set(week(prev).list.map(q=>q.code));
        deck.sort((a,b)=>Number(seen.has(a))-Number(seen.has(b)));
      }
      const start=Math.floor(offset/expanded.length)*10;
      targets=Array.from({length:10},(_,i)=>deck[(start+i)%deck.length]);
    }
    const list=targets.map(code=>{
      if(topic==='flag'&&index===2){
        const mate=pool[pool.indexOf(code)^1];
        const others=shuffle(pool.filter(id=>id!==code&&id!==mate),random);
        return geo.buildItem(topic,code,shuffle([code,mate,...others.slice(0,2)],random));
      }
      return question(topic,byID.get(code),4,random);
    });
    return {monday,cover,list,index,title:!old&&index===5?labels.americas:labels.themes[index]};
  }
  function record(mode,percent,bonus=0,event=null) {
    const book=geo.book();
    book.records[mode]=Math.max(book.records[mode]||0,percent);
    book.bonus+=bonus;
    if(event)book.weekly[event.monday]=Math.max(book.weekly[event.monday]||0,Math.round(percent/10));
    geo.saveBook(book);
  }
  function xp(){return geo.experience();}
  function reward(history,mode,amount,day=geo.today(),places=[]){
    const entry=geo.ledger(history,day);
    entry.rounds++;
    entry.modes[mode]=(entry.modes[mode]||0)+1;
    for(const id of new Set(places))entry.places[id]=(entry.places[id]||0)+1;
    entry.xp+=amount;
    history.bonus+=amount;
  }
  function finishBorder(trail,ideal,assisted,day=geo.today()){
    const log=geo.book(),best=ideal===trail.length;
    const score=Math.floor(100*(ideal-1)/(trail.length-1));
    const key='border/'+trail[0]+'/'+trail.at(-1);
    const points=geo.credit(log,day,key,assisted?10:best?50:20);
    const mode=assisted?'assisted':'borders';
    log.records[mode]=Math.max(log.records[mode]??0,score);
    reward(log,mode,points,day,trail);
    geo.saveBook(log);
    return {points,score,star:best&&!assisted};
  }
  function pinHistory(list,answers) {
    const book=geo.book(),points=answers.reduce((sum,a)=>sum+a.score,0);
    book.pinBest=Math.max(book.pinBest??0,points);
    book.pinLog.push({day:geo.today(),pins:list.map((p,i)=>({id:p.id,km:answers[i].distance}))});
    book.pinLog=book.pinLog.slice(-100);
    const key='pin/'+list.map(p=>p.id).sort().join('.');
    reward(book,'pin',geo.credit(book,geo.today(),key,Math.round(points/100)),geo.today(),list.map(p=>p.id));
    geo.saveBook(book);
  }
  function pinStats(rounds=geo.book().pinLog) {
    const pins=rounds.flatMap(r=>r.pins);
    if(!pins.length)return null;
    const avg=items=>items.reduce((sum,p)=>sum+p.km,0)/items.length;
    const size=Math.min(5,Math.floor(rounds.length/2))*5;
    return {count:pins.length,mean:Math.round(avg(pins)),accuracy:Math.round(100*pins.filter(p=>p.km<=500).length/pins.length),
      improvement:size?Math.round(avg(pins.slice(-2*size,-size))-avg(pins.slice(-size))):null};
  }
  function recommendations(day=geo.today()) {
    const info=geo.activity(),queue=[];
    const add=(key,weight)=>queue.push({key,weight});
    geo.due(day).forEach(key=>add(key,500+day-info.schedule[key].day));
    geo.mistakes().forEach(key=>add(key,400));
    for(const [code,row] of Object.entries(info.places)) {
      for(const [topic,date] of Object.entries(row.dates||{})) {
        const age=day-date;
        if(!row.latest?.[topic]||age>=7)add(topic+'/'+code,row.latest?.[topic]?150+Math.min(age,100):330);
      }
    }
    const checked=new Set();
    for(const {day:d,pins} of geo.book().pinLog.slice(-5).reverse()) for(const pin of pins){
      if(checked.has(pin.id))continue;
      checked.add(pin.id);
      if(pin.km>500&&(info.places[pin.id]?.dates?.map??-1)<d)add('map/'+pin.id,280+pin.km/1000);
    }
    const topics=geo.topics.filter(t=>info.topics[t]).sort((a,b)=>{
      const rate=t=>info.topics[t].correct/info.topics[t].total;
      return rate(a)-rate(b);
    });
    const used=new Set(),result=[];
    for(const {key} of queue.sort((a,b)=>b.weight-a.weight)){
      const [topic,id,flag]=key.split('/');
      if(used.has(id))continue;
      used.add(id);
      result.push(question(topic,byID.get(id),4,Math.random,flag==='image',flag==='region'));
      if(result.length===10)break;
    }
    const min=Math.max(5,result.length);
    for(const q of geo.practice('',topics[0]||'mix',4,15)){
      if(result.length>=min)break;
      if(!used.has(q.code)){result.push(q);used.add(q.code);}
    }
    return result;
  }

  // The regional game follows mutual land borders only, with no virtual crossings.
  const neighbors=id=>byID.get(id).borders.filter(other=>other.length===2&&
    byID.get(other).area===byID.get(id).area&&byID.get(other).borders.includes(id));
  function paths(start) {
    const routes=new Map([[start,[start]]]);
    for(const [id,path] of routes)for(const next of neighbors(id)) {
      if(!routes.has(next))routes.set(next,[...path,next]);
    }
    return routes;
  }
  function route(level) {
    const [min,max]=[[2,3],[4,5],[6,9]][level];
    for(const p of shuffle(catalog.filter(p=>p.id.length===2&&p.borders.length))) {
      const choices=[...paths(p.id).values()].filter(path=>path.length>min&&path.length<=max+1);
      if(choices.length)return shuffle(choices)[0];
    }
  }
  Object.assign(geo,{matches,caption,week,record,xp,reward,finishBorder,pinHistory,pinStats,recommendations,neighbors,paths,route});
})();
