import { describe, it, expect } from 'vitest';
import {
  getDisplayedZones, findHolidayPeriod, getZonePeriodsForDate, describeZonePeriods, filterPeriodsBetween, getAcademies,
  getLastDay, summarizeHolidays
} from '../../src/js/zones.js';

const winter = (zone, startDate, endDate, locations = []) =>
  ({ description: "Vacances d'Hiver", zone, startDate, endDate, locations });

const periods = [
  winter('C', '2027-02-06', '2027-02-22', ['Paris', 'Créteil']),
  winter('A', '2027-02-13', '2027-03-01', ['Lyon', 'Besançon']),
  winter('B', '2027-02-20', '2027-03-08', ['Lille']),
  winter('Corse', '2027-02-13', '2027-03-01', ['Corse'])
];

const zonesOn = (date) =>
  getZonePeriodsForDate(date, periods, ['A', 'B', 'C']).filter(z => z.period).map(z => z.zone);

describe('getDisplayedZones', () => {
  it('returns one zone, or the three of them', () => {
    expect(getDisplayedZones('B')).toEqual(['B']);
    expect(getDisplayedZones('all')).toEqual(['A', 'B', 'C']);
  });
});

describe('getZonePeriodsForDate', () => {
  it('tells which zones are on holiday when they overlap', () => {
    expect(zonesOn('2027-02-06')).toEqual(['C']);
    expect(zonesOn('2027-02-13')).toEqual(['A', 'C']);
    expect(zonesOn('2027-02-20')).toEqual(['A', 'B', 'C']);
    expect(zonesOn('2027-02-22')).toEqual(['A', 'B']);
    expect(zonesOn('2027-03-01')).toEqual(['B']);
    expect(zonesOn('2027-03-08')).toEqual([]);
  });

  it('keeps an entry for zones without holidays, in a fixed order', () => {
    const result = getZonePeriodsForDate('2027-02-06', periods, ['A', 'B', 'C']);
    expect(result.map(z => z.zone)).toEqual(['A', 'B', 'C']);
    expect(result[0].period).toBeNull();
  });
});

describe('describeZonePeriods', () => {
  it('groups zones sharing the same holiday', () => {
    const at = date => describeZonePeriods(getZonePeriodsForDate(date, periods, ['A', 'B', 'C']));
    expect(at('2027-02-20')).toEqual(["Vacances d'Hiver (zones A, B, C)"]);
    expect(at('2027-02-06')).toEqual(["Vacances d'Hiver (zone C)"]);
    expect(at('2027-04-01')).toEqual([]);
  });
});

describe('filterPeriodsBetween', () => {
  it('excludes a period whose return day is the first day', () => {
    expect(filterPeriodsBetween(periods, '2027-03-01', '2027-06-30').map(p => p.zone)).toEqual(['B']);
  });

  it('keeps a one-day period on the first day', () => {
    const bridge = { startDate: '2027-05-07', endDate: '2027-05-07' };
    expect(filterPeriodsBetween([bridge], '2027-05-07', '2027-05-31')).toEqual([bridge]);
  });
});

describe('getLastDay', () => {
  it('is the day before classes resume', () => {
    expect(getLastDay({ startDate: '2026-10-17', endDate: '2026-11-02' })).toBe('2026-11-01');
  });

  it('is the day itself for a one-day period', () => {
    expect(getLastDay({ startDate: '2027-05-07', endDate: '2027-05-07' })).toBe('2027-05-07');
  });
});

describe('summarizeHolidays', () => {
  const summer = (zone, endDate) =>
    ({ description: "Vacances d'Été", zone, startDate: '2027-07-03', endDate, locations: [] });

  it('groups zones with the same dates and keeps the longest summer period', () => {
    const list = ['A', 'B'].flatMap(z => [summer(z, '2027-09-01'), summer(z, '2027-09-02')]);
    expect(summarizeHolidays(list, ['A', 'B', 'C'], '2027-07-01', '2027-07-31')).toEqual([
      { description: "Vacances d'Été", startDate: '2027-07-03', endDate: '2027-09-02', zones: ['A', 'B'] }
    ]);
  });

  it('lists different dates separately, in date order, for the displayed zones only', () => {
    const zonesOf = zones => summarizeHolidays(periods, zones, '2027-02-01', '2027-02-28').map(h => h.zones);
    expect(zonesOf(['A', 'B', 'C'])).toEqual([['C'], ['A'], ['B']]);
    expect(zonesOf(['B'])).toEqual([['B']]);
  });
});

describe('getAcademies', () => {
  it('merges and sorts academies in French order', () => {
    const list = [{ locations: ['Orléans-Tours', 'Lille'] }, { locations: ['Lille', 'Évry', 'Nice'] }];
    expect(getAcademies(list)).toEqual(['Évry', 'Lille', 'Nice', 'Orléans-Tours']);
  });
});

describe('findHolidayPeriod', () => {
  const periods = [
    {
      description: 'Vacances de Noël',
      startDate: '2026-12-19',
      endDate: '2027-01-04',
      zone: 'A'
    },
    {
      description: "Vacances d'hiver",
      startDate: '2027-02-14',
      endDate: '2027-03-01',
      zone: 'A'
    }
  ];

  it('date within period returns the period', () => {
    const result = findHolidayPeriod('2026-12-25', periods);
    expect(result).not.toBeNull();
    expect(result.description).toBe('Vacances de Noël');
  });

  it('start date is inclusive', () => {
    const result = findHolidayPeriod('2026-12-19', periods);
    expect(result).not.toBeNull();
  });

  it('end date is EXCLUSIVE (return day is not a holiday)', () => {
    const result = findHolidayPeriod('2027-01-04', periods);
    expect(result).toBeNull();
  });

  it('day before end date is a holiday', () => {
    const result = findHolidayPeriod('2027-01-03', periods);
    expect(result).not.toBeNull();
  });

  it('one-day period (start = end) covers that day only', () => {
    const bridge = [{ description: "Pont de l'Ascension", startDate: '2027-05-07', endDate: '2027-05-07' }];
    expect(findHolidayPeriod('2027-05-06', bridge)).toBeNull();
    expect(findHolidayPeriod('2027-05-07', bridge)).toBe(bridge[0]);
    expect(findHolidayPeriod('2027-05-08', bridge)).toBeNull();
  });

  it('date outside all periods returns null', () => {
    const result = findHolidayPeriod('2026-11-15', periods);
    expect(result).toBeNull();
  });

  it('handles cross-year holiday (Christmas into January)', () => {
    const result = findHolidayPeriod('2027-01-02', periods);
    expect(result).not.toBeNull();
    expect(result.description).toBe('Vacances de Noël');
  });
});

describe('timezone boundary: Toussaint 2026-2027 Zone A', () => {
  const toussaintPeriods = [{
    description: 'Vacances de la Toussaint',
    startDate: '2026-10-17',
    endDate: '2026-11-02',
    zone: 'A'
  }];

  it('Oct 16 is NOT in Toussaint (day before start in Paris time)', () => {
    expect(findHolidayPeriod('2026-10-16', toussaintPeriods)).toBeNull();
  });

  it('Oct 17 IS in Toussaint (start date in Paris time)', () => {
    expect(findHolidayPeriod('2026-10-17', toussaintPeriods)).not.toBeNull();
  });

  it('Nov 1 IS in Toussaint (last day before exclusive end)', () => {
    expect(findHolidayPeriod('2026-11-01', toussaintPeriods)).not.toBeNull();
  });

  it('Nov 2 is NOT in Toussaint (exclusive end date in Paris time)', () => {
    expect(findHolidayPeriod('2026-11-02', toussaintPeriods)).toBeNull();
  });
});

describe('timezone boundary: Noël 2026-2027 Zone A', () => {
  const noelPeriods = [{
    description: 'Vacances de Noël',
    startDate: '2026-12-19',
    endDate: '2027-01-04',
    zone: 'A'
  }];

  it('Dec 18 is NOT in Christmas holidays', () => {
    expect(findHolidayPeriod('2026-12-18', noelPeriods)).toBeNull();
  });

  it('Dec 19 IS in Christmas holidays (start in Paris time)', () => {
    expect(findHolidayPeriod('2026-12-19', noelPeriods)).not.toBeNull();
  });

  it('Jan 3 IS in Christmas holidays (last day before exclusive end)', () => {
    expect(findHolidayPeriod('2027-01-03', noelPeriods)).not.toBeNull();
  });

  it('Jan 4 is NOT in Christmas holidays (exclusive end in Paris time)', () => {
    expect(findHolidayPeriod('2027-01-04', noelPeriods)).toBeNull();
  });
});
