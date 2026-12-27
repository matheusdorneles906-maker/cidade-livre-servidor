# Cidade Livre — servidor multiplayer

Servidor relay leve (Node + WebSocket) do multiplayer da **Cidade Livre**:
salas por código, até **8 jogadores** por sala, retransmitindo
posição/rotação/animação/nome. É o mesmo esquema do servidor do Farm Rush.

O jogo **não** vem com endereço embutido: o multiplayer só funciona depois
que este servidor estiver hospedado e o endereço for colado no jogo
(botão **MULTIPLAYER** no lobby → campo "Servidor").

## Como hospedar (grátis, igual ao Farm Rush)

1. Crie um repositório novo no GitHub (ex.: `cidade-livre-servidor`) e
   suba **os arquivos desta pasta** (`server.js`, `package.json`,
   `render.yaml`, `README.md`) para a raiz dele.
2. No [Render](https://dashboard.render.com), clique em **New → Blueprint**
   e conecte esse repositório. O `render.yaml` já configura tudo
   (plano free, `npm install`, `npm start`, health check `/api/health`).
3. Quando o deploy terminar, copie o endereço do serviço, algo como
   `https://cidade-livre-servidor.onrender.com`.
4. No jogo: lobby → **MULTIPLAYER** → cole o endereço no campo
   **Servidor** (pode colar com `https://`, o jogo converte para `wss://`
   sozinho), escolha seu nome e toque em **CRIAR SALA**. O jogo mostra um
   código de 4 letras — passe esse código para os amigos, que tocam em
   **ENTRAR NA SALA** com o mesmo código e o mesmo endereço de servidor.

## Avisos honestos

- O plano **free do Render dorme** após ~15 min sem uso: a primeira
  conexão depois disso pode levar ~1 minuto para acordar o servidor
  (o jogo mostra "Conectando..." e avisa se não conectar; é só tentar
  de novo).
- Cada jogador vê os outros andando/correndo pela cidade com o nome
  acima da cabeça. Carros, polícia, missões e dinheiro continuam sendo
  de cada um (não são sincronizados nesta versão).
- Sem internet ou sem servidor, o jogo solo funciona 100% offline.

## Rodar local (teste)

```bash
npm install
npm start          # porta 3000 (ou $PORT)
```

No jogo, use o endereço `ws://SEU_IP:3000` no campo Servidor.
Health check: `GET /api/health` → `{"ok":true,...}`.
