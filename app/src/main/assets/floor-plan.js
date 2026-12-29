// The map, hit targets and route share the model's 900 × 560 coordinate system.
window.FloorPlan = (() => {
  function rect(x, y, width, height, radius = 0) {
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/>`;
  }

  function repeat(count, item) {
    return Array.from({ length: count }, (_, i) => item(i)).join("");
  }

  const fixtures = `
    <defs>
      <pattern id="tiles" width="25" height="25" patternUnits="userSpaceOnUse">
        <path d="M0 25V0H25" fill="none" stroke="#d6dcd7" stroke-width="1"/>
      </pattern>
      <g id="plant">
        <circle r="13" fill="#b1c7a5" stroke="white" stroke-width="3"/>
        ${repeat(6, i => `<ellipse cy="-6" rx="3.5" ry="7" transform="rotate(${i * 60})" fill="${i % 2 ? "#679983" : "#7bae8c"}"/>`)}
        <circle r="4" fill="#487865"/>
      </g>
      <g id="desk">
        ${rect(2, 8, 36, 17, 3)}
        ${rect(12, 0, 16, 8, 3)}
      </g>
      <g id="cafe-table">
        <circle r="12"/>
        ${repeat(4, i => `<rect x="-6" y="-20" width="12" height="6" rx="2" transform="rotate(${i * 90})"/>`)}
      </g>
      <g id="shelf">
        ${rect(0, 0, 17, 111, 1)}
        ${repeat(14, i => `<path d="M2 ${i * 7.5 + 7}h13"/>`)}
      </g>
      <g id="pin">
        <path d="M0 0C-5-7-17-16-17-27a17 17 0 1 1 34 0C17-16 5-7 0 0Z" fill="#066656" stroke="white" stroke-width="2.5"/>
        <circle cy="-27" r="6.5" fill="white"/>
      </g>
    </defs>`;

  // Fixtures live in room-local coordinates, with the outside wall at the top.
  function furniture(room) {
    const { w, h, type, name } = room;
    if (name === "Library") {
      return [17, 43, w - 60, w - 34].map(x => `<use href="#shelf" x="${x}" y="22"/>`).join("") +
        `<use href="#desk" x="75" y="22"/><use href="#desk" x="165" y="22"/>`;
    }
    if (type === "stairs") {
      return `<g transform="translate(${w / 2 - 45} 19)">
        ${rect(0, 0, 90, 47)}
        ${repeat(9, i => `<path d="M${i * 9 + 9} 0v47"/>`)}
        <path d="M14 23h62l-9-9m9 9-9 9" stroke="currentColor" stroke-width="2.5" fill="none"/>
      </g>`;
    }
    if (type === "lift") {
      return `<g transform="translate(${w / 2 - 34} 19)">
        ${rect(0, 0, 68, 46, 2)}
        <path d="M34 0v46M18 34V11l-8 8m8-8 8 8m24-8v23l-8-8m8 8 8-8" stroke="currentColor" stroke-width="2.5" fill="none"/>
      </g>`;
    }
    if (type === "service") {
      return `<path d="M21 52V15h${w - 42}v17H42v20Z"/>${rect(w / 2 - 11, 34, 22, 11, 5)}`;
    }
    if (name === "Study Café" || name === "Study Lounge") {
      return `<use href="#cafe-table" x="40" y="40"/><use href="#cafe-table" x="${w - 40}" y="40"/>`;
    }
    const count = Math.floor((w - 28) / 48);
    const desks = repeat(count, i => `<use href="#desk" x="${w / 2 - count * 24 + i * 48 + 4}" y="19"/>`);
    return desks + (type === "classroom"
      ? `<path d="M16 ${h - 16}v-6h42v6ZM${w - 58} ${h - 16}v-6h42v6Z"/>`
      : "");
  }

  function door(w, h, top) {
    // Doors swing inward, away from the corridor.
    return `<g transform="translate(${w / 2} ${top ? h : 0}) scale(1 ${top ? 1 : -1})">
      <path d="M-18 0h36" stroke="#fffefa" stroke-width="6"/>
      <path d="M-18 0v-36A36 36 0 0 1 18 0" fill="none" stroke="#79938d" stroke-width="1.5"/>
      <path d="M-18 0v-36" stroke="#526967" stroke-width="3"/>
    </g>`;
  }

  function label(room) {
    const { name, w, id, type } = room;
    const label = ["stairs", "lift", "entrance"].includes(type) ? "" : id;
    const parts = name.split(" ");
    const wrap = parts.length === 2 && w < name.length * 17 + 12;
    const y = !label ? 100 : room.y < 230 ? 89 : 96;
    const lines = wrap
      ? `<text class="compact-name" y="${y - 9}">${parts[0]}</text><text class="compact-name" y="${y + 19}">${parts[1]}</text>`
      : "";
    return `<g transform="translate(${w / 2} 0)" text-anchor="middle">
      <text class="${wrap ? "wide-name" : ""}" y="${y + 3}">${name}</text>${lines}
      ${label ? `<text class="number ${wrap ? "wrapped" : ""}" y="${y + 28}">${label}</text>` : ""}
    </g>`;
  }

  function entrance(active) {
    return `<rect class="entry" width="140" height="186"/>
      <path d="M0 0v186h31m78 0h31V0" fill="none" class="wall"/>
      <path d="M31 186v-39a39 39 0 0 1 39 39 39 39 0 0 1 39-39v39" fill="none" stroke="#839994" stroke-width="2"/>
      <use href="#plant" x="19" y="143"/><use href="#plant" x="121" y="143"/>
      <text x="70" y="84" text-anchor="middle">Main</text>
      <text x="70" y="111" text-anchor="middle">entrance</text>
      ${active ? '<use href="#pin" x="70" y="54"/>' : ""}
      <path d="M70 220v-25m-10 10 10-10 10 10" stroke="#087766" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function drawRoom(room, selected, route) {
    const { x, y, w, h, id, type, name } = room;
    const top = y < 230;
    const active = selected === id;
    const flip = top ? "" : `translate(0 ${h}) scale(1 -1)`;
    const marker = active && !route ? `<use href="#pin" x="${w / 2}" y="${top ? 58 : 60}"/>` : "";
    const content = type === "entrance" ? entrance(active && !route) : `
      <rect class="wall" width="${w}" height="${h}"/>
      <g transform="${flip}">
        <g class="furniture">${furniture(room)}</g>
        <path d="M${w * .21} 0h${w * .58}" stroke="#fffefa" stroke-width="4"/>
        <path d="M${w * .21} 0h${w * .58}" stroke="#739b9d" stroke-width="1.3"/>
      </g>
      ${door(w, h, top)}
      ${label(room)}
      ${marker}`;
    return `<g class="room ${type}" transform="translate(${x} ${y})" data-room="${id}" role="button"
        aria-label="${name}${room.capacity || /^\w*\d$/.test(id) ? ", " + id : ""}" aria-pressed="${active}" tabindex="0">
      ${content}
      <rect class="outline" x="3" y="3" width="${w - 6}" height="${h - 6}" rx="2"/>
    </g>`;
  }

  function drawRoute(route, floor) {
    const points = route.points.filter(p => p.floor === floor);
    if (!points.length) return "";
    // Stop the drawn line at the lobby's corridor edge to keep its label readable.
    // The model still measures the entire walk from the outside doors.
    const destination = points[points.length - 1] === route.points[route.points.length - 1];
    const visible = points.map(p => ({ x: p.x, y: Math.min(p.y, 350) }));
    const start = visible[0];
    const end = visible[visible.length - 1];
    const coords = visible.map(p => `${p.x},${p.y}`).join(" ");
    return `<g pointer-events="none" fill="none" stroke="#046f5e" stroke-linejoin="round" stroke-linecap="round">
      <polyline points="${coords}" stroke="white" stroke-width="12"/>
      <polyline points="${coords}" stroke-width="7" stroke-dasharray="10 11"/>
      <circle cx="${start.x}" cy="${start.y}" r="9" stroke-width="5" fill="white"/>
      <circle cx="${end.x}" cy="${end.y}" r="10" stroke="white" stroke-width="3" fill="#046f5e"/>
      ${destination ? `<use href="#pin" transform="translate(${end.x} ${end.y - 2}) scale(.82)" stroke="none"/>` : ""}
    </g>`;
  }

  return function draw(floor, selection, route) {
    return fixtures + `
      <rect x="30" y="51" width="840" height="475" fill="#b5c2ba" rx="3"/>
      <rect x="30" y="230" width="840" height="100" fill="#fffefa" stroke="#647878" stroke-width="5"/>
      <rect x="32" y="230" width="836" height="100" fill="url(#tiles)"/>
      <path d="M71 280H829" fill="none" stroke="#c3ccc7" stroke-dasharray="5 9" stroke-width="2"/>
      <use href="#plant" x="56" y="255"/><use href="#plant" x="844" y="305"/>
      ${Campus.rooms.filter(r => r.floor === floor).map(r => drawRoom(r, selection, route)).join("")}
      ${route ? drawRoute(route, floor) : ""}`;
  };
})();
