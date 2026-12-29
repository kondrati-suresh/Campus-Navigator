// A small, local directory lookup. Answers depend on the same seat counts as the map.
(function (campus) {
  'use strict';

  const normalize = value => value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bwi[ -]?fi\b/g, 'wifi')
    .replace(/\b(?:first floor|floor 1|upstairs)\b/g, 'first')
    .replace(/\b(?:floor 0|downstairs)\b/g, 'ground')
    .replace(/[^a-z0-9]+/g, ' ').trim();

  const aliases = new Map([
    ['elevator', 'lift'], ['elevators', 'lift'], ['staircase', 'stairs'],
    ['silent', 'quiet'], ['quietest', 'quiet'],
    ['charging', 'power'], ['charge', 'power'], ['outlets', 'power'],
    ['outlet', 'power'], ['plugs', 'power'], ['sockets', 'power'],
    ['labs', 'lab'], ['classrooms', 'classroom'], ['halls', 'hall'],
    ['services', 'service'], ['collaborative', 'group'], ['studying', 'study'],
  ]);
  const entries = campus.rooms.map(room => ({
    room, name: normalize(room.name),
    words: new Set(normalize([room.id, room.name, room.type,
      room.floor ? 'first' : 'ground', ...room.amenities].join(' ')).split(' ')),
  }));
  const vocabulary = new Set(entries.flatMap(entry => [...entry.words]));
  for (const filler of ['room', 'g', '1']) vocabulary.delete(filler);
  const help = 'Try a room name or number, a floor, or a study amenity such as quiet seating or power.';

  function ask(question) {
    const query = normalize(question);
    const size = query.match(/\b(\d{1,2}) (?:quiet |free |available )?(?:seats?|people|places?|students?)\b|\bfor (\d{1,2})\b/);
    const minimum = size ? Number(size[1] || size[2]) : 1;
    const available = size || /\b(?:available|free|vacant|sit|spots?|seats?|seating|space|spaces)\b/.test(query);
    const full = /\bfull\b/.test(query);
    const words = query.split(' ').map(word => aliases.get(word) || word)
      .filter(word => vocabulary.has(word) && (word !== 'a' || /\bhall a\b/.test(query)));
    if (!words.length && !available && !full) return { answer: help, ids: [] };

    const candidates = entries.filter(entry => words.every(word => entry.words.has(word)));
    // A request about a specific room should still show it when no seats are left.
    const named = candidates.filter(entry => query.split(' ').includes(entry.room.id.toLowerCase()) ||
      ((' ' + query + ' ').includes(' ' + entry.name + ' ') && !/\b(?:spaces|rooms|spots)\b/.test(query)));
    const matches = (named.length ? named : candidates.filter(({ room }) => {
      if (!available && !full) return true;
      if (room.type !== 'study') return false;
      return full ? !campus.free(room) : campus.free(room) >= minimum;
    })).map(entry => entry.room);
    matches.sort((a, b) => campus.free(b) - campus.free(a));
    const ids = matches.map(room => room.id);
    if (!ids.length) return { answer: 'No places match that search. ' + help, ids };

    const first = matches[0];
    const floor = first.floor ? 'Floor 1' : 'the ground floor';
    const code = /^\w?\d{2,3}$/.test(first.id) ? ' (' + first.id + ')' : '';
    let answer = first.name + code + ' is on ' + floor + '.';
    if (first.type === 'study') {
      const count = campus.free(first);
      answer += ' ' + count + ' of ' + first.capacity + ' seats free.';
    }
    if (ids.length > 1) answer = ids.length + ' places match. ' + answer;
    return { answer, ids };
  }

  campus.ask = ask;
  if (typeof module !== 'undefined' && module.exports) module.exports = campus;
})(typeof module !== 'undefined' && module.exports ? require('./campus.js') : globalThis.Campus);
