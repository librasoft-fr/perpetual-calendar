import { generateMonthDays, getMonthName, getSemesterMonths } from './calendar.js';
import { createElement, getElement } from './dom.js';
import { getVisibleMonth, isMobileLayout, showMonth } from './mobile.js';
import { getSaintName } from './saints.js';
import {
  describeZonePeriods, getDisplayedZones, getLastDay, getZonePeriodsForDate, summarizeHolidays
} from './zones.js';

/** @import { OfficialData, State } from './app.js' */
/** @import { Day } from './calendar.js' */
/** @import { HolidaySummary, ZonePeriod } from './zones.js' */

/**
 * @param {State} state
 * @param {OfficialData} data
 * @param {string} today
 */
export function renderCalendar({ year, semester, zone }, data, today) {
  const grid = getElement('calendar-grid');
  const zones = getDisplayedZones(zone);
  grid.classList.toggle('all-zones', zones.length > 1);
  replaceColumns(grid, getSemesterMonths(semester).map(month => renderMonth(year, month, zones, data, today)));
}

/**
 * Keeps the days at the same place on screen when the holidays of the month appear above them.
 * @param {HTMLElement} grid
 * @param {HTMLElement[]} columns
 */
function replaceColumns(grid, columns) {
  const month = getVisibleMonth();
  const firstDayTop = () => grid.children[month]?.querySelector('.day-row')?.getBoundingClientRect().top;
  const before = firstDayTop();
  grid.replaceChildren(...columns);
  if (!isMobileLayout()) return;
  showMonth(month);
  const after = firstDayTop();
  if (before !== undefined && after !== undefined && window.scrollY > 0) window.scrollBy(0, after - before);
}

/**
 * @param {number} year
 * @param {number} month
 * @param {string[]} zones
 * @param {OfficialData} data
 * @param {string} today
 */
function renderMonth(year, month, zones, { publicHolidays, schoolHolidays }, today) {
  const days = generateMonthDays(year, month);
  const { periods } = schoolHolidays;
  const monthHolidays = summarizeHolidays(periods, zones, days[0].dateStr, days[days.length - 1].dateStr);

  const column = createElement('div', 'month-column', createElement('h2', 'month-header', getMonthName(month)));
  column.setAttribute('role', 'region');
  column.setAttribute('aria-label', getMonthName(month));
  if (monthHolidays.length > 0) column.append(renderMonthHolidays(monthHolidays));
  for (const day of days) {
    const holidayName = publicHolidays.holidays.get(day.dateStr);
    const zonePeriods = getZonePeriodsForDate(day.dateStr, periods, zones);
    column.append(renderDay(day, holidayName, zonePeriods, day.dateStr === today));
  }
  return column;
}

/**
 * @param {Day} day
 * @param {string | undefined} holidayName
 * @param {ZonePeriod[]} zonePeriods
 * @param {boolean} isToday
 */
function renderDay(day, holidayName, zonePeriods, isToday) {
  const isSchoolHoliday = zonePeriods.some(z => z.period);

  const row = createElement('div', 'day-row');
  row.setAttribute('role', 'row');
  row.classList.toggle('saturday', day.isSaturday);
  row.classList.toggle('sunday', day.isSunday);
  row.classList.toggle('monday', day.isMonday);
  row.classList.toggle('today', isToday);
  row.classList.toggle('public-holiday', Boolean(holidayName));
  row.classList.toggle('school-holiday', isSchoolHoliday);

  const titles = describeZonePeriods(zonePeriods);
  if (holidayName) titles.unshift(holidayName);
  if (titles.length > 0) {
    row.title = titles.join(' — ');
    row.setAttribute('aria-label', `${day.day} ${day.dayName} ${getMonthName(day.month)} — ${titles.join(', ')}`);
  }

  const abbr = createElement('abbr', 'day-abbr', day.dayAbbr);
  abbr.title = day.dayName;

  if (isSchoolHoliday) row.append(renderZoneBars(zonePeriods));
  row.append(
    createElement('span', 'day-num', String(day.day)),
    abbr,
    renderDayInfo(day, holidayName),
    renderWeekNumber(day)
  );
  return row;
}

/**
 * @param {Day} day
 * @param {string | undefined} holidayName
 */
function renderDayInfo(day, holidayName) {
  if (holidayName) return createElement('span', 'day-info holiday-name', holidayName);
  const saint = getSaintName(day.month, day.day);
  return saint ? createElement('span', 'day-info saint-name', saint) : createElement('span', 'day-info');
}

/** @param {Day} day */
function renderWeekNumber({ year, isoWeek }) {
  const span = createElement('span', 'week-num');
  if (isoWeek) {
    const { week, isoYear } = isoWeek;
    span.textContent = `S${String(week).padStart(2, '0')}${isoYear === year ? '' : ` (${isoYear})`}`;
    span.title = `Semaine ISO ${week}, année ISO ${isoYear}`;
  }
  return span;
}

/**
 * Zones without holidays keep an empty lane, so that a zone is always at the same place.
 * @param {ZonePeriod[]} zonePeriods
 */
function renderZoneBars(zonePeriods) {
  const bars = createElement('span', 'zone-bars', ...zonePeriods.map(({ zone, period }) =>
    createElement('span', period ? `zone-bar zone-${zone.toLowerCase()}` : 'zone-bar')));
  bars.setAttribute('aria-hidden', 'true');
  return bars;
}

/**
 * Mobile only: there is no tooltip on a touch screen to name the holidays.
 * @param {HolidaySummary[]} holidays
 */
function renderMonthHolidays(holidays) {
  return createElement('ul', 'month-holidays', ...holidays.map(holiday => {
    const { description, startDate, zones } = holiday;
    const lastDay = getLastDay(holiday);
    const start = formatDayMonth(startDate);
    return createElement('li', '',
      createElement('span', 'month-holiday-zones', ...zones.flatMap(zone => [renderZoneDot(zone), zone])),
      createElement('span', 'month-holiday-name', description),
      createElement('span', 'month-holiday-dates',
        startDate === lastDay ? start : `${start} → ${formatDayMonth(lastDay)}`)
    );
  }));
}

/** @param {string} zone */
function renderZoneDot(zone) {
  const dot = createElement('span', `zone-dot zone-${zone.toLowerCase()}`);
  dot.setAttribute('aria-hidden', 'true');
  return dot;
}

/** @param {string} dateStr */
function formatDayMonth(dateStr) {
  const [, month, day] = dateStr.split('-');
  return `${day}/${month}`;
}
