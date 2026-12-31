// Namespace SVG references for each inline thumbnail and the moving map plane.
function copyAircraft(aircraft,prefix){
  const clone=aircraft.cloneNode(true);
  for(const node of clone.querySelectorAll('[id]'))node.id=prefix+node.id;
  for(const node of clone.querySelectorAll('use,[clip-path],[fill^="url"]')){
    for(const key of ['href','clip-path','fill']){
      const attr=node.getAttribute(key);
      if((attr?.startsWith('#') && key==='href') || attr?.startsWith('url(#'))
        node.setAttribute(key,attr.replace('#','#'+prefix));
    }
  }
  return clone;
}

// All departures lead to a readable atlas page.
function createBoardingPass({root,reduced,refreshRoute}) {
  const sheet = document.getElementById('boarding');
  const get = selector => sheet.querySelector(selector);
  const title = get('h2');
  const departures = get('.departures');
  const destination = get('[name=arrival]');
  const choices = [...destination.options];
  const studio = get('.paint');
  const stripe = get('[name=stripe]');
  const colours = [...get('.swatches').querySelectorAll('input')];
  const plane = get('.aircraft');
  const classic = plane.querySelector('#fuselage').getAttribute('d');
  const fleet = [...studio.querySelectorAll('input[name=model]')];
  const shapes = {
    Swift:'M13 68 Q113 51 157 78 Q159 86 104 90 L16 85Z',
    Voyager:'M15 68Q78 48 129 62Q160 71 158 84Q157 102 55 95L15 79Z',
    Courier:'M15 67Q71 57 122 61Q139 62 141 87Q143 100 59 98L15 81Z'
  };
  function model(svg,name) {
    svg.dataset.model=name;
    svg.querySelector('path[id$="fuselage"]').setAttribute('d',shapes[name]||classic);
  }
  for(const input of fleet){
    const sample=copyAircraft(plane,input.value+'-');
    model(sample,input.value);
    const [paint,wings,tail]=({
      Scout:['#ffe6ad','#008e96','#12386a'],Mariner:['#69caff','#1479a5','#063968'],
      Courier:['#ffad38','#ffbd5c','#164875'],Swift:['#7593fc','#516de7','#162c60'],
      Heritage:['#f14750','#ffa634','#b51a41'],Voyager:['#fff0c2','#329df6','#12386a']
    })[input.value];
    sample.style.cssText='--body:'+paint+';--wings:'+wings+';--tail:'+tail;
    input.after(sample);
  }
  const launch = get('.takeoff');
  const boardingTitle=title.textContent;
  let state={},id,flight;
  const valid = id=>choices.some(item=>item.value===id);
  const name = id=>choices.find(item=>item.value===id).text;
  function save() {
    document.dispatchEvent(new CustomEvent('flightschange',{detail:state}));
  }
  function restore() {
    let saved;
    try { saved = JSON.parse(root.dataset.flights); } catch { saved = null; }
    state = saved && typeof saved==='object' ? saved : {};
    state.last = valid(saved?.last) ? saved.last : 'IT';
    (fleet.find(input=>input.value===saved?.model) || fleet[0]).checked=true;
    stripe.value = saved?.stripe;
    if (!stripe.value) stripe.selectedIndex = 0;
    (colours.find(input=>input.value===saved?.paint) || colours[0]).checked = true;
    paint();
  }
  function paint() {
    state.model = fleet.find(input=>input.checked).value;
    model(plane,state.model);
    state.stripe = stripe.value;
    state.paint = colours.find(input=>input.checked).value;
    plane.style.setProperty('--body',state.paint);
    plane.style.setProperty('--wings',({racing:'#32acfa',wave:'#e54c91',mail:'#32acfa'})[stripe.value] || '#008e96');
    plane.style.setProperty('--tail',({racing:'#e82c3d',wave:'#6546d6',mail:'#e82c3d'})[stripe.value] || '#12386a');
    plane.dataset.design = stripe.value;
    plane.querySelector('.stripe').setAttribute('d',stripe.value === 'wave'
      ? 'M19 74 C55 103 80 66 124 76' : stripe.value === 'racing' ? 'M19 74 L124 79' : 'M19 74 Q83 98 124 72');
  }
  studio.onchange = () => { paint(); save(); };

  function route(key) {
    id = valid(key) ? key : state.last;
    destination.value = id;
    get('.boarding-route strong').textContent = name(id);
    get('.boarding-route b span').textContent = id;
  }
  destination.onchange = () => { route(destination.value); refreshRoute(); };
  function focus(element=title) {
    sheet.scrollTop = 0;
    element.focus({preventScroll:true});
  }
  function cancel() {
    if (flight) {
      flight.onfinish = null;
      flight.cancel();
    }
    flight = null;
    departures.classList.remove('flying');
    departures.inert = false;
  }
  function show({to,paint=false,lesson=false}={}) {
    cancel();
    route(to);
    departures.classList.toggle('paint-only',paint);
    if (lesson && valid(to)) return land();
    studio.open = paint;
    departures.hidden = false;
    title.textContent = paint ? get('.paint summary').textContent : boardingTitle;
  }
  get('.fleet-done').onclick=()=>get('.sheet-bar form').requestSubmit();
  function land() {
    cancel();
    state.last = id;
    save();
    location.assign(document.body.dataset.base+'places/'+id.toLowerCase()+'/');
  }
  launch.onclick = () => {
    if (reduced.matches || !plane.animate) return land();
    departures.classList.add('flying');
    departures.inert = true;
    focus();
    flight = plane.animate([
      {transform:'translate(0,0)'},
      {transform:'translate(29%,0) rotate(-3deg)',offset:.42},
      {transform:'translate(185%,-93%) rotate(-24deg) scale(.66)'}
    ],{duration:1250,easing:'ease-in',fill:'forwards'});
    flight.onfinish = () => { if (flight && sheet.open) land(); };
  };
  reduced.addEventListener('change',()=>{ if (flight && reduced.matches) land(); });

  restore();
  document.addEventListener('flightsloaded',restore);
  return {show,cancel,valid,link(url){
    if (departures.classList.contains('paint-only')) {
      url.searchParams.set('paint','1');
      return;
    }
    url.searchParams.set('to',id);
  }};
}
