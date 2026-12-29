'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const campus = require('../app/src/main/assets/directory.js');

test('suggested questions return locations and order quiet rooms by free seats', () => {
  const design = campus.ask('Where is the design lab?');
  assert.deepEqual(design.ids, ['G03']);
  assert.match(design.answer, /ground floor/);
  assert.deepEqual(campus.ask('Which quiet rooms have seats?').ids, ['G01', '101', 'G02']);
});

test('room codes, accents, floor names, aliases and seat minimums work together', () => {
  assert.deepEqual(campus.ask('Where is room 105?').ids, ['105']);
  assert.deepEqual(campus.ask('Where is g04?').ids, ['G04']);
  assert.deepEqual(campus.ask('Cafe with wifi').ids, ['G04']);
  assert.deepEqual(campus.ask('Find a quiet space with power on Floor 1').ids, ['101']);
  assert.deepEqual(campus.ask('Where is the downstairs elevator?').ids, ['G-lift']);
  assert.deepEqual(campus.ask('Study spaces with 5 seats for a group').ids, ['106']);
  assert.deepEqual(campus.ask('Where is Hall A?').ids, ['G06']);
  assert.deepEqual(campus.ask('Where is Group Study?').ids, ['103']);
  assert.match(campus.ask('How many seats are free in 103?').answer, /0 of 8/);
});

test('local and shared check-ins update the same directory answers', t => {
  t.after(() => {
    campus.setStatus(null);
    campus.checkOut();
  });
  const question = 'Where can I find 12 quiet seats?';
  assert.deepEqual(campus.ask(question).ids, ['G01']);
  campus.checkIn('G01');
  assert.deepEqual(campus.ask(question).ids, []);
  const occupied = Object.fromEntries(campus.rooms.filter(r => r.type === 'study').map(r => [r.id, r.occupied]));
  occupied.G01 = campus.get('G01').capacity;
  campus.setStatus({ occupied, current: null });
  assert.deepEqual(campus.ask('Which quiet rooms have seats?').ids, ['101', 'G02']);
});

test('unknown and empty queries provide help', () => {
  for (const q of ['', 'Where is the gym?', 'Give me a weather forecast']) {
    assert.deepEqual(campus.ask(q).ids, []);
    assert.match(campus.ask(q).answer, /Try a room/);
  }
});
