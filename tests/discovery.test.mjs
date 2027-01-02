import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,existsSync } from 'node:fs';
import { countryShape, project, route, readRoute, recentlyFlown } from '../assets/discovery.mjs';

const read=file=>readFileSync(file,'utf8');
const pins=JSON.parse(read('src/facts.json'));
const world=JSON.parse(read('assets/world.json'));
const destinations=Object.keys(pins);

test('Discovery world geometry follows the native polar cap projection',()=>{
  assert.equal(destinations.length,242);
  assert.equal(project(0),0);
  assert.equal(project(90),-project(-90));
  assert.ok(Number.isFinite(project(90)));
  assert.ok(Math.abs((project(90)-project(68))/22-1/Math.cos(68*Math.PI/180))<1e-10);
  for(const key of destinations) {
    const [shape]=world[key];
    assert.match(countryShape(shape),/^M[-.\d, MZ]+Z$/);
    assert.ok(existsSync('assets/cards/'+key+'.webp'));
    if(key.length===2)assert.ok(existsSync('assets/flags/'+key+'.svg'));
  }
});

test('Flight path matches the iOS example and crosses the Pacific at the date line',()=>{
  const example=route(pins.IT,pins.JP);
  assert.equal(Math.round(example.km),9858);
  assert.equal(example.points.length,81);
  assert.equal(Math.round(example.km*.621371),6125);
  for(const [a,b] of [['JP','US'],['FJ','WS'],['AU','CA']]){
    const leg=route(pins[a],pins[b]);
    assert.ok(leg.points.at(-1).x>180);
    assert.ok(Math.abs(leg.points.at(-1).x-leg.points[0].x)<180);
  }
  assert.ok(route(pins.IT,pins.VA).km<3);
  assert.equal(route(pins.AQ,pins.NL).duration,3.6);
  assert.equal(route(pins.FR,pins.FR).km,0);
});

test('Every pair of atlas pins has a finite short arc and a continuous longitude',()=>{
  let count=0;
  for (const [i,id] of destinations.entries()) for(const other of destinations.slice(i+1)){
    const a=pins[id], b=pins[other], {points,km,duration}=route(a,b);
    assert.ok(km>0 && km<20016 && duration>=2.55 && duration<=3.6);
    assert.ok(Math.abs((points.at(-1).x-b.x)%360)<1e-7);
    assert.equal(points.at(-1).y,project(b.y));
    for(let n=1;n<points.length;n++){
      const p=points[n];
      assert.ok(Math.abs(p.x-points[n-1].x)<=180 && Math.abs(p.y)<=project(90));
    }
    count++;
  }
  assert.equal(count,29161);
});

test('Flight effects are local PCM assets with no autoplay',()=>{
  for(const name of ['FlightChime','Propeller','Touchdown']){
    const data=readFileSync('assets/discovery/'+name+'.wav');
    assert.equal(data.toString('ascii',8,12),'WAVE');
    assert.equal(data.readUInt32LE(24),24000);
    assert.equal(data.readUInt16LE(22),1);
    assert.ok(data.length>48000);
  }
  for(const name of ['day','night']){
    const data=readFileSync('assets/discovery/'+name+'.webp');
    assert.equal(data.toString('ascii',8,12),'WEBP');
    assert.ok(data.length<512*1024);
  }
  assert.doesNotMatch(read('assets/discovery.mjs'),/getUserMedia|geolocation|localStorage|https?:/);
});

for (const lang of ['en','nl','de','fr','es','ja','ko','ar','he']) test(lang+' picker names agree with the 242 app pins',()=>{
  const dir=lang==='en'?'':lang+'/';
  const page=read(dir+'index.html');
  const section=page.split('id="discovery"')[1].split('</section>')[0];
  const {destinations:options,labels}=JSON.parse(section.match(/<template class="map-data">(.+?)<\/template>/)[1].replaceAll('&amp;','&'));
  assert.equal(options.length,242);
  assert.equal(new Set(options.map(p=>p.id)).size,242);
  for(const p of options){
    assert.ok(p.scene && p.continent && p.name && p.pin && p.x===pins[p.id].x && p.y===pins[p.id].y);
  }
  assert.ok(labels.shareRoute && labels.openPostcard && labels.copied);
  for(const name of ['map-lesson','map-history','map-open','map-share','map-fleet'])assert.ok(section.includes('class="'+name+'"'));
  assert.equal(section.match(/<select /g).length,2);
  assert.ok(section.includes('role="switch"') && section.includes(labels.flightSounds));
  assert.ok(labels.mapSkip && labels.mapArrived && labels.replayFlight);
  assert.doesNotMatch(section,/autoplay|<audio/);
  assert.ok(read(dir+'privacy/index.html').includes(JSON.parse(read('src/locales/'+lang+'.json')).mapPrivacy));
});

test('Route links and the last three flights accept only valid pairs and omit duplicates',()=>{
  const places=new Map(Object.entries(pins));
  assert.deepEqual(readRoute('JP-US',places),[pins.JP,pins.US]);
  for(const value of [false,null,{},'US','US-US','US-XX','IT-AQ-','?route=FR-IT','__proto__-FR'])
    assert.equal(readRoute(value,places),undefined);
  assert.deepEqual(recentlyFlown(['FR-IT','FR-IT','XX-NL','NL-FR','IT-FR','US-GR'],places),['FR-IT','NL-FR','IT-FR']);
  assert.deepEqual(recentlyFlown({},places),[]);
});

for (const [lang,script] of [['ar',/\p{Script=Arabic}/u],['he',/\p{Script=Hebrew}/u]]) test(lang+' atlas and map share localized names, roles, pins and routes',()=>{
  const html=read(lang+'/discovery/index.html');
  const data=JSON.parse(html.match(/<template class="map-data">(.+?)<\/template>/)[1].replaceAll('&amp;','&'));
  const directory=read(lang+'/places/index.html');
  const labels=JSON.parse(read('src/locales/'+lang+'.json'));
  for(const p of data.destinations){
    const path=lang+'/places/'+p.id.toLowerCase()+'/';
    const page=read(path+'index.html');
    for(const text of [p.name,p.pin,p.continent,p.scene]){
      assert.match(text,script,p.id);
      assert.ok(page.includes(text),path+' '+text);
    }
    assert.ok(directory.includes(p.name));
    if(pins[p.id].role!=='Region')assert.ok(page.includes(labels.roles[pins[p.id].role]));
    assert.ok(page.includes(' ← '+p.name+'<small>'));
    assert.ok(page.includes('dir="rtl"'));
    assert.ok(page.includes('dir="ltr"'));
    for(const key of Object.keys(labels.placeNames[p.id]||{})){
      assert.ok(page.includes(labels.placeNames[p.id][key]),p.id+' '+key);
    }
  }
  assert.ok(html.includes(lang==='he'?'רומא ← טוקיו':'روما ← طوكيو'));
  assert.ok(directory.includes(lang==='he'?'אבו דאבי':'أبوظبي'));
  if(lang==='ar')assert.match(read('assets/store/ar.svg'),/Badge_AR_RGB/);
});
