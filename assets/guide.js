(() => {
  const {tours, countries, quiz: labels} = JSON.parse(document.querySelector('#app-data').textContent);
  const scriptURL = document.currentScript.src;
  const asset = path => new URL(path, scriptURL).href;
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
  for (const modal of [quiz, tour]) {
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

  // One question per topic. Answers last only for this round in this tab.
  function shuffle(list) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const prompt = quiz.querySelector('#prompt');
  const art = quiz.querySelector('img');
  const choices = quiz.querySelector('.answers');
  const feedback = quiz.querySelector('.feedback');
  const next = quiz.querySelector('.continue');
  const again = quiz.querySelector('.again');
  const status = quiz.querySelector('.scoreline');
  let questions, missed, current;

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

  function start(list) {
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
    art.src = asset(symbol ? 'quiz/' + code + '.svg' : 'cards/' + code + '.webp');
    art.alt = labels.clues[topic + code] || '';
    if (art.alt) prompt.setAttribute('aria-describedby', 'visual-clue');
    else prompt.removeAttribute('aria-describedby');
    status.textContent = labels.question + ' ' + (current + 1) + ' / ' + questions.length;
    prompt.textContent = labels[topic].replace('{place}', countries[code]);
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
        next.focus({preventScroll:true});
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
    next.onclick = () => missed.length ? start(missed) : newRound();
    again.hidden = !missed.length;
    prompt.focus({preventScroll:true});
    quiz.scrollTop = 0;
  }

  quiz.addEventListener('close', () => {
    questions = missed = null;
    choices.replaceChildren();
    feedback.textContent = '';
  });
  again.onclick = newRound;
  for (const button of document.querySelectorAll('[data-quiz]')) {
    button.hidden = false;
    button.onclick = newRound;
  }
})();
