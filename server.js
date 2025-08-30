
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const QUESTIONS = JSON.parse(fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8'));

const rooms = new Map();

function generateCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 5; i++) c += chars[Math.floor(Math.random()*chars.length)];
  return c;
}

io.on('connection', (socket) => {
  socket.on('host:create', (_, cb) => {
    let code;
    do { code = generateCode(); } while (rooms.has(code));
    rooms.set(code, { hostId: socket.id, players: new Map(), code, currentIndex: -1, started: false, maxPlayers: 15 });
    socket.join(code);
    cb({ code });
  });

  socket.on('host:start', ({ code }) => {
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    room.started = true;
    room.currentIndex = 0;
    io.to(code).emit('game:started', { total: QUESTIONS.length });
    sendQuestion(code);
  });

  socket.on('player:join', ({ code, name }, cb) => {
    const room = rooms.get(code);
    if (!room) return cb({ ok: false, error: 'Código inválido' });
    if (room.started) return cb({ ok: false, error: 'La partida ya comenzó' });
    if (room.players.size >= room.maxPlayers) return cb({ ok: false, error: 'Sala llena (15)' });
    const displayName = (name || 'Jugador').trim().slice(0, 20) || 'Jugador';
    room.players.set(socket.id, { name: displayName, score: 0, answeredAt: null, lastAnswerCorrect: false });
    socket.join(code);
    cb({ ok: true, name: displayName });
    io.to(code).emit('lobby:update', lobbyState(code));
  });

  socket.on('player:answer', ({ code, index }, cb) => {
    const room = rooms.get(code);
    if (!room) return;
    const q = QUESTIONS[room.currentIndex];
    const player = room.players.get(socket.id);
    if (!player) return;
    if (player.answeredAt && player.answeredAt.q === room.currentIndex) return;
    const correct = index === q.answerIndex;
    const now = Date.now();
    player.answeredAt = { t: now, q: room.currentIndex };
    player.lastAnswerCorrect = correct;
    let points = correct ? 1000 : 0;
    if (correct && room.questionStartAt) {
      const elapsed = now - room.questionStartAt;
      const bonus = Math.max(0, 500 - Math.floor(elapsed / 40));
      points += bonus;
    }
    player.score += points;
    cb && cb({ correct });
    io.to(room.hostId).emit('host:answerUpdate', scoreboard(code));
  });

  socket.on('host:next', ({ code }) => {
    const room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    room.currentIndex++;
    if (room.currentIndex >= QUESTIONS.length) {
      io.to(code).emit('game:finished', { scoreboard: scoreboard(code) });
      rooms.delete(code);
    } else {
      sendQuestion(code);
    }
  });

  socket.on('disconnect', () => {
    for (const [code, room] of rooms.entries()) {
      if (room.hostId === socket.id) {
        io.to(code).emit('game:cancelled');
        rooms.delete(code);
      } else if (room.players.has(socket.id)) {
        room.players.delete(socket.id);
        io.to(code).emit('lobby:update', lobbyState(code));
      }
    }
  });
});

function lobbyState(code) {
  const room = rooms.get(code);
  if (!room) return { players: [] };
  return { players: Array.from(room.players.values()).map(p => ({ name: p.name })) };
}

function scoreboard(code) {
  const room = rooms.get(code);
  if (!room) return [];
  const list = Array.from(room.players.values()).map(p => ({ name: p.name, score: p.score, lastAnswerCorrect: p.lastAnswerCorrect }));
  list.sort((a,b)=> b.score - a.score);
  return list.slice(0, 15);
}

function sendQuestion(code) {
  const room = rooms.get(code);
  if (!room) return;
  const q = QUESTIONS[room.currentIndex];
  room.questionStartAt = Date.now();
  io.to(code).emit('question', { index: room.currentIndex, total: QUESTIONS.length, q: q.q, choices: q.choices });
  io.to(room.hostId).emit('host:question', { index: room.currentIndex, total: QUESTIONS.length, q: q.q, choices: q.choices, answerIndex: q.answerIndex, scoreboard: scoreboard(code) });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Trivia PCI up on http://localhost:${PORT}`));
