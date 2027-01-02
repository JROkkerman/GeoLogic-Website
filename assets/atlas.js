(() => {
  const language=document.documentElement.lang;
  const panel=document.querySelector('.atlas-search');
  if(panel){
    const search=panel.querySelector('input'), continent=panel.querySelector('select');
    const count=document.querySelector('.library-title output');
    const empty=document.querySelector('.empty-places'), featured=document.querySelector('.featured-places');
    // Keep Kana voicing and Hangul syllables intact while accepting unaccented Latin searches.
    const normalize=s=>s.normalize('NFKC').toLowerCase().normalize('NFD')
      .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
      .replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/g,'').replace(/[\u05be\u05f3\u05f4"]/g,'')
      .replace(/[\u0640\u064b-\u065f\u0670]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي')
      .replace(/[’'.,\-]/g,'').trim();
    const entries=[...document.querySelectorAll('.place-list li')].map(el=>({
      el,region:el.dataset.region,keys:normalize([el.dataset.alias,el.querySelector('span').firstChild.textContent,el.querySelector('small').textContent].join(' '))
    }));
    function filter(){
      const words=normalize(search.value).split(/\s+/);
      let shown=0;
      for(const {el,keys,region} of entries){
        el.hidden=Boolean(continent.value && region!==continent.value)||!words.every(w=>keys.includes(w));
        if(!el.hidden)shown++;
      }
      count.textContent=String(shown);
      featured.hidden=shown!==entries.length;
      empty.hidden=shown!==0;
      panel.querySelector('button').disabled=!search.value && !continent.value;
    }
    panel.hidden=false;
    panel.querySelector('button').onclick=()=>{search.value='';continent.value='';filter();search.focus()};
    search.oninput=continent.onchange=filter;
    window.addEventListener('pageshow',filter);
    filter();
  }
  const clocks=[...document.querySelectorAll('time[data-zone]')].flatMap(el=>{
    try {
      return [{el,formatter:new Intl.DateTimeFormat(language,{timeZone:el.dataset.zone,hour:'2-digit',minute:'2-digit'})}];
    }catch{return []}
  });
  if(!clocks.length)return;
  function showTime(){
    const now=new Date();
    for(const {el,formatter} of clocks){
      el.dateTime=now.toISOString();
      el.textContent=formatter.format(now);
    }
  }
  showTime();
  setInterval(showTime,15000);
})();
