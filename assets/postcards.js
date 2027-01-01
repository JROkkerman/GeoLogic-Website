// Prepare the image locally so the share sheet can open directly on a tap.
function createPostcards({root,loadArt,places,refreshRoute}) {
  const sheet = document.getElementById('postcards');
  const base = sheet.dataset.assets;
  const editor = sheet.querySelector('.card-editor');
  const note = editor.querySelector('[type=text]');
  const destination = editor.querySelector('[name=destination]');
  const costume = editor.querySelector('[name=costume]');
  const withFact = editor.querySelector('[name=with-fact]');
  const withStamp = editor.querySelector('[name=with-stamp]');
  const canvas = sheet.querySelector('.outgoing');
  const save = sheet.querySelector('.export-image');
  const hint = sheet.querySelector('.export-note');
  const regions = JSON.parse(sheet.querySelector('template').content.textContent);
  let revision = 0, attachment;

  function link(url) {
    url.searchParams.set('card',destination.value);
  }
  function show(id) {
    clear();
    destination.value = places.has(id) ? id : 'IT';
    costume.value = root.dataset.outfit || 'pip';
    if (!costume.value) costume.value = 'pip';
    withFact.checked = false;
    withStamp.checked = true;
    render();
  }
  function clear() {
    revision++;
    attachment = null;
    note.value = '';
    canvas.width = 1244;
    canvas.removeAttribute('aria-label');
    hint.textContent = '';
    save.disabled = true;
  }
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',event=>{
    if (event.persisted && sheet.open) render();
  });

  function ready(file,shareable = Boolean(navigator.share && navigator.canShare?.({files:[file]}))) {
    attachment = {file,shareable};
    save.querySelector('span').textContent = save.dataset[shareable?'card':'save'];
    save.classList.toggle('save-local',!shareable);
    hint.textContent = hint.dataset[shareable?'share':'save'];
    save.disabled = false;
  }
  function download(file) {
    const anchor = document.createElement('a');
    anchor.download = file.name;
    anchor.href = URL.createObjectURL(file);
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
  }
  save.addEventListener('click',async ()=>{
    const current = attachment;
    if (!current) return;
    if (!current.shareable) return download(current.file);
    try {
      await navigator.share({files:[current.file]});
    } catch (error) {
      if (error.name!=='AbortError' && current===attachment) ready(current.file,false);
    }
  });
  async function render() {
    const token = ++revision;
    attachment = null;
    save.disabled = true;
    hint.textContent = '';
    try {
      const id = destination.value;
      const blob = await printCard(token,id);
      if (token!==revision) return;
      if (!blob) throw Error();
      ready(new File([blob],'GeoLogic-'+id+'.png',{type:'image/png'}));
    } catch {
      if (token===revision) hint.textContent = hint.dataset.error;
    }
  }
  sheet.addEventListener('change',event=>{
    if (event.target===note) return;
    render();
    refreshRoute();
  });
  note.addEventListener('input',render);

  // Match the native PostcardPrint proportions. Keep text as text throughout, even
  // if someone types markup, long words or emoji in the optional note.
  async function printCard(token,id) {
    const place = places.get(id);
    const look = costume.value;
    const message = note.value.trim();
    const fact = withFact.checked ? place.dataset.fact : '';
    const stamp = withStamp.checked;
    const [image,pip,mark] = await Promise.all([
      loadArt(place.href),
      loadArt(base+(look==='pip'?'pip.webp':'previews/outfits/'+look+'.webp')),
      loadArt(base+(stamp?'previews/stamp-'+id+'.webp':'flags/'+id+'.svg'))
    ]);
    if (token!==revision) return;
    if (!image || !pip || !mark) throw Error();
    const ctx = canvas.getContext('2d');
    const system = '-apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    const rtl=root.dir==='rtl';
    const column = stamp?435:486;
    function wrap(text,font,width) {
      if (!text) return [];
      ctx.font = font;
      let current = '';
      const result = [];
      for (const word of text.split(/\s+/)) {
        const candidate = current ? current+' '+word : word;
        if (ctx.measureText(candidate).width<=width) { current = candidate; continue; }
        if (current) result.push(current);
        current = '';
        for (const letter of word) {
          if (current && ctx.measureText(current+letter).width>width) {
            result.push(current);
            current = '';
          }
          current += letter;
        }
      }
      if (current) result.push(current);
      return result;
    }
    const noteFont = rtl?'600 23px '+system:'italic 600 25px Georgia, serif';
    const factFont = '500 21px '+system;
    const notes = wrap(message,noteFont,column), facts = wrap(fact,factFont,column);
    const height = Math.max(130,62+notes.length*31+facts.length*26);
    canvas.height = (356+height)*2;
    ctx.scale(2,2);
    ctx.direction=rtl?'rtl':'ltr';
    ctx.textAlign='start';
    const edge=rtl?590:32;
    ctx.fillStyle = '#fffbef';
    ctx.fillRect(0,0,622,356+height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(10,10,602,336);
    ctx.clip();
    const scale = Math.max(602/image.width,336/image.height);
    ctx.drawImage(image,311-image.width*scale/2,178-image.height*scale/2,image.width*scale,image.height*scale);
    const shade = ctx.createLinearGradient(0,140,0,346);
    shade.addColorStop(0,'#07183800');
    shade.addColorStop(1,'#071838e0');
    ctx.fillStyle = shade;
    ctx.fillRect(10,10,602,336);
    ctx.fillStyle = '#ffdf7c';
    ctx.font = '800 18px '+system;
    ctx.letterSpacing = rtl?'0px':'2px';
    ctx.fillText(editor.dataset.greetings.toLocaleUpperCase(root.lang),rtl?588:34,259,380);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 53px Georgia, serif';
    ctx.fillText(place.dataset.country,edge,315,395);
    ctx.shadowColor = '#00132e55';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(pip,rtl?21:439,166,162,169);
    ctx.restore();
    let y = 346+(height-(notes.length*31+facts.length*26+30))/2;
    ctx.fillStyle = '#112a50';
    ctx.textBaseline = 'top';
    ctx.font = noteFont;
    for (const line of notes) { ctx.fillText(line,edge,y,column); y+=31; }
    ctx.font = factFont;
    for (const line of facts) { ctx.fillText(line,edge,y,column); y+=26; }
    ctx.fillStyle = '#1052b1';
    ctx.font = '700 18px '+system;
    ctx.fillText('✈︎  GeoLogic  ·  '+regions[id],edge,y+7,column);
    ctx.translate(rtl?(stamp?83:66):(stamp?539:556),346+height/2);
    if (stamp) ctx.rotate(Math.PI/30);
    const size = stamp?102:62;
    ctx.drawImage(mark,-size/2,stamp?-51:-23,size,stamp?102:46);
    canvas.setAttribute('aria-label',[place.dataset.country,place.dataset.scene,message,fact,
      costume.selectedOptions[0].text,stamp?withStamp.parentElement.textContent:''].filter(Boolean).join(' · '));
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  }
  return {show,link,clear};
}
