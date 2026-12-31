import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {meet}=JSON.parse(readFileSync('src/speech.json','utf8'));
const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23);
export function speech(lang) {
  const {cuts,[lang]:text}=meet;
  assert.equal(cuts.length,text.length);
  assert.ok(text.every(s=>s && !/[<>]/.test(s)));
  const blocks=text.map((line,i)=>stamp(cuts[i])+' --> '+stamp(cuts[i+1]??15)+'\n'+line);
  writeFileSync('assets/voice/'+lang+'.vtt','WEBVTT\n\n'+blocks.join('\n\n')+'\n');
  return {iceText:text.join(' ')};
}
