// Las partidas son locales. Cada una cancela sus temporizadores al salir.
const GAMES = {
  shadow: { name: '¿Quién es?', desc: 'Adiviná la sombra.', art: 25 },
  memory: { name: 'Memotest', desc: 'Encontrá las parejas.', art: 133 },
  meadow: { name: '¡Atrapalo!', desc: 'Buscalo en el pasto.', art: 50 },
  duel: { name: 'Duelo Pokémon', desc: 'Compará sus poderes.', art: 6 },
};
const difficulties = ['Fácil', 'Medio', 'Difícil'];
const pairs = [6, 8, 10];
const rounds = 10;
const measures = [
  ['¿Quién es más alto?', (p) => p.h, (v) => (v / 10).toLocaleString('es-AR') + ' m'],
  ['¿Quién pesa más?', (p) => p.w, (v) => (v / 10).toLocaleString('es-AR') + ' kg'],
  ['¿Quién es más veloz?', (p) => p.s[5], (v) => v + ' de velocidad'],
  ['¿Quién tiene más poder?', (p) => p.s.reduce((sum, x) => sum + x), (v) => v + ' de poder'],
  ['¿Quién tiene más defensa?', (p) => p.s[2], (v) => v + ' de defensa'],
  ['¿Quién tiene más ataque?', (p) => p.s[1], (v) => v + ' de ataque'],
];
const $ = (selector) => document.querySelector(selector);
const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

export function bestKey(game, level) {
  if (level === 0 && game === 'shadow') return 'best1';
  if (level === 0 && game === 'memory') return 'best2';
  return 'best-' + game + '-' + level;
}
export function createArcade({
  P,
  store,
  spDiv,
  esc,
  shuffle,
  cry,
  confetti,
  popAt,
  updateCounts,
  stopSound,
  reduce,
}) {
  const play = $('#play'),
    menu = $('#arcade');
  let level = store.get('difficulty', 0),
    game = null;
  if (![0, 1, 2].includes(level)) level = 0;

  function renderMenu() {
    $('#levels').innerHTML = difficulties
      .map((l, i) => `<button data-level="${i}" aria-pressed="${i === level}">${l}</button>`)
      .join('');
    $('#gameMenu').innerHTML = Object.entries(GAMES)
      .map(([key, data]) => {
        const best = store.get(bestKey(key, level), null);
        const record =
          best === null ? '' : `${icon('medal')} Récord · ${best}${key === 'memory' ? ' intentos' : '/10'}`;
        return `<button class="gcard ${key}" data-game="${key}">
        <span class="gtitle">${data.name}</span><span class="gdesc">${data.desc}</span>
        <span class="best">${record}</span>
        <span class="btn y sm">Jugar ${icon('arrow')}</span>${spDiv(data.art, 'gi')}
      </button>`;
      })
      .join('');
  }
  function clearTimers() {
    if (!game) return;
    game.jobs.forEach(clearTimeout);
    game.jobs.clear();
  }
  function later(fn, ms) {
    const current = game;
    const id = setTimeout(() => {
      current.jobs.delete(id);
      if (game === current) fn();
    }, ms);
    current.jobs.add(id);
  }
  function quit(restore = true) {
    const previous = game?.kind;
    if (game) {
      clearTimers();
      stopSound();
      game = null;
      play.innerHTML = '';
      play.hidden = true;
      menu.hidden = false;
      renderMenu();
    }
    if (restore && previous) {
      scrollTo(0, 0);
      menu.querySelector('[data-game="' + previous + '"]')?.focus({ preventScroll: true });
    }
  }
  function burst(el) {
    const r = el.getBoundingClientRect();
    popAt(r.x + r.width / 2, r.y + r.height / 2, 22);
  }
  function start(kind) {
    quit(false);
    const memory = kind === 'memory';
    const pool = P.filter((p) => p.g <= [1, 4, 9][level]);
    const bag = shuffle(pool.slice()).slice(0, rounds);
    game = {
      kind,
      pool,
      bag,
      jobs: new Set(),
      index: 0,
      score: 0,
      streak: 0,
      maxStreak: 0,
      paired: 0,
      moves: 0,
      lock: false,
      total: memory ? pairs[level] : rounds,
    };
    menu.hidden = true;
    play.hidden = false;
    play.innerHTML = `<div class="game-head">
       <button id="leaveGame" aria-label="Salir del juego">${icon('x')}</button>
       <h3 tabindex="-1">${GAMES[kind].name}</h3>
       <span class="level">${difficulties[level]}</span>
     </div>
     <div class="counters"><span id="round"></span><span id="streak"></span><span id="score"></span></div>
     <div class="steps" aria-hidden="true">${'<i></i>'.repeat(game.total)}</div>
     <div id="board" class="${kind}"></div>`;
    $('#leaveGame').onclick = () => quit();
    if (memory) memoryBoard();
    else round();
    scrollTo(0, 0);
    $('.game-head h3').focus({ preventScroll: true });
  }
  function scoreboard() {
    const { kind, moves, paired, index, score, streak, total } = game;
    const mem = kind === 'memory';
    $('#round').textContent = mem ? `${paired} de ${total} parejas` : `Ronda ${index + 1} de ${rounds}`;
    $('#score').innerHTML = mem
      ? `${moves} ${moves === 1 ? 'intento' : 'intentos'}`
      : `${icon('check')} ${score} ${score === 1 ? 'acierto' : 'aciertos'}`;
    $('#streak').textContent = streak > 1 ? '¡' + streak + ' seguidos!' : '';
    if (mem) play.querySelectorAll('.steps i').forEach((el, i) => el.classList.toggle('correct', i < paired));
    else
      play
        .querySelectorAll('.steps i')
        .forEach((el, i) => el.classList.toggle('current', i === index && !game.lock));
  }
  function finish() {
    clearTimers();
    const { kind, moves, score, total, maxStreak } = game;
    const mem = kind === 'memory';
    const value = mem ? moves : score,
      key = bestKey(kind, level),
      best = store.get(key, null);
    const record = best === null || (mem ? value < best : value > best);
    if (record) store.set(key, value);
    const reward = mem
      ? moves <= total * 1.5
        ? 3
        : moves <= total * 2.5
          ? 2
          : 1
      : score >= 9
        ? 3
        : score >= 6
          ? 2
          : 1;
    store.set('stars', store.get('stars', 0) + reward);
    store.set('won-' + kind, true);
    updateCounts();
    const result = mem
      ? `Encontraste ${total} parejas en ${moves} intentos.`
      : `Acertaste ${score} de ${total}.${maxStreak > 1 ? ' ¡' + maxStreak + ' seguidos!' : ''}`;
    play.innerHTML = `<div class="finish">
      <div class="prize">${icon('col').repeat(reward)}</div>
      <h3 tabindex="-1">${reward === 3 ? '¡Sos una campeona!' : reward === 2 ? '¡Muy bien!' : '¡Partida completa!'}</h3>
      <p>${result}</p>
      <strong>+${reward} ${reward === 1 ? 'estrella' : 'estrellas'}${record && value > 0 ? ' · ¡Nuevo récord!' : ''}</strong>
      <div class="ctas"><button class="btn" id="again">Otra vez</button><button class="btn w" id="menu">Otros juegos</button></div>
    </div>`;
    $('#again').onclick = () => start(kind);
    $('#menu').onclick = () => quit();
    scrollTo(0, 0);
    $('.finish h3').focus({ preventScroll: true });
    confetti(130);
  }

  // Los valores de un duelo nunca empatan, ni con la altura expresada en metros.
  function duel(p) {
    const metric = measures[game.metrics[game.index]];
    const [question, value, format] = metric;
    const valid = game.pool.filter((o) => value(o) !== value(p));
    const far = valid.filter((o) => Math.max(value(p), value(o)) >= Math.min(value(p), value(o)) * 2);
    const other = shuffle(level === 0 && far.length ? far : valid)[0];
    const candidates = shuffle([p, other]);
    game.right = value(p) > value(other) ? p : other;
    return `<h4>${question}</h4><div class="rivals">${candidates
      .map(
        (o) =>
          `<button data-answer="${o.id}">${spDiv(o.id)}<b>${esc(o.n)}</b><small hidden>${format(value(o))}</small></button>`,
      )
      .join('')}<span class="versus">VS</span></div>`;
  }
  function shadow(p) {
    const others = shuffle(game.pool.filter((o) => o.id !== p.id)).slice(0, 3);
    game.right = p;
    return `<div class="mystery">${spDiv(p.id, 'silhouette', 'Sombra de un Pokémon')}
      <button id="hint">${icon('spark')} Pista</button>
    </div>
    <div class="answers">${shuffle([p, ...others])
      .map((o) => `<button data-answer="${o.id}">${esc(o.n)}</button>`)
      .join('')}</div>`;
  }
  function meadow(p) {
    game.right = p;
    const count = [6, 9, 12][level];
    const choices = shuffle([p, ...shuffle(game.pool.filter((o) => o.id !== p.id)).slice(0, count - 1)]);
    return `<div class="wanted">${spDiv(p.id)}<span>Buscá a <b>${esc(p.n)}</b></span></div>
       <div class="field" style="--rows:${count / 3}">${choices
         .map(
           (o, i) =>
             `<button data-answer="${o.id}" aria-label="${esc(o.n)}" style="--delay:${i * 30}ms">${spDiv(o.id)}</button>`,
         )
         .join('')}</div>`;
  }
  function shuffleField() {
    if (reduce || level === 0 || game.lock) return;
    later(
      () => {
        if (!document.hidden && !$('#board :focus-visible') && !$('#board :active')) {
          const spots = [...play.querySelectorAll('.field button')];
          shuffle(spots).forEach((b, i) => {
            b.style.order = i;
            b.getAnimations().forEach((a) => a.cancel());
          });
        }
        shuffleField();
      },
      level === 1 ? 4300 : 3000,
    );
  }
  function round() {
    const p = game.bag[game.index],
      kind = game.kind;
    game.lock = false;
    if (!game.metrics) game.metrics = Array.from({ length: rounds }, (_, i) => i % [3, 4, 6][level]);
    const board = $('#board');
    board.innerHTML =
      (kind === 'duel' ? duel(p) : kind === 'shadow' ? shadow(p) : meadow(p)) +
      `<div class="feedback"><div id="message" aria-live="polite"></div>
        <button id="next" class="btn sm" hidden>${game.index === rounds - 1 ? 'Resultado' : 'Siguiente'}${icon('arrow')}</button>
      </div>`;
    if (kind === 'shadow') {
      $('#hint').onclick = () => {
        if (game.lock) return;
        const wrong = [...board.querySelectorAll('[data-answer]')].filter(
          (b) => Number(b.dataset.answer) !== p.id,
        );
        shuffle(wrong)
          .slice(0, 2)
          .forEach((b) => {
            b.disabled = true;
            b.classList.add('discard');
          });
        $('#hint').hidden = true;
        $('#message').textContent = 'Empieza con ' + p.n[0] + '.';
        cry(p);
      };
    } else if (kind === 'meadow') shuffleField();
    $('#next').onclick = () => {
      if (!game.lock) return;
      board.classList.remove('reveal');
      scrollTo(0, 0);
      if (++game.index === rounds) finish();
      else {
        round();
        $('.game-head h3').focus({ preventScroll: true });
      }
    };
    scoreboard();
  }
  function answer(b) {
    if (game.lock || b.disabled) return;
    clearTimers();
    game.lock = true;
    const right = game.right,
      ok = Number(b.dataset.answer) === right.id;
    if (ok) game.score++;
    game.streak = ok ? game.streak + 1 : 0;
    game.maxStreak = Math.max(game.maxStreak, game.streak);
    play.querySelectorAll('.steps i')[game.index].classList.add(ok ? 'correct' : 'incorrect');
    scoreboard();
    $('#board').classList.add('reveal');
    const correct = play.querySelector('[data-answer="' + right.id + '"]');
    for (const btn of play.querySelectorAll('[data-answer]')) {
      btn.disabled = true;
      if (btn.querySelector('small')) btn.querySelector('small').hidden = false;
    }
    if ($('#hint')) $('#hint').hidden = true;
    correct.classList.add('correct');
    if (!ok) b.classList.add('incorrect');
    else burst(game.kind === 'shadow' ? $('.silhouette') : correct);
    cry(right);
    $('#message').textContent = ok ? '¡Bien! Es ' + right.n + '.' : 'Era ' + right.n + '.';
    $('#next').hidden = false;
    $('#next').focus({ preventScroll: true });
    // Las respuestas se leen al ritmo de quien juega.
    if ($('#next').getBoundingClientRect().bottom > innerHeight - 85)
      $('#next').scrollIntoView({ block: 'center', behavior: reduce ? 'instant' : 'smooth' });
  }
  function memoryBoard() {
    const total = game.total;
    const pool = shuffle(P.filter((p) => p.g <= [2, 5, 9][level])).slice(0, total);
    game.deck = shuffle([...pool, ...pool]);
    game.flipped = [];
    $('#board').innerHTML =
      `<div class="mem" style="--cols:${total === 10 ? 5 : 4};--rows:${total === 6 ? 3 : 4}">
      ${game.deck
        .map(
          (p, i) => `<div class="mc" data-i="${i}"><button aria-label="Carta ${i + 1}">
        <span class="s b">${icon('ball')}</span><span class="s f">${spDiv(p.id)}</span>
      </button></div>`,
        )
        .join('')}
    </div>
    <div class="feedback"><div id="message" aria-live="polite">Buscá las parejas.</div>
    <button class="btn w sm" id="peek">${icon('spark')} Pista</button></div>`;
    $('#peek').onclick = () => {
      if (game.lock) return;
      game.lock = true;
      $('#peek').disabled = true;
      $('.mem').classList.add('preview');
      $('#message').textContent = '¡Acordate de las cartas!';
      later(() => {
        $('.mem').classList.remove('preview');
        game.lock = false;
        $('#message').textContent = '¡Ahora vos!';
      }, 2000);
    };
    scoreboard();
  }
  function flip(card) {
    if (game.lock || card.matches('.open,.done')) return;
    const p = game.deck[card.dataset.i];
    card.classList.add('open');
    card.querySelector('button').setAttribute('aria-label', p.n);
    game.flipped.push(card);
    $('#message').textContent = p.n;
    if (game.flipped.length === 1) return;
    game.lock = true;
    game.moves++;
    const [first, second] = game.flipped;
    const match = game.deck[first.dataset.i].id === p.id;
    game.streak = match ? game.streak + 1 : 0;
    if (match) {
      game.paired++;
      cry(p);
      $('#message').textContent = '¡Dos ' + p.n + '!';
    } else $('#message').textContent = 'Probá otra vez.';
    scoreboard();
    later(
      () => {
        for (const item of [first, second]) {
          item.classList.remove('open');
          const button = item.querySelector('button');
          if (match) {
            item.classList.add('done');
            button.disabled = true;
            burst(item);
          } else button.setAttribute('aria-label', 'Carta ' + (Number(item.dataset.i) + 1));
        }
        game.flipped = [];
        game.lock = false;
        if (game.paired === game.total) later(finish, 450);
      },
      match ? 430 : 1050,
    );
  }

  $('#levels').onclick = (e) => {
    const button = e.target.closest('[data-level]');
    if (!button) return;
    level = Number(button.dataset.level);
    store.set('difficulty', level);
    renderMenu();
    $('#levels [aria-pressed="true"]').focus({ preventScroll: true });
  };
  $('#gameMenu').onclick = (e) => {
    const b = e.target.closest('[data-game]');
    if (b) start(b.dataset.game);
  };
  play.onclick = (e) => {
    if (!game || game.lock) return;
    const card = e.target.closest('.mc'),
      b = e.target.closest('[data-answer]');
    if (card) flip(card);
    else if (b) answer(b);
  };
  renderMenu();
  return { quit };
}
