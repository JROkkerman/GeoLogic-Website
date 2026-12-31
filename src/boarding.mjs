import assert from 'node:assert/strict';

const palette = ['#ffe6ad','#12386a','#008e96','#32acfa','#ff9500','#e82c3d','#e54c91','#6546d6'];

export function boardingPass(destinations,copy,format) {
  const options = (values,names) => values.map((value,i)=>
    '<option value="'+value+'">'+format(names[i])+'</option>').join('');
  const arrivalOptions = options(destinations.map(place=>place.id),destinations.map(place=>place.name));
  const stripeOptions = options(['explorer','racing','wave','mail','plain'],copy.designs.split('|'));
  const aircraftChoices = ['Scout','Mariner','Courier','Swift','Heritage','Voyager'].map(model=>
    '<label><input class="sr-only" type="radio" name="model" value="'+model+'"'+(model==='Scout'?' checked':'')+'><span>'+model+'</span></label>').join('');
  const paints = copy.colours.split('|');
  assert.equal(paints.length,palette.length);
  const colours = palette.map((value,i)=>'<label style="--paint:'+value+'"><input class="sr-only" type="radio" name="paint" value="'+value+'" aria-label="'+format(paints[i])+'"'+(i===0?' checked':'')+'><span></span></label>').join('');
  return {aircraftChoices,arrivalOptions,stripeOptions,colours,antarctica:destinations.find(place=>place.id==='AQ').name};
}
