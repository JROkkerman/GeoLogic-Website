(() => {
  const {tours, countries, quiz: labels, labels: ui, shuffle, asset} = geo;
  const tour = document.querySelector('.tour');
  const quiz = document.querySelector('.quiz');
  let group, slide;

  for (const step of document.querySelectorAll('.guide details')) {
    step.addEventListener('toggle', () => {
      if (!step.open) return;
      const image = document.querySelector('.guide .screen');
      image.src = asset('screens/' + step.dataset.image + '.webp');
      image.alt = step.dataset.alt;
      if (step.matches(':focus-within') && step.getBoundingClientRect().top < 0) {
        step.scrollIntoView({block:'start'});
      }
    });
  }

  if (!tour.showModal) return;
  for (const modal of [quiz, tour, document.querySelector('.viewer')]) {
    modal.querySelector('.dismiss').addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => {
      if (e.target !== modal) return;
      const bounds = modal.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) modal.close();
    });
  }

  function showSlide(index) {
    const count = group.slides.length;
    slide = (index + count) % count;
    const [image, title, caption] = group.slides[slide];
    tour.querySelector('img').src = asset('screens/' + image + '.webp');
    tour.querySelector('.kicker').textContent = group.name;
    tour.querySelector('h2').textContent = title;
    tour.querySelector('p').textContent = caption;
    tour.querySelector('.counter').textContent = (slide + 1) + ' / ' + count;
  }

  for (const link of document.querySelectorAll('[data-tour]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      e.preventDefault();
      group = tours[link.dataset.tour];
      showSlide(link.closest('.display') && document.documentElement.dataset.theme === 'dark' ? 1 : 0);
      tour.showModal();
    });
  }
  tour.querySelector('.previous').onclick = () => showSlide(slide - 1);
  tour.querySelector('.next').onclick = () => showSlide(slide + 1);
  tour.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showSlide(slide + 1);
    if (e.key === 'ArrowLeft') showSlide(slide - 1);
  });
  let touchStart;
  tour.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; }, {passive:true});
  tour.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(dx) > 60) showSlide(slide - Math.sign(dx));
  });

  const prompt = quiz.querySelector('#prompt');
  const art = quiz.querySelector('img');
  const choices = quiz.querySelector('.answers');
  const feedback = quiz.querySelector('.feedback');
  const next = quiz.querySelector('.continue');
  const again = quiz.querySelector('.again');
  const status = quiz.querySelector('.scoreline');
  const dailyScore = quiz.querySelector('.daily-score');
  const share = dailyScore.querySelector('[data-share]');
  const note = dailyScore.querySelector('.share-note');
  const fallback = dailyScore.querySelector('textarea');
  let questions, missed, current, challengeDay, shareSummary;

  function newRound() {
    // The positions of the capital and continent names match their translation arrays.
    const groups = {
      capital: ['JP','TH','IN'],
      flag: ['FR','GR','NL'],
      continent: ['KE','PE','CA','NZ'],
      outline: ['AU','IT','BR'],
      postcard: ['CH','MX','GR','AU','FR','BR','JP','NL','IT','IN','TH','PE','KE','CA','NZ']
    };
    const seen = new Set();
    start(Object.entries(groups).map(([topic, codes]) => {
      const code = shuffle(codes).find(id => !seen.has(id));
      seen.add(code);
      const pool = topic === 'capital' ? labels.capitals : topic === 'continent' ? labels.continents : null;
      const answer = pool ? pool[codes.indexOf(code)] : countries[code];
      const options = shuffle((pool || Object.values(countries)).filter(x => x !== answer)).slice(0,3);
      return {topic, code, answer, options: shuffle([...options, answer])};
    }));
  }

  function dailyRound() {
    const day = geo.today();
    start(geo.daily(day),day);
  }

  function start(list, day = null) {
    challengeDay = day;
    dailyScore.hidden = true;
    quiz.classList.toggle('daily',day !== null);
    questions = list;
    missed = [];
    current = 0;
    if (!quiz.open) quiz.showModal();
    showQuestion();
  }

  function showQuestion() {
    const item = questions[current];
    const {topic, code, answer, options} = item;
    quiz.dataset.type = topic;
    const symbol = topic === 'flag' || topic === 'outline';
    const daily = challengeDay !== null;
    art.src = asset(symbol ? 'quiz/' + code + '.svg' : 'cards/' + code + '.webp');
    art.alt = labels.clues[topic + code] || '';
    if (art.alt) prompt.setAttribute('aria-describedby', 'visual-clue');
    else prompt.removeAttribute('aria-describedby');
    status.textContent = (daily ? ui.daily : labels.question) + ' · ' + (current + 1) + ' / ' + questions.length;
    const phrase = daily ? ui[topic+'Query'] || labels[topic] : labels[topic];
    prompt.textContent = phrase.replace('{place}', geo.byID.get(code).name);
    feedback.textContent = '';
    next.disabled = true;
    next.textContent = current === questions.length - 1 ? labels.results : labels.next;
    next.onclick = () => ++current < questions.length ? showQuestion() : results();
    again.hidden = true;
    choices.replaceChildren();
    for (const [i, option] of options.entries()) {
      const button = document.createElement('button');
      const letter = document.createElement('span');
      letter.textContent = 'ABCD'[i];
      button.append(letter, option);
      button.onclick = () => {
        if (!next.disabled) return;
        const correct = option === answer;
        if (!correct) missed.push(item);
        for (const [j, choice] of [...choices.children].entries()) {
          choice.disabled = true;
          if (options[j] === answer) {
            choice.classList.add('correct');
            choice.firstChild.textContent = '✓';
          } else if (choice === button) {
            choice.classList.add('incorrect');
            choice.firstChild.textContent = '×';
          }
        }
        feedback.textContent = correct ? labels.correct : labels.incorrect.replace('{answer}', answer);
        next.disabled = false;
        next.focus();
      };
      choices.append(button);
    }
    prompt.focus({preventScroll:true});
    quiz.scrollTop = 0;
  }

  function results() {
    quiz.dataset.type = 'results';
    const count = questions.length - missed.length;
    art.src = asset('cards/CH.webp');
    art.alt = '';
    prompt.removeAttribute('aria-describedby');
    status.textContent = count + ' / ' + questions.length;
    prompt.textContent = labels.score.replace('{points}', count).replace('{total}', questions.length);
    choices.replaceChildren();
    feedback.textContent = missed.length ? '' : labels.perfect;
    next.textContent = missed.length ? labels.retry : again.textContent;
    const replay = challengeDay === null ? newRound : dailyRound;
    next.onclick = () => missed.length ? start(missed) : replay();
    again.hidden = !missed.length;
    again.onclick = replay;
    if (challengeDay !== null) {
      geo.finish(challengeDay,count);
      const {streak, persistent} = geo.stats(challengeDay);
      status.textContent = ui.daily + ' · ' + geo.dateText(challengeDay);
      dailyScore.hidden = false;
      fallback.hidden = true;
      note.textContent = persistent ? '' : ui.storageError;
      shareSummary = ui.shareText.replace('{date}', geo.dateText(challengeDay))
        .replace('{score}',count).replace('{streak}',streak);
    }
    prompt.focus({preventScroll:true});
    quiz.scrollTop = 0;
  }

  quiz.addEventListener('close', () => {
    questions = missed = null;
    choices.replaceChildren();
    feedback.textContent = '';
  });
  share.addEventListener('click', async () => {
    const url = new URL('#daily',location.href);
    url.search = '';
    const summary = shareSummary + '\n' + url.href;
    if (navigator.share) {
      try {
        await navigator.share({title:'GeoLogic',text:shareSummary,url:url.href});
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(summary);
      note.textContent = ui.copied;
    } catch {
      note.textContent = ui.copy;
      fallback.hidden = false;
      fallback.value = summary;
      fallback.select();
    }
  });
  for (const button of document.querySelectorAll('[data-daily]')) {
    button.hidden = false;
    button.onclick = dailyRound;
  }
  if (location.hash === '#daily') dailyRound();
  for (const button of document.querySelectorAll('[data-quiz]')) {
    button.hidden = false;
    button.onclick = newRound;
  }
})();
