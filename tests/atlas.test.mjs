import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('assets/atlas.js','utf8');
function atlas(path = '', storage = new Map(), blocked = false) {
  const page = readFileSync(path+'index.html','utf8');
  const data = page.match(/id="app-data">(.+?)<\/script>/)[1];
  return runInNewContext(source + '\ngeo', {
    document: {
      currentScript:{src:'https://example.com/assets/atlas.js'},
      querySelector:()=>({textContent:data}),
      dispatchEvent:()=>{}
    },
    window:{addEventListener:()=>{}},
    localStorage:{
      getItem:key=>{ if(blocked) throw Error(); return storage.get(key) ?? null; },
      setItem:(key,value)=>{ if(blocked) throw Error(); storage.set(key,value); }
    },
    URL,Event
  });
}

test('the gallery contains each atlas entry once and each destination has a complete set of assets',()=>{
  const data = atlas();
  const images = readdirSync('assets/cards');
  assert.equal(data.catalog.length,242);
  assert.equal(data.byID.size,242);
  assert.equal(data.featured.length,5);
  for(const item of data.catalog) {
    assert.ok(images.includes(item.id+'.webp'));
    assert.ok(data.continents[item.area]);
    assert.ok(item.name);
  }
  for(const id of data.featured) {
    assert.ok(data.byID.get(id).pin.every(v=>v>0 && v<100));
    for(const suffix of ['','-night']) {
      const file=id+suffix+'.webp';
      assert.ok(readFileSync('assets/maps/'+file).length);
      assert.ok(readFileSync(file==='IT.webp'?'assets/amalfi.webp':'assets/scenes/'+file).length);
    }
  }
});

test('daily lineups and option order are consistent across five languages for two years',()=>{
  const locales = ['','nl/','de/','es/','fr/'].map(path=>atlas(path));
  let previous;
  for(let day=20600;day<21331;day++) {
    let expected;
    for(const data of locales) {
      const round = data.daily(day);
      assert.equal(round.length,5);
      assert.equal(new Set(round.map(q=>q.code)).size,5);
      assert.equal(new Set(round.map(q=>q.topic)).size,5);
      const summary=JSON.stringify(round.map(q=>[q.code,q.topic,q.options.indexOf(q.answer)]));
      expected ??= summary;
      assert.equal(summary,expected);
      for(const q of round) {
        assert.ok(q.answer && q.options.includes(q.answer));
        assert.equal(q.options.length,4);
        assert.equal(new Set(q.options).size,4);
        assert.ok(q.options.every(Boolean));
        if(['postcard','flag','outline'].includes(q.topic)) assert.ok(data.quiz.clues[q.topic+q.code]);
      }
    }
    assert.notEqual(expected,previous);
    previous=expected;
  }
});

test('streaks, best scores, missed days, repeat sessions and bookmarks',()=>{
  const storage=new Map();
  const data=atlas('',storage);
  const day=data.today(new Date(2028,1,28,23,59));
  assert.equal(data.dateText(day+1),'2028-02-29');
  assert.equal(data.today(new Date(2028,2,1,0,1)),day+2);
  assert.equal(data.stats(day).streak,0);
  data.finish(day,0);
  assert.equal(data.stats(day).today,0);
  data.finish(day,4);
  data.finish(day,3);
  assert.equal(data.stats(day).streak,1);
  assert.equal(data.stats(day).today,4);
  data.finish(day+1,3);
  assert.equal(data.stats(day+2).streak,2);
  assert.equal(data.stats(day+3).streak,0);
  data.finish(day+3,1);
  data.toggle('GR');
  const next=atlas('es/',storage);
  assert.equal(next.stats(day+3).record,2);
  assert.equal(next.stats(day+3).streak,1);
  assert.equal(next.stats(day+3).best,4);
  assert.ok(next.saved().has('GR'));
  next.toggle('GR');
  assert.equal(data.saved().size,0);
});

test('blocked storage keeps scores only in the current page',()=>{
  const data=atlas('',new Map(),true);
  data.finish(21100,5);
  assert.equal(data.stats(21100).best,5);
  assert.equal(data.stats(21100).persistent,false);
  data.toggle('JP');
  assert.ok(data.saved().has('JP'));
});
