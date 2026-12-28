// Shared by the phone, gallery and quiz. Keep the website's progress separate from the app.
const geo = (() => {
  const data = JSON.parse(document.querySelector('#app-data').textContent);
  const byID = new Map(data.catalog.map(place => [place.id, place]));
  const base = document.currentScript.src;
  const asset = path => new URL(path, base).href;
  const savedKey = 'geologic.saved';
  const scoresKey = 'geologic.daily.v1';
  const memory = new Map();
  let persistent = true;

  function read(key) {
    if (persistent) {
      try { return JSON.parse(localStorage.getItem(key)); } catch { persistent = false; }
    }
    return memory.get(key);
  }

  function write(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { persistent = false; }
    document.dispatchEvent(new Event('progresschange'));
  }
  window.addEventListener('storage', e => {
    if (e.key === scoresKey || e.key === savedKey || !e.key) document.dispatchEvent(new Event('progresschange'));
  });

  function saved() {
    const ids = read(savedKey);
    return new Set(Array.isArray(ids) ? ids.filter(id => byID.has(id)) : []);
  }

  function toggle(id) {
    const ids = saved();
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    write(savedKey, [...ids]);
  }

  // Local calendar days represented as integer ordinals, independent of DST.
  function today(now = new Date()) {
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  }
  const dateText = day => new Date(day * 86400000).toISOString().slice(0, 10);

  function scores() {
    const obj = read(scoresKey);
    return Object.fromEntries(Object.entries(obj || {}).filter(([day, score]) =>
      /^\d{5}$/.test(day) && Number.isInteger(score) && score >= 0 && score <= 5));
  }

  function finish(day, points) {
    const log = scores();
    log[day] = Math.max(log[day] ?? 0, points);
    write(scoresKey, log);
  }

  function stats(day = today()) {
    const log = scores();
    let streak = 0, record = 0, best = null, last;
    for (const date of Object.keys(log).map(Number).sort((a,b) => a-b)) {
      if (date > day) continue;
      streak = date === last + 1 ? streak + 1 : 1;
      record = Math.max(record, streak);
      best = Math.max(best ?? 0, log[date]);
      last = date;
    }
    if (last < day-1) streak = 0;
    return {streak, record, best, today:log[day], saved:saved().size, persistent};
  }

  function shuffle(list, random = Math.random) {
    const items = [...list];
    for (let i=items.length-1;i>0;i--) {
      const j = Math.floor(random()*(i+1));
      [items[i],items[j]] = [items[j],items[i]];
    }
    return items;
  }

  // Each browser sees the same sequence of country IDs and answer positions for a given date.
  const pools = {
    capital:'JP TH IN CA AU NL PT FR CO IT DE DK PL SE FI GR AR PE MX NZ CL AT IE ES BE KE KR RO CN CZ EG NO HU GB IS UY MA'.split(' '),
    flag:['FR','GR','NL'],
    continent:'KE PE CA NZ JP MX BR IT AU TH EG AR CL GH PT ES NG DE IN SE AT KR MA UY GB VN CO NL'.split(' '),
    outline:['AU','IT','BR'],
    postcard:Object.keys(data.countries)
  };
  function daily(day) {
    let seed = (day + 1) * 7919 % 2147483647;
    const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
    const seen = new Set();
    const groups = Object.entries(pools).map(([topic, ids]) => {
      const id = shuffle(ids,random).find(key=>!seen.has(key));
      seen.add(id);
      const place = byID.get(id);
      const isCapital = topic === 'capital';
      const isArea = topic === 'continent';
      const answer = isCapital ? place.capital : isArea ? data.continents[place.area] : place.name;
      const pool = isCapital ? ids.map(i=>byID.get(i).capital) :
        isArea ? data.continents.slice(0,6) : Object.values(data.countries);
      const options = shuffle(pool.filter(name=>name!==answer),random).slice(0,3);
      return {topic,code:id,answer,options:shuffle([...options,answer],random)};
    });
    return shuffle(groups, random);
  }

  return {...data, byID, asset, saved, toggle, today, dateText, stats, finish, shuffle, daily};
})();
