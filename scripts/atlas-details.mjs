// Extract names for learning pages from the same offline geography datasets as the app.
// Keep coordinates, boundaries and exercise logic in the app.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const root=process.argv[2]||'../GeoLogic - Apple/Shared/Resources';
const load=name=>JSON.parse(readFileSync(join(root,name+'.json'),'utf8'));
const geography=load('Geography');
const details=Object.fromEntries(Object.entries(geography).map(([id,{aliases}])=>[id,{aliases}]));
function add(id,group,name) {
  if(!details[id]||!name)return;
  name=name.replaceAll('\u200e','').trim();
  if(name==='Shenyeng')name='Shenyang';
  const values=details[id][group]??=[];
  if(!values.includes(name))values.push(name);
}
for (const city of [...load('Cities'),...load('CourseCities')]) add(city.country,'cities',city.name);
for (const feature of [...load('QuizAtlas'),...load('LocalAtlas')]){
  const type=feature.id.split('-')[0];
  const group=type==='area'||/^[A-Z]{2}$/.test(type)?'regions':type==='pin'?'sites':'nature';
  for(const id of feature.countries) add(id,group,feature.name);
}
writeFileSync('src/atlas-details.json',JSON.stringify(details,null,2)+'\n');
