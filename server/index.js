'use strict';

const { randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { rooms } = require('../app/src/main/assets/campus.js');

const assets = join(__dirname, '../app/src/main/assets');
const files = new Map([
  ['/index.html', 'text/html'],
  ['/styles.css', 'text/css'],
  ['/companion.css', 'text/css'],
  ['/campus.js', 'text/javascript'],
  ['/directory.js', 'text/javascript'],
  ['/floor-plan.js', 'text/javascript'],
  ['/app.js', 'text/javascript'],
  ['/companion.js', 'text/javascript'],
]);
const studies = rooms.filter(room => room.type === 'study');
const idleLimit = 30 * 60 * 1000;

function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function createCampusServer(now = Date.now) {
  // Only checked-in sessions need to be stored. Recompute totals from the
  // sample counts on every read, so expiry and room changes release seats.
  const sessions = new Map();

  function update(req, res, target) {
    const time = now();
    const token = req.headers.cookie?.match(/(?:^|;\s*)rowan=([^;]+)/)?.[1];
    const occupied = Object.fromEntries(studies.map(r => [r.id, r.occupied]));
    for (const [key, seat] of sessions) {
      if (time - seat.lastSeen >= idleLimit) sessions.delete(key);
      else occupied[seat.room]++;
    }
    const session = sessions.get(token);
    if (session) session.lastSeen = time;
    const current = session?.room ?? null;
    if (target === undefined || target === current) {
      return json(res, 200, { occupied, current });
    }

    // Validate before releasing the old seat. No awaits between testing the
    // last free seat and taking it, even if two requests arrive together.
    if (target !== null) {
      const room = studies.find(r => r.id === target);
      if (!room) return json(res, 400, { error: 'Choose a study room.' });
      if (occupied[target] >= room.capacity) return json(res, 409, { occupied, current });
      const key = session ? token : randomUUID();
      sessions.set(key, { room: target, lastSeen: time });
      res.setHeader('Set-Cookie', 'rowan=' + key + '; Path=/api/; HttpOnly; SameSite=Strict');
      occupied[target]++;
    } else {
      sessions.delete(token);
      res.setHeader('Set-Cookie', 'rowan=; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=0');
    }
    if (current) occupied[current]--;
    json(res, 200, { occupied, current: target });
  }

  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    const host = req.headers.host;
    const port = req.socket.localPort;
    if ((host !== '127.0.0.1:' + port && host !== 'localhost:' + port) ||
        (req.headers.origin && req.headers.origin !== 'http://' + host)) {
      return json(res, 403, { error: 'Local requests only.' });
    }
    const path = req.url.split('?')[0];
    const file = path === '/' ? '/index.html' : path;
    if (req.method === 'GET' && files.has(file)) {
      try {
        let body = await readFile(join(assets, file.slice(1)), 'utf8');
        if (file === '/index.html') {
          // Keep static copies and the Android app offline by default.
          body = body.replace('<head>', '<head><meta name="campus-shared" content="true">');
        }
        res.writeHead(200, { 'Content-Type': files.get(file) + '; charset=utf-8' });
        return res.end(body);
      } catch {
        return json(res, 404, { error: 'Missing app asset.' });
      }
    }
    if (path === '/api/status' && req.method === 'GET') return update(req, res);
    if (path !== '/api/check-in' || req.method !== 'POST') {
      return json(res, 404, { error: 'Unknown request.' });
    }
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return json(res, 415, { error: 'Expected JSON.' });
    }
    let body = '';
    try {
      for await (const chunk of req.setEncoding('utf8')) {
        body += chunk;
        if (body.length > 1024) return json(res, 413, { error: 'Request too large.' });
      }
      const { id } = JSON.parse(body);
      if (id === null || typeof id === 'string') return update(req, res, id);
    } catch {
      // Invalid JSON and incomplete bodies are both bad requests.
    }
    json(res, 400, { error: 'Send a room id or null.' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  createCampusServer().listen(port, '127.0.0.1', function () {
    console.log('Campus Navigator running at http://127.0.0.1:' + this.address().port);
  });
}

module.exports = { createCampusServer };
