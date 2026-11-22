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
    button.innerHTML = `${day}<span class="day-short">${index === selectedDay ? formatDate(new Date(selectedDate + 'T12:00:00')) : shortDays[index]}</span>`;
    button.addEventListener('click', () => {
      const date = startOfWeek(new Date(selectedDate + 'T12:00:00'));
      date.setDate(date.getDate() + index);
      setSelectedDate(date);
    });
    nav.append(button);
  });
}
function renderRows() {
  const host = document.querySelector('#houseRows');
  host.innerHTML = '';
  ['H1', 'H2', 'H3', 'H4'].forEach((house) => {
    const row = document.createElement('div');
    row.className = 'house-row';
    row.innerHTML = `<span class="house-name">${house}</span>
      <input class="number-input" type="number" min="0" inputmode="numeric" aria-label="${house} mortality count" data-key="${house}-mortality">
      <input class="number-input" type="number" min="0" inputmode="decimal" aria-label="${house} water reading" data-key="${house}-water">
      <input class="number-input" type="number" min="0" inputmode="decimal" aria-label="${house} feed silo A reading" data-key="${house}-silo-a">
      <input class="number-input" type="number" min="0" inputmode="decimal" aria-label="${house} feed silo B reading" data-key="${house}-silo-b">`;
    host.append(row);
  });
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
}
function setSelectedDate(date) {
  selectedDate = dateToISO(date);
  localStorage.setItem('daily-log-last-date', selectedDate);
  refreshDateUI();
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
  if (!field) return;
  localStorage.setItem(dataKey(selectedDate, field.dataset.key), field.value);
  const status = document.querySelector('#saveStatus');
  status.textContent = 'Saved just now';
  clearTimeout(window.saveStatusTimer);
  window.saveStatusTimer = setTimeout(() => { status.textContent = 'Saved on this device'; }, 1400);
});
renderRows();
selectedDate = dateToISO(today);
refreshDateUI();
