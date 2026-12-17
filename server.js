const http = require('http');
const { WebSocketServer } = require('ws');

const port = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('ChessMaster WS relay is running');
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

wss.on('connection', (ws) => {
  ws.roomId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_) {
      return;
    }

    if (msg.type === 'join_room' && msg.room) {
      if (ws.roomId && rooms.has(ws.roomId)) {
        rooms.get(ws.roomId).delete(ws);
      }
      ws.roomId = String(msg.room).trim();
      if (!rooms.has(ws.roomId)) {
        rooms.set(ws.roomId, new Set());
      }
      rooms.get(ws.roomId).add(ws);
      return;
    }

    if (msg.type === 'chess_move' && msg.room) {
      const roomName = String(msg.room).trim();
      const peers = rooms.get(roomName);
      if (!peers) return;
      for (const client of peers) {
        if (client !== ws && client.readyState === 1) {
          client.send(JSON.stringify(msg));
        }
      }
    }
  });

  ws.on('close', () => {
    if (ws.roomId && rooms.has(ws.roomId)) {
      rooms.get(ws.roomId).delete(ws);
      if (rooms.get(ws.roomId).size === 0) {
        rooms.delete(ws.roomId);
      }
    }
  });
});

server.listen(port, () => {
  console.log('WS server listening on port', port);
});
