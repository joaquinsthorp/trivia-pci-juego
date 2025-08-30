
const socket = io();
const createBtn = document.getElementById('createBtn');
const roomDiv = document.getElementById('room');
const codeSpan = document.getElementById('code');
const playersUl = document.getElementById('players');
const hostLink = document.getElementById('hostLink');

createBtn.addEventListener('click', () => {
  socket.emit('host:create', {}, ({ code }) => {
    roomDiv.classList.remove('hidden');
    codeSpan.textContent = code;
    const joinUrl = `${location.origin}/join.html#${code}`;
    hostLink.href = `/host.html#${code}`;
    const qrDiv = document.getElementById('qr');
    qrDiv.innerHTML = '';
    new QRCode(qrDiv, { text: joinUrl, width: 200, height: 200 });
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
