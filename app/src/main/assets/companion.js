// Directory questions and QR deep links work without a network connection.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('ask-dialog');
  const question = byId('question');
  const matches = byId('matches');
  byId('ask-mode').textContent = 'Search the room directory and current seat counts.';
  byId('ask-button').onclick = () => dialog.showModal();
  byId('ask-close').onclick = () => dialog.close();
  function ask(text) {
    if (!text.trim()) return question.focus();
    question.value = text;
    const { answer, ids } = Campus.ask(text);
    byId('answer').textContent = answer;
    matches.replaceChildren();
    for (const id of ids) {
      const room = Campus.get(id);
      const button = document.createElement('button');
      const label = ['stairs', 'lift', 'entrance'].includes(room.type)
        ? (room.floor ? 'Floor 1' : 'Ground') : room.id;
      button.textContent = label + ' · ' + room.name;
      button.onclick = () => {
        dialog.close();
        window.selectCampusRoom(room.id);
      };
      matches.append(button);
    }
  }
  byId('ask-form').onsubmit = event => {
    event.preventDefault();
    ask(question.value);
  };
  for (const sample of dialog.querySelectorAll('[data-question]')) {
    sample.onclick = () => ask(sample.dataset.question);
  }

  function openFromLink() {
    const room = Campus.get(new URLSearchParams(location.hash.slice(1)).get('room'));
    // A scan only opens the room. Check-in always requires a separate tap.
    if (room) window.selectCampusRoom(room.id);
  }
  window.addEventListener('hashchange', openFromLink);
  openFromLink();

  // The local companion server inserts this marker. Static builds never poll.
  if (!document.querySelector('meta[name="campus-shared"]')) {
    window.addEventListener('storage', () => {
      Campus.restoreCheckIn();
      window.refreshCampus();
    });
    return;
  }
  const status = byId('sync-status');
  let lastState = '';
  let writing = false;
  let version = 0;
  async function sync(target) {
    if (writing) return false;
    const write = target !== undefined;
    writing = write;
    const request = ++version;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(write ? '/api/check-in' : '/api/status', {
        method: write ? 'POST' : 'GET',
        headers: write ? { 'Content-Type': 'application/json' } : {},
        body: write ? JSON.stringify({ id: target }) : undefined,
        signal: controller.signal,
      });
      if (!response.ok && response.status !== 409) throw new Error('Server unavailable');
      const data = await response.json();
      if (request !== version) return false;
      Campus.setStatus(data);
      status.textContent = 'Shared demo';
      const state = JSON.stringify(data);
      if (lastState !== state) {
        lastState = state;
        window.refreshCampus();
      }
      return response.ok;
    } catch {
      if (request === version) {
        status.textContent = 'Disconnected';
        if (write) window.notifyCampus('Could not confirm your check-in. Check the local server.');
      }
      return false;
    } finally {
      clearTimeout(timer);
      if (write) writing = false;
    }
  }
  Campus.checkIn = id => sync(id);
  Campus.checkOut = () => sync(null);
  status.textContent = 'Connecting…';
  sync();
  const refresh = () => { if (!document.hidden) sync(); };
  setInterval(refresh, 6000);
  document.addEventListener('visibilitychange', refresh);
})();
