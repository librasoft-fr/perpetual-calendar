import { describe, it, expect } from 'vitest';
import { checkPublicHolidays, checkSchoolHolidays } from '../../scripts/api-format.js';

describe('checkPublicHolidays', () => {
  const valid = { '2026-01-01': '1er janvier', '2026-12-25': 'Jour de Noël' };

  it('accepts the current format', () => {
    expect(checkPublicHolidays(valid, 2026)).toEqual([]);
  });

  it.each([
    ['a list instead of an object', [{ date: '2026-01-01' }], 'objet'],
    ['another date format', { ...valid, '14/07/2026': '14 juillet' }, 'Date inattendue'],
    ['another year', { ...valid, '2025-07-14': '14 juillet' }, 'Date inattendue'],
    ['names replaced by objects', { ...valid, '2026-07-14': { nom: '14 juillet' } }, 'Nom inattendu'],
    ['missing holidays', { '2026-01-01': '1er janvier' }, 'absent : 2026-12-25']
  ])('reports %s', (_, body, message) => {
    expect(checkPublicHolidays(body, 2026).join()).toContain(message);
  });
});

describe('checkSchoolHolidays', () => {
  const record = {
    description: 'Vacances de Noël', population: '-', location: 'Besançon', zones: 'Zone A',
    start_date: '2026-12-18T23:00:00+00:00', end_date: '2027-01-03T23:00:00+00:00', annee_scolaire: '2026-2027'
  };

  it('accepts the current format', () => {
    expect(checkSchoolHolidays({ total_count: 1, results: [record] })).toEqual([]);
  });

  it.each([
    ['a missing list', { records: [record] }, 'results'],
    ['an empty list', { results: [] }, 'Aucune période'],
    ['a renamed field', { results: [{ ...record, zones: undefined, zone: 'Zone A' }] }, 'zones'],
    ['a missing date', { results: [{ ...record, end_date: null }] }, 'end_date'],
    ['another date format', { results: [{ ...record, start_date: '18/12/2026' }] }, 'start_date'],
    ['swapped dates', { results: [{ ...record, start_date: record.end_date, end_date: record.start_date }] }, 'finit avant']
  ])('reports %s', (_, body, message) => {
    expect(checkSchoolHolidays(body).join()).toContain(message);
  });

  it('reports the same problem once', () => {
    const broken = { ...record, location: null };
    expect(checkSchoolHolidays({ results: [broken, broken] })).toHaveLength(1);
  });
});
