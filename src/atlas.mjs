import {readFileSync,existsSync} from 'node:fs';
import {route} from '../assets/discovery.mjs';

const read=name=>JSON.parse(readFileSync('src/'+name+'.json'));
const facts=read('facts'), profiles=read('profiles'), details=read('atlas-details');
const original=new Map(read('places').map(place=>[place.id,place]));
const chapters={IT:'italy',NL:'netherlands',FR:'france'};
const path=id=>'places/'+id.toLowerCase()+'/';
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');

export function atlasPages({destinations,lang,copy:t,homeURL,origin,icons,atlasScript}) {
  const language=new Intl.DisplayNames(lang,{type:'language',fallback:'none'});
  const currency=new Intl.DisplayNames(lang,{type:'currency',fallback:'none'});
  const number=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
  const list=new Intl.ListFormat(lang,{type:'unit',style:'long'});
  const places=new Map(destinations.map(p=>[p.id,p]));
  const regionIndex=new Map([...new Set(destinations.map(p=>p.continent))].sort((a,b)=>a.localeCompare(b,lang)).map((r,i)=>[r,i]));
  const role=p=>t.roles[facts[p.id].role];
  const flag=(id,root)=>existsSync('assets/flags/'+id+'.svg')?
    `<img class="flag" width="36" height="27" src="${root}assets/flags/${id}.svg" loading="lazy" alt="">`:
    `<img class="flag land" width="36" height="27" src="${root}assets/outlines/${id}.svg" alt="" loading="lazy">`;
  const dir=homeURL+'places/';
  const meta=(p,title,description,image,alt)=>{
    const url=p?homeURL+path(p.id):dir;
    const crumbs=[['GeoLogic',homeURL],[t.atlas,dir]];
    if(p)crumbs.push([p.name,url]);
    const page={'@type':p?'WebPage':'CollectionPage',url,name:title,description,image,inLanguage:lang,
      breadcrumb:{'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,item],i)=>({'@type':'ListItem',name,item,position:i+1}))}};
    if(p)page.mainEntity={'@type':'Place',name:p.name,image,url,containedInPlace:{'@type':'Place',name:p.continent}};
    return {title:esc(title),description:esc(description),social:image,socialAlt:esc(alt),
      structured:json({'@context':'https://schema.org',...page}),atlasScript};
  };
  function directory(root) {
    const featured=(lang==='he'?['IL','GR','IT']:lang==='ar'?['EG','SA','MA']:['JP','KR','NL']).map(id=>{
      const p=places.get(id);
      return `<a class="destination" href="${id.toLowerCase()}/"><img src="${root}assets/cards/${id}.webp" width="520" height="300" alt="${esc(p.scene)}"><span>${esc(p.name)} <b aria-hidden="true">›</b></span></a>`;
    }).join('');
    const rows=destinations.map(p=>{
      const {id,name,pin,continent}=p,base=original.get(id);
      const aliases=[id,base.name,base.capital,...details[id].aliases,
        lang==='he'&&({US:'ארה״ב אמריקה',GB:'בריטניה אנגליה',NL:'הולנד',AE:'האמירויות דובאי',PS:'פלסטין',IL:'ישראל תל אביב',FR:'פאריס',CY:'קפריסין',DE:'גרמניה',TR:'תורכיה',UA:'קייב קיוב'})[id],
        lang==='ar'&&({AE:'الإمارات',SA:'السعودية',US:'أمريكا الولايات المتحدة الأمريكية',GB:'بريطانيا',EG:'جمهورية مصر العربية',PS:'فلسطين',SY:'سورية',TR:'تركيا',MA:'المغرب',NL:'هولندا'})[id]].filter(Boolean).join(' ');
      return `<li data-region="${regionIndex.get(continent)}" data-alias="${esc(aliases)}"><a href="${id.toLowerCase()}/">${flag(id,root)}<span>${esc(name)}<small>${esc(pin===name?continent:pin)}</small></span><i aria-hidden="true">›</i></a></li>`;
    }).join('\n      ');
    const filters=[...regionIndex].map(([label,i])=>`<option value="${i}">${esc(label)}</option>`).join('');
    const cover=lang==='he'?'IL':lang==='ar'?'EG':'JP';
    return {...meta(null,t.atlasMeta,t.atlasIntro,origin+'assets/social/'+cover+'.jpg',places.get(cover).scene),rows,featured,filters};
  }
  function profile(p,root,base) {
    const {id,name,continent,pin,scene}=p;
    const f=facts[id], info=profiles[id], extra=details[id];
    const label=role(p), hasPin=f.role!=='Region';
    const regionLabel=continent===name?t.atlas:continent;
    const title=name+' · '+(hasPin&&pin!==name?label+' · '+pin:regionLabel)+' | GeoLogic';
    const languages=info.languages.map(c=>language.of(c)||c);
    const money=info.currency.map(c=>(currency.of(c)||c)+' ('+c+')');
    const pop=f.population?number.format(f.population):'';
    const area=f.area?number.format(f.area)+(lang==='he'?' קמ״ר':lang==='ar'?' كم²':' km²'):'';
    const description=[name,regionLabel,hasPin&&pin!==name&&label+' · '+pin,pop&&t.population+' · '+pop,area&&t.area+' · '+area,scene].filter(Boolean).join(' — ');
    const row=(term,value)=>value?`<div><dt>${esc(term)}</dt><dd>${value}</dd></div>`:'';
    const coordinates=[-f.y,f.x].map(v=>number.format(v)+'°').join(' / ');
    const mapURL='https://maps.apple.com/?ll='+(-f.y)+','+f.x+'&amp;q='+encodeURIComponent(pin);
    const factsHtml=[
      hasPin?row(label,esc(pin)):'',
      row(t.continent,esc(continent)),row(t.population,pop),row(t.area,area),
      row(t.languagesList,esc(list.format(languages))),row(t.money,esc(list.format(money))),
      row(t.coordinates,lang==='ar'||lang==='he'?'<bdi dir="ltr">'+coordinates+'</bdi>':coordinates),
      info.zones.length?row(t.localTime,info.zones.map(zone=>`<span class="zone"><time data-zone="${esc(zone)}"></time><span>${esc(zone.replaceAll('_',' '))}</span></span>`).join('')):''
    ].join('');
    const groups=['cities','regions','nature','sites'].map(key=>{
      const values=extra[key];
      if(!values?.length)return '';
      return `<section><h3>${esc(t[key])}</h3><ul class="names">${values.map(n=>`<li>${esc(t.placeNames?.[id]?.[n]||t.localNames?.[n]||n)}</li>`).join('')}</ul></section>`;
    }).join('');
    function others(ids){
      return ids.map(key=>places.get(key)).sort((a,b)=>a.name.localeCompare(b.name,lang)).map(n=>
        `<a href="../${n.id.toLowerCase()}/">${flag(n.id,root)}${esc(n.name)} <span aria-hidden="true">›</span></a>`).join('');
    }
    const borders=f.borders.length?`<section><h3>${esc(t.borders)}</h3><div class="neighbours">${others(f.borders)}</div></section>`:'';
    const study=chapters[id]?`<a class="text-link" href="${base}learn/${chapters[id]}/">${esc(t[id+'Title'])} <span aria-hidden="true">›</span></a>`:'';
    const other=places.get(({NL:'FR',JP:'KR',KR:'JP',IT:'FR',FR:'IT'})[id]||'JP');
    const distance=number.format(Math.round(route(p,other).km))+(lang==='he'?' ק״מ':lang==='ar'?' كم':' km');
    const flight=`<a class="fly-to" href="${base}discovery/?route=${other.id}-${id}#discovery">${icons.planeIcon}<span>${esc(other.name)} → ${esc(name)}<small>${esc(t.discoveryTitle)} · ${distance}</small></span><b aria-hidden="true">›</b></a>`;
    const langText=lang==='en'?'':original.get(id).name;
    return {...meta(p,title,description,origin+'assets/social/'+id+'.jpg',scene),placeName:esc(name),placeRegion:esc(continent),
      englishName:langText&&langText!==name?`<span lang="en">${esc(langText)}</span>`:'',
      placeFlag:flag(id,root),placeCode:id,scene:esc(scene),mapURL,factsHtml,groups,borders,flight,study};
  }
  return {directory,profile};
}
