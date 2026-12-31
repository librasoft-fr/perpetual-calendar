import { getPreviousDay } from './calendar.js';

/** @import { HolidayPeriod } from './api.js' */

/** @typedef {{ zone: string, period: HolidayPeriod | null }} ZonePeriod */

/** @typedef {{ description: string, startDate: string, endDate: string, zones: string[] }} HolidaySummary */

export const ZONES = ['A', 'B', 'C'];

/** @param {string} selectedZone  "A", "B", "C" or "all". */
export function getDisplayedZones(selectedZone) {
  return selectedZone === 'all' ? ZONES : [selectedZone];
}

/**
 * The end date is the day classes resume, except for one-day periods (start = end).
 * @param {{ startDate: string, endDate: string }} period
 */
export function getLastDay({ startDate, endDate }) {
  return startDate === endDate ? endDate : getPreviousDay(endDate);
}

/**
 * @param {string} dateStr
 * @param {HolidayPeriod[]} periods
 */
export function findHolidayPeriod(dateStr, periods) {
  return periods.find(p => dateStr >= p.startDate && dateStr <= getLastDay(p)) || null;
}

/**
 * @param {HolidayPeriod[]} periods
 * @param {string} firstDay
 * @param {string} lastDay
 */
export function filterPeriodsBetween(periods, firstDay, lastDay) {
  return periods.filter(p => p.startDate <= lastDay && getLastDay(p) >= firstDay);
}

/**
 * One entry per displayed zone, in a fixed order, so that each zone keeps its own lane.
 * @param {string} dateStr
 * @param {HolidayPeriod[]} periods
 * @param {string[]} zones
 * @returns {ZonePeriod[]}
 */
export function getZonePeriodsForDate(dateStr, periods, zones) {
  return zones.map(zone => ({
    zone,
    period: findHolidayPeriod(dateStr, periods.filter(p => p.zone === zone))
  }));
}

/**
 * "Vacances de Noël (zones A, B, C)" — zones sharing the same holiday are grouped.
 * @param {ZonePeriod[]} zonePeriods
 */
export function describeZonePeriods(zonePeriods) {
  /** @type {Map<string, string[]>} */
  const byDescription = new Map();
  for (const { zone, period } of zonePeriods) {
    if (!period) continue;
    const zones = byDescription.get(period.description) || [];
    byDescription.set(period.description, [...zones, zone]);
  }
  return [...byDescription].map(([description, zones]) =>
    `${description} (zone${zones.length > 1 ? 's' : ''} ${zones.join(', ')})`
  );
}

/** @param {HolidayPeriod[]} periods */
export function getAcademies(periods) {
  const names = new Set(periods.flatMap(p => p.locations));
  return [...names].sort((a, b) => a.localeCompare(b, 'fr'));
}

/**
 * Holidays of a month, zones with the same dates being grouped. The summer has one period
 * for pupils and one for teachers, starting the same day: only the longest is kept.
 * @param {HolidayPeriod[]} periods
 * @param {string[]} zones
 * @param {string} firstDay
 * @param {string} lastDay
 */
export function summarizeHolidays(periods, zones, firstDay, lastDay) {
  /** @type {HolidaySummary[]} */
  const summary = [];
  for (const zone of zones) {
    /** @type {Map<string, HolidayPeriod>} */
    const byStart = new Map();
    for (const p of filterPeriodsBetween(periods.filter(p => p.zone === zone), firstDay, lastDay)) {
      const known = byStart.get(p.startDate);
      if (!known || p.endDate > known.endDate) byStart.set(p.startDate, p);
    }
    for (const { description, startDate, endDate } of byStart.values()) {
      const same = summary.find(h =>
        h.description === description && h.startDate === startDate && h.endDate === endDate);
      if (same) same.zones.push(zone);
      else summary.push({ description, startDate, endDate, zones: [zone] });
    }
  }
  return summary.sort((a, b) => a.startDate.localeCompare(b.startDate));
}
