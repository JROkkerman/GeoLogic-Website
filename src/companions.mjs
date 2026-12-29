import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const atlas = JSON.parse(readFileSync('src/watch.json'));
const capitals = JSON.parse(readFileSync('src/capitals.json'));
const stickers = ['Hello','Pilot','Detective','Celebration','Passport','Champion'];
const continents = ['002','005','003','009','150','142','AQ'];
const safe = object=>JSON.stringify(object).replaceAll('&','&amp;').replaceAll('<','&lt;');

// Keep Build 65's WatchAtlas ordering. Only the Watch sheet loads the full deck.
export function companions(lang,copy,format,places,looks,asset) {
  const regions = new Intl.DisplayNames(lang,{type:'region'});
  const name = id=>copy['watch'+id] || regions.of(id);
  assert.deepEqual(atlas.map(([id])=>id),places.map(place=>place.id));
  const stops = atlas.map(([id,kind,value])=>{
    const unit = typeof value==='string'?name(value):value.toLocaleString(lang);
    const fact = copy[kind].replace('{x}',unit);
    if(id.length===2) assert.ok(existsSync('assets/flags/'+id+'.svg'));
    return [id,name(id),fact];
  });
  const file = 'watch/'+lang+'.json';
  writeFileSync('assets/'+file,JSON.stringify(stops)+'\n');
  const continent = id=>regions.of(continents[places.find(p=>p.id===id).region]);
  const prompts = [
    ['FJ','JP','BR','NL'].map(id=>[id,name(id),copy['clue'+id]]),
    ['FR','IT','EG','KR','CA','IN'].map(id=>[name(id),capitals[lang]?.[id] || places.find(p=>p.id===id).capital]),
    ['RW','AU','PE','US','ES','OM'].map(id=>[name(id),continent(id)])
  ];
  for (const pool of prompts) assert.equal(new Set(pool.map(p=>p[1])).size,pool.length);
  const words = Object.fromEntries(['dailyStop','wristQuiz','wristFact','wristBack','wristDone','wristResult',
    'wristNext','wristWhich','wristCapital','wristContinent','wristRight','wristKey','sampleRound'].map(k=>[k,copy[k]]));
  const accessories = Object.keys(looks).map(id=>'<option value="'+id+'">'+format(copy[id])+'</option>').join('');
  const pack = stickers.map((id,i)=>{
    const label=format(copy['sticker'+id]);
    for (const ext of ['png','webp']) assert.ok(existsSync('assets/stickers/'+id+'.'+ext));
    return `<label title="${label}"><input type="radio" name="sticker" class="sr-only" value="${id}" aria-label="${label}"${i===0?' checked':''}>
              <img width="80" height="80" alt="" data-icon="${id}"></label>`;
  }).join('\n            ');
  const cardRegions=Object.fromEntries(places.filter(p=>copy['fact'+p.id]).map(p=>[p.id,continent(p.id)]));
  return {watchDeck:safe({words,prompts,sample:stops.find(([id])=>id==='CW')}),watchFile:asset(file),
    watchImage:asset('watch/'+(lang==='nl'?'Vandaag':'DailyStop')+'.png'),accessories,pack,cardRegions:safe(cardRegions)};
}
