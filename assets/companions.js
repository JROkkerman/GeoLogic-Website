// The site uses sample data. Neither preview connects to a device or an account.
function createCompanions({root,reduced,loadArt,shuffle,refreshRoute}) {
  const watchSheet = document.getElementById('watch');
  const base = watchSheet.dataset.assets;
  const display = watchSheet.querySelector('.wrist-display');
  const wide = watchSheet.querySelector('.wide-face strong');
  const {words,prompts,sample} = JSON.parse(watchSheet.querySelector('template').content.textContent);
  let stop = sample, deck;
  function element(tag,style,text) {
    const node = document.createElement(tag);
    if (style) node.className = style;
    if (text) node.textContent = text;
    return node;
  }
  function button(style,text,action) {
    const control = element('button',style,text);
    control.type = 'button';
    control.addEventListener('click',action);
    return control;
  }
  function flag(id,clue='') {
    if (id.length!==2) return element('span','world-pin','◎');
    const icon = element('img','wrist-flag');
    icon.src = base+'flags/'+id+'.svg';
    icon.alt = clue;
    return icon;
  }
  function portrait() {
    const pip = element('img','wrist-pip');
    pip.alt = '';
    pip.src = base+(root.dataset.outfit ? 'previews/outfits/'+root.dataset.outfit+'.webp' : 'watch/PipAvatar.png');
    return pip;
  }
  function header(status) {
    const bar = element('div','wrist-header');
    if (status) {
      const back = button('wrist-back','‹',()=>daily(true));
      back.setAttribute('aria-label',words.wristBack);
      bar.append(back);
    }
    const now = new Date();
    const clock = element('time','',now.toLocaleTimeString(root.lang,{hour:'2-digit',minute:'2-digit',hour12:false}));
    clock.setAttribute('aria-hidden','true');
    bar.append(clock);
    if (status) bar.append(element('span','',status));
    return bar;
  }
  function draw(content,focus=true) {
    display.replaceChildren(...content);
    display.scrollTop = 0;
    if (focus) {
      const heading = display.querySelector('h3');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      watchSheet.scrollTop = 0;
    }
  }
  function daily(focus) {
    const [id,name,fact] = stop;
    const title = element('div','wrist-place');
    const tag = element('span','',words.dailyStop);
    tag.prepend(flag(id));
    title.append(tag,element('h3','',name),portrait());
    const detail = element('div','wrist-tip');
    detail.append(element('strong','',words.wristFact),element('span','',fact));
    const play = button('wrist-start',words.wristQuiz,round);
    draw([header(),title,play,detail],focus);
  }
  function watch(quiz) {
    wide.textContent = stop[1];
    if (quiz) round();
    else daily(false);
    // Match WristSnapshot.day and countryIndex using the local calendar day.
    deck ??= fetch(watchSheet.dataset.atlas).then(response=>{
      if (!response.ok) throw Error();
      return response.json();
    });
    deck.then(places=>{
      const now = new Date();
      const day = Math.floor((now.getTime()-now.getTimezoneOffset()*60000)/86400000);
      stop = places[((day*73)%places.length+places.length)%places.length];
      wide.textContent = stop[1];
      if (watchSheet.open && display.querySelector('.wrist-place')) {
        const playing = document.activeElement===display.querySelector('.wrist-start');
        daily(false);
        if (playing) display.querySelector('.wrist-start').focus({preventScroll:true});
      }
    }).catch(()=>{ deck = null; }); // The bundled Curaçao example works offline.
  }
  for(const face of watchSheet.querySelectorAll('.face-choices button')) {
    face.addEventListener('click',()=>daily(true));
  }

  function round() {
    let points = 0;
    function ask(index) {
      const [entry,a,b] = shuffle(prompts[index]);
      const [place,correct,clue] = entry;
      const progress = (index+1)+' / 3';
      const heading = element('h3','wrist-prompt',index===0 ? words.wristWhich :
        (index===1?words.wristCapital:words.wristContinent)+' · '+place+'?');
      if (!index) heading.prepend(flag(place,clue));
      const list = element('div','wrist-answers');
      for (const choice of shuffle([correct,a[1],b[1]])) {
        list.append(button('',choice,()=>{
          const right = choice===correct;
          if (right) points++;
          const feedback = element('h3','wrist-feedback',right?words.wristRight:words.wristKey);
          feedback.dataset.answer = right?'yes':'no';
          feedback.append(element('strong','',correct));
          const advance = button('wrist-next',index===2?words.wristResult:words.wristNext,()=>{
            if (index<2) return ask(index+1);
            draw([header(words.wristResult),portrait(),element('h3','wrist-score',points+' / 3'),
              element('span','wrist-sample',words.sampleRound),button('wrist-next',words.wristDone,()=>daily(true))]);
          });
          draw([header(progress),feedback,advance]);
        }));
      }
      draw([header(progress),heading,list]);
    }
    ask(0);
  }

  const sheet = document.getElementById('messages');
  const modes = [...sheet.querySelectorAll('[name=attachment]')];
  const pack = sheet.querySelector('.sticker-pack');
  const stickers = [...pack.querySelectorAll('input')];
  const reaction = sheet.querySelector('.reaction');
  const toggle = sheet.querySelector('.reaction-toggle');
  const conversation = sheet.querySelector('.incoming');
  const editor = sheet.querySelector('.card-editor');
  const note = editor.querySelector('[type=text]');
  const destination = editor.querySelector('[name=destination]');
  const costume = editor.querySelector('[name=costume]');
  const withFact = editor.querySelector('[name=with-fact]');
  const withStamp = editor.querySelector('[name=with-stamp]');
  const canvas = sheet.querySelector('.outgoing');
  const save = sheet.querySelector('.export-image');
  const hint = sheet.querySelector('.export-note');
  const places = new Map([...document.querySelectorAll('.wide-book [data-stamp]')].map(a=>[a.dataset.stamp,a]));
  const regions = JSON.parse(sheet.querySelector('template').content.textContent);
  let revision = 0, attachment, mode;
  const selectedSticker = ()=>stickers.find(input=>input.checked);
  function link(url) {
    if (mode==='card') url.searchParams.set('card',destination.value);
    else url.searchParams.set('sticker',selectedSticker().value);
  }
  function messages(source={}) {
    clear();
    const card = places.has(source.card);
    destination.value = card?source.card:'IT';
    costume.value = root.dataset.outfit || 'pip';
    if (!costume.value) costume.value = 'pip';
    withFact.checked = false;
    withStamp.checked = true;
    modes[card?1:0].checked = true;
    (stickers.find(i=>i.value===source.sticker) || stickers[0]).checked = true;
    render();
  }
  function clear() {
    revision++;
    attachment = null;
    note.value = '';
    canvas.width = 1244;
    canvas.removeAttribute('aria-label');
    reaction.removeAttribute('src');
    hint.textContent = '';
    save.disabled = true;
  }
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',event=>{
    if (event.persisted && sheet.open) render();
  });

  // Use the very same local image for the bubble, native sharing and saving.
  // Prepare the file ahead of the tap so Safari keeps the user gesture.
  function ready(file,shareable = Boolean(navigator.share && navigator.canShare?.({files:[file]}))) {
    attachment = {file,shareable};
    save.querySelector('span').textContent = save.dataset[shareable?mode:'save'];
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
  function reactionArt(paused=reduced.matches) {
    const sticker = selectedSticker();
    reaction.alt = 'Pip · '+sticker.getAttribute('aria-label');
    reaction.src = base+'stickers/'+sticker.value+(paused?'.webp':'.png');
    toggle.classList.toggle('paused',paused);
    toggle.title = toggle.dataset[paused?'play':'pause'];
    toggle.setAttribute('aria-label',toggle.title+' · '+reaction.alt);
  }
  toggle.addEventListener('click',()=>reactionArt(!toggle.classList.contains('paused')));
  reduced.addEventListener('change',()=>{
    if (sheet.open && mode==='sticker') reactionArt();
  });
  async function render() {
    const token = ++revision;
    attachment = null;
    save.disabled = true;
    hint.textContent = '';
    mode = modes.find(input=>input.checked).value;
    const postcard = mode==='card';
    editor.hidden = canvas.hidden = !postcard;
    pack.hidden = toggle.hidden = postcard;
    conversation.textContent = conversation.dataset[mode];
    save.querySelector('span').textContent = save.dataset[mode];
    save.classList.remove('download');
    try {
      let file;
      if (postcard) {
        reaction.removeAttribute('src');
        const id = destination.value;
        const blob = await printCard(token,id);
        if (token!==revision) return;
        if (!blob) throw Error();
        file = new File([blob],'GeoLogic-'+id+'.png',{type:'image/png'});
      } else {
        for(const icon of pack.querySelectorAll('[data-icon]')) {
          if (!icon.hasAttribute('src')) icon.src = base+'stickers/'+icon.dataset.icon+'.webp';
        }
        reactionArt();
        const id = selectedSticker().value;
        const response = await fetch(base+'stickers/'+id+'.png');
        if (!response.ok) throw Error();
        file = new File([await response.blob()],'Pip-'+id+'.png',{type:'image/png'});
      }
      if (token===revision) ready(file);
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

  // Build 65's PostcardPrint proportions. Keep text as text throughout, even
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
    const noteFont = 'italic 600 25px Georgia, serif';
    const factFont = '500 21px '+system;
    const notes = wrap(message,noteFont,column), facts = wrap(fact,factFont,column);
    const height = Math.max(130,62+notes.length*31+facts.length*26);
    canvas.height = (356+height)*2;
    ctx.scale(2,2);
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
    ctx.letterSpacing = '2px';
    ctx.fillText(editor.dataset.greetings.toLocaleUpperCase(root.lang),34,259,380);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 53px Georgia, serif';
    ctx.fillText(place.dataset.country,32,315,395);
    ctx.shadowColor = '#00132e55';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(pip,439,166,162,169);
    ctx.restore();
    let y = 346+(height-(notes.length*31+facts.length*26+30))/2;
    ctx.fillStyle = '#112a50';
    ctx.textBaseline = 'top';
    ctx.font = noteFont;
    for (const line of notes) { ctx.fillText(line,32,y,column); y+=31; }
    ctx.font = factFont;
    for (const line of facts) { ctx.fillText(line,32,y,column); y+=26; }
    ctx.fillStyle = '#1052b1';
    ctx.font = '700 18px '+system;
    ctx.fillText('✈︎  GeoLogic  ·  '+regions[id],32,y+7,column);
    ctx.translate(stamp?539:556,346+height/2);
    if (stamp) ctx.rotate(Math.PI/30);
    const size = stamp?102:62;
    ctx.drawImage(mark,-size/2,stamp?-51:-23,size,stamp?102:46);
    canvas.setAttribute('aria-label',[place.dataset.country,place.dataset.scene,message,fact,
      costume.selectedOptions[0].text,stamp?withStamp.parentElement.textContent:''].filter(Boolean).join(' · '));
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  }
  return {watch,messages,link,clear};
}
