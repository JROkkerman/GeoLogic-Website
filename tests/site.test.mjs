import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const base = 'https://jrokkerman.github.io/GeoLogic-Website/';
const store = 'https://apps.apple.com/app/id1538766182';
const read = file=>readFileSync(file,'utf8');
const pages = ['','support/','privacy/'];
const languages = ['en','nl','de','fr','es'];
const folder = lang=>lang==='en'?'':lang+'/';
const index = dir=>read(dir+'index.html');
const places = JSON.parse(read('src/places.json'));
const paths = languages.flatMap(lang=>pages.map(page=>folder(lang)+page));

test('sitemap contains only the localized app, support and privacy pages',()=>{
  const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
  assert.deepEqual(urls.sort(),paths.map(path=>base+path).sort());
});

test('every internal page link, fragment, image and stylesheet resolves under the project prefix',()=>{
  for(const path of paths){
    const html=index(path);
    assert.ok(html.includes('rel="canonical" href="'+base+path+'"'));
    const image=html.match(/property="og:image" content="(.+?)"/)[1];
    assert.ok(image.startsWith(base)&&existsSync(image.slice(base.length)));
    for(const [,value] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
      const target=new URL(value,base+path);
      if(target.origin!==new URL(base).origin)continue;
      assert.ok(target.href.startsWith(base),target.href);
      const file=target.pathname.slice(new URL(base).pathname.length);
      const resolved=file+(file.endsWith('/')||!file?'index.html':'');
      assert.ok(existsSync(resolved),path+' '+resolved);
      if(target.hash)assert.ok(read(resolved).includes('id="'+target.hash.slice(1)+'"'),value);
    }
  }
  for(const [,url] of read('assets/site.css').matchAll(/url\(["']?([^)"']+)["']?\)/g)){
    assert.ok(existsSync('assets/'+url),url);
  }
});

test('the only site script handles preferences and navigation, leaving old browser progress alone',()=>{
  for(const dir of paths){
    const html=index(dir);
    assert.equal((html.match(/<script/g)||[]).length,1);
    assert.match(html,/assets\/preferences\.js\?v=/);
    assert.doesNotMatch(html,/webmanifest|data-game|id="app-data"|#play|#journey|serviceWorker|{{|undefined/);
  }
  assert.doesNotMatch(read('assets/preferences.js'),/serviceWorker|removeItem\(|localStorage\.clear|geologic\.(?!theme|language)/);
});

for(const lang of languages){
  const dir=folder(lang);
  test(lang+' page navigation, translations and Apple links',()=>{
    for(const page of pages){
      const html=index(dir+page);
      assert.ok(html.includes('<html lang="'+lang+'">'));
      assert.ok(html.includes('name="apple-itunes-app" content="app-id=1538766182"'));
      assert.ok(html.includes('href="'+store+'"'));
      assert.equal((html.match(/<h1\b/g)||[]).length,1);
      if(page!=='privacy/')assert.ok(html.includes('Pip'));
      for(const alt of languages){
        assert.ok(html.includes('hreflang="'+alt+'" href="'+base+folder(alt)+page+'"'));
        const value=html.match(new RegExp('<a href="([^"]+)" hreflang="'+alt+'"'))[1];
        assert.equal(new URL(value,base+dir+page).href,base+folder(alt)+page);
      }
    }
  });
  test(lang+' homepage distinguishes the preview and shipping app, with three accessible screen choices',()=>{
    const html=index(dir);
    assert.ok(html.includes('assets/pip.png'));
    assert.match(html,/<p class="eyebrow">[^<]*GeoLogic 5/);
    const release=html.match(/<p id="release">(.*?)<\/p>/)[1];
    assert.match(release,/4\.2\.0/);assert.match(release,/Pip/);
    assert.ok(html.includes('href="'+store+'" aria-describedby="release"'));
    assert.ok(html.includes('assets/store/'+lang+'.svg'));
    assert.match(read('assets/store/'+lang+'.svg'),/<svg[^>]*viewBox=/);
    const screens=[
      ['iphone','phone','explore',660,1435],
      ['ipad','tablet','ipad-norway',1640,2360],
      ['duo','duo','duo',1536,1080]
    ];
    assert.equal((html.match(/type="radio" name="device"/g)||[]).length,screens.length);
    assert.ok(html.includes('aria-label="iPhone Duo"'));
    for(const [device,cls,asset,width,height] of screens){
      assert.ok(html.includes('type="radio" name="device" value="'+device+'"'));
      const block=html.split('<div class="device '+cls+'">')[1].split('</div>')[0];
      assert.ok(block.includes('assets/screens/'+asset+'.webp" width="'+width+'" height="'+height+'"'));
      assert.match(block,/alt="[^"]+"/);
      if(device==='duo')assert.match(block,/iPhone Duo/);
      if(device==='ipad')assert.match(block,/iPad.*Oslo/);
    }
  });
  test(lang+' support and privacy cover the current app, preview and contact options',()=>{
    const support=index(dir+'support/'),privacy=index(dir+'privacy/');
    for(const html of [support,privacy]){
      assert.match(html,/mailto:jarikokkerman@hotmail\.nl\?subject=/);
      assert.match(html,/4\.2\.0/);
      assert.match(html,/GeoLogic 5/);
      assert.match(html,/iCloud/);
    }
    assert.match(support,/iPadOS 16/);
    assert.ok(privacy.includes('Game Center')&&privacy.includes('docs.github.com/'));
  });
  test(lang+' old atlas bookmarks redirect directly to the localized app homepage',()=>{
    assert.equal(places.length,242);
    for(const {id} of places){
      const path=dir+'places/'+id.toLowerCase()+'/';
      const html=index(path);
      assert.ok(html.includes('name="robots" content="noindex"'));
      assert.doesNotMatch(html,/<script|app-data|<dialog/);
      const dest=html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)[1];
      assert.equal(new URL(dest,base+path).href,base+dir);
      assert.ok(html.includes('href="'+dest+'"'));
    }
  });
}
