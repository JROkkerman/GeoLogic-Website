import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Local sample of QuizAtlas. Italy uses the same translated names as the study map.
const atlas = JSON.parse(readFileSync(new URL('./course-regions.json',import.meta.url)));
const palette = ['#ffe6ad','#12386a','#008e96','#32acfa','#ff9500','#e82c3d','#e54c91','#6546d6'];

export function boardingPass(italy,lang,country,copy,format) {
  const regions = {
    IT:['62','34','52','25','72','82','42','45','21','88','55','75']
      .map(code => italy.find(row=>row.id==='IT-'+code)[lang]),
    NL:atlas.NL.map(([name,seat]) => [name,seat==='The Hague'?copy.hague:seat]),
    FR:atlas.FR
  };
  const labels = Object.fromEntries(['firstVisit','bronze','silver','gold','boardingPass','testYourself',
    'reveal','goal','beginFinal','tryFinal','seeScore','score','correct','missed','nextCheck',
    'questionCount','steps','earnedBorder','cardsIT','cardsFR',
    'cardsNL','askIT','askNL','askFR','reverseIT','reverseNL','reverseFR'].map(key=>{
    assert.ok(copy[key],key);
    return [key,copy[key]];
  }));
  for (const pairs of Object.values(regions)) {
    assert.equal(pairs.length,12);
    for(const i of [0,1]) assert.equal(new Set(pairs.map(pair=>pair[i])).size,12);
  }
  const options = (values,names) => values.map((value,i)=>
    '<option value="'+value+'">'+format(names[i])+'</option>').join('');
  const ids = Object.keys(regions);
  const arrivalOptions = options(ids,ids.map(id=>country.of(id)));
  const stripeOptions = options(['explorer','racing','wave','mail','plain'],copy.designs.split('|'));
  const aircraftChoices = ['Scout','Mariner','Courier','Swift','Heritage','Voyager'].map(model=>
    '<label><input class="sr-only" type="radio" name="model" value="'+model+'"'+(model==='Scout'?' checked':'')+'><span>'+model+'</span></label>').join('');
  const paints = copy.colours.split('|');
  assert.equal(paints.length,palette.length);
  const colours = palette.map((value,i)=>'<label style="--paint:'+value+'"><input class="sr-only" type="radio" name="paint" value="'+value+'" aria-label="'+format(paints[i])+'"'+(i===0?' checked':'')+'><span></span></label>').join('');
  const courseData = JSON.stringify({regions,labels}).replaceAll('&','&amp;').replaceAll('<','&lt;');
  return {aircraftChoices,courseData,arrivalOptions,stripeOptions,colours,antarctica:country.of('AQ')};
}
