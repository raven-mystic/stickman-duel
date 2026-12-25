const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const rooms = new Map();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function freshPlayer(id, side) {
  return {
    id, x: side === 0 ? 180 : 620, y: 330, vx: 0, vy: 0,
    hp: 100, facing: side === 0 ? 1 : -1, grounded: true,
    attack: 0, attackCooldown: 0, hitFlash: 0,
    input: { left: false, right: false, jump: false, attack: false }
  };
}
function roomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function publicState(room) {
  return {
    players: room.players.map(p => p && ({
      x: p.x, y: p.y, hp: p.hp, facing: p.facing,
      grounded: p.grounded, attack: p.attack, hitFlash: p.hitFlash
    })),
    status: room.players.every(Boolean) ? "playing" : "waiting",
    winner: room.winner
  };
}
io.on("connection", socket => {
  socket.on("createRoom", () => {
    let code;
    do { code = roomCode(); } while (rooms.has(code));
    const room = { players: [freshPlayer(socket.id, 0), null], winner: null };
    rooms.set(code, room);
    socket.join(code);
    socket.data.room = code; socket.data.slot = 0;
    socket.emit("joined", { code, slot: 0, state: publicState(room) });
  });

  socket.on("joinRoom", raw => {
    const code = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    const room = rooms.get(code);
    if (!room) return socket.emit("joinError", "Room not found. Check the code and try again.");
    if (room.players[1]) return socket.emit("joinError", "That room is already full.");
    room.players[1] = freshPlayer(socket.id, 1);
    room.winner = null;
    socket.join(code); socket.data.room = code; socket.data.slot = 1;
    socket.emit("joined", { code, slot: 1, state: publicState(room) });
    io.to(code).emit("state", publicState(room));
  });

  socket.on("input", input => {
    const room = rooms.get(socket.data.room);
    if (!room || !room.players[socket.data.slot] || room.winner) return;
    const p = room.players[socket.data.slot];
    for (const k of ["left", "right", "jump", "attack"]) p.input[k] = !!input?.[k];
  });

  socket.on("rematch", () => {
    const room = rooms.get(socket.data.room);
    if (!room || !room.players.every(Boolean)) return;
    room.players = [freshPlayer(room.players[0].id, 0), freshPlayer(room.players[1].id, 1)];
    room.winner = null;
    io.to(socket.data.room).emit("state", publicState(room));
  });

  socket.on("disconnect", () => {
    const code = socket.data.room, room = rooms.get(code);
    if (!room) return;
    room.players[socket.data.slot] = null;
    io.to(code).emit("opponentLeft");
    if (!room.players.some(Boolean)) rooms.delete(code);
  });
});

const FLOOR = 390, WIDTH = 800;
setInterval(() => {
  for (const [code, room] of rooms) {
    if (!room.players.every(Boolean) || room.winner) continue;
    const [a, b] = room.players;
    for (let i = 0; i < 2; i++) {
      const p = room.players[i], enemy = room.players[1-i], inp = p.input;
      if (p.attackCooldown > 0) p.attackCooldown--;
      if (p.attack > 0) p.attack--;
      if (p.hitFlash > 0) p.hitFlash--;
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      p.vx = dir * 4.1;
      if (dir) p.facing = dir;
      if (inp.jump && p.grounded) { p.vy = -11.5; p.grounded = false; }
      p.vy += 0.58; p.x += p.vx; p.y += p.vy;
      if (p.y >= FLOOR) { p.y = FLOOR; p.vy = 0; p.grounded = true; }
      p.x = clamp(p.x, 38, WIDTH-38);
      if (inp.attack && p.attackCooldown === 0) {
        p.attack = 12; p.attackCooldown = 27;
        const close = Math.abs(p.x - enemy.x) < 92;
        const inFront = (enemy.x - p.x) * p.facing > 0;
        if (close && inFront && Math.abs(p.y - enemy.y) < 65) {
          enemy.hp = Math.max(0, enemy.hp - 10);
          enemy.x = clamp(enemy.x + p.facing * 24, 38, WIDTH-38);
          enemy.hitFlash = 8;
        }
      }
    }
    if (a.hp <= 0 || b.hp <= 0) room.winner = a.hp > b.hp ? 0 : 1;
    io.to(code).emit("state", publicState(room));
  }
}, 1000/30);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Stickman Duel running on port ${PORT}`));
