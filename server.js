// CIDADE LIVRE - servidor multiplayer (relay WebSocket)
// Salas por codigo, ate 8 jogadores por sala. O servidor so retransmite
// posicao/rotacao/animacao/nome entre os jogadores da mesma sala.
// Hospedagem: Render (ver README.md). Porta vem de process.env.PORT.
const http = require("http");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const MAX_JOGADORES = 8;

const server = http.createServer((req, res) => {
  if (req.url === "/" || req.url === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, jogo: "Cidade Livre", salas: salas.size }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

const wss = new WebSocketServer({ server });
const salas = new Map(); // codigo -> Map(id -> ws)
let proximoId = 1;

function enviar(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

function dadosJogador(ws) {
  return {
    id: ws.mpId,
    nome: ws.mpNome,
    x: ws.mpPos.x, y: ws.mpPos.y, z: ws.mpPos.z,
    yaw: ws.mpPos.yaw, vel: ws.mpPos.vel, anim: ws.mpPos.anim,
  };
}

function sairDaSala(ws) {
  const sala = salas.get(ws.mpSala);
  if (sala) {
    sala.delete(ws.mpId);
    for (const outro of sala.values()) enviar(outro, { t: "saiu", id: ws.mpId });
    if (sala.size === 0) salas.delete(ws.mpSala);
  }
  ws.mpSala = null;
}

wss.on("connection", (ws) => {
  ws.mpId = proximoId++;
  ws.mpSala = null;
  ws.mpNome = "SULF";
  ws.mpPos = { x: 100, y: 0, z: 20, yaw: 0, vel: 0, anim: "idle" };
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.t !== "string") return;

    if (msg.t === "join") {
      const codigo = String(msg.sala || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
      if (!codigo) return enviar(ws, { t: "erro", msg: "Codigo de sala invalido." });
      let sala = salas.get(codigo);
      if (!sala) { sala = new Map(); salas.set(codigo, sala); }
      if (sala.size >= MAX_JOGADORES && !sala.has(ws.mpId)) {
        return enviar(ws, { t: "erro", msg: "Sala cheia (maximo 8 jogadores)." });
      }
      if (ws.mpSala && ws.mpSala !== codigo) sairDaSala(ws);
      ws.mpSala = codigo;
      ws.mpNome = String(msg.nome || "SULF").slice(0, 16) || "SULF";
      sala.set(ws.mpId, ws);
      const jogadores = [...sala.values()].filter((o) => o !== ws).map(dadosJogador);
      enviar(ws, { t: "bemvindo", id: ws.mpId, sala: codigo, jogadores });
      for (const outro of sala.values()) {
        if (outro !== ws) enviar(outro, { t: "entrou", jogador: dadosJogador(ws) });
      }
      console.log(`join sala=${codigo} id=${ws.mpId} nome=${ws.mpNome} total=${sala.size}`);
    } else if (msg.t === "pos") {
      if (!ws.mpSala) return;
      const num = (v, d) => (Number.isFinite(v) ? v : d);
      ws.mpPos = {
        x: num(msg.x, ws.mpPos.x), y: num(msg.y, ws.mpPos.y), z: num(msg.z, ws.mpPos.z),
        yaw: num(msg.yaw, ws.mpPos.yaw), vel: num(msg.vel, 0),
        anim: ["idle", "walk", "run"].includes(msg.anim) ? msg.anim : "idle",
      };
      const sala = salas.get(ws.mpSala);
      if (!sala) return;
      const pacote = { t: "pos", id: ws.mpId, ...ws.mpPos };
      for (const outro of sala.values()) if (outro !== ws) enviar(outro, pacote);
    } else if (msg.t === "sair") {
      sairDaSala(ws);
    }
  });

  ws.on("close", () => sairDaSala(ws));
  ws.on("error", () => sairDaSala(ws));
});

// mantem as conexoes vivas e limpa quem caiu sem avisar
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

server.listen(PORT, () => console.log(`Cidade Livre servidor ouvindo na porta ${PORT}`));
