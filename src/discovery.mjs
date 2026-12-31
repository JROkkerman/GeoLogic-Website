import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const facts = JSON.parse(readFileSync('src/facts.json'));
const capitals = JSON.parse(readFileSync('src/capitals.json'));
const profiles = JSON.parse(readFileSync('src/profiles.json'));
const captions = JSON.parse(readFileSync('src/captions.json'));
const special = {
  ATC:['Ashmore and Cartier Islands','Ashmore- en Cartiereilanden','Ashmore- und Cartierinseln','Îles Ashmore et Cartier','Islas Ashmore y Cartier'],
  CYN:['Northern Cyprus','Noord-Cyprus','Nordzypern','Chypre du Nord','Chipre del Norte'],
  IOA:['Australian Indian Ocean Territories','Australische gebieden in de Indische Oceaan','Australische Gebiete im Indischen Ozean','Territoires australiens de l’océan Indien','Territorios australianos del océano Índico'],
  KAS:['Siachen Glacier','Siachengletsjer','Siachen-Gletscher','Glacier de Siachen','Glaciar de Siachen'],
  SOL:['Somaliland','Somaliland','Somaliland','Somaliland','Somalilandia']
};
export function discoveryData(places,country,lang,copy) {
  const language = ['en','nl','de','fr','es'].indexOf(lang);
  const destinations = places.map(({id,name,capital,rank,region})=>{
    const {x,y,reference,role,area}=facts[id];
    const scene=lang==='en'?profiles[id].scene:captions[id][lang];
    const continent=country.of(['002','005','003','009','150','142','AQ'][region]);
    assert.ok(scene && continent,id);
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    const label = special[id]?.[language] || country.of(id) || name;
    return {id,name:label,pin:capitals[lang]?.[id] || capital || reference || label,x,y,rank,scene,continent,area,capital:role==="Capital"};
  }).sort((a,b)=>a.name.localeCompare(b.name,lang));
  const labels = Object.fromEntries(['mapFly','mapSkip','mapReady','mapUnits','mapDepart','mapAir','mapLand',
    'mapArrived','mapChoose','replayFlight','flightSounds','mapMuted','copyLink','copied','shareRoute','openPostcard'].map(key=>{
    assert.ok(copy[key],key);
    return [key,copy[key]];
  }));
  return JSON.stringify({destinations,labels}).replaceAll('&','&amp;').replaceAll('<','&lt;');
}
