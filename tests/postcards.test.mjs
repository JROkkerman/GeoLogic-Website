import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const read = path=>readFileSync(path,'utf8');
const hash = createHash('sha256').update(read('assets/postcards.js')).digest('hex').slice(0,12);

for (const lang of ['en','nl','de','fr','es','ja','ko','ar','he']) {
  test(lang+' · independent postcard editor retains the sample stamps and outfits',()=>{
    const page = read((lang==='en'?'':lang+'/')+'index.html');
    const copy = JSON.parse(read('src/locales/'+lang+'.json'));
    const modal = page.split('id="postcards"')[1].split('</dialog>')[0];
    assert.ok(page.includes('assets/postcards.js?v='+hash));
    assert.equal(page.match(/aria-controls="postcards"/g).length,2);
    assert.ok(modal.includes(copy.postcards) && modal.includes(copy.shareHint) && modal.includes(copy.saveHint));
    assert.match(modal,/autocomplete="off"[^>]+maxlength="72"/);
    const names = JSON.parse(modal.match(/<template>(.*?)<\/template>/)[1]);
    const options = key=>[...modal.split('name="'+key+'"')[1].split('</select>')[0].matchAll(/value="(\w+)"/g)].map(m=>m[1]);
    const ids = options('destination');
    assert.equal(new Set(ids).size,10);
    for(const id of ids){
      assert.ok(names[id] && copy['fact'+id]);
      assert.ok(existsSync('assets/cards/'+id+'.webp') && existsSync('assets/previews/stamp-'+id+'.webp'));
    }
    const outfits = options('costume');
    assert.equal(new Set(outfits).size,7);
    for(const id of outfits) assert.ok(existsSync('assets/'+(id==='pip'?'':'previews/outfits/')+id+'.webp'));
  });
}

test('retired links keep the language, valid devices and postcard destinations',()=>{
  const base='https://example.test/GeoLogic-Website/nl/';
  for(const [input,output] of [
    ['?device=watch&preview=watch',''],
    ['?preview=room&decor=FR-JP-NL-BR','?preview=boarding'],
    ['?preview=seal','?preview=passport'],
    ['?device=watch&preview=watch-screen',''],
    ['?device=ipad&preview=messages&sticker=Pilot','?device=ipad'],
    ['?preview=messages&card=JP','?preview=postcards&card=JP'],
    ['?device=duo&fold=closed&preview=postcards&card=FR','?device=duo&fold=closed&preview=postcards&card=FR'],
    ['?device=watch&postcard=JP#main','?postcard=JP#main']
  ]){
    const location=new URL(base+input);
    const history={state:{},replaceState(state,title,url){ location.href=url.href; }};
    const document={
      documentElement:{lang:'nl',dataset:{}},querySelectorAll:()=>[],
      querySelector:selector=>selector.startsWith('meta')?{}:null,addEventListener(){}
    };
    runInNewContext(read('assets/preferences.js'),{document,location,history,URL,
      matchMedia:()=>({matches:false,addEventListener(){}})});
    assert.equal(location.href,base+output);
  }
});
