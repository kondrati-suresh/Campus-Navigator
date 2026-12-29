'use strict';

const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const campus = require('../app/src/main/assets/campus.js');
const { rooms, get, route, free, checkIn, checkOut, current } = campus;

afterEach(() => {
  campus.setStatus(null);
  checkOut();
});

test('the directory has unique ids, valid geometry and valid sample totals', () => {
  assert.equal(new Set(rooms.map(r => r.id)).size, rooms.length);
  for (const r of rooms) {
    assert.ok(r.capacity >= r.occupied && r.occupied >= 0);
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 900 && r.y + r.h <= 560);
    assert.equal(r.type === 'study', r.capacity > 0);
    for (const s of rooms.filter(s => s !== r && s.floor === r.floor)) {
      assert.ok(r.x + r.w <= s.x || s.x + s.w <= r.x ||
        r.y + r.h <= s.y || s.y + s.h <= r.y, r.id + ' overlaps ' + s.id);
    }
  }
});

test('search works across floors with numbers, accents, amenities and aliases', () => {
  const ids = q => campus.search(q).map(r => r.id);
  assert.deepEqual(ids('  g01 '), ['G01']);
  assert.deepEqual(ids('CAFE'), ['G04']);
  assert.deepEqual(ids('106'), ['106']);
  assert.deepEqual(ids('elevator'), ['G-lift', '1-lift']);
  assert.deepEqual(ids('quiet power'), ['G01', '101']);
  assert.deepEqual(ids('unknown place'), []);
});

test('all routes follow the corridor, change floors only at connectors and end inside rooms', () => {
  function inside(p, r) {
    return p.floor === r.floor && p.x >= r.x && p.x <= r.x + r.w &&
      p.y >= r.y && p.y <= r.y + r.h;
  }
  for (const from of rooms) for (const to of rooms) for (const stepFree of [true, false]) {
    const { steps, points, distance } = route(from.id, to.id, stepFree);
    assert.ok(steps.length);
    assert.ok(inside(points[0], from));
    assert.ok(inside(points.at(-1), to));
    let changes = 0;
    let pixels = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.floor !== b.floor) {
        changes++;
        const kind = rooms.find(r => inside(a, r)).type;
        assert.ok(kind === 'lift' || (!stepFree && kind === 'stairs'));
        assert.equal(rooms.find(r => inside(b, r)).type, kind);
        assert.equal(a.x, b.x);
      } else {
        assert.ok(a.x === b.x || (a.y === 280 && b.y === 280));
        pixels += Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      }
    }
    assert.equal(distance, Math.round(pixels / 20));
    assert.equal(changes, Number(from.floor !== to.floor));
    if (from === to) assert.equal(distance, 0);
  }
});

test('routes use the shorter connection and respect lift preference', () => {
  assert.match(route('entrance', '106').steps.join(' '), /stairs/);
  assert.match(route('entrance', '106', true).steps.join(' '), /lift/);
  assert.match(route('entrance', '101').steps.join(' '), /lift/);
  assert.throws(() => route('bad', '101'), RangeError);
});

test('moving a check-in is atomic and never duplicates or overfills a seat', () => {
  const library = get('G01'), quiet = get('101');
  assert.equal(checkIn('G01'), true);
  assert.equal(checkIn('G01'), true);
  assert.equal(free(library), 11);
  for (const id of ['missing', 'G03', '103']) assert.equal(checkIn(id), false);
  assert.equal(current(), 'G01');
  assert.equal(checkIn('101'), true);
  assert.equal(free(quiet), 10);
  assert.equal(free(library), 12);
  checkOut();
  assert.equal(current(), null);
  assert.equal(free(quiet), 11);
});

test('shared occupancy replaces local counts without adding another check-in', () => {
  const occupied = Object.fromEntries(rooms.filter(r => r.type === 'study')
    .map(r => [r.id, r.occupied]));
  occupied.G01 += 3;
  campus.setStatus({ occupied, current: 'G01' });
  assert.equal(free(get('G01')), 9);
  assert.equal(current(), 'G01');
  assert.throws(() => campus.setStatus({ occupied: { ...occupied, G01: 50 }, current: null }));
  assert.equal(free(get('G01')), 9);
});
