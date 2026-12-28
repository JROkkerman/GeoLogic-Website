(() => {
  const {byID,catalog,labels:ui}=geo;
  const pool=geo.shuffle(catalog.filter(p=>p.quiz&&p.role==='capital'&&p.id.length===2&&geo.compare[p.id].people),geo.seeded(674));
  function mystery(day=geo.today()) {
    const place=pool[day%pool.length];
    const state=geo.book().mysteries[day]||{step:0,score:null};
    return {day,place,...state};
  }
  function guess(id,day=geo.today()) {
    const {place,step,score}=mystery(day);
    if(score!==null||day!==geo.today())return mystery();
    const log=geo.book(),right=id===place.id;
    const points=right?5-step:step===4?0:null;
    log.mysteries[day]={step:points===null?step+1:step,score:points};
    if(points!==null){
      geo.reward(log,'mystery',points*10,day,[place.id]);
      log.records.mystery=Math.max(log.records.mystery??0,points*20);
    }
    geo.saveBook(log);
    if(right)geo.visit(place.id);
    return mystery(day);
  }
  const countries=geo.continents.map((_,i)=>catalog.filter(p=>p.area===i).map(p=>p.id));
  const finished=(ids,log)=>ids.every(id=>log.conquests[id]!==undefined);
  function conquer(id){
    const log=geo.book(),day=geo.today();
    if(log.conquests[id]!==undefined||!byID.has(id))return 0;
    log.conquests[id]=day;
    const extra=finished(countries[byID.get(id).area],log)?100:0;
    if(extra){log.bonus+=extra;geo.ledger(log,day).xp+=extra;}
    geo.saveBook(log);
    return extra;
  }
  function conquestQuiz(id) {
    // All places have a map, outline and postcard, even without a flag or capital.
    const all=geo.localLesson(id);
    return geo.shuffle(all.filter(q=>q.topic!=='continent')).slice(0,3);
  }
  function partyRound(players,rounds) {
    const targets=geo.shuffle(catalog.filter(p=>p.quiz&&p.id.length===2));
    return Array.from({length:players*rounds},(_,i)=>{
      const topic=['flag','capital','outline','postcard','continent'][Math.floor(i/players)%5];
      return geo.question(topic,targets[i],4);
    });
  }
  function trophies() {
    const log=geo.book(),info=geo.activity();
    const total=Object.values(info.topics).reduce((s,t)=>s+t.correct,0);
    const trips=geo.routes.filter(route=>info.trips[route.name]?.length===route.stops.length).length;
    const rows=[
      ['stamps',geo.visits().size,[1,20,100,242],'IT'],
      ['conquest',Object.keys(log.conquests).length,[1,10,50,242],'JP'],
      ['mystery',Object.values(log.mysteries).filter(m=>m.score>0).length,[1,7,30,100],'EG'],
      ['expeditions',trips,[1,3,5,8],'PE'],
      ['weekBadges',Object.values(log.weekly).filter(n=>n>=8).length,[1,4,12,26],'NZ'],
      ['streak',geo.stats().record,[3,7,30,100],'FR'],
      ['correctTotal',total,[10,100,500,2000],'KE'],
      ['pinTitle',log.pinBest||0,[1000,2500,4000,4800],'AU']
    ];
    return rows.map(([key,value,goals,art])=>({key,value,goals,art,tier:goals.filter(g=>value>=g).length}));
  }
  function yearbook(prefix){
    const log=geo.book(),days=geo.activity().days,areas={},places={},modes={};
    const totals={rounds:0,xp:0,correct:0,total:0,places,areas,modes,dates:[]};
    for(const day of new Set([...Object.keys(days),...Object.keys(log.history)])){
      if(!geo.dateText(Number(day)).startsWith(prefix))continue;
      if(days[day]){
        totals.correct+=days[day].correct;totals.total+=days[day].total;
        totals.dates.push({day:Number(day),...days[day]});
      }
      const row=log.history[day];
      if(!row)continue;
      totals.xp+=row.xp;totals.rounds+=row.rounds;
      for(const [id,n] of Object.entries(row.places))places[id]=(places[id]||0)+n;
      for(const [mode,n] of Object.entries(row.modes))modes[mode]=(modes[mode]||0)+n;
      for(const [id,s] of Object.entries(row.areas)) {
        const a=areas[id]??={correct:0,total:0};a.correct+=s.correct;a.total+=s.total;
      }
    }
    totals.dates.sort((a,b)=>a.day-b.day);
    const pct=(rows)=>Math.round(100*rows.reduce((s,d)=>s+d.correct,0)/rows.reduce((s,d)=>s+d.total,0));
    const half=Math.floor(totals.dates.length/2);
    totals.change=half?pct(totals.dates.slice(-half))-pct(totals.dates.slice(0,half)):null;
    totals.best=Object.keys(areas).sort((a,b)=>areas[b].correct/areas[b].total-areas[a].correct/areas[a].total||areas[b].total-areas[a].total)[0];
    const ranked=Object.keys(places).sort((a,b)=>places[b]-places[a]);
    const saved=geo.saved();
    totals.favourites=ranked.filter(id=>saved.has(id)).slice(0,3);
    totals.top=ranked.slice(0,3);
    return totals;
  }

  // Non-musical UI effects are synthesized locally on interaction. No media requests.
  let context;
  const lengths={right:75,wrong:120,stamp:105,trip:220,award:180};
  function enableAudio(){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      context??=new Audio();
      if(context.state==='suspended')context.resume().catch(()=>{});
    }catch{}
  }
  function cue(type){
    const pref=geo.book().preferences;
    if(pref.vibration&&typeof navigator!=='undefined'&&navigator.vibrate){
      try{navigator.vibrate(({right:16,wrong:[22,40,22],stamp:32,trip:[30,50,45],award:[22,40,50]})[type]);}catch{}
    }
    if(!pref.audio)return;
    enableAudio();
    if(!context)return;
    try{
      const seconds=lengths[type]/1000,rate=context.sampleRate;
      const buffer=context.createBuffer(1,Math.floor(rate*seconds),rate);
      const samples=buffer.getChannelData(0);
      const hz=({right:730,wrong:185,stamp:95,trip:430,award:920})[type];
      let phase=0,noise=0;
      for(let i=0;i<samples.length;i++){
        const t=i/samples.length;
        phase+=2*Math.PI*hz*(1+(type==='wrong'?-.52:.5)*t)/rate;
        noise=.6*noise+.4*(Math.random()*2-1);
        const sound=type==='stamp'?noise*2+.45*Math.sin(phase):Math.sin(phase)+.26*Math.sin(phase*2.39);
        samples[i]=.095*sound*Math.min(1,i/(.004*rate))*Math.exp(-5*t)*(1-t);
      }
      const node=context.createBufferSource();
      node.buffer=buffer;node.connect(context.destination);node.start();
    }catch{}
  }
  Object.assign(geo,{countries,conquer,conquestQuiz,finished,mystery,guess,partyRound,trophies,yearbook,cue,enableAudio});
})();
