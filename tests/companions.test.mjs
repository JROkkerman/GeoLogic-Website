import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const text = path=>readFileSync(path,'utf8');
const read = path=>JSON.parse(text(path));
const hash = path=>createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,12);
const ids = read('src/places.json').map(p=>p.id);
const pack = ['Hello','Pilot','Detective','Celebration','Passport','Champion'];
const langs = ['en','nl','de','fr','es'];

test('Build 65 · Watch uses the app’s calendar rotation, covering all 242 stops',()=>{
  const deck = read('src/watch.json');
  assert.equal(deck.length,242);
  assert.deepEqual(deck.map(row=>row[0]),ids);
  assert.equal(new Set(deck.map((_,day)=>deck[day*73%deck.length][0])).size,242);
  assert.equal(deck[(Date.UTC(2026,11,29)/86400000)*73%deck.length][0],'CW');
  assert.equal(deck.filter(([id])=>existsSync('assets/flags/'+id+'.svg')).length,237);
});

test('each sticker is an animated 300 × 300 PNG with a still picker image',()=>{
  for (const id of pack) {
    const prefix = 'assets/stickers/'+id;
    const image = readFileSync(prefix+'.png');
    assert.equal(image.toString('ascii',1,4),'PNG');
    assert.equal(image.readUInt32BE(16),300);
    assert.equal(image.readUInt32BE(20),300);
    const start = image.indexOf('acTL');
    assert.ok(start>0);
    assert.ok(image.readUInt32BE(start+4)>=7);
    assert.equal(image.readUInt32BE(start+8),0);
    const still = readFileSync(prefix+'.webp');
    assert.equal(still.toString('ascii',8,12),'WEBP');
    assert.equal(still.indexOf('ANIM'),-1);
  }
});

for (const lang of langs) {
  const dir = lang==='en'?'':lang+'/';
  const page = text(dir+'index.html');
  const copy = read('src/locales/'+lang+'.json');
  const extract = id=>page.split('id="'+id+'"')[1].split('</dialog>')[0];

  test(lang+' · Daily stop, three quiz topics and both complications',()=>{
    const watch = extract('watch');
    const data = JSON.parse(watch.match(/<template>(.*?)<\/template>/)[1].replaceAll('&amp;','&'));
    const path = 'assets/watch/'+lang+'.json';
    const deck = read(path);
    assert.deepEqual(deck.map(row=>row[0]),ids);
    assert.deepEqual(deck.find(d=>d[0]==='CW'),data.sample);
    assert.ok(deck.every(([id,name,fact])=>name && fact && !/undefined|\{x\}/.test(name+fact)));
    assert.ok(watch.includes(path+'?v='+hash(path)));
    assert.ok(page.includes('assets/watch/'+(lang==='nl'?'Vandaag':'DailyStop')+'.png?v='));
    assert.equal(data.prompts.length,3);
    for(const pool of data.prompts){
      assert.ok(pool.length>=3);
      assert.equal(new Set(pool.map(row=>row[1])).size,pool.length);
    }
    for (const [id,,clue] of data.prompts[0]){
      assert.equal(copy['clue'+id],clue);
      assert.ok(existsSync('assets/flags/'+id+'.svg'));
    }
    assert.ok(watch.includes(copy.circular) && watch.includes(copy.rectangular));
    assert.equal(watch.match(/class="xp-ring"/g).length,2);
    assert.ok(watch.includes(copy.sampleRing));
  });

  test(lang+' · localized iMessage stickers, ten destinations and seven looks',()=>{
    const modal = extract('messages');
    assert.ok(page.includes('assets/companions.js?v='+hash('assets/companions.js')));
    assert.deepEqual([...modal.matchAll(/data-icon="(\w+)"/g)].map(m=>m[1]),pack);
    for (const id of pack) assert.ok(modal.includes(copy['sticker'+id]));
    for (const [k,n] of [['destination',10],['costume',7]]) {
      const picker = modal.split('name="'+k+'"')[1].split('</select>')[0];
      assert.equal(picker.match(/<option /g).length,n);
    }
    const names = JSON.parse(modal.match(/<template>(.*?)<\/template>/)[1]);
    for (const [,id] of modal.matchAll(/<option value="([A-Z]{2})"/g)) {
      assert.ok(names[id] && copy['fact'+id]);
      assert.ok(existsSync('assets/cards/'+id+'.webp'));
      assert.ok(existsSync('assets/previews/stamp-'+id+'.webp'));
    }
    assert.match(modal,/autocomplete="off"[^>]+maxlength="72"/);
    assert.ok(modal.includes(copy.shareHint) && modal.includes(copy.saveHint));
  });

  test(lang+' · compatibility, Apple guides and privacy reflect the preview',()=>{
    const support = text(dir+'support/index.html'), policy = text(dir+'privacy/index.html');
    for (const version of ['iOS 16','iPadOS 16','iOS 26','iPadOS 26','watchOS 26']) assert.ok(support.includes(version));
    assert.match(support,/guide\/watch\/apd8d0b9c582\/watchos/);
    assert.match(support,/guide\/iphone\/iph37b0bfe7b\/ios/);
    assert.ok(support.includes('Pip • GeoLogic'));
    for (const k of ['watchData','messageData','webCompanions']) assert.ok(policy.includes(copy[k]));
    assert.ok(copy.release.includes('Apple Watch') && copy.release.includes('iMessage'));
  });
}
