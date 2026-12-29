const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const shortDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const baseWeeks = 8;
const spareWeeks = 3;
const datePicker = document.querySelector('#datePicker');
const today = new Date();
let selectedDate = dateToISO(today);
let weekCount = Number(localStorage.getItem('daily-log-week-count')) || baseWeeks;
let selectedWeek = 1;
let selectedDay = mondayIndex(today);
let feedFormOverride = null;
function defaultFeedForm(day) { return day === 1 || day === 3; }
function refreshFeedForm() {
  const expanded = feedFormOverride ?? defaultFeedForm(selectedDay);
  document.querySelector('#dailyView').classList.toggle('feed-form', expanded);
  document.querySelector('#switchForm').setAttribute('aria-pressed', String(expanded));
  document.querySelectorAll('.daily-feed-fields').forEach((fields) => { fields.hidden = !expanded; });
}

function dateToISO(date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}
function mondayIndex(date) { return (date.getDay() + 6) % 7; }
function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - mondayIndex(d));
  d.setHours(0, 0, 0, 0);
  return d;
}
function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}
function weekNumber(date) {
  // Week 1 is the week containing today. The tabs track this flock cycle,
  // rather than the calendar year's week number.
  const start = startOfWeek(date);
  const currentStart = startOfWeek(today);
  return Math.max(1, Math.floor((start - currentStart) / 604800000) + 1);
}
function dataKey(date, key) { return `daily-log:${date}:${key}`; }
function readData(key, fallback = '') { return localStorage.getItem(dataKey(selectedDate, key)) ?? fallback; }
function renderWeekTabs() {
  const weeks = document.querySelector('#weekTabs');
  weeks.innerHTML = '';
  for (let i = 1; i <= weekCount; i++) {
    const button = document.createElement('button');
    button.className = `week-tab${i === selectedWeek ? ' active' : ''}`;
    button.textContent = `Week ${i}`;
    button.addEventListener('click', () => {
      selectedWeek = i;
      const base = startOfWeek(today);
      base.setDate(base.getDate() + (i - 1) * 7 + selectedDay);
      setSelectedDate(base);
    });
    weeks.append(button);
  }
  const spare = document.querySelector('#spareWeekTabs');
  spare.innerHTML = '';
  for (let i = 1; i <= spareWeeks; i++) {
    const button = document.createElement('button');
    const week = weekCount + i;
    button.className = `week-tab${week === selectedWeek ? ' active' : ''}`;
    button.textContent = `Week ${week}`;
    button.addEventListener('click', () => {
      weekCount = week;
      localStorage.setItem('daily-log-week-count', weekCount);
      selectedWeek = week;
      const base = startOfWeek(today);
      base.setDate(base.getDate() + (week - 1) * 7 + selectedDay);
      setSelectedDate(base);
      renderWeekTabs();
    });
    spare.append(button);
  }
}
function renderDays() {
  const nav = document.querySelector('#dayTabs');
  nav.innerHTML = '';
  dayNames.forEach((day, index) => {
    const button = document.createElement('button');
    button.className = `day-tab${index === selectedDay ? ' active' : ''}`;
    const date = startOfWeek(new Date(selectedDate + 'T12:00:00'));
    date.setDate(date.getDate() + index);
    button.innerHTML = `<strong>${day}</strong><span class="day-short">${date.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}</span>`;
    button.addEventListener('click', () => {
      const date = startOfWeek(new Date(selectedDate + 'T12:00:00'));
      date.setDate(date.getDate() + index);
      setSelectedDate(date);
    });
    nav.append(button);
  });
}
function renderRows() {
  const addRows = (host, houses, prefix = '') => {
    host.innerHTML = '';
    houses.forEach((house) => {
      const row = document.createElement('div');
      row.className = 'house-row';
      const key = prefix ? `${prefix}-${house}` : house;
      row.innerHTML = `<span class="house-name">${house}</span>
        <input class="number-input" type="number" min="0" inputmode="numeric" aria-label="${key} first count" data-key="${key}-mortality">
        <input class="number-input" type="number" min="0" inputmode="numeric" aria-label="${key} second count" data-key="${key}-water">
        <span class="cull-label">Cull</span>
        <input class="number-input" type="number" min="0" inputmode="numeric" aria-label="${key} cull count" data-key="${key}-cull">
        <div class="daily-feed-fields" hidden>${['a', 'b'].map((line) => `<label class="daily-feed-box"><span>${line.toUpperCase()} lb</span><input class="number-input" type="number" min="0" max="35000" step="1" inputmode="numeric" aria-label="${prefix ? 'Rebel Creek' : 'The 4-Barn'} ${house} Silo ${line.toUpperCase()} pounds" data-key="${key}-silo-${line}"></label>`).join('')}</div>`;
      host.append(row);
    });
  };
  addRows(document.querySelector('#fourBarnRows'), ['H1', 'H2', 'H3', 'H4']);
  addRows(document.querySelector('#rebelRows'), ['H1', 'H2'], 'rebel');
}
function loadFields() {
  document.querySelectorAll('[data-key]').forEach((field) => {
    field.value = readData(field.dataset.key);
  });
  document.querySelector('#sheetDate').value = new Intl.DateTimeFormat(undefined, { month: '2-digit', day: '2-digit' }).format(new Date(selectedDate + 'T12:00:00'));
}
function refreshDateUI() {
  const date = new Date(selectedDate + 'T12:00:00');
  datePicker.value = selectedDate;
  selectedDay = mondayIndex(date);
  selectedWeek = weekNumber(date);
  weekCount = Math.max(weekCount, Math.min(selectedWeek, 60));
  document.querySelector('#dayName').textContent = dayNames[selectedDay];
  document.querySelector('#formattedDate').textContent = formatDate(date);
  document.querySelector('#weekLabel').textContent = `Week ${selectedWeek}`;
  renderWeekTabs();
  renderDays();
  loadFields();
  refreshFeedForm();
}
function setSelectedDate(date) {
  const nextDate = dateToISO(date);
  if (nextDate !== selectedDate) feedFormOverride = null;
  selectedDate = nextDate;
  localStorage.setItem('daily-log-last-date', selectedDate);
  refreshDateUI();
  syncFeedOrdersFromNotes();
}
datePicker.addEventListener('change', () => { if (datePicker.value) setSelectedDate(new Date(datePicker.value + 'T12:00:00')); });
document.querySelector('#previousDay').addEventListener('click', () => {
  const date = new Date(selectedDate + 'T12:00:00'); date.setDate(date.getDate() - 1); setSelectedDate(date);
});
document.querySelector('#nextDay').addEventListener('click', () => {
  const date = new Date(selectedDate + 'T12:00:00'); date.setDate(date.getDate() + 1); setSelectedDate(date);
});
document.querySelector('#todayButton').addEventListener('click', () => setSelectedDate(new Date()));
document.querySelector('#addWeek').addEventListener('click', () => {
  weekCount += 1; localStorage.setItem('daily-log-week-count', weekCount);
  selectedWeek = weekCount; const date = startOfWeek(today); date.setDate(date.getDate() + (weekCount - 1) * 7 + selectedDay); setSelectedDate(date);
});
document.addEventListener('input', (event) => {
  const field = event.target.closest('[data-key]');
  if (!field || (field.closest('.daily-feed-fields') && field.value !== '' && !field.validity.valid)) return;
  localStorage.setItem(dataKey(selectedDate, field.dataset.key), field.value);
  const status = document.querySelector('#saveStatus');
  status.textContent = 'Saved just now';
  clearTimeout(window.saveStatusTimer);
  window.saveStatusTimer = setTimeout(() => { status.textContent = 'Saved on this device'; }, 1400);
});
renderRows();
selectedDate = dateToISO(today);
refreshDateUI();
document.querySelectorAll('.daily-feed-fields [data-key]').forEach((field) => field.addEventListener('change', () => {
  const legacySilo = field.dataset.key.match(/^(?:(rebel)-)?(H[1-4])-silo-([ab])$/);
  if (!legacySilo || selectedDate !== dateToISO(new Date()) || field.value === '' || !field.validity.valid) return;
  const id = `${legacySilo[1] || 'four'}-${legacySilo[2]}-${legacySilo[3].toUpperCase()}`;
  recordSiloLevel(id, Number(field.value), selectedDate, false);
}));

const siloCapacity = 35000;
const siloSectionSize = 7000;
const siloStateKey = 'flock-log-silo-state-v1';
const siloSections = [
  { key: 'cone', name: 'Cone' },
  { key: 'ring1', name: 'Ring 1' },
  { key: 'ring2', name: 'Ring 2' },
  { key: 'ring3', name: 'Ring 3' },
  { key: 'cap', name: 'Cap' }
];
const siloGroups = [
  { id: 'four', label: 'The 4-Barn', houses: ['H1', 'H2', 'H3', 'H4'], host: '#fourBarnSilos' },
  { id: 'rebel', label: 'Rebel Creek', houses: ['H1', 'H2'], host: '#rebelSilos' }
];
function emptySiloState() { return { levels: {}, levelUpdatedAt: {}, history: {}, manualRates: {}, rateModes: {}, orders: [], threshold: 7000, notified: {}, loggedTickets: [] }; }
function loadSiloState() {
  try { return { ...emptySiloState(), ...(JSON.parse(localStorage.getItem(siloStateKey)) || {}) }; }
  catch { return emptySiloState(); }
}
let siloState = loadSiloState();
function saveSiloState() { localStorage.setItem(siloStateKey, JSON.stringify(siloState)); }
function siloId(groupId, house, line) { return `${groupId}-${house}-${line}`; }
function legacySiloKey(id) {
  const match = id.match(/^four-(H[1-4])-([AB])$/);
  return match ? `${match[1]}-silo-${match[2].toLowerCase()}` : null;
}
function isoToday() { return dateToISO(new Date()); }
function legacySiloHistory(id) {
  const rebel = id.match(/^rebel-(H[12])-([AB])$/);
  const legacy = legacySiloKey(id) || (rebel ? `rebel-${rebel[1]}-silo-${rebel[2].toLowerCase()}` : null);
  if (!legacy) return [];
  const readings = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const match = key && key.match(/^daily-log:(\d{4}-\d{2}-\d{2}):(.+)$/);
    if (!match || match[2] !== legacy) continue;
    const raw = localStorage.getItem(key);
    if (raw === null || raw.trim() === '') continue;
    const value = Number(raw);
    if (Number.isFinite(value) && value >= 0 && value <= siloCapacity) readings.push({ date: match[1], pounds: value });
  }
  return readings;
}
function siloHistory(id) {
  const byDate = new Map();
  legacySiloHistory(id).forEach((reading) => byDate.set(reading.date, reading));
  (siloState.history[id] || []).forEach((reading) => byDate.set(reading.date, reading));
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
function currentSiloLevel(id) {
  const saved = Number(siloState.levels[id]);
  let observedLevel = null;
  let observedAt = null;
  if (Number.isFinite(saved) && siloState.levels[id] !== '' && siloState.levels[id] !== null && saved >= 0) {
    observedLevel = saved;
    observedAt = siloState.levelUpdatedAt[id] || null;
  } else {
    const readings = siloHistory(id);
    if (readings.length) {
      const latest = readings[readings.length - 1];
      observedLevel = Number(latest.pounds);
      observedAt = latest.timestamp || `${latest.date}T12:00:00`;
    }
  }
  if (observedLevel === null || !Number.isFinite(observedLevel)) return null;
  const elapsedDays = observedAt ? Math.max(0, (Date.now() - new Date(observedAt).getTime()) / 86400000) : 0;
  return Math.max(0, Math.min(siloCapacity, observedLevel - dailyUseRate(id) * elapsedDays));
}
function automaticDailyUse(id) {
  const readings = siloHistory(id).filter((reading) => Number.isFinite(Number(reading.pounds)));
  const usage = [];
  for (let i = 1; i < readings.length; i++) {
    const days = (new Date(`${readings[i].date}T12:00:00`) - new Date(`${readings[i - 1].date}T12:00:00`)) / 86400000;
    const decrease = Number(readings[i - 1].pounds) - Number(readings[i].pounds);
    if (days > 0 && decrease > 0) usage.push({ decrease, days });
  }
  const recent = usage.slice(-7);
  if (!recent.length) return 0;
  return recent.reduce((sum, item) => sum + item.decrease, 0) / recent.reduce((sum, item) => sum + item.days, 0);
}
function dailyUseRate(id) {
  if (siloState.rateModes[id] === 'manual') return Number(siloState.manualRates[id]) || 0;
  return automaticDailyUse(id);
}
function recordSiloLevel(id, pounds, date = isoToday(), writeDailyLog = true) {
  const value = Number(pounds);
  if (!Number.isFinite(value) || value < 0 || value > siloCapacity) return;
  siloState.levels[id] = value;
  siloState.levelUpdatedAt[id] = new Date().toISOString();
  const history = siloState.history[id] || [];
  const existingIndex = history.findIndex((item) => item.date === date);
  if (existingIndex >= 0) history[existingIndex] = { date, pounds: value, timestamp: siloState.levelUpdatedAt[id] };
  else history.push({ date, pounds: value, timestamp: siloState.levelUpdatedAt[id] });
  history.sort((a, b) => a.date.localeCompare(b.date));
  siloState.history[id] = history;
  const oldKey = legacySiloKey(id);
  if (writeDailyLog && oldKey && date === isoToday()) localStorage.setItem(dataKey(date, oldKey), String(value));
  saveSiloState();
  updateSiloCard(id);
  updateDiagramSilo(id);
  renderPendingPageOrders();
  updateLowLevelWarnings();
}
function formatLevel(value) {
  return value === null ? '—' : `${Math.round(value).toLocaleString()} lb`;
}
function levelToSection(level) {
  const value = Math.max(0, Math.min(siloCapacity, Number(level) || 0));
  const index = Math.min(siloSections.length - 1, Math.floor(value / siloSectionSize));
  const percent = index === siloSections.length - 1 && value >= siloCapacity ? 100 : (value - index * siloSectionSize) / siloSectionSize * 100;
  return { index, percent: Math.round(percent * 10) / 10 };
}
function levelEstimate(id, level) {
  if (level === null) return 'Enter a current silo level to start the estimate.';
  const rate = dailyUseRate(id);
  if (!rate) return 'Add another reading over time or enter daily use for an estimate.';
  const days = Math.max(0, level / rate);
  const emptyAt = new Date(Date.now() + days * 86400000);
  const timeLabel = days < 1 ? `about ${Math.max(1, Math.round(days * 24))} hr` : `about ${days.toFixed(1)} days`;
  return `<strong>Switch in about ${timeLabel}</strong><br>${Math.round(rate).toLocaleString()} lb/day · near ${new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' }).format(emptyAt)}`;
}

let siloArtCounter = 0;
function siloArtSVG(uid) {
  uid = `${uid}-${++siloArtCounter}`;
  const bands = [
    ['cap', 52, 25, '#48b6c2'], ['ring3', 85, 33, '#59ba55'], ['ring2', 118, 33, '#e4d943'],
    ['ring1', 150, 32, '#ee9c3c'], ['cone', 228, 78, '#c84648']
  ];
  const fills = bands.map(([key, bottom, h, color]) =>
    `<rect data-section="${key}" data-bottom="${bottom}" data-h="${h}" x="28" y="${bottom}" width="144" height="0" fill="${color}" opacity="0.88"/>`).join('');
  let ribs = '';
  for (let y = 42; y <= 146; y += 7) ribs += `<line x1="30" y1="${y}" x2="170" y2="${y}" stroke="rgba(70,80,82,.35)" stroke-width="2.4"/><line x1="30" y1="${y + 2.6}" x2="170" y2="${y + 2.6}" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/>`;
  return `<svg class="silo-art" viewBox="0 0 200 262" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="steel-${uid}" x1="0" x2="1"><stop offset="0" stop-color="#9aa3a3"/><stop offset=".22" stop-color="#e8ebeb"/><stop offset=".5" stop-color="#c3c9c9"/><stop offset=".78" stop-color="#f2f3f3"/><stop offset="1" stop-color="#8b9494"/></linearGradient>
      <clipPath id="clip-${uid}"><path d="M30 52 Q30 30 62 27 L138 27 Q170 30 170 52 L170 150 L106 228 L94 228 L30 150 Z"/></clipPath>
    </defs>
    <rect x="38" y="150" width="9" height="96" fill="#7d8585"/><rect x="153" y="150" width="9" height="96" fill="#7d8585"/>
    <rect x="38" y="196" width="124" height="6" fill="#8b9494"/>
    <g clip-path="url(#clip-${uid})">
      <rect x="28" y="25" width="144" height="205" fill="url(#steel-${uid})"/>
      <rect x="28" y="27" width="144" height="25" fill="#48b6c2" opacity="0.28"/>
      ${fills}
      <line x1="30" y1="52" x2="170" y2="52" stroke="#1f7f96" stroke-width="3"/>
      ${ribs}
      <rect x="44" y="27" width="16" height="125" fill="rgba(255,255,255,.35)"/>
      <rect x="146" y="27" width="18" height="125" fill="rgba(60,70,72,.18)"/>
      <polygon points="30,150 170,150 106,228 94,228" fill="rgba(120,130,130,.16)"/>
    </g>
    <path d="M30 52 Q30 30 62 27 L138 27 Q170 30 170 52 L170 150 L106 228 L94 228 L30 150 Z" fill="none" stroke="#5f6b6b" stroke-width="3"/>
    <path d="M30 52 Q100 38 170 52" fill="none" stroke="#5f6b6b" stroke-width="2.4"/>
    <rect x="82" y="14" width="36" height="13" rx="4" fill="#aeb6b6" stroke="#5f6b6b" stroke-width="2.4"/>
    <rect x="92" y="226" width="16" height="12" fill="#7d8585" stroke="#5f6b6b" stroke-width="2"/>
    <rect x="18" y="248" width="164" height="7" fill="#4c4f4c"/>
  </svg>`;
}
function paintSiloArt(root, level) {
  if (!root) return;
  siloSections.forEach((section, index) => {
    const el = root.querySelector(`[data-section="${section.key}"]`);
    if (!el) return;
    const filled = level === null ? 0 : Math.max(0, Math.min(100, (level - index * siloSectionSize) / siloSectionSize * 100));
    if (el.tagName.toLowerCase() === 'rect') {
      const bottom = Number(el.dataset.bottom), h = filled / 100 * Number(el.dataset.h || 40);
      el.setAttribute('y', String(bottom - h)); el.setAttribute('height', String(h));
    } else el.style.setProperty('--fill', `${filled}%`);
  });
}

function renderSiloCard(group, house, line) {
  const id = siloId(group.id, house, line);
  const options = siloSections.map((section, index) => `<option value="${index}">${section.name}</option>`).join('');
  return `<article class="silo-unit" data-silo-card="${id}">
    <div class="silo-unit-head"><span>${line}</span><span class="silo-status" data-silo-status="${id}">No reading</span></div>
    <div class="silo-illustration" role="img" aria-label="${group.label} ${house} silo ${line}">
      <div class="silo-art-wrap">${siloArtSVG(id)}</div></div>
    <div class="silo-readout"><span data-silo-readout="${id}">—</span></div>
    <div class="silo-level-inputs">
      <input type="number" min="0" max="35000" step="1" inputmode="numeric" data-silo-level="${id}" aria-label="${house} silo ${line} level in pounds" placeholder="Pounds">
      <div class="silo-section-entry"><select data-silo-section="${id}" aria-label="${house} silo ${line} section">${options}</select><input type="number" min="0" max="100" step="0.1" inputmode="decimal" data-silo-section-pct="${id}" aria-label="${house} silo ${line} percent of section" placeholder="%"></div>
    </div>
    <div class="silo-estimate" data-silo-estimate="${id}"></div>
    <label class="silo-rate-mode"><span>Use rate</span><select data-rate-mode="${id}" aria-label="${house} silo ${line} usage rate source"><option value="auto">From flock log</option><option value="manual">Enter daily use</option></select></label>
    <div class="silo-rate-control" data-rate-control="${id}" hidden><label for="rate-${id}">Daily use (lb)</label><input id="rate-${id}" type="number" min="0" step="1" inputmode="numeric" data-silo-rate="${id}" placeholder="per day"></div>
  </article>`;
}
function renderSilos() {
  siloGroups.forEach((group) => {
    const host = document.querySelector(group.host);
    host.innerHTML = group.houses.map((house) => `<article class="house-silo-card"><header class="house-silo-title"><h4>${house}</h4><span>${group.label}</span></header><div class="silo-pair">${['A', 'B'].map((line) => renderSiloCard(group, house, line)).join('')}</div></article>`).join('');
  });
  document.querySelectorAll('[data-silo-card]').forEach((card) => updateSiloCard(card.dataset.siloCard));
  document.querySelectorAll('[data-silo-level]').forEach((field) => field.addEventListener('change', () => {
    const id = field.dataset.siloLevel;
    const value = Number(field.value);
    if (field.value === '' || value < 0 || value > siloCapacity) { field.value = currentSiloLevel(id) ?? ''; return; }
    recordSiloLevel(id, value);
  }));
  document.querySelectorAll('[data-silo-section-pct]').forEach((field) => field.addEventListener('change', () => {
    const id = field.dataset.siloSectionPct;
    const pct = Math.max(0, Math.min(100, Number(field.value) || 0));
    const sectionIndex = Number(document.querySelector(`[data-silo-section="${id}"]`).value);
    recordSiloLevel(id, sectionIndex * siloSectionSize + pct / 100 * siloSectionSize);
  }));
  document.querySelectorAll('[data-silo-section]').forEach((field) => field.addEventListener('change', () => {
    const pct = Number(document.querySelector(`[data-silo-section-pct="${field.dataset.siloSection}"]`).value) || 0;
    recordSiloLevel(field.dataset.siloSection, Number(field.value) * siloSectionSize + pct / 100 * siloSectionSize);
  }));
  document.querySelectorAll('[data-silo-rate]').forEach((field) => {
    field.value = siloState.manualRates[field.dataset.siloRate] || '';
    field.addEventListener('change', () => {
      const value = Math.max(0, Number(field.value) || 0);
      siloState.manualRates[field.dataset.siloRate] = value;
      siloState.rateModes[field.dataset.siloRate] = 'manual';
      saveSiloState();
      updateSiloCard(field.dataset.siloRate);
    });
  });
  document.querySelectorAll('[data-rate-mode]').forEach((field) => {
    field.value = siloState.rateModes[field.dataset.rateMode] || 'auto';
    field.addEventListener('change', () => {
      const id = field.dataset.rateMode;
      siloState.rateModes[id] = field.value;
      saveSiloState(); updateSiloCard(id);
    });
  });
  updateLowLevelWarnings();
}
function renderDiagramSilo(group, house, line) {
  const id = siloId(group.id, house, line);
  return `<div class="diagram-unit"><span class="diagram-line">${line}</span><div class="diagram-silo" data-diagram-silo="${id}" role="img" aria-label="${group.label} ${house} silo ${line}"><div class="silo-illustration"><div class="silo-art-wrap">${siloArtSVG(id)}</div></div></div><div class="diagram-readout" data-diagram-readout="${id}">—</div></div>`;
}
function renderDiagramHouse(group, house) {
  return `<div class="diagram-house"><div class="diagram-house-name">${house}</div><div class="diagram-pair">${['A', 'B'].map((line) => renderDiagramSilo(group, house, line)).join('')}</div></div>`;
}
function renderSiloDiagrams() {
  const fourBarn = siloGroups.find((group) => group.id === 'four');
  const rebel = siloGroups.find((group) => group.id === 'rebel');
  document.querySelector('#fourBarnDiagram').innerHTML = fourBarn.houses.map((house) => renderDiagramHouse(fourBarn, house)).join('');
  document.querySelector('#rebelDiagram').innerHTML = rebel.houses.map((house) => renderDiagramHouse(rebel, house)).join('');
  document.querySelectorAll('[data-diagram-silo]').forEach((silo) => {
    updateDiagramSilo(silo.dataset.diagramSilo);
    silo.setAttribute('role', 'button');
    silo.setAttribute('tabindex', '0');
    silo.addEventListener('click', () => showSiloInfoFor(silo.dataset.diagramSilo));
    silo.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      showSiloInfoFor(silo.dataset.diagramSilo);
    });
  });
}
function updateDiagramSilo(id) {
  const silo = document.querySelector(`[data-diagram-silo="${id}"]`);
  if (!silo) return;
  const level = currentSiloLevel(id);
  paintSiloArt(silo, level);
  const readout = document.querySelector(`[data-diagram-readout="${id}"]`);
  if (readout) readout.textContent = level === null ? 'no reading' : `${Math.round(level).toLocaleString()} lb · ${Math.round(level / siloCapacity * 100)}%`;
}
function updateSiloCard(id) {
  const card = document.querySelector(`[data-silo-card="${id}"]`);
  if (!card) return;
  const level = currentSiloLevel(id);
  const readout = card.querySelector(`[data-silo-readout="${id}"]`);
  readout.textContent = formatLevel(level);
  const poundsField = card.querySelector(`[data-silo-level="${id}"]`);
  if (document.activeElement !== poundsField) poundsField.value = level === null ? '' : Math.round(level);
  const selected = levelToSection(level || 0);
  const sectionSelect = card.querySelector(`[data-silo-section="${id}"]`);
  const sectionPct = card.querySelector(`[data-silo-section-pct="${id}"]`);
  if (document.activeElement !== sectionSelect && document.activeElement !== sectionPct) {
    sectionSelect.value = String(selected.index);
    sectionPct.value = level === null ? '' : selected.percent;
  }
  paintSiloArt(card, level);
  const status = card.querySelector(`[data-silo-status="${id}"]`);
  const low = level !== null && level <= Number(siloState.threshold || 7000);
  card.classList.toggle('low', low);
  status.textContent = level === null ? 'No reading' : level === 0 ? 'Empty' : low ? 'Low' : 'Ready';
  card.querySelector(`[data-silo-estimate="${id}"]`).innerHTML = levelEstimate(id, level);
  const rateControl = card.querySelector(`[data-rate-control="${id}"]`);
  rateControl.hidden = siloState.rateModes[id] !== 'manual';
  const rateMode = card.querySelector(`[data-rate-mode="${id}"]`);
  if (document.activeElement !== rateMode) rateMode.value = siloState.rateModes[id] || 'auto';
}
function updateLowLevelWarnings() {
  const select = document.querySelector('#lowLevelThreshold');
  select.value = String(siloState.threshold || 7000);
  siloGroups.forEach((group) => group.houses.forEach((house) => ['A', 'B'].forEach((line) => {
    const id = siloId(group.id, house, line);
    const level = currentSiloLevel(id);
    if (level === null || level > Number(siloState.threshold || 7000) || !('Notification' in window) || Notification.permission !== 'granted') return;
    if (siloState.notified[id] === isoToday()) return;
    new Notification(`Low feed silo: ${group.label} ${house} ${line}`, { body: `${Math.round(level).toLocaleString()} lb remaining. Estimated switch time: ${dailyUseRate(id) ? levelEstimate(id, level).replace(/<[^>]*>/g, ' ') : 'enter a use rate to estimate.'}` });
    siloState.notified[id] = isoToday();
    saveSiloState();
  })));
}
function parseFeedOrdersFromNotes(text) {
  let groupId = null;
  const parsed = new Map();
  text.split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (/^(?:Maverik|Maverick)\s+Trozzi\s+Farm$|^The\s+4-Barn$/i.test(line)) { groupId = 'four'; return; }
    if (/^Rebel\s+Creek$/i.test(line)) { groupId = 'rebel'; return; }
    const match = line.match(/^(H[1-4])\s*:\s*A\s*:\s*([\d,]+)\s*,\s*B\s*:\s*([\d,]+)\s*$/i);
    if (!groupId || !match) return;
    const house = match[1].toUpperCase();
    const group = siloGroups.find((item) => item.id === groupId);
    if (!group.houses.includes(house)) return;
    const targets = { A: Number(match[2].replace(/,/g, '')), B: Number(match[3].replace(/,/g, '')) };
    if (Object.values(targets).some((value) => !Number.isFinite(value) || value < 0 || value > siloCapacity)) return;
    parsed.set(`${groupId}:${house}`, { groupId, house, targets, farmLabel: group.label === 'The 4-Barn' ? 'Maverick Trozzi Farm' : group.label });
  });
  return [...parsed.values()];
}
function noteOrderSourceKey(order) {
  return `notes:${selectedDate}:${order.groupId}:${order.house}:${order.targets.A}:${order.targets.B}`;
}
function syncFeedOrdersFromNotes() {
  const noteField = document.querySelector('[data-key="notes-other"]');
  if (!noteField) return;
  const parsed = parseFeedOrdersFromNotes(noteField.value);
  const completed = new Set(siloState.completedNoteOrders || []);
  const activeKeys = new Set(parsed.map((order) => noteOrderSourceKey(order)));
  siloState.orders = siloState.orders.filter((order) => !(order.source === 'notes' && order.sourceDate === selectedDate && order.status === 'pending' && !activeKeys.has(order.sourceKey)));
  parsed.forEach((order) => {
    const sourceKey = noteOrderSourceKey(order);
    if (completed.has(sourceKey)) return;
    const existing = siloState.orders.find((item) => item.sourceKey === sourceKey && item.status === 'pending');
    if (existing) return;
    siloState.orders.push({
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...order, source: 'notes', sourceDate: selectedDate, sourceKey,
      status: 'pending', createdAt: new Date().toISOString()
    });
  });
  saveSiloState();
  renderPendingPageOrders();
  renderOrders();
}
function renderPendingPageOrders() {
  const host = document.querySelector('#pagePendingOrders');
  if (!host || typeof siloState === 'undefined') return;
  const pending = [...siloState.orders].filter((order) => order.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  host.innerHTML = pending.length ? pending.map((order) => {
    const details = order.source === 'notes'
      ? ['A', 'B'].map((line) => {
        const current = currentSiloLevel(siloId(order.groupId, order.house, line)) ?? 0;
        return `${line}: ${Math.max(0, order.targets[line] - current).toLocaleString()} lb`;
      }).join(', ')
      : `Silo ${order.line}: ${Number(order.amount).toLocaleString()} lb`;
    const farmLabel = order.groupId === 'four' ? 'The 4-Barn' : order.farmLabel;
    return `<div class="diagram-pending-order"><span>${farmLabel} · ${order.house}: ${details}</span><button type="button" data-page-delivered="${order.id}">Delivered</button></div>`;
  }).join('') : '<div class="diagram-pending-empty">No pending feed orders.</div>';
  host.querySelectorAll('[data-page-delivered]').forEach((button) => button.addEventListener('click', () => {
    const order = siloState.orders.find((item) => item.id === button.dataset.pageDelivered);
    if (!order) return;
    if (order.source === 'notes') deliverNoteFeedOrder(order);
    else receiveFeedOrder(order.id);
  }));
}
function deliverNoteFeedOrder(order) {
  if (!order || order.status !== 'pending') return;
  for (const line of ['A', 'B']) {
    const id = siloId(order.groupId, order.house, line);
    const current = currentSiloLevel(id) ?? 0;
    const deliveredLevel = Math.max(current, order.targets[line]);
    if (deliveredLevel > siloCapacity) {
      window.alert(`${order.house} silo ${line} would exceed the 35,000 lb capacity.`);
      return;
    }
    recordSiloLevel(id, deliveredLevel);
  }
  siloState.completedNoteOrders = [...new Set([...(siloState.completedNoteOrders || []), order.sourceKey])];
  siloState.orders = siloState.orders.filter((item) => item.id !== order.id);
  saveSiloState();
  renderPendingPageOrders();
  renderOrders();
}
function renderOrders() {
  const host = document.querySelector('#feedOrderList');
  const orders = siloState.orders.filter((order) => order.source !== 'notes').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!orders.length) { host.innerHTML = '<div class="empty-orders">No feed orders entered.</div>'; return; }
  host.innerHTML = orders.map((order) => `<article class="order-row${order.status === 'received' ? ' received' : ''}" data-order-row="${order.id}">
    <div><span class="order-title">${order.farmLabel} · ${order.house} · Silo ${order.line}</span><span class="order-detail">${Number(order.amount).toLocaleString()} lb${order.eta ? ` · Expected ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(order.eta))}` : ''}</span></div>
    <span class="order-state">${order.status === 'received' ? 'Received' : 'On the way'}</span>
    <div class="order-actions">${order.status !== 'received' ? `<button type="button" data-receive-order="${order.id}">Mark received</button>` : ''}<button type="button" data-delete-order="${order.id}" aria-label="Remove order">Remove</button></div>
  </article>`).join('');
  host.querySelectorAll('[data-receive-order]').forEach((button) => button.addEventListener('click', () => receiveFeedOrder(button.dataset.receiveOrder)));
  host.querySelectorAll('[data-delete-order]').forEach((button) => button.addEventListener('click', () => {
    siloState.orders = siloState.orders.filter((order) => order.id !== button.dataset.deleteOrder);
    saveSiloState(); renderOrders();
  }));
}
function updateOrderHouses() {
  const group = siloGroups.find((item) => item.id === document.querySelector('#orderFarm').value);
  document.querySelector('#orderHouse').innerHTML = group.houses.map((house) => `<option value="${house}">${house}</option>`).join('');
}
function receiveFeedOrder(orderId) {
  const order = siloState.orders.find((item) => item.id === orderId);
  if (!order || order.status === 'received') return;
  const id = siloId(order.groupId, order.house, order.line);
  const current = currentSiloLevel(id) || 0;
  const total = current + Number(order.amount);
  if (total > siloCapacity) {
    window.alert(`That would put this silo at ${Math.round(total).toLocaleString()} lb, above its 35,000 lb capacity. Update the current level or order amount first.`);
    return;
  }
  order.status = 'received';
  order.receivedAt = new Date().toISOString();
  recordSiloLevel(id, total);
  saveSiloState(); renderOrders(); updateLowLevelWarnings();
}
const dailyView = document.querySelector('#dailyView');
const siloView = document.querySelector('#siloView');
function showAppView(view) {
  dailyView.hidden = view !== 'daily';
  siloView.hidden = view === 'daily';
  siloView.classList.toggle('orders-mode', view === 'orders');
  if (view === 'daily') { loadFields(); syncFeedOrdersFromNotes(); }
  if (view === 'orders') { renderOrders(); renderPendingPageOrders(); }
  if (view === 'silos') {
    siloView.classList.remove('single-silo-mode');
    document.querySelector('#focusedSiloTitle').hidden = true;
    document.querySelector('#focusedSiloChoices').replaceChildren();
    document.querySelectorAll('.silo-farm-group').forEach((group) => { group.hidden = false; });
    renderSilos(); renderOrders();
  }
}
function renderFocusedMiniSilo(group, house, line, selectedId) {
  const id = siloId(group.id, house, line);
  const level = currentSiloLevel(id);
  const colors = ['#bb403c', '#e69a39', '#d5ce36', '#55a254', '#69b9d5'];
  const sections = [...siloSections].reverse().map((section) => {
    const index = siloSections.findIndex((item) => item.key === section.key);
    const fill = level === null ? 0 : Math.max(0, Math.min(100, (level - index * siloSectionSize) / siloSectionSize * 100));
    return `<span class="focus-mini-section" style="--fill:${fill}%;--section-color:${colors[index]}"></span>`;
  }).join('');
  const selected = id === selectedId;
  return `<button class="focus-silo-choice${selected ? ' selected' : ''}" type="button" data-focus-silo="${id}" aria-label="${group.label} ${house} silo ${line}" aria-pressed="${selected}">
    <span class="focus-mini-tank" aria-hidden="true">${sections}<span class="focus-mini-legs"></span></span><span class="focus-silo-line">${line}</span>
  </button>`;
}
function renderFocusedSiloChoices(selectedId) {
  return siloGroups.map((group) => `<section class="focus-silo-farm">
    <span class="focus-silo-farm-name">${group.label}</span>
    <div class="focus-silo-house-grid ${group.id === 'rebel' ? 'rebel' : ''}">
      ${group.houses.map((house) => `<div class="focus-silo-house"><span class="focus-silo-house-name">${house}</span><div class="focus-silo-pair">${['A', 'B'].map((line) => renderFocusedMiniSilo(group, house, line, selectedId)).join('')}</div></div>`).join('')}
    </div>
  </section>`).join('');
}
function showSiloInfoFor(id) {
  showAppView('silos');
  const target = [...document.querySelectorAll('[data-silo-card]')].find((card) => card.dataset.siloCard === id);
  if (!target) return;
  siloView.classList.add('single-silo-mode');
  document.querySelectorAll('.silo-farm-group').forEach((group) => { group.hidden = !group.contains(target); });
  document.querySelectorAll('.house-silo-card').forEach((card) => { card.hidden = !card.contains(target); });
  document.querySelectorAll('[data-silo-card]').forEach((card) => { card.hidden = card !== target; });
  document.querySelector('#focusedSiloChoices').innerHTML = renderFocusedSiloChoices(id);
  const grp = siloGroups.find((g) => id.startsWith(g.id + '-'));
  const parts = id.split('-');
  const title = document.querySelector('#focusedSiloTitle');
  title.textContent = `${(grp ? grp.label.replace('The ','') : '').toUpperCase()} : ${parts[1]} - ${parts[2]}`;
  title.hidden = false;
}
document.querySelector('#switchForm').addEventListener('click', () => {
  if (dailyView.hidden) { showAppView('daily'); refreshFeedForm(); return; }
  feedFormOverride = !(feedFormOverride ?? defaultFeedForm(selectedDay));
  refreshFeedForm();
});
document.querySelector('#siloInfoButton').addEventListener('click', () => showAppView(siloView.hidden ? 'silos' : 'daily'));
document.querySelector('#siloBackButton').addEventListener('click', () => showAppView('daily'));
(function initSiloAlertStatus(){ const el=document.querySelector('#siloAlertStatus'); if(!el) return;
  el.textContent = !('Notification' in window) ? 'Alerts not available in this browser.'
    : Notification.permission === 'granted' ? 'Alerts on while app is open.'
    : Notification.permission === 'denied' ? 'Alerts blocked in browser settings.'
    : 'Alerts off — tap Enable. Works while app is open.'; })();
document.querySelector('#focusedSiloChoices').addEventListener('click', (event) => {
  const choice = event.target.closest('[data-focus-silo]');
  if (choice) showSiloInfoFor(choice.dataset.focusSilo);
});
document.querySelector('#feedOrderForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const group = siloGroups.find((item) => item.id === document.querySelector('#orderFarm').value);
  const amount = Number(document.querySelector('#orderAmount').value);
  if (!group || !Number.isFinite(amount) || amount <= 0) return;
  siloState.orders.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    groupId: group.id, farmLabel: group.label,
    house: document.querySelector('#orderHouse').value,
    line: document.querySelector('#orderSilo').value,
    amount, eta: document.querySelector('#orderEta').value || '',
    status: 'pending', createdAt: new Date().toISOString()
  });
  saveSiloState(); event.target.reset(); updateOrderHouses(); renderOrders(); renderPendingPageOrders();
});
document.querySelector('[data-key="notes-other"]').addEventListener('change', syncFeedOrdersFromNotes);
document.querySelector('#orderFarm').addEventListener('change', updateOrderHouses);
document.querySelector('#lowLevelThreshold').addEventListener('change', (event) => {
  siloState.threshold = Number(event.target.value) || 7000; saveSiloState();
  siloGroups.forEach((group) => group.houses.forEach((house) => ['A', 'B'].forEach((line) => updateSiloCard(siloId(group.id, house, line)))));
  updateLowLevelWarnings();
});
document.querySelector('#enableSiloAlerts').addEventListener('click', async () => {
  if (!('Notification' in window)) { window.alert('Phone alerts are not available in this browser.'); return; }
  const permission = await Notification.requestPermission();
  document.querySelector('#siloSyncStatus').textContent = permission === 'granted' ? 'Phone alerts enabled while the flock log is open.' : 'Phone alerts were not enabled. Low silo warnings will still show on the dashboard.';
  if (permission === 'granted') updateLowLevelWarnings();
});
document.querySelector('#shareMortality').addEventListener('click', async () => {
  const date = new Date(`${selectedDate}T12:00:00`);
  const lines = [new Intl.DateTimeFormat(undefined, { weekday: 'long', month: '2-digit', day: '2-digit', year: '2-digit' }).format(date), 'Maverick Trozzi Farm'];
  ['H1', 'H2', 'H3', 'H4'].forEach((house) => {
    const values = ['mortality', 'water', 'cull'].map((key) => document.querySelector(`[data-key="${house}-${key}"]`)?.value || '');
    lines.push(`${house}: ${values[0]}, ${values[1]}, Cull: ${values[2]}`);
  });
  lines.push('', 'Rebel Creek');
  ['H1', 'H2'].forEach((house) => {
    const values = ['mortality', 'water', 'cull'].map((key) => document.querySelector(`[data-key="rebel-${house}-${key}"]`)?.value || '');
    lines.push(`${house}: ${values[0]}, ${values[1]}, Cull: ${values[2]}`);
  });
  const text = lines.join('\n');
  if (navigator.share) await navigator.share({ title: 'Mortality Counts', text });
  else { await navigator.clipboard.writeText(text); window.alert('Mortality counts copied.'); }
});
document.querySelector('#emailFeedInventory').addEventListener('click', () => {
  const date = new Date(`${selectedDate}T12:00:00`);
  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(date);
  const shortDate = new Intl.DateTimeFormat(undefined, { month: '2-digit', day: '2-digit', year: '2-digit' }).format(date);
  const inventoryLine = (group, house) => ['A', 'B'].map((line) => {
    const level = currentSiloLevel(siloId(group, house, line));
    return `${line}:${level === null ? '___' : Math.round(level).toLocaleString()}`;
  }).join(', ');
  const lines = [`${day}, ${shortDate}`, '', 'Maverick Trozzi Farm'];
  ['H1', 'H2', 'H3', 'H4'].forEach((house) => lines.push(`${house}: ${inventoryLine('four', house)}`));
  lines.push('', 'Rebel Creek');
  ['H1', 'H2'].forEach((house) => lines.push(`${house}: ${inventoryLine('rebel', house)}`));
  const subject = encodeURIComponent(`Feed Inventory - ${day}, ${shortDate}`);
  const body = encodeURIComponent(lines.join('\n'));
  window.location.href = `mailto:HVDispatch@bachocousa.com?subject=${subject}&body=${body}`;
});

/* Feed slip photo scan: OCR on-device, dedupe by ticket number */
let pendingSlip = null;
function parseFeedSlip(text) {
  const clean = text.replace(/,/g, '');
  const ticket = (clean.match(/Ticket\s*Number[:\s]*([0-9]{4,})/i) || [])[1] || '';
  const dispatch = (clean.match(/Dis\w*\s*Number[:\s]*([A-Z0-9]{4,})/i) || [])[1] || '';
  const dateMatch = clean.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\/.-]*(\d{1,2})[\s\/.-]*(\d{4})/i);
  const product = (clean.match(/Product\s*Description[:\s]*([A-Z][A-Z ]{2,30})/i) || [])[1]?.trim() || '';
  const rows = [];
  const rowRe = /^\s*([1-4])\s+([AB])\s+(\d{3,6})(?:\.\d+)?\s*$/gm;
  let m;
  while ((m = rowRe.exec(clean)) !== null) rows.push({ house: `H${m[1]}`, line: m[2], quantity: Number(m[3]) });
  return { ticket, dispatch, date: dateMatch ? `${dateMatch[1]} ${dateMatch[2]}, ${dateMatch[3]}` : '', product, rows };
}
function slipAlreadyLogged(slip) {
  const logged = siloState.loggedTickets || [];
  if (slip.ticket && logged.some((t) => t.ticket === slip.ticket)) return `Ticket #${slip.ticket} was already logged — not counted again.`;
  if (slip.dispatch && logged.some((t) => t.dispatch && t.dispatch === slip.dispatch)) return `Dispatch ${slip.dispatch} was already logged — not counted again.`;
  const receivedMatch = siloState.orders.find((o) => o.status === 'received' && slip.rows.some((r) => o.house === r.house && o.line === r.line && Number(o.amount) === r.quantity));
  if (receivedMatch) return `A matching delivered order (${receivedMatch.house} ${receivedMatch.line}, ${Number(receivedMatch.amount).toLocaleString()} lb) is already marked received — check before logging this slip again.`;
  return '';
}
async function scanFeedSlip(file) {
  const host = document.querySelector('#slipResult');
  host.innerHTML = '<p class="slip-status">Reading the slip… keep this page open.</p>';
  try {
    if (!window.Tesseract) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
    });
    const { data } = await window.Tesseract.recognize(file, 'eng');
    const slip = parseFeedSlip(data.text || '');
    pendingSlip = slip;
    if (!slip.rows.length) { host.innerHTML = '<p class="slip-status warn">Could not read house/tank pounds from that photo. Try a straighter, closer picture of the bottom half of the slip.</p>'; return; }
    const dupe = slipAlreadyLogged(slip);
    const lines = slip.rows.map((r) => {
      const id = siloId('four', r.house, r.line);
      const current = currentSiloLevel(id);
      return `<li><strong>${r.house} · Silo ${r.line}</strong>: +${r.quantity.toLocaleString()} lb${current === null ? ' (no current reading — will set to this amount)' : ` → ${Math.min(siloCapacity, current + r.quantity).toLocaleString()} lb`}</li>`;
    }).join('');
    host.innerHTML = `<div class="slip-card">
      <p><strong>${slip.product || 'Feed delivery'}</strong>${slip.date ? ` · ${slip.date}` : ''}${slip.ticket ? ` · Ticket #${slip.ticket}` : ''}</p>
      <ul>${lines}</ul>
      ${dupe ? `<p class="slip-status warn">${dupe}</p>` : '<button type="button" id="applySlip" class="primary-button slip-apply">Log this slip &amp; update silos</button>'}
    </div>`;
    const apply = document.querySelector('#applySlip');
    if (apply) apply.addEventListener('click', applyFeedSlip);
  } catch (err) {
    host.innerHTML = '<p class="slip-status warn">Slip scan failed (needs internet the first time). Try again, or enter the pounds by hand.</p>';
  }
}
function applyFeedSlip() {
  if (!pendingSlip || slipAlreadyLogged(pendingSlip)) return;
  for (const r of pendingSlip.rows) {
    const id = siloId('four', r.house, r.line);
    const current = currentSiloLevel(id) ?? 0;
    recordSiloLevel(id, Math.min(siloCapacity, current + r.quantity));
    const pending = siloState.orders.find((o) => o.status === 'pending' && o.house === r.house && o.line === r.line && Number(o.amount) === r.quantity);
    if (pending) { pending.status = 'received'; pending.receivedAt = new Date().toISOString(); }
  }
  siloState.loggedTickets = [...(siloState.loggedTickets || []), { ticket: pendingSlip.ticket, dispatch: pendingSlip.dispatch, date: pendingSlip.date, rows: pendingSlip.rows, loggedAt: new Date().toISOString() }];
  saveSiloState(); renderSilos(); renderOrders(); renderPendingPageOrders();
  document.querySelector('#slipResult').innerHTML = `<p class="slip-status ok">✓ Logged${pendingSlip.ticket ? ` ticket #${pendingSlip.ticket}` : ''} — silos updated. Scanning this same slip again will be blocked as already logged.</p>`;
  pendingSlip = null;
}
document.querySelector('#slipPhoto').addEventListener('change', (event) => {
  const file = event.target.files && event.target.files[0];
  if (file) scanFeedSlip(file);
  event.target.value = '';
});

updateOrderHouses();
renderSiloDiagrams();
syncFeedOrdersFromNotes();

if ('serviceWorker' in navigator) { window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {})); }
