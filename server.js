'use strict';
// Minimal server for Slingshot Siege — serves the single-file game.
// Railway injects PORT; fall back to 8080 for local runs.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const GAME = fs.readFileSync(path.join(__dirname, 'angry-birds.html'));

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  res.end(GAME);
});

server.listen(PORT, () => console.log('slingshot-siege listening on port ' + PORT));
