// Optional export from the local iOS atlas. Run from the website root with
// sharp and @napi-rs/canvas available. The website build uses the two WebPs.
const {createCanvas,Path2D} = require('@napi-rs/canvas');
const sharp = require('sharp');
const fs = require('node:fs');
const world = require('../assets/world.json');
const resources = process.argv[2] || '../GeoLogic - Apple/Shared/Resources';
const water = JSON.parse(fs.readFileSync(resources+'/Water.json'));

async function render() {
  const {countryShape,project} = await import('../assets/discovery.mjs');
  const width=2880, height=Math.round(project(90)*16);
  const relief=createCanvas(width,1440).getContext('2d');
  for(let col=0;col<8;col++) for(let row=0;row<4;row++) {
    const file=resources+'/Terrain/Relief-45-'+col+'-'+row+'.jpg';
    const pixels=await sharp(file).resize(360,360).ensureAlpha().raw().toBuffer();
    const tile=relief.createImageData(360,360);
    tile.data.set(pixels);
    relief.putImageData(tile,col*360,row*360);
  }
  const shade=relief.getImageData(0,0,width,1440).data;
  const land=createCanvas(width,height).getContext('2d');
  land.setTransform(8,0,0,height/(2*project(90)),width/2,height/2);
  land.fillStyle='#fff';
  land.strokeStyle='#888';
  land.lineWidth=.11;
  for(const [id,[outline]] of Object.entries(world)){
    land.fillStyle=['GL','AQ'].includes(id)?'#fffefe':'#fff';
    const path=new Path2D(countryShape(outline));
    land.fill(path,'evenodd');
    land.stroke(path);
  }
  const drawLine = ring => {
    land.beginPath();
    for(const [x,y] of ring) land.lineTo(x,project(y));
  };
  land.fillStyle='#000';
  for(const lake of water.lakes)for(const ring of lake){drawLine(ring);land.fill()}
  land.strokeStyle='#454545';
  land.lineWidth=.095;
  for(const river of water.rivers.filter(r=>r.rank<5))for(const line of river.lines){drawLine(line);land.stroke()}
  const mask=land.getImageData(0,0,width,height).data;
  // Match the projected pixel row with its geographic latitude.
  const latitude=Array.from({length:height},(_,y)=>{
    let a=-90,b=90;
    for(let i=0;i<16;i++){
      const m=(a+b)/2;
      if(project(m)<(y/height-.5)*project(90)*2)a=m;else b=m;
    }
    return Math.max(0,Math.min(1439,Math.floor((90+a)*8)));
  });
  const result=Buffer.alloc(width*height*3);
  for(const dark of [false,true]){
    const base=dark?[43,83,98]:[172,209,164], sea=dark?[16,46,74]:[107,194,238];
    for(let y=0;y<height;y++) {

      for(let x=0;x<width;x++) {
        const i=y*width+x;
        const ice=mask[i*4+1]!==mask[i*4];
        const colour=ice?(dark?[77,104,121]:[215,229,238]):base;
        const alpha=mask[i*4+3]/255;
        const surface=mask[i*4]/255;
        const relief=(shade[4*(latitude[y]*width+x)]-172)*(dark?.42:.76);
        const ocean=8*Math.sin(y/height*Math.PI*4)+3*Math.cos(x/width*Math.PI*6);
        for(let c=0;c<3;c++){
          const pixel=surface*(colour[c]+relief)+(1-surface)*(dark?93:245);
          const water=sea[c]+ocean*(dark?.36:1);
          result[3*i+c]=Math.max(0,Math.min(255,alpha*(surface===0?water:pixel)+(1-alpha)*water));
        }
      }
    }
    await sharp(result,{raw:{width,height,channels:3}}).webp({quality:84})
      .toFile('assets/discovery/'+(dark?'night':'day')+'.webp');
  }
}
render().catch(e=>{console.error(e);process.exitCode=1});
