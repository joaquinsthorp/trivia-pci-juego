
const socket = io();
const codeInput = document.getElementById('code');
const nameInput = document.getElementById('name');
const joinBtn = document.getElementById('joinBtn');
const errorP = document.getElementById('error');
const lobbyDiv = document.getElementById('lobby');
const playersUl = document.getElementById('players');
const gameDiv = document.getElementById('game');
const questionH = document.getElementById('question');
const progressDiv = document.getElementById('progress');
const choicesDiv = document.getElementById('choices');
const feedbackP = document.getElementById('feedback');

if (location.hash) codeInput.value = location.hash.slice(1);

joinBtn.addEventListener('click', () => {
  const code = codeInput.value.toUpperCase().trim();
  const name = nameInput.value.trim();
  socket.emit('player:join', { code, name }, (res) => {
    if (!res.ok) {
      errorP.textContent = res.error || 'No se pudo entrar';
      return;
    }
    errorP.textContent = '';
    lobbyDiv.classList.remove('hidden');
    joinBtn.disabled = true;
    codeInput.disabled = true;
    nameInput.disabled = true;
  });
});

socket.on('lobby:update', ({ players }) => {
  playersUl.innerHTML = '';
  players.forEach(p => {
    const li = document.createElement('li');
    li.textContent = p.name;
    playersUl.appendChild(li);
  });
});

socket.on('game:started', () => {
  lobbyDiv.classList.add('hidden');
  gameDiv.classList.remove('hidden');
});

socket.on('question', ({ index, total, q, choices }) => {
  progressDiv.textContent = `Pregunta ${index+1} de ${total}`;
  questionH.textContent = q;
  choicesDiv.innerHTML = '';
  feedbackP.textContent = '';
  choices.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.textContent = c;
    btn.onclick = () => {
      Array.from(choicesDiv.children).forEach(x => x.disabled = true);
      const code = codeInput.value.toUpperCase().trim();
      socket.emit('player:answer', { code, index: i }, (res) => {
        feedbackP.textContent = res.correct ? '✅ ¡Correcto!' : '❌ Incorrecto';
        feedbackP.className = res.correct ? 'correct' : 'wrong';
      });
    };
    choicesDiv.appendChild(btn);
  });
});

socket.on('game:finished', ({ scoreboard }) => {
  questionH.textContent = '🏁 ¡Juego finalizado!';
  choicesDiv.innerHTML = '';
  progressDiv.textContent = '';
  const list = scoreboard.map((s, idx) => `${idx+1}. ${s.name} – ${s.score} pts`).join('\n');
  feedbackP.textContent = list;
});
