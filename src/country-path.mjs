import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

// Coordinates use the same projection as the region outlines in italy.json.
const features = JSON.parse(readFileSync(new URL('./italy-features.json',import.meta.url)));

// Keep the full peninsula in view on both portrait and landscape lessons.
// The atlas uses hundredths of degrees from the north-west corner of the world.
export function locationMap() {
  const world = JSON.parse(readFileSync('assets/world.json'));
  const neighbors = 'PT ES FR BE NL LU GB IE NO SE DK DE CH AT CZ PL SK HU SI HR BA ME RS MK AL GR BG RO MD UA TR MT TN DZ MA LY AD LI SM'.split(' ');
  const paths=neighbors.map(id=>`<path data-country="${id}" d="${world[id][0]}"/>`).join('');
  writeFileSync('assets/previews/europe.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="2160" height="800" viewBox="-2700 -1000 5400 2000">
  <defs>
    <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#dbf6ff"/><stop offset="1" stop-color="#86cefa"/></linearGradient>
    <linearGradient id="italy" x2="0.5" y2="1"><stop stop-color="#084dc2"/><stop offset="1" stop-color="#1685ef"/></linearGradient>
    <clipPath id="flag"><circle r="84"/></clipPath>
  </defs>
  <rect x="-2700" y="-1000" width="5400" height="2000" fill="url(#sea)"/>
  <g transform="scale(.75 1) translate(-19250 -4750)" stroke="#fff" stroke-width="6" stroke-linejoin="round">
    <g fill="#94d5bb">${paths}</g>
    <path data-country="IT" fill="url(#italy)" d="${world.IT[0]}"/>
  </g>
  <g transform="translate(-4 -230)">
    <path d="M-25 66L0 155 25 66Z" fill="white"/>
    <circle r="99" fill="white" stroke="#154795" stroke-opacity=".27" stroke-width="4"/>
    <g clip-path="url(#flag)"><path fill="#009246" d="M-85 -85H-28V85H-85Z"/><path fill="#ce2b37" d="M28 -85H85V85H28Z"/></g>
  </g>
</svg>\n`);
}

// The first answer is the key. The preview shuffles the choices on each attempt.
const topics = [
  ['location',[],[
    ['qEurope','europe','asia','africa']
  ]],
  ['regions',['IT-62','IT-82'],[
    ['qLazio','IT-62','IT-34','IT-82'],
    ['qIsland','IT-82','IT-52','IT-62']
  ]],
  ['cities',['rome','bologna'],[
    ['questionItaly','rome','milan','naples'],
    ['qBologna','bologna','palermo','naples']
  ]],
  ['rivers',['po','tiber'],[
    ['qPo','po','tiber','seine'],
    ['qTiber','tiber','po','seine']
  ]],
  ['mountains',['matterhorn','etna'],[
    ['qPeak','matterhorn','etna','vesuvius']
  ]]
];

export function countryPath(italy,lang,copy,format) {
  const regions = new Map(italy.map(area=>[area.id,area[lang][0]]));
  const names = new Map(regions);
  const items = Object.entries(features).flatMap(([layer,points])=>points.map(point=>{
    const {id,region}=point;
    const name=region && id!=='bologna' ? italy.find(a=>a.id==='IT-'+region)[lang][1] : copy[id];
    const note=region ? regions.get('IT-'+region) : copy[id+'Fact'];
    assert.ok(name && note,lang+' '+id);
    names.set(id,name);
    return {...point,layer,name,note};
  }));
  const featurePaths=items.map(({layer,id,shape,at})=>{
    const mark=shape ? `<path d="${shape}"/><path class="hit" d="${shape}"/>`
      : `<circle class="hit" r="13"/>`+(layer==='cities' ? '<circle r="5.5"/>' : '<path d="M0 -8 8 6 -8 6Z"/>');
    const position=at ? ' transform="translate('+at.join(' ')+')"' : '';
    return `<g data-layer="${layer}" data-feature="${id}"${position}>${mark}</g>`;
  }).join('\n              ');
  const featureOptions=items.sort((a,b)=>a.name.localeCompare(b.name,lang)).map(({layer,id,name,note})=>
    `<option value="${id}" data-layer="${layer}" data-note="${format(note)}">${format(name)}</option>`).join('');

  const namesForCheck=id=>names.get(id) || copy[id];
  const lessons=topics.map(([layer,focus,checks])=>{
    for(const id of focus) assert.ok(names.has(id));
    const questions=checks.map(([prompt,...choices])=>{
      const answers=choices.map(namesForCheck);
      assert.ok(copy[prompt] && answers.every(Boolean) && new Set(answers).size===3,lang+' '+prompt);
      return {prompt:copy[prompt],answers};
    });
    return {layer,focus,title:copy[layer+'Label'],tip:copy[layer+'Tip'],task:copy[layer+'Task'],questions};
  });
  const labels=Object.fromEntries(['steps','questionCount','checkStep','nextStep','nextCheck','correct','missed',
    'tryStep','challenge','goal','beginFinal','tryFinal','seeScore','score','seeSeal'].map(key=>{
    assert.ok(copy[key],key);
    return [key,copy[key]];
  }));
  const pathData=JSON.stringify({lessons,labels}).replaceAll('&','&amp;').replaceAll('<','&lt;');
  return {featurePaths,featureOptions,pathData};
}
