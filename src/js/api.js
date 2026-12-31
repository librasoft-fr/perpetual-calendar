import { toParisDate } from './calendar.js';

const PUBLIC_HOLIDAYS_URL = 'https://calendrier.api.gouv.fr/jours-feries/metropole';
const SCHOOL_HOLIDAYS_URL = 'https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records';
export const PAGE_SIZE = 100;

/**
 * @typedef {object} PublicHolidays
 * @property {boolean} available
 * @property {Map<string, string>} holidays  Names by date.
 */

/**
 * @typedef {object} HolidayPeriod
 * @property {string} description
 * @property {string} startDate
 * @property {string} endDate  Day classes resume, or the start date for a one-day period.
 * @property {string} zone  "A", "B", "C", or a territory such as "Corse".
 * @property {string} population  "Élèves", "Enseignants", or empty for everybody.
 * @property {string[]} locations  Academies.
 */

/**
 * @typedef {object} SchoolHolidays
 * @property {boolean} available
 * @property {boolean} partial  Some pages could not be loaded.
 * @property {HolidayPeriod[]} periods
 */

/** @typedef {Omit<HolidayPeriod, 'locations'> & { location: string }} HolidayRecord */

/** @type {Map<number, PublicHolidays>} */
const publicHolidayCache = new Map();
/** @type {Map<string, SchoolHolidays>} */
const schoolHolidayCache = new Map();

/** @param {number} year */
export function getPublicHolidaysUrl(year) {
  return `${PUBLIC_HOLIDAYS_URL}/${year}.json`;
}

/**
 * School years are named after the year they start in: 2026 is 2026-2027.
 * @param {number} firstSchoolYear
 * @param {number} lastSchoolYear
 * @param {string} zone  "A", "B", "C" or "all".
 * @param {number} [offset]
 */
export function getSchoolHolidaysUrl(firstSchoolYear, lastSchoolYear, zone, offset = 0) {
  const schoolYears = [];
  for (let year = firstSchoolYear; year <= lastSchoolYear; year++) {
    schoolYears.push(`annee_scolaire="${year}-${year + 1}"`);
  }
  let where = `(${schoolYears.join(' OR ')})`;
  if (zone !== 'all') where += ` AND zones="Zone ${zone}"`;

  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String(offset),
    where,
    order_by: 'start_date ASC'
  });
  return `${SCHOOL_HOLIDAYS_URL}?${params}`;
}

/**
 * @param {number} year
 * @returns {Promise<PublicHolidays>}
 */
export async function fetchPublicHolidays(year) {
  const cached = publicHolidayCache.get(year);
  if (cached) return cached;

  /** @type {PublicHolidays} */
  let result = { available: false, holidays: new Map() };
  try {
    const res = await fetch(getPublicHolidaysUrl(year));
    // 404: this year is not covered, there is no point in asking again.
    if (res.status !== 404) {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      result = { available: true, holidays: new Map(Object.entries(await res.json())) };
    }
    publicHolidayCache.set(year, result);
  } catch (error) {
    console.warn('Public holidays:', error);
  }
  return result;
}

/**
 * @param {number} firstSchoolYear
 * @param {number} lastSchoolYear
 * @param {string} zone  "A", "B", "C" or "all".
 * @returns {Promise<SchoolHolidays>}
 */
export async function fetchSchoolHolidays(firstSchoolYear, lastSchoolYear, zone) {
  const key = `${firstSchoolYear}-${lastSchoolYear}-${zone}`;
  const cached = schoolHolidayCache.get(key);
  if (cached) return cached;

  const { records, complete } = await fetchAllRecords(offset =>
    getSchoolHolidaysUrl(firstSchoolYear, lastSchoolYear, zone, offset));
  const result = {
    available: complete || records.length > 0,
    partial: !complete && records.length > 0,
    periods: groupByPeriod(records)
  };
  if (complete) schoolHolidayCache.set(key, result);
  return result;
}

/**
 * When a page fails, the records of the previous ones are kept.
 * @param {(offset: number) => string} getUrl
 */
async function fetchAllRecords(getUrl) {
  /** @type {HolidayRecord[]} */
  const records = [];
  try {
    while (true) {
      const res = await fetch(getUrl(records.length));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { results } = await res.json();
      records.push(...results.map(parseRecord));
      if (results.length < PAGE_SIZE) return { records, complete: true };
    }
  } catch (error) {
    console.warn('School holidays:', error);
    return { records, complete: false };
  }
}

/**
 * @param {Record<string, string>} record
 * @returns {HolidayRecord}
 */
function parseRecord(record) {
  return {
    description: record.description || '',
    startDate: toParisDate(record.start_date),
    endDate: toParisDate(record.end_date),
    zone: (record.zones || '').replace(/^Zone\s+/i, ''),
    population: record.population === '-' ? '' : record.population || '',
    location: record.location
  };
}

/**
 * The API has one record per academy: they are merged into one period with its locations.
 * @param {HolidayRecord[]} records
 */
function groupByPeriod(records) {
  /** @type {Map<string, HolidayPeriod>} */
  const periods = new Map();
  for (const { location, ...record } of records) {
    const key = Object.values(record).join('|');
    const period = periods.get(key) || { ...record, locations: [] };
    if (location && !period.locations.includes(location)) period.locations.push(location);
    periods.set(key, period);
  }
  return [...periods.values()].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function clearCaches() {
  publicHolidayCache.clear();
  schoolHolidayCache.clear();
}
