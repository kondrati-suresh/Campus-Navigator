'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createCampusServer } = require('../server');
const { get } = require('../app/src/main/assets/campus.js');

async function start(t, now) {
  const server = createCampusServer(now);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;

  function browser() {
    let cookie = '';
    async function request(path, body, expected = 200) {
      const res = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { cookie, 'Content-Type': 'application/json', Origin: base },
        body: JSON.stringify(body),
      });
      const set = res.headers.get('set-cookie');
      if (set) {
        assert.match(set, /HttpOnly; SameSite=Strict/);
        cookie = set.split(';')[0];
      }
      if (Array.isArray(expected)) assert.ok(expected.includes(res.status));
      else assert.equal(res.status, expected);
      return res.json();
    }
    return {
      read: () => request('/api/status'),
      select: (id, expected) => request('/api/check-in', { id }, expected),
    };
  }
  return { base, browser };
}

test('only the local server opts the app into shared counts', async t => {
  const { base } = await start(t);
  for (const path of ['/', '/index.html']) {
    const res = await fetch(base + path);
    assert.match(await res.text(), /<meta name="campus-shared" content="true">/);
  }
  const page = await (await fetch(base)).text();
  const assets = [...page.matchAll(/(?:src|href)="([^"]+\.(css|js))"/g)];
  assert.ok(assets.length);
  for (const [, file, extension] of assets) {
    const response = await fetch(base + '/' + file);
    assert.equal(response.status, 200, file);
    assert.match(response.headers.get('content-type'), extension === 'css' ? /css/ : /javascript/);
  }
  assert.equal((await fetch(base + '/server/index.js')).status, 404);
  assert.equal((await fetch(base + '/.env')).status, 404);
});

test('counts are shared, a browser holds one seat, and failed moves keep it', async t => {
  const { browser } = await start(t);
  const a = browser();
  const b = browser();
  const initial = await a.read();
  const checked = await a.select('G01');
  assert.equal(checked.occupied.G01, get('G01').occupied + 1);
  assert.deepEqual(await a.select('G01'), checked);
  assert.deepEqual(await b.read(), { ...checked, current: null });
  assert.deepEqual(await a.select('103', 409), checked);
  await a.select('G03', 400);
  assert.deepEqual(await a.read(), checked);
  const moved = await a.select('101');
  assert.equal(moved.current, '101');
  assert.equal(moved.occupied.G01, initial.occupied.G01);
  assert.equal(moved.occupied['101'], initial.occupied['101'] + 1);
  assert.deepEqual(await a.select(null), initial);
  assert.deepEqual(await b.read(), initial);
});

test('only one browser can take the last seat', async t => {
  const { browser } = await start(t);
  const room = get('G02');
  for (let i = room.occupied; i < room.capacity - 1; i++) await browser().select(room.id);
  const a = browser();
  const b = browser();
  // Neither browser depends on a particular request order.
  const attempts = await Promise.all([a, b].map(client => client.select(room.id, [200, 409])));
  assert.equal(attempts.filter(result => result.current === room.id).length, 1);
  const snapshots = await Promise.all([a.read(), b.read()]);
  assert.equal(snapshots.filter(s => s.current === room.id).length, 1);
  assert.ok(snapshots.every(s => s.occupied[room.id] === room.capacity));
});

test('polling keeps a check-in alive and idle sessions expire', async t => {
  let time = 0;
  const { browser } = await start(t, () => time);
  const a = browser();
  const initial = await a.read();
  const held = await a.select('101');
  time += 25 * 60_000;
  assert.deepEqual(await a.read(), held);
  time += 10 * 60_000;
  assert.deepEqual(await browser().read(), { ...held, current: null });
  time += 21 * 60_000;
  assert.deepEqual(await browser().read(), initial);
  assert.deepEqual(await a.read(), initial);
});

test('rejects malformed and cross-origin writes', async t => {
  const { base, browser } = await start(t);
  const initial = await browser().read();
  const post = (body, type = 'application/json', origin = base) => fetch(base + '/api/check-in', {
    method: 'POST', headers: { 'Content-Type': type, Origin: origin }, body,
  });
  assert.equal((await post('{"id":"G01"}', 'application/json', 'https://example.org')).status, 403);
  assert.equal((await post('{"id":"G01"}', 'text/plain')).status, 415);
  for (const value of ['{', '{}', 'null', '{"id":101}', '{"id":"missing"}']) {
    assert.equal((await post(value)).status, 400);
  }
  assert.equal((await post('x'.repeat(1025))).status, 413);
  assert.deepEqual(await browser().read(), initial);
});
