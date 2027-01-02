import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const root='https://jrokkerman.github.io/GeoLogic-Website/';
const files=['','discovery/','learn/italy/','learn/france/','learn/netherlands/','support/','privacy/'];
const countries={'italy':20,'france':18,'netherlands':12};
const languages=['en','nl','de','fr','es','ja','ko','ar','he'];
const read=path=>readFileSync(path+'index.html','utf8');
const langDir=lang=>lang==='en'?'':lang+'/';

for(const lang of languages) {
  const dir=langDir(lang);
  test(lang+' pages link to the localized map and lessons in static HTML',()=>{
    for(const file of files.slice(0,5)){
      const page=read(dir+file);
      const urls=[...page.matchAll(/<a href="([^"]+)" data-guide=/g)].map(([,href])=>new URL(href,root+dir+file).href);
      assert.deepEqual(urls.sort(),files.slice(1,5).filter(f=>f!==file).map(f=>root+dir+f).sort());
    }
    const map=read(dir+'discovery/');
    assert.ok(map.includes('data-discovery-url="'+root+dir+'discovery/"'));
    assert.equal((map.match(/href="\?route=[A-Z]{2}-[A-Z]{2}#discovery"/g)||[]).length,3);
  });
  test(lang+' lesson tables have unique pairs and country links without scripts',()=>{
    for(const [country,count] of Object.entries(countries)){
      const page=read(dir+'learn/'+country+'/');
      const pairs=[...page.matchAll(/<th scope="row">([^<]+)<\/th><td>([^<]+)<\/td>/g)];
      for(const field of [1,2])assert.equal(new Set(pairs.map(p=>p[field])).size,count);
      assert.doesNotMatch(page,/quiz|quick-answer|data-question/i);
      assert.match(page,/href="[^"]*places\/[a-z]{2}\/"/);
      if(country==='france'&&!['ja','ko','ar','he'].includes(lang))assert.ok(pairs.some(([,region,city])=>region==='Grand Est' && city==='Strasbourg'));
    }
  });
  test(lang+' metadata keeps the released iOS app separate from web content',()=>{
    const titles=new Set(),descriptions=new Set();
    for(const path of files) {
      const html=read(dir+path);
      const raw=html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1];
      assert.ok(!raw.includes('<'));
      const [app,page,trail]=JSON.parse(raw)['@graph'];
      assert.equal(app['@type'],'MobileApplication');
      assert.equal(app['@id'],root+'#app');
      assert.equal(app.alternateName,'GeoLogic (Learn Geography)');
      assert.equal(app.applicationCategory,'EducationalApplication');
      assert.deepEqual(app.operatingSystem,['iOS','iPadOS']);
      assert.equal(app.softwareVersion,'4.2.0');
      assert.equal(app.offers.price,0);
      assert.equal(app.downloadUrl,'https://apps.apple.com/app/id1538766182');
      assert.equal(page.about['@id'],app['@id']);
      assert.equal(page.url,root+dir+path);
      assert.equal(page.inLanguage,lang);
      if(path){
        assert.equal(trail['@type'],'BreadcrumbList');
        assert.deepEqual(trail.itemListElement.map(({item,position})=>[item,position]),[[root+dir,1],[page.url,2]]);
        assert.ok(trail.itemListElement.every(part=>part.name && part['@type']==='ListItem'));
      }else{
        assert.equal(trail,undefined);
        assert.equal(page.mainEntity['@id'],app['@id']);
        assert.match(page.name,/^GeoLogic .*iPhone.*iPad/);
      }
      assert.equal(page['@type'],path.startsWith('learn/')?'LearningResource':path==='discovery/'?'Map':'WebPage');
      titles.add(page.name);descriptions.add(page.description);
      assert.ok(html.includes('property="og:image" content="'+page.image+'"'));
      assert.ok(html.includes('property="og:url" content="'+page.url+'"'));
      assert.ok(html.includes('name="robots" content="max-image-preview:large"'));
      const footer=html.split('<footer')[1];
      assert.ok([...footer.matchAll(/href="([^"]+)"/g)].some(([,ref])=>new URL(ref,page.url).href===root+dir+'discovery/'));
      assert.doesNotMatch(html,/content="noindex|\{\{\w+\}\}/);
      assert.ok(html.includes('hreflang="x-default" href="'+root+path+'"'));
    }
    assert.equal(titles.size,files.length);
    assert.equal(descriptions.size,files.length);
  });
}
