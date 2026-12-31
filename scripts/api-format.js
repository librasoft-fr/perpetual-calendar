// What the application expects from the official APIs. Each function returns the list of
// problems found, in French because they end up in a GitHub issue. Empty: the format is fine.

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/;

/**
 * Expected: { "2026-01-01": "1er janvier", ... }
 * @param {unknown} body
 * @param {number} year
 * @returns {string[]}
 */
export function checkPublicHolidays(body, year) {
  if (!isObject(body)) return ['La réponse n\'est pas un objet « date → nom ».'];

  const problems = [];
  for (const [date, name] of Object.entries(body)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !date.startsWith(`${year}-`)) {
      problems.push(`Date inattendue : ${show(date)} (attendu : ${year}-MM-JJ).`);
    }
    if (!isText(name)) problems.push(`Nom inattendu pour ${date} : ${show(name)}.`);
  }
  for (const date of [`${year}-01-01`, `${year}-12-25`]) {
    if (!(date in body)) problems.push(`Jour férié absent : ${date}.`);
  }
  return problems;
}

/**
 * Expected: { "results": [{ "description", "start_date", "end_date", "zones", "location", "population" }] }
 * @param {unknown} body
 * @returns {string[]}
 */
export function checkSchoolHolidays(body) {
  if (!isObject(body) || !Array.isArray(body.results)) return ['Le tableau « results » est absent de la réponse.'];
  if (body.results.length === 0) return ['Aucune période renvoyée.'];

  const problems = new Set();
  for (const record of body.results) {
    if (!isObject(record)) {
      problems.add(`Période inattendue : ${show(record)}.`);
      continue;
    }
    for (const field of ['description', 'zones', 'location', 'population']) {
      if (!isText(record[field])) problems.add(`Champ « ${field} » absent ou inattendu : ${show(record[field])}.`);
    }
    for (const field of ['start_date', 'end_date']) {
      const value = record[field];
      if (!isText(value) || !TIMESTAMP.test(value) || Number.isNaN(Date.parse(value))) {
        problems.add(`Champ « ${field} » absent ou inattendu : ${show(value)}.`);
      }
    }
    if (String(record.start_date) > String(record.end_date)) {
      problems.add(`Période qui finit avant de commencer : ${show(record.start_date)} → ${show(record.end_date)}.`);
    }
  }
  return [...problems];
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is string}
 */
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** @param {unknown} value */
function show(value) {
  return `\`${(JSON.stringify(value) ?? 'absent').slice(0, 80)}\``;
}
