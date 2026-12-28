// Build the static profile fields from CLDR core, IANA zone.tab and the app's postcard captions.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const [cldr,table,captions,date]=process.argv.slice(2);
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const territories=json(cldr+'/supplemental/territoryInfo.json').supplemental.territoryInfo;
const currencies=json(cldr+'/supplemental/currencyData.json').supplemental.currencyData.region;
const scenes=json(captions);
const zones={};
for(const line of readFileSync(table,'utf8').split('\n')) {
  if(!line || line.startsWith('#'))continue;
  const [id,,zone]=line.split('\t');
  (zones[id]??=[]).push(zone);
}
const profiles={};
for(const {id} of json('src/places.json')) {
  const spoken=Object.entries(territories[id]?.languagePopulation||{}).filter(([lang])=>lang!=='und');
  const main=spoken.filter(([,v])=>['official','de_facto_official'].includes(v._officialStatus));
  const selected=spoken.filter(([,v])=>v._officialStatus);
  const ranked=(selected.length?selected:spoken).sort((a,b)=>
    Number(main.includes(b))-Number(main.includes(a)) || +b[1]._populationPercent- +a[1]._populationPercent);
  const languages=[...new Set(ranked.map(([key])=>key.split('_')[0]))].slice(0,5);
  const currency=(currencies[id] || []).flatMap(item=>Object.entries(item))
    .filter(([code,v])=>code!=='XXX'&&v._tender!=='false'&&(!v._to||v._to>=date)&&(!v._from||v._from<=date)).map(([code])=>code);
  profiles[id]={languages,currency,zones:zones[id]||[],scene:scenes[id]};
}
copyFileSync(cldr+'/LICENSE','assets/unicode-LICENSE.txt');
writeFileSync('src/profiles.json',JSON.stringify(profiles,null,2)+'\n');
