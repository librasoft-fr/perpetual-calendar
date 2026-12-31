import { dateToString, getDaysInMonth, getSemesterMonths } from './calendar.js';
import { createElement, getElement } from './dom.js';
import { ZONES, filterPeriodsBetween, getAcademies, getDisplayedZones, getLastDay } from './zones.js';

/** @import { HolidayPeriod } from './api.js' */
/** @import { OfficialData, State } from './app.js' */

/**
 * @param {State} state
 * @param {OfficialData} data
 */
export function renderHolidayPanel({ year, semester, zone }, { publicHolidays, schoolHolidays }) {
  const panel = getElement('holiday-panel');
  panel.replaceChildren();

  if (!publicHolidays.available) {
    panel.append(renderWarning('Jours fériés : données officielles indisponibles pour cette période.'));
  }
  if (!schoolHolidays.available) {
    panel.append(renderWarning('Vacances scolaires : données officielles indisponibles pour cette période.'));
  } else if (schoolHolidays.partial) {
    panel.append(renderWarning('Vacances scolaires : données potentiellement incomplètes (erreur réseau lors du chargement).'));
  }

  const months = getSemesterMonths(semester);
  const lastMonth = months[5];
  const firstDay = dateToString(year, months[0], 1);
  const lastDay = dateToString(year, lastMonth, getDaysInMonth(year, lastMonth));

  const holidays = [...publicHolidays.holidays].filter(([date]) => date >= firstDay && date <= lastDay);
  if (holidays.length > 0) panel.append(renderPublicHolidays(holidays));

  const periods = filterPeriodsBetween(schoolHolidays.periods, firstDay, lastDay);
  if (periods.length > 0) {
    panel.append(renderSchoolHolidays(periods, getDisplayedZones(zone)));
  } else if (schoolHolidays.available && schoolHolidays.periods.length === 0) {
    panel.append(createElement('p', 'api-warning', 'Aucune période de vacances scolaires publiée pour cette période.'));
  }
}

/** @param {string} text */
function renderWarning(text) {
  const warning = createElement('p', 'api-warning', text);
  warning.setAttribute('role', 'alert');
  return warning;
}

/** @param {[date: string, name: string][]} holidays */
function renderPublicHolidays(holidays) {
  const items = holidays
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, name]) => createElement('li', '', `${formatDate(date)} — ${name}`));
  return createElement('div', 'panel-section',
    createElement('h3', '', 'Jours fériés (métropole)'),
    createElement('ul', '', ...items)
  );
}

/**
 * @param {HolidayPeriod[]} periods
 * @param {string[]} zones
 */
function renderSchoolHolidays(periods, zones) {
  const cards = createElement('div', 'zone-cards');
  for (const zone of zones) {
    const zonePeriods = periods.filter(p => p.zone === zone);
    if (zonePeriods.length > 0) cards.append(renderZoneCard(zone, zonePeriods));
  }
  const section = createElement('div', 'panel-section', createElement('h3', '', 'Vacances scolaires par zone'), cards);

  const otherPeriods = periods.filter(p => !ZONES.includes(p.zone));
  if (otherPeriods.length > 0) {
    section.append(createElement('details', 'other-territories',
      createElement('summary', '', 'Corse et outre-mer'),
      createElement('ul', '', ...otherPeriods.map(p => createElement('li', '', `${p.zone} — ${describePeriod(p)}`)))
    ));
  }
  return section;
}

/**
 * @param {string} zone
 * @param {HolidayPeriod[]} periods
 */
function renderZoneCard(zone, periods) {
  return createElement('article', `zone-card zone-${zone.toLowerCase()}`,
    createElement('h4', '', `Zone ${zone}`),
    createElement('p', 'zone-academies', `Académies : ${getAcademies(periods).join(', ')}`),
    createElement('ul', '', ...periods.map(p => createElement('li', '', describePeriod(p))))
  );
}

/** @param {HolidayPeriod} period */
function describePeriod(period) {
  const { description, population, startDate } = period;
  const who = population ? ` (${population.toLowerCase()})` : '';
  const lastDay = getLastDay(period);
  const start = formatDate(startDate);
  const dates = startDate === lastDay ? start : `${start}\u00a0→\u00a0${formatDate(lastDay)}`;
  return `${description}${who} : ${dates}`;
}

/** @param {string} dateStr */
function formatDate(dateStr) {
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}
