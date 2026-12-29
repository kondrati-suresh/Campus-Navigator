(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const icons = {
    map: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17",
    book: "M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
    data: "M21 6a9 3.5 0 1 1-18 0 9 3.5 0 1 1 18 0Zm0 0v12a9 3.5 0 0 1-18 0V6m18 6a9 3.5 0 0 1-18 0",
    chat: "M21 12a9 9 0 0 1-9 9 10 10 0 0 1-5-1.4L2 21l1.5-5A9.5 9.5 0 1 1 21 12Zm-13 0h.2m3.8 0h.2m3.8 0h.2",
    send: "M2 11 22 2 13 22l-2-9-9-2Zm9 2L22 2",
    close: "M6 6l12 12M18 6 6 18",
    seat: "M5 12V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M3 12h18v5H3zM6 17v4m12-4v4",
    quiet: "M2 10v4h4l5 4V6l-5 4H2Zm14-1 6 6m0-6-6 6",
    route: "M2 12 12 2l10 10-10 10L2 12Zm7 3v-4h7m-2-2 2 2-2 2",
    zoom: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6",
    fit: "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6",
    study: "M5 4h14v17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 15a2 2 0 0 1 2-2h14m-10-9h6",
    classroom: "M3 4h18v12H3zM9 16l-3 5m9-5 3 5M8 12l4-4 2 2 2-2",
    service: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9 4v-5h-1m1-3h.1",
    entrance: "M13 3h7v18h-7M3 12h12m-5-5 5 5-5 5",
    lift: "M3 2h18v20H3zM8 16V8L6 10m2-2 2 2m6-2v8l-2-2m2 2 2-2",
    stairs: "M2 20h5v-5h5v-5h5V5h5",
    check: "M4 12l5 5L20 6",
    chevron: "M9 6l6 6-6 6",
    cafe: "M3 4h14v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 6h2a3 3 0 0 1 0 6h-2M2 21h18",
    lab: "M8 3h8M10 3v6L4 19a1.5 1.5 0 0 0 1.5 2h13A1.5 1.5 0 0 0 20 19L14 9V3M8 14h8"
  };
  function icon(key) {
    return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><path d="${icons[key]}"/></svg>`;
  }
  document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));

  const query = byId("query");
  const from = byId("from");
  const plan = byId("plan");
  const container = byId("canvas");
  const details = byId("details");
  const studyTab = byId("study-tab");
  const mapTab = byId("map-tab");
  const phone = window.matchMedia("(max-width: 760px), (max-width: 920px) and (orientation: portrait)");
  const level = floor => floor ? "Floor 1" : "Ground floor";
  const numbered = r => ["classroom", "study", "service"].includes(r.type);
  const caption = r => (numbered(r) ? r.id + " · " : "") + level(r.floor);
  const setPressed = (button, value) => button.setAttribute("aria-pressed", String(value));
  let selected = Campus.get(Campus.current() || "G01");
  let floor = selected.floor;
  let study = false;
  let route = null;
  let pending = false;
  let toastTimer;
  const filters = { quiet: false, available: false };

  function notify(message) {
    clearTimeout(toastTimer);
    byId("notice").textContent = message;
    toastTimer = setTimeout(() => byId("notice").textContent = "", 3500);
  }

  function marker(room) {
    const key = room.name.includes("Café") ? "cafe" : room.name.includes("Lab") ? "lab" : room.type;
    return `<span class="marker ${room.type}">${icon(key)}</span>`;
  }

  function matches() {
    const searching = query.value.trim() !== "";
    return Campus.search(query.value).filter(r => {
      if (!study) return searching || r.floor === floor;
      return r.type === "study" && (!filters.quiet || r.amenities.includes("Quiet")) &&
        (!filters.available || Campus.free(r) > 0);
    });
  }

  function directory() {
    const results = matches();
    const searching = query.value.trim() !== "";
    byId("clear").hidden = !query.value;
    document.body.classList.toggle("searching", searching);
    byId("directory-title").textContent = searching ? "Search results" : study ? "All floors" : level(floor);
    byId("count").textContent = results.length + (results.length === 1 ? " place" : " places");
    byId("results").innerHTML = results.map(r => {
      const seats = r.capacity && Campus.free(r);
      const info = Campus.current() === r.id ? "Checked in" :
        !r.capacity ? "" : seats === 0 ? "Full" : seats === 1 ? "1 seat" : seats + " seats";
      const subtitle = study || searching ? caption(r) : numbered(r) ? r.id : "Access";
      return `<button class="place" data-room="${r.id}" aria-pressed="${r === selected}">
        ${marker(r)}
        <span class="place-label">${r.name}<small>${subtitle}</small></span>
        ${info ? `<span class="seats${seats ? "" : " full"}">${info}</span>` : ""}
        ${icon("chevron")}
      </button>`;
    }).join("") || `<div class="empty">${icon("search")}<h3>No matching places</h3>
      <p>Try another room name or number.</p><button id="reset">Reset search</button></div>`;
  }

  function drawDetails() {
    const r = selected;
    const checked = Campus.current() === r.id;
    const status = checked ? "Checked in" : Campus.free(r) ? `${Campus.free(r)} of ${r.capacity} seats free` : "Full";
    const disabled = pending || (!checked && !Campus.free(r));
    details.innerHTML = `
      <div class="summary">
        ${marker(r)}
        <div><div class="description">${caption(r)}</div><h2>${r.name}</h2></div>
      </div>
      ${r.capacity ? `<div class="availability"><strong class="${checked || Campus.free(r) ? "" : "full"}">${icon(checked ? "check" : "seat")}${status}</strong>
        <span>${r.amenities.join(" · ")}</span></div>` : ""}
      <div class="actions">
        ${r.capacity ? `<button id="check" ${disabled ? "disabled" : ""}>${icon(checked ? "close" : "check")}${checked ? "Check out" : "Check in"}</button>` : ""}
        <button id="go" class="primary">${icon(route ? "close" : "route")}${route ? "End route" : "Directions"}</button>
      </div>`;
  }

  function drawPlan() {
    plan.setAttribute("aria-label", level(floor) + " map");
    plan.innerHTML = FloorPlan(floor, selected.id, route);
    document.querySelectorAll("[data-floor]").forEach(button =>
      setPressed(button, floor === Number(button.dataset.floor)));
  }

  function render() {
    document.body.classList.toggle("study-view", study);
    document.body.classList.toggle("routing", !!route);
    byId("finder").hidden = byId("directory").hidden = !!route;
    byId("directions").hidden = !route;
    byId("filters").hidden = !study;
    setPressed(studyTab, study);
    setPressed(mapTab, !study);
    for (const key of Object.keys(filters)) setPressed(byId(key), filters[key]);
    directory();
    drawPlan();
    drawDetails();
  }

  function zoom(active) {
    const button = byId("zoom");
    setPressed(button, active);
    button.title = active ? "Fit map" : "Zoom in";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = icon(active ? "fit" : "zoom");
    container.classList.toggle("zoomed", active);
    if (active) {
      const x = selected.floor === floor ? selected.x + selected.w / 2 : 450;
      container.scrollLeft = container.scrollWidth * x / 900 - container.clientWidth / 2;
      container.scrollTop = (container.scrollHeight - container.clientHeight) / 2;
    }
  }

  function selectRoom(id) {
    if (!Campus.get(id)) return;
    selected = Campus.get(id);
    floor = selected.floor;
    study = false;
    query.value = "";
    route = null;
    zoom(false);
    render();
    if (phone.matches) window.scrollTo(0, 0);
  }

  function switchView(isStudy) {
    study = isStudy;
    query.value = "";
    route = null;
    floor = selected.floor;
    zoom(false);
    render();
    byId("results").scrollTop = 0;
  }

  function directions() {
    const start = Campus.get(from.value);
    route = Campus.route(start.id, selected.id, byId("step-free").checked);
    floor = start.floor;
    byId("itinerary").innerHTML = `
      <h3>To ${selected.name}</h3>
      <p>${caption(selected)} · About ${route.distance} m</p>
      <ol>${route.steps.map(step => `<li>${step}</li>`).join("")}</ol>
      ${start.floor !== selected.floor ? `<button id="other-floor"></button>` : ""}`;
    render();
    updateFloorLink();
  }

  function updateFloorLink() {
    const other = byId("other-floor");
    if (other) other.textContent = "Show " + level(1 - floor);
  }

  function startRoute() {
    study = false;
    query.value = "";
    from.innerHTML = Campus.rooms.filter(r => r !== selected).map(r =>
      `<option value="${r.id}">${r.name} · ${caption(r)}</option>`).join("");
    if (selected.id !== "entrance") from.value = "entrance";
    zoom(false);
    directions();
    byId("route-title").focus({ preventScroll: true });
  }

  function changeFloor(next) {
    if (floor === next) return;
    floor = next;
    zoom(false);
    if (!route) {
      selected = Campus.rooms.find(r => r.floor === floor);
      query.value = "";
    }
    render();
    updateFloorLink();
  }

  async function toggleCheckIn() {
    if (pending) return;
    const room = selected;
    const out = Campus.current() === room.id;
    pending = true;
    byId("check").disabled = true;
    try {
      const success = out ? await Campus.checkOut() : await Campus.checkIn(room.id);
      if (success !== false) notify((out ? "Checked out of " : "Checked in to ") + room.name);
      else if (!byId("notice").textContent) notify("Could not update check-in. Try again.");
    } catch {
      notify("Could not update check-in. Try again.");
    } finally {
      pending = false;
      refresh();
      if (selected === room) byId("check").focus({ preventScroll: true });
    }
  }

  function refresh() {
    const focus = document.activeElement;
    const id = focus.id;
    const room = focus.dataset.room;
    directory();
    drawDetails();
    if (room && !plan.contains(focus)) {
      byId("results").querySelector(`[data-room="${room}"]`)?.focus({ preventScroll: true });
    } else if (id === "check" || id === "go") byId(id)?.focus({ preventScroll: true });
  }

  mapTab.onclick = () => switchView(false);
  studyTab.onclick = () => switchView(true);
  query.oninput = () => {
    directory();
    byId("results").scrollTop = 0;
  };
  query.onkeydown = e => {
    if (e.key === "Enter" && query.value && matches().length) {
      query.blur();
      selectRoom(matches()[0].id);
    }
  };
  byId("clear").onclick = () => {
    query.value = "";
    directory();
    query.focus();
  };
  for (const key of Object.keys(filters)) {
    byId(key).onclick = () => {
      filters[key] = !filters[key];
      setPressed(byId(key), filters[key]);
      directory();
    };
  }

  byId("levels").onclick = e => {
    const target = e.target.closest("[data-floor]");
    if (target) changeFloor(Number(target.dataset.floor));
  };
  byId("zoom").onclick = () => zoom(!container.classList.contains("zoomed"));
  byId("results").onclick = e => {
    const target = e.target.closest("[data-room]");
    if (target) {
      selectRoom(target.dataset.room);
      byId("go").focus({ preventScroll: true });
    } else if (e.target.id === "reset") {
      filters.available = filters.quiet = false;
      switchView(study);
      query.focus();
    }
  };
  function chooseOnMap(e) {
    const target = e.target.closest("[data-room]");
    if (!target) return;
    const id = target.dataset.room;
    selectRoom(id);
    plan.querySelector(`[data-room="${id}"]`).focus({ preventScroll: true });
  }
  plan.onclick = chooseOnMap;
  plan.onkeydown = e => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      chooseOnMap(e);
    }
  };
  details.onclick = e => {
    const id = e.target.closest("button")?.id;
    if (id === "check") toggleCheckIn();
    if (id === "go") route ? endRoute() : startRoute();
  };
  from.onchange = byId("step-free").onchange = directions;
  byId("itinerary").onclick = e => {
    if (e.target.id === "other-floor") {
      changeFloor(1 - floor);
      if (phone.matches) window.scrollTo(0, 0);
    }
  };

  function endRoute() {
    selectRoom(selected.id);
    byId("go").focus({ preventScroll: true });
  }
  byId("close-route").onclick = endRoute;
  window.campusBack = () => {
    if (byId("ask-dialog").open) byId("ask-dialog").close();
    else if (container.classList.contains("zoomed")) zoom(false);
    else if (route) endRoute();
    else if (query.value) byId("clear").click();
    else if (study) switchView(false);
    else return false;
    return true;
  };
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !byId("ask-dialog").open && window.campusBack()) e.preventDefault();
  });
  window.selectCampusRoom = selectRoom;
  window.refreshCampus = refresh;
  window.notifyCampus = notify;
  render();
})();
