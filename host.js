
const socket = io();
const startBtn = document.getElementById('startBtn');
const preDiv = document.getElementById('pre');
const gameDiv = document.getElementById('game');
const progressDiv = document.getElementById('progress');
const qH = document.getElementById('question');
const choicesOl = document.getElementById('choices');
const answerP = document.getElementById('answer');
const nextBtn = document.getElementById('nextBtn');
const scoreBody = document.querySelector('#score tbody');

const code = location.hash.slice(1);

startBtn.addEventListener('click', () => {
  socket.emit('host:start', { code });
  preDiv.classList.add('hidden');
  gameDiv.classList.remove('hidden');
});

socket.on('host:question', ({ index, total, q, choices, answerIndex, scoreboard }) => {
  progressDiv.textContent = `Pregunta ${index+1} de ${total}`;
  qH.textContent = q;
  choicesOl.innerHTML = '';
  choices.forEach((c, i) => {
    const li = document.createElement('li');
    li.textContent = c;
    if (i === answerIndex) li.style.opacity = '0.8';
    choicesOl.appendChild(li);
  });
  answerP.textContent = `Respuesta correcta: ${choices[answerIndex]}`;
  renderScore(scoreboard);
});

socket.on('host:answerUpdate', (sb) => renderScore(sb));

nextBtn.addEventListener('click', () => {
  socket.emit('host:next', { code });
});

socket.on('game:finished', ({ scoreboard }) => {
  renderScore(scoreboard);
  qH.textContent = '🏁 ¡Juego finalizado!';
  choicesOl.innerHTML = '';
  answerP.textContent = '';
  nextBtn.disabled = true;
});

socket.on('game:cancelled', () => {
  qH.textContent = 'La sala fue cancelada';
  choicesOl.innerHTML = '';
  answerP.textContent = '';
  nextBtn.disabled = true;
});

function renderScore(sb) {
  scoreBody.innerHTML = '';
  sb.forEach(row => {
    const tr = document.createElement('tr');
    const tdN = document.createElement('td');
    const tdS = document.createElement('td');
    const tdC = document.createElement('td');
    tdN.textContent = row.name;
    tdS.textContent = row.score;
    tdC.textContent = row.lastAnswerCorrect ? '✅' : '—';
    tr.appendChild(tdN); tr.appendChild(tdS); tr.appendChild(tdC);
    scoreBody.appendChild(tr);
  });
}
