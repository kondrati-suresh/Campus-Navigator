// The browser, Android WebView and optional Node server share the same floor plan.
(function (root) {
  'use strict';

  const rooms = [];
  function room(id, name, floor, type, x, y, w, capacity = 0, occupied = 0, amenities = []) {
    rooms.push({ id, name, floor, type, x, y, w, h: 186, capacity, occupied, amenities });
  }

  // Coordinates are in a 900 x 560 drawing. All doors face one east-west corridor.
  room('G01', 'Library', 0, 'study', 30, 44, 280, 24, 12, ['Quiet', 'Power', 'Wi-Fi']);
  room('G02', 'Reading Room', 0, 'study', 310, 44, 220, 18, 14, ['Quiet', 'Wi-Fi']);
  room('G03', 'Design Lab', 0, 'classroom', 530, 44, 200);
  room('G04', 'Study Café', 0, 'study', 170, 330, 210, 12, 8, ['Group', 'Wi-Fi', 'Coffee']);
  room('entrance', 'Main entrance', 0, 'entrance', 380, 330, 140);
  room('G05', 'Help Desk', 0, 'service', 520, 330, 175);
  room('G06', 'Hall A', 0, 'classroom', 695, 330, 175);
  room('101', 'Quiet Study', 1, 'study', 30, 44, 280, 16, 5, ['Quiet', 'Power', 'Wi-Fi']);
  room('102', 'Media Lab', 1, 'classroom', 310, 44, 220);
  room('103', 'Group Study', 1, 'study', 530, 44, 200, 8, 8, ['Group', 'Whiteboard', 'Power']);
  room('104', 'Faculty Office', 1, 'service', 170, 330, 210);
  room('105', 'Hall B', 1, 'classroom', 380, 330, 250);
  room('106', 'Study Lounge', 1, 'study', 630, 330, 240, 20, 10, ['Group', 'Power', 'Wi-Fi']);
  for (const floor of [0, 1]) {
    const prefix = floor ? '1-' : 'G-';
    room(prefix + 'stairs', 'Stairs', floor, 'stairs', 730, 44, 140);
    room(prefix + 'lift', 'Lift', floor, 'lift', 30, 330, 140);
  }

  const get = id => rooms.find(r => r.id === id);
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function search(query) {
    const terms = normalize(query.trim()).split(/\s+/);
    return rooms.filter(r => {
      const description = normalize([r.id, r.name, r.type, ...r.amenities,
        r.floor ? 'first floor' : 'ground floor', r.type === 'lift' ? 'elevator' : ''].join(' '));
      return terms.every(term => description.includes(term));
    });
  }

  function doorway(r) {
    const y = r.type === 'entrance' ? 470 : r.y < 280 ? 210 : 350;
    return { x: r.x + r.w / 2, y, floor: r.floor };
  }

  // Every cross-floor path must use one of the two vertical connections.
  // Compare their actual horizontal walking distances, excluding stairs on request.
  function route(fromId, toId, stepFree = false) {
    const from = get(fromId);
    const to = get(toId);
    if (!from || !to) throw new RangeError('Unknown location');
    const points = [doorway(from)];
    const steps = [];
    let length = 0;
    function append(point) {
      const last = points[points.length - 1];
      if (last.floor === point.floor) {
        const dx = point.x - last.x;
        const dy = point.y - last.y;
        if (!dx && !dy) return;
        length += Math.abs(dx) + Math.abs(dy);
      }
      points.push(point);
    }
    function walk(a, b) {
      if (a === b) return;
      const start = doorway(a);
      const end = doorway(b);
      append({ ...start, y: 280 });
      if (start.x !== end.x) {
        const direction = start.x < end.x ? 'east (right on the map)' : 'west (left on the map)';
        steps.push('From ' + a.name + ', follow the corridor ' + direction + '.');
        append({ ...end, y: 280 });
      }
      steps.push('Enter ' + b.name + ' on the ' + (end.y < 280 ? 'north' : 'south') + ' side.');
      append(end);
    }
    if (from === to) {
      steps.push('You are already at ' + to.name + '.');
    } else if (from.floor === to.floor) {
      walk(from, to);
    } else {
      const connectors = rooms.filter(r => r.floor === from.floor &&
        (r.type === 'lift' || (!stepFree && r.type === 'stairs')));
      function via(connector) {
        const x = doorway(connector).x;
        return [from, to].reduce((sum, r) => sum +
          (r.type === connector.type ? 0 : Math.abs(doorway(r).x - x) + 70), 0);
      }
      const first = connectors.sort((a, b) => via(a) - via(b))[0];
      const second = rooms.find(r => r.floor === to.floor && r.type === first.type);
      walk(from, first);
      steps.push('Take the ' + first.type + ' to ' + (to.floor ? 'Floor 1.' : 'the ground floor.'));
      append(doorway(second));
      walk(second, to);
    }
    return { points, steps, distance: Math.round(length / 20) };
  }

  const storageKey = 'campus.rowan.checkin.v1';
  let checkedIn = null;
  let persistent = false;
  let shared = null;
  function restoreCheckIn() {
    try {
      const room = get(window.localStorage.getItem(storageKey));
      checkedIn = room?.type === 'study' && room.occupied < room.capacity ? room.id : null;
      persistent = true;
    } catch { persistent = false; }
  }
  if (typeof window !== 'undefined') restoreCheckIn();
  const current = () => shared ? shared.current : checkedIn;
  function free(r) {
    if (r.type !== 'study') return 0;
    const count = shared ? shared.occupied[r.id] : r.occupied + Number(checkedIn === r.id);
    return Math.max(0, r.capacity - count);
  }
  function save(id) {
    if (shared) return false; // A connected check-in must be acknowledged by the server.
    checkedIn = id;
    if (persistent) {
      try {
        if (id) window.localStorage.setItem(storageKey, id);
        else window.localStorage.removeItem(storageKey);
      } catch { persistent = false; }
    }
    return true;
  }
  function checkIn(id) {
    const r = get(id);
    if (r?.type !== 'study' || (!free(r) && checkedIn !== id)) return false;
    return save(id);
  }
  function setStatus(snapshot) {
    if (snapshot !== null && (!snapshot || !snapshot.occupied ||
        (snapshot.current !== null && get(snapshot.current)?.type !== 'study') ||
        rooms.some(r => r.type === 'study' && (!Number.isInteger(snapshot.occupied[r.id]) ||
          snapshot.occupied[r.id] < r.occupied || snapshot.occupied[r.id] > r.capacity)))) {
      throw new Error('Invalid occupancy data');
    }
    shared = snapshot;
  }
  const api = { rooms, get, search, route, current, free, checkIn, checkOut: () => save(null),
    setStatus, restoreCheckIn, get persistent() { return persistent; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Campus = api;
})(globalThis);
