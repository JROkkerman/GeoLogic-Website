import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = file=>readFileSync(file,'utf8');
const speech = JSON.parse(read('src/speech.json'));
const languages = ['en','nl','de','fr','es'];
for (const lang of languages) {
  const folder = lang==='en'?'':lang+'/';
  const page = read(folder+'index.html');
  const copy = JSON.parse(read('src/locales/'+lang+'.json'));
  test(lang+' · greeting stays on demand and has a full transcript and timed captions',()=>{
    const sheet = page.split('id="meet"')[1].split('</dialog>')[0];
    const player = sheet.match(/<video [\s\S]*?<\/video>/)[0];
    assert.match(player,/controls playsinline preload="none"/);
    assert.doesNotMatch(player,/autoplay|\ssrc=|\sposter=/);
    assert.ok(player.includes('assets/voice/meet.mp4?v='));
    assert.ok(player.includes('assets/voice/'+lang+'.vtt?v='));
    assert.ok(player.includes('kind="captions" srclang="'+lang+'"'));
    assert.ok(sheet.includes(speech.meet[lang].join(' ')));
    assert.equal(page.split('aria-controls="meet"').length,3);
    const vtt = read('assets/voice/'+lang+'.vtt').trim().split('\n\n');
    assert.equal(vtt.shift(),'WEBVTT');
    const stamp = t=>new Date(t*1000).toISOString().slice(11,23);
    const {cuts} = speech.meet;
    assert.deepEqual(vtt,cuts.map((t,i)=>stamp(t)+' --> '+stamp(cuts[i+1]??15)+'\n'+speech.meet[lang][i]));
  });

  test(lang+' · speech cues, practice, support and privacy agree',()=>{
    const data = JSON.parse(page.match(/<template class="voice-data"[^>]*>(.+?)<\/template>/)[1]);
    assert.deepEqual(Object.keys(data).sort(),['07','08','09','10','11','13','14','15']);
    for (const [id,{cuts,text,frames}] of Object.entries(data)) {
      const file = readFileSync('assets/voice/PipLine'+id+'.wav');
      assert.deepEqual(text,speech[id][lang]);
      assert.equal(text.length,cuts.length);
      assert.match(frames,/^[0123]+$/);
      assert.ok(frames.includes('0') && frames.includes('3'));
      assert.equal(frames.length,Math.ceil(file.readUInt32LE(file.indexOf('data')+4)/1600));
      assert.ok(cuts.at(-1)<frames.length/30);
    }
    const controls = page.split('<template class="sound-controls">')[1].split('</template>')[0];
    assert.equal(controls.match(/role="switch"/g).length,2);
    assert.doesNotMatch(controls,/\schecked/);
    for(const label of ['showMe','tryMap','noScore','englishVoice','pipVoice','effects','choosePlace']) assert.ok(page.includes(copy[label]));
    const policy = read(folder+'privacy/index.html'), help = read(folder+'support/index.html').replaceAll('&amp;','&');
    assert.ok(policy.includes(copy.audioPrivacy) && policy.includes(copy.webAudio));
    for (const [question,answer] of copy.questions.slice(19,21)) assert.ok(help.includes(question) && help.includes(answer));
  });
}

test('speech and reactions cover all seven looks with four mouth positions per frame',()=>{
  const files = readdirSync('assets/voice');
  for(const name of ['pip','postCap','paperPlane','aviator','starlight','travelCase','summitCrown']){
    for(const pose of ['yes','retry','show']){
      const sheet = readFileSync('assets/voice/'+name+'-'+pose+'.webp');
      assert.equal(sheet.toString('ascii',8,16),'WEBPVP8X');
      assert.equal(sheet.readUIntLE(24,3)+1,132*8);
      assert.equal(sheet.readUIntLE(27,3)+1,138*12);
    }
  }
  assert.deepEqual(files.filter(f=>f.startsWith('Map')).sort(),['MapAward.wav','MapGood.wav','MapPick.wav','MapRetry.wav']);
  assert.ok(!files.some(f=>/theme|music/i.test(f)));
  assert.doesNotMatch(read('assets/preview.js'),/getUserMedia|MediaRecorder|speechSynthesis/);
});
