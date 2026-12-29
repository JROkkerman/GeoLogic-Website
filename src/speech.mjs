import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const lines = JSON.parse(readFileSync('src/speech.json','utf8'));

// Match the app's four beak positions. Measure the original 24 kHz mono
// recordings in 1/30 second windows once at build time.
function envelope(number) {
  const pcm = readFileSync('assets/voice/PipLine'+number+'.wav');
  const data = pcm.indexOf('data')+8;
  assert.equal(pcm.toString('ascii',8,16),'WAVEfmt ');
  assert.deepEqual([20,22,34].map(i=>pcm.readUInt16LE(i)),[1,1,16]);
  assert.equal(pcm.readUInt32LE(24),24000);
  const end = data+pcm.readUInt32LE(data-4);
  assert.ok(data>=44 && end<=pcm.length);
  let frames = '';
  for (let start=data; start<end; start+=1600) {
    const stop = Math.min(end,start+1600);
    let sum = 0;
    for (let i=start; i<stop; i+=2) sum += (pcm.readInt16LE(i)/32768)**2;
    const db = 10*Math.log10(sum*2/(stop-start));
    frames += Math.round(3*Math.max(0,Math.min(1,(db+44)/28)));
  }
  return frames;
}

const stamp = t => new Date(Math.round(t*1000)).toISOString().slice(11,23);
export function speech(lang,looks) {
  const cues = {};
  for (const [key,line] of Object.entries(lines)) {
    const {cuts,[lang]:text} = line;
    assert.equal(cuts.length,text.length);
    assert.ok(text.every(s=>s && !/[<>]/.test(s)));
    assert.ok(cuts.every((t,i)=>i?t>cuts[i-1]:t===0));
    if (key==='meet') {
      const blocks = text.map((s,i)=>stamp(cuts[i])+' --> '+stamp(cuts[i+1]??15)+'\n'+s);
      writeFileSync('assets/voice/'+lang+'.vtt','WEBVTT\n\n'+blocks.join('\n\n')+'\n');
    } else {
      const frames = envelope(key);
      assert.ok(cuts.at(-1)<frames.length/30);
      cues[key] = {cuts,text,frames};
    }
  }
  for(const outfit of ['pip',...Object.keys(looks)]) for (const expression of ['show','yes','retry']) {
    assert.ok(existsSync('assets/voice/'+outfit+'-'+expression+'.webp'));
  }
  return {voiceData:JSON.stringify(cues).replaceAll('&','&amp;'),iceText:lines.meet[lang].join(' ')};
}
