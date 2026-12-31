// Checks that the official APIs still answer in the format the application expects:
//   node scripts/check-apis.js [report.md]
// Exit code 1 on failure. The report is only written when the format changed, not when an
// API is just down.
import { writeFileSync } from 'fs';
import { getPublicHolidaysUrl, getSchoolHolidaysUrl } from '../src/js/api.js';
import { checkPublicHolidays, checkSchoolHolidays } from './api-format.js';

const ATTEMPTS = 3;
const RETRY_DELAY_MS = 20_000;

const year = new Date().getFullYear();
const checks = [
  { name: `Jours fériés ${year}`, url: getPublicHolidaysUrl(year), check: body => checkPublicHolidays(body, year) },
  // The same requests as the application, with and without the zone filter.
  ...['A', 'B', 'C', 'all'].map(zone => ({
    name: `Vacances scolaires ${year}, ${zone === 'all' ? 'toutes zones' : `zone ${zone}`}`,
    url: getSchoolHolidaysUrl(year - 1, year, zone),
    check: checkSchoolHolidays
  }))
];

const report = [];
let failed = false;
for (const { name, url, check } of checks) {
  try {
    const problems = await findProblems(url, check);
    console.log(`${problems.length === 0 ? 'OK     ' : 'FORMAT '} ${name}`);
    problems.forEach(problem => console.log(`        ${problem}`));
    if (problems.length > 0) {
      failed = true;
      report.push(`### ${name}`, `Requête : ${url.replaceAll(' ', '%20')}`, problems.slice(0, 20).map(p => `- ${p}`).join('\n'));
    }
  } catch (error) {
    failed = true;
    console.log(`PANNE   ${name} : ${error.message}`);
  }
}

const reportFile = process.argv[2];
if (reportFile && report.length > 0) writeFileSync(reportFile, `${report.join('\n\n')}\n`);
process.exitCode = failed ? 1 : 0;

async function findProblems(url, check) {
  const res = await fetchWithRetries(url);
  if (res.status !== 200) return [`Réponse HTTP ${res.status} au lieu de 200.`];

  const problems = [];
  // The browser calls the API directly: without this header, it would block the answer.
  if (res.headers.get('access-control-allow-origin') !== '*') {
    problems.push('L\'en-tête `Access-Control-Allow-Origin: *` est absent : les navigateurs bloqueront la réponse.');
  }
  let body;
  try {
    body = JSON.parse(await res.text());
  } catch {
    return [...problems, 'La réponse n\'est pas du JSON.'];
  }
  return [...problems, ...check(body)];
}

// Throws when the API is down: network error, server error or too many requests.
async function fetchWithRetries(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { origin: 'https://example.org' }, signal: AbortSignal.timeout(30_000) });
      if (res.status >= 500 || res.status === 429) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}
