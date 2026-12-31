const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAY_ABBR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTH_NAMES = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];
const MONTH_ABBR = [
  'Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin',
  'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'
];
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

// The fr-CA locale writes dates as YYYY-MM-DD.
const parisFormatter = new Intl.DateTimeFormat('fr-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

// Everywhere in the application: months go from 0 to 11, days of the week from 0 (Monday)
// to 6 (Sunday), and dates are "YYYY-MM-DD" strings, which sort in chronological order.

/** @typedef {1 | 2} Semester */

/**
 * @typedef {object} Day
 * @property {number} day
 * @property {number} month
 * @property {number} year
 * @property {string} dayName
 * @property {string} dayAbbr
 * @property {string} dateStr
 * @property {boolean} isMonday
 * @property {boolean} isSaturday
 * @property {boolean} isSunday
 * @property {{ week: number, isoYear: number } | null} isoWeek  Only on Mondays, where it is shown.
 */

/** @param {number} year */
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * @param {number} year
 * @param {number} month
 */
export function getDaysInMonth(year, month) {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month === 1 && isLeapYear(year)) return 29;
  return days[month];
}

/**
 * Date.UTC() is not used because it reads the years 0-99 as 1900-1999.
 * @param {number} year
 * @param {number} month
 * @param {number} day
 */
function makeUTCDate(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

/**
 * @param {number} year
 * @param {number} month
 * @param {number} day
 */
export function getDayOfWeek(year, month, day) {
  return (makeUTCDate(year, month, day).getUTCDay() + 6) % 7;
}

/** @param {number} month */
export function getMonthName(month) {
  return MONTH_NAMES[month];
}

/** @param {number} month */
export function getMonthAbbr(month) {
  return MONTH_ABBR[month];
}

/**
 * ISO 8601: a week belongs to the year of its Thursday, and week 1 has the first Thursday.
 * @param {number} year
 * @param {number} month
 * @param {number} day
 */
export function getISOWeekData(year, month, day) {
  const thursday = makeUTCDate(year, month, day - getDayOfWeek(year, month, day) + 3);
  const isoYear = thursday.getUTCFullYear();
  const sinceJanuary1 = thursday.getTime() - makeUTCDate(isoYear, 0, 1).getTime();
  return { week: Math.floor(sinceJanuary1 / MS_PER_WEEK) + 1, isoYear };
}

/** @param {string} dateStr */
export function getPreviousDay(dateStr) {
  const date = new Date(dateStr);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** @param {Semester} semester */
export function getSemesterMonths(semester) {
  return semester === 1 ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11];
}

/**
 * @param {number} year
 * @param {Semester} semester
 */
export function getSemesterLabel(year, semester) {
  const months = getSemesterMonths(semester);
  return `${MONTH_NAMES[months[0]]} – ${MONTH_NAMES[months[5]]} ${year}`;
}

/**
 * @param {number} year
 * @param {number} month
 * @param {number} day
 */
export function dateToString(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

/** @param {string | number} timestamp */
export function toParisDate(timestamp) {
  return parisFormatter.format(new Date(timestamp));
}

export function getTodayParis() {
  return toParisDate(Date.now());
}

/** @returns {{ year: number, semester: Semester }} */
export function getTodaySemester() {
  const [year, month] = getTodayParis().split('-').map(Number);
  return { year, semester: month <= 6 ? 1 : 2 };
}

/**
 * @param {number} year
 * @param {number} month
 * @returns {Day[]}
 */
export function generateMonthDays(year, month) {
  const days = [];
  for (let day = 1; day <= getDaysInMonth(year, month); day++) {
    const dayOfWeek = getDayOfWeek(year, month, day);
    const isMonday = dayOfWeek === 0;
    days.push({
      day,
      month,
      year,
      dayName: DAY_NAMES[dayOfWeek],
      dayAbbr: DAY_ABBR[dayOfWeek],
      dateStr: dateToString(year, month, day),
      isMonday,
      isSaturday: dayOfWeek === 5,
      isSunday: dayOfWeek === 6,
      isoWeek: isMonday ? getISOWeekData(year, month, day) : null
    });
  }
  return days;
}
