"""Regenerate the geometry and phone maps from the GeoLogic app and flag-icons 4x3 folder."""
import json, math, sys, shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

source, flags = map(Path, sys.argv[1:])
atlas = json.loads((source/'Atlas.json').read_text())
details = json.loads((source/'Geography.json').read_text())
labels = ['Africa','South America','North America','Oceania','Europe','Asia','Antarctica']
places, world, facts = [], {}, {}
old = {p['id']:p for p in json.loads(Path('src/places.json').read_text())}
for folder in ['outlines','flags','maps']:
    Path('assets',folder).mkdir(exist_ok=True)
shutil.copy(flags.parent.parent/'LICENSE', 'assets/flags/LICENSE.txt')

def box(points):
    xs,ys = zip(*points)
    return min(xs),min(ys),max(xs),max(ys)

def simplify(ring, step):
    points = [ring[0]]
    for x,y in ring[1:-1]:
        a,b = points[-1]
        if (x-a)**2+(y-b)**2 > step**2:
            points.append((x,y))
    return points if len(points)>2 else ring[:-1]

def shape(rings, project, step):
    parts = []
    for r in rings:
        pts = [project(x,y) for x,y in simplify(r,step)]
        if len(set(pts))>2:
            parts.append('M'+' '.join(f'{a},{b}' for a,b in pts)+'Z')
    return ''.join(parts)

def weight(r):
    a,b,c,d=box(r)
    return (c-a)*(d-b)

# Longitude, latitude, field width. The phone map covers 69% of a 2.17:1 screen.
frames = {'BR':(-54,-13,49),'EG':(30,26,19),'KE':(38,0,15),'AU':(134,-27,52),
          'PE':(-75,-9,24),'CA':(-97,60,98),'IN':(81,22,38)}
lakes = json.loads((source/'Water.json').read_text())['lakes']
def render(place):
    lon,lat,span=frames[place['id']]
    lat_scale=max(.55,math.cos(math.radians(lat)))
    w,h=1000,1500
    def xy(x,y):
        return (round(w*(.5+(x-lon)/span),2),round(h*.5+(y+lat)*w/(span*lat_scale),2))
    pin=xy(place['cx'],place['cy'])
    mask=Image.new('L',(w,h))
    draw=ImageDraw.Draw(mask)
    def fill(r,value,line):
        x1,y1,x2,y2=box(r)
        if xy(x1,y1)[0]>w or xy(x1,y1)[1]>h or xy(x2,y2)[0]<0 or xy(x2,y2)[1]<0:
            return
        coords=[xy(x,y) for x,y in r]
        draw.polygon(coords,fill=value)
        if line: draw.line(coords,fill=line,width=4 if value==3 else 2,joint='curve')
    for p in sorted(atlas,key=lambda obj: obj==place):
        for r in p['rings']:
            fill(r,3 if p==place else 1,4 if p==place else 2)
    for group in lakes:
        for r in group: fill(r,0,None)
    relief=Image.new('L',(w,h),170)
    for f in (source/'Terrain').glob('Relief-15-*.jpg'):
        col,row=map(int,f.stem.split('-')[-2:])
        x,y=map(round,xy(-180+col*15,-90+row*15))
        u,v=map(round,xy(-165+col*15,-75+row*15))
        if x<w and y<h and u>0 and v>0:
            with Image.open(f) as im: relief.paste(im.convert('L').resize((u-x,v-y)),(x,y))
    for mode,palette in [('', ['#8fcdf0','#d3e6ba','#a0b7ad','#3177db','#ffffff']),
                         ('-night',['#172e46','#325264','#597283','#16519c','#ceeaff'])]:
        maskdata=np.array(mask)
        rgb=np.array([list(bytes.fromhex(c[1:])) for c in palette])[maskdata].astype(float)
        shade=(np.array(relief).astype(float)-172)*(.46 if mode else .87)
        rgb+=np.where((maskdata==1)|(maskdata==3),shade,0)[:,:,None]
        image=Image.fromarray(np.uint8(np.clip(rgb,0,255)))
        image.resize((580,870),Image.Resampling.LANCZOS).save('assets/maps/'+place['id']+mode+'.webp',quality=84)
    return [round(100*pin[0]/w,2),round(100*pin[1]/h,2)]

for p in atlas:
    code=p['id']
    g=details[code]
    item={'id':code,'name':p['name'],'capital':p.get('capital'),'region':labels.index(p['continent']),
          'quiz':g['quizCapital'],'rank':p['rank']}
    if code in frames: item['pin']=render(p)
    elif old[code].get('pin'): item['pin']=old[code]['pin']
    if len(code)==2: shutil.copy(flags/(code.lower()+'.svg'), 'assets/flags/'+code+'.svg')
    rings=p['rings']
    x,y,u,v=box(max(rings,key=weight))
    nearby=[r for r in rings if any(x-4<a<u+4 and y-4<b<v+4 for a,b in r)]
    a,b,c,d=box([pt for r in nearby for pt in r])
    center=(a+c)/2,(b+d)/2
    correction=max(.32,math.cos(math.radians(center[1])))
    scale=min(570/((c-a)*correction),374/(d-b))
    outline=shape(nearby,lambda x,y:(round(320+(x-center[0])*scale*correction),round(210+(y-center[1])*scale)),.85/scale)
    assert outline,code
    Path('assets/outlines/'+code+'.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420"><path fill="#acefdd" stroke="#fff" stroke-width="2.4" stroke-linejoin="round" fill-rule="evenodd" d="'+outline+'"/></svg>\n')
    # 100 world units per degree. Very small islands also get selectable markers.
    path=shape([r for r in rings if weight(r)>.004 or len(rings)<3],lambda x,y:(round((180+x)*100),round((90+y)*100)),.115)
    if not path:
        path=shape(rings,lambda x,y:(round((180+x)*100,2),round((90+y)*100,2)),0)
    assert path, code
    world[code]=[path,round(100*(180+p['x'])),round(100*(90+p['y'])),round(max(u-x,v-y)*100)]
    facts[code]={'x':p.get('cx',p['x']),'y':p.get('cy',p['y']),'borders':g['borders'],
                 'population':g['population'],'area':g['landArea'],'role':g['role'],'reference':g['reference']}
    places.append(item)
for path,data in [('src/places.json',places),('src/facts.json',facts),('assets/world.json',world)]:
    records = [json.dumps(i,ensure_ascii=False,separators=(',',':')) for i in data] if type(data)==list else [
        json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in data.items()]
    a,b = '[]' if type(data)==list else '{}'
    Path(path).write_text(a+'\n  '+',\n  '.join(records)+'\n'+b+'\n')
