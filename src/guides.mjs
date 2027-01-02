import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {route} from '../assets/discovery.mjs';

export const guidePaths = {
  world:'discovery/',IT:'learn/italy/',NL:'learn/netherlands/',FR:'learn/france/'
};
const read = file=>JSON.parse(readFileSync('src/'+file+'.json'));
const facts=read('facts');
const capitals=read('capitals');
const profiles=read('profiles');
const captions=read('captions');
const provinces=read('course-regions').NL;
// Regional seats, distinct from the twelve departmental prefectures in the stamp exam.
// https://www.insee.fr/fr/metadonnees/geographie/region/06-mayotte
// https://www.regions-departements-france.fr/regions-francaises.html
const france=[
  ['Auvergne-Rhône-Alpes','Lyon'],['Bourgogne-Franche-Comté','Dijon'],['Bretagne','Rennes'],
  ['Centre-Val de Loire','Orléans'],['Corse','Ajaccio'],['Grand Est','Strasbourg'],
  ['Guadeloupe','Basse-Terre'],['Guyane','Cayenne'],['Hauts-de-France','Lille'],
  ['Île-de-France','Paris'],['La Réunion','Saint-Denis'],['Martinique','Fort-de-France'],
  ['Mayotte','Mamoudzou'],['Normandie','Rouen'],['Nouvelle-Aquitaine','Bordeaux'],
  ['Occitanie','Toulouse'],['Pays de la Loire','Nantes'],['Provence-Alpes-Côte d’Azur','Marseille']
];
const lessons=['IT','NL','FR'];
const flights={IT:'NL-IT',NL:'FR-NL',FR:'IT-FR'};
const names={IT:'Rome',NL:'Amsterdam',FR:'Paris',JP:'Tokyo'};
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c');

export function pageInfo({page,lang,base,root,origin,homeURL,canonical,store,copy,format,italy}) {
  const title=guidePaths[page]?copy[page+'Title']+' · GeoLogic':copy[page+'Meta'];
  const description=copy[page+'Description'];
  const image=guidePaths[page]?page:'pip';
  const course=lessons.includes(page);
  const scene=course?(lang==='en'?profiles[page].scene:captions[page][lang]):'';
  const postcard={ja:'JP',ko:'KR',ar:'EG',he:'IL'}[lang];
  const illustration=course?page:postcard;
  const social=origin+'assets/social/'+(postcard?illustration:'guides/'+lang+'-'+image)+'.jpg';
  const socialAlt=postcard?captions[illustration][lang]:course?scene:page==='world'?copy.worldImage:copy.pipImage;
  const guideLinks=Object.entries(guidePaths).filter(([id])=>id!==page)
    .map(([id,path])=>'<a href="'+base+path+'" data-guide="'+id+'">'+format(id==='world'?copy.worldTitle:copy['link'+id])+' <span aria-hidden="true">›</span></a>').join('\n      ');
  const app={'@type':'MobileApplication','@id':origin+'#app',name:'GeoLogic',
    alternateName:'GeoLogic (Learn Geography)',sameAs:store,
    image:origin+'assets/app-icon.png',publisher:{'@type':'Person',name:'Jarik Okkerman'},
    applicationCategory:'EducationalApplication',operatingSystem:['iOS','iPadOS'],
    url:origin,downloadUrl:store,inLanguage:'en',softwareVersion:'4.2.0',
    offers:{'@type':'Offer',price:0,url:store},
    author:{'@type':'Person',name:'Jarik Okkerman'}};
  const webPage={
    '@type':course?'LearningResource':page==='world'?'Map':'WebPage',
    '@id':canonical+'#resource',url:canonical,name:title,description,inLanguage:lang,
    image:social,about:{'@id':app['@id']}
  };
  if(course)Object.assign(webPage,{teaches:copy[page+'Title'],learningResourceType:'Lesson'});
  const graph=[app,webPage];
  if(page==='home'){
    webPage.mainEntity={'@id':app['@id']};
  }else{
    const label=page==='privacy'?copy.policy:page==='support'?copy.support:copy[page+'Title'];
    const trail={'@type':'BreadcrumbList','@id':canonical+'#breadcrumb',itemListElement:[
      {'@type':'ListItem',position:1,name:'GeoLogic',item:homeURL},
      {'@type':'ListItem',position:2,name:label,item:canonical}
    ]};
    graph.push(trail);
    if(webPage['@type']==='WebPage')webPage.breadcrumb={'@id':trail['@id']};
  }
  const structured=json({'@context':'https://schema.org','@graph':graph});
  const common={title:format(title),description:format(description),structured,social,
    socialAlt:format(socialAlt),guideLinks,discoveryURL:homeURL+guidePaths.world};
  const cities=key=>key.split('-').map(code=>capitals[lang]?.[code]||names[code]).join(' → ');
  if(page==='world'){
    const trips=['IT-JP','NL-IT','IT-FR'].map(key=>{
      const [a,b]=key.split('-');
      const distance=Math.round(route(facts[a],facts[b]).km).toLocaleString(lang);
      return '<a href="?route='+key+'#discovery"><img loading="lazy" src="'+root+'assets/previews/stamp-'+b+'.webp" width="72" height="72" alt="">'+
        '<span><strong>'+format(cities(key))+'</strong><small>'+distance+' km</small></span><i aria-hidden="true">›</i></a>';
    }).join('\n        ');
    return {...common,trips};
  }
  if(!course)return common;
  const entries=page==='IT'?italy.map(row=>row[lang]):page==='FR'?[...france]:
    provinces.map(([name,city])=>[name,city==='The Hague'?copy.hague:city]);
  if(copy.localNames)for(const i of entries.keys())entries[i]=entries[i].map(n=>copy.localNames[n]||n);
  entries.sort(([a],[b])=>a.localeCompare(b,lang));
  assert.equal(entries.length,{NL:12,IT:20,FR:18}[page]);
  assert.equal(new Set(entries.map(row=>row[1])).size,entries.length);
  const courseRows=entries.map(([area,city])=>'<tr><th scope="row">'+format(area)+'</th><td>'+format(city)+'</td></tr>').join('\n            ');
  return {...common,heading:format(copy[page+'Title']),course:page,courseRows,countryCode:page.toLowerCase(),scene:format(scene),
    courseName:format(copy['learn'+page]),
    groupName:format(page==='NL'?copy.provinceHeading:copy.regionHeading),
    arrivalRoute:flights[page],routeName:format(cities(flights[page]))};
}
