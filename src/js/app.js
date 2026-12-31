import { fetchPublicHolidays, fetchSchoolHolidays } from './api.js';
import { renderCalendar } from './calendar-view.js';
import {
  dateToString, getMonthAbbr, getMonthName, getSemesterLabel, getSemesterMonths, getTodayParis, getTodaySemester
} from './calendar.js';
import { createElement, getButtons, getElement } from './dom.js';
import { renderHolidayPanel } from './holiday-panel.js';
import { initInstall } from './install.js';
import { bindMonthSwipe, getVisibleMonth, isMobileLayout, scrollToToday, showMonth } from './mobile.js';
import { loadSaints } from './saints.js';
import { initTheme } from './theme.js';

/** @import { PublicHolidays, SchoolHolidays } from './api.js' */
/** @import { Semester } from './calendar.js' */

/** @typedef {{ year: number, semester: Semester, zone: string }} State  The zone is "A", "B", "C" or "all". */
/** @typedef {{ publicHolidays: PublicHolidays, schoolHolidays: SchoolHolidays }} OfficialData */

/** @type {State} */
const state = { ...getTodaySemester(), zone: 'A' };

/**
 * Empty until the first answer of the official APIs.
 * @type {OfficialData}
 */
let data = {
  publicHolidays: { available: true, holidays: new Map() },
  schoolHolidays: { available: true, partial: false, periods: [] }
};

let lastRender = 0;

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  const year = parseInt(params.get('year') || '', 10);
  const semester = Number(params.get('semester'));
  const zone = params.get('zone') || '';
  if (year > 0) state.year = year;
  if (semester === 1 || semester === 2) state.semester = semester;
  if (['A', 'B', 'C', 'all'].includes(zone)) state.zone = zone;
}

function writeHash() {
  history.replaceState(null, '', `#year=${state.year}&semester=${state.semester}&zone=${state.zone}`);
}

/**
 * The month to show on mobile is a position in the semester; by default it does not change.
 * @param {{ month?: number, scrollToDay?: boolean }} [options]
 */
async function render({ month = getVisibleMonth(), scrollToDay = false } = {}) {
  const thisRender = ++lastRender;
  const today = getTodayParis();
  writeHash();
  renderNav(today);
  showLoading(true);
  await loadSaints();
  if (thisRender !== lastRender) return;

  // The days do not depend on the official APIs: show them without waiting.
  renderCalendar(state, data, today);
  if (isMobileLayout()) {
    showMonth(month);
    if (scrollToDay) scrollToToday();
  }

  const [publicHolidays, schoolHolidays] = await Promise.all([
    fetchPublicHolidays(state.year),
    // A calendar year spans two school years: the summer belongs to the one that ends.
    fetchSchoolHolidays(state.year - 1, state.year, state.zone)
  ]);
  if (thisRender !== lastRender) return;
  data = { publicHolidays, schoolHolidays };
  showLoading(false);
  renderCalendar(state, data, today);
  renderHolidayPanel(state, data);
}

function getYearInput() {
  return /** @type {HTMLInputElement} */ (getElement('year-input'));
}

/** @param {boolean} show */
function showLoading(show) {
  getElement('loading').style.display = show ? 'flex' : 'none';
}

/** @param {string} today */
function renderNav(today) {
  getElement('semester-label').textContent = getSemesterLabel(state.year, state.semester);
  getYearInput().value = String(state.year);
  getElement('today-icon').textContent = String(Number(today.slice(8)));

  const months = getSemesterMonths(state.semester);
  getButtons('#month-tabs button').forEach((btn, i) => {
    btn.textContent = getMonthAbbr(months[i]);
    btn.setAttribute('aria-label', getMonthName(months[i]));
    btn.classList.toggle('current-month', dateToString(state.year, months[i], 1).slice(0, 7) === today.slice(0, 7));
  });
  getButtons('.semester-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.semester) === state.semester);
  });
  getButtons('.zone-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.zone === state.zone);
  });
}

function showPreviousSemester() {
  if (state.semester === 1) state.year--;
  state.semester = state.semester === 1 ? 2 : 1;
  render({ month: 5 });
}

function showNextSemester() {
  if (state.semester === 2) state.year++;
  state.semester = state.semester === 1 ? 2 : 1;
  render({ month: 0 });
}

// Opens on today if it is in the displayed semester, else on the first month.
function renderFromStart() {
  const today = getTodaySemester();
  if (today.year !== state.year || today.semester !== state.semester) return render({ month: 0 });
  const month = Number(getTodayParis().slice(5, 7)) - 1;
  return render({ month: getSemesterMonths(state.semester).indexOf(month), scrollToDay: true });
}

function bindEvents() {
  getElement('prev-semester').addEventListener('click', showPreviousSemester);
  getElement('next-semester').addEventListener('click', showNextSemester);

  getElement('today-btn').addEventListener('click', () => {
    Object.assign(state, getTodaySemester());
    renderFromStart();
  });

  getYearInput().addEventListener('change', () => {
    const year = parseInt(getYearInput().value, 10);
    if (year > 0) {
      state.year = year;
      render();
    }
  });

  getButtons('.semester-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.semester = btn.dataset.semester === '1' ? 1 : 2;
      render();
    });
  });

  getButtons('.zone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.zone = btn.dataset.zone || 'all';
      render();
    });
  });

  window.addEventListener('hashchange', () => {
    readHash();
    renderFromStart();
  });

  document.addEventListener('keydown', (e) => {
    // Alt + arrow and the like belong to the browser (previous page...).
    if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') showPreviousSemester();
    if (e.key === 'ArrowRight') showNextSemester();
  });
}

function createMonthTabs() {
  const tabs = getElement('month-tabs');
  for (let i = 0; i < 6; i++) {
    const btn = createElement('button');
    btn.type = 'button';
    btn.addEventListener('click', () => showMonth(i, { smooth: true }));
    tabs.append(btn);
  }
}

export function init() {
  initTheme();
  initInstall();
  readHash();
  createMonthTabs();
  bindMonthSwipe();
  bindEvents();
  renderFromStart();
}
