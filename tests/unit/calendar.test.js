import { describe, it, expect } from 'vitest';
import {
  isLeapYear, getDaysInMonth, getDayOfWeek, getISOWeekData, getMonthName,
  getSemesterMonths, getSemesterLabel, dateToString, generateMonthDays, getPreviousDay, toParisDate
} from '../../src/js/calendar.js';

describe('isLeapYear', () => {
  it('2024 is a leap year', () => expect(isLeapYear(2024)).toBe(true));
  it('2026 is not a leap year', () => expect(isLeapYear(2026)).toBe(false));
  it('2000 is a leap year (divisible by 400)', () => expect(isLeapYear(2000)).toBe(true));
  it('1900 is NOT a leap year (divisible by 100 but not 400)', () => expect(isLeapYear(1900)).toBe(false));
  it('2100 is NOT a leap year', () => expect(isLeapYear(2100)).toBe(false));
  it('1600 is a leap year', () => expect(isLeapYear(1600)).toBe(true));
});

describe('getDaysInMonth', () => {
  it('January has 31 days', () => expect(getDaysInMonth(2026, 0)).toBe(31));
  it('February 2024 (leap) has 29 days', () => expect(getDaysInMonth(2024, 1)).toBe(29));
  it('February 2026 (non-leap) has 28 days', () => expect(getDaysInMonth(2026, 1)).toBe(28));
  it('February 1900 (non-leap) has 28 days', () => expect(getDaysInMonth(1900, 1)).toBe(28));
  it('February 2000 (leap) has 29 days', () => expect(getDaysInMonth(2000, 1)).toBe(29));
  it('April has 30 days', () => expect(getDaysInMonth(2026, 3)).toBe(30));
  it('December has 31 days', () => expect(getDaysInMonth(2026, 11)).toBe(31));
});

describe('getPreviousDay', () => {
  it('stays in the month', () => expect(getPreviousDay('2027-03-08')).toBe('2027-03-07'));
  it('goes back over the end of February', () => expect(getPreviousDay('2028-03-01')).toBe('2028-02-29'));
  it('goes back over the new year', () => expect(getPreviousDay('2027-01-01')).toBe('2026-12-31'));
});

describe('getDayOfWeek', () => {
  // 0=Monday, 6=Sunday
  it('2026-09-27 is a Sunday', () => expect(getDayOfWeek(2026, 8, 27)).toBe(6));
  it('2020-12-28 is a Monday', () => expect(getDayOfWeek(2020, 11, 28)).toBe(0));
  it('2021-01-01 is a Friday', () => expect(getDayOfWeek(2021, 0, 1)).toBe(4));
  it('2021-01-04 is a Monday', () => expect(getDayOfWeek(2021, 0, 4)).toBe(0));
  it('2026-12-28 is a Monday', () => expect(getDayOfWeek(2026, 11, 28)).toBe(0));
  it('2027-01-01 is a Friday', () => expect(getDayOfWeek(2027, 0, 1)).toBe(4));
});

describe('getISOWeekData', () => {
  it('2020-12-28 (Monday) → 2020-W53', () => {
    const { week, isoYear } = getISOWeekData(2020, 11, 28);
    expect(week).toBe(53);
    expect(isoYear).toBe(2020);
  });

  it('2021-01-01 → 2020-W53 (ISO year differs from calendar year)', () => {
    const { week, isoYear } = getISOWeekData(2021, 0, 1);
    expect(week).toBe(53);
    expect(isoYear).toBe(2020);
  });

  it('2021-01-04 → 2021-W01', () => {
    const { week, isoYear } = getISOWeekData(2021, 0, 4);
    expect(week).toBe(1);
    expect(isoYear).toBe(2021);
  });

  it('2026-12-28 (Monday) → 2026-W53', () => {
    const { week, isoYear } = getISOWeekData(2026, 11, 28);
    expect(week).toBe(53);
    expect(isoYear).toBe(2026);
  });

  it('2027-01-01 → 2026-W53 (ISO year differs from calendar year)', () => {
    const { week, isoYear } = getISOWeekData(2027, 0, 1);
    expect(week).toBe(53);
    expect(isoYear).toBe(2026);
  });

  it('2026-01-01 → 2026-W01 (Thursday is Jan 1)', () => {
    const { week, isoYear } = getISOWeekData(2026, 0, 1);
    expect(week).toBe(1);
    expect(isoYear).toBe(2026);
  });

  it('2025-12-29 → 2025-W01 should be 2026-W01 (Monday of first week of 2026)', () => {
    const { week, isoYear } = getISOWeekData(2025, 11, 29);
    expect(week).toBe(1);
    expect(isoYear).toBe(2026);
  });

  it('2024-01-01 → 2024-W01', () => {
    const { week, isoYear } = getISOWeekData(2024, 0, 1);
    expect(week).toBe(1);
    expect(isoYear).toBe(2024);
  });

  it('2024-12-30 → 2025-W01 (Monday)', () => {
    const { week, isoYear } = getISOWeekData(2024, 11, 30);
    expect(week).toBe(1);
    expect(isoYear).toBe(2025);
  });
});

describe('semester days count', () => {
  it('2026 semesters total 365 days', () => {
    const s1 = getSemesterMonths(1).reduce((sum, m) => sum + getDaysInMonth(2026, m), 0);
    const s2 = getSemesterMonths(2).reduce((sum, m) => sum + getDaysInMonth(2026, m), 0);
    expect(s1 + s2).toBe(365);
  });

  it('2024 semesters total 366 days (leap year)', () => {
    const s1 = getSemesterMonths(1).reduce((sum, m) => sum + getDaysInMonth(2024, m), 0);
    const s2 = getSemesterMonths(2).reduce((sum, m) => sum + getDaysInMonth(2024, m), 0);
    expect(s1 + s2).toBe(366);
  });
});

describe('month names', () => {
  it('month 0 is Janvier', () => expect(getMonthName(0)).toBe('Janvier'));
  it('month 11 is Décembre', () => expect(getMonthName(11)).toBe('Décembre'));
});

describe('getSemesterMonths', () => {
  it('semester 1 = [0..5]', () => expect(getSemesterMonths(1)).toEqual([0, 1, 2, 3, 4, 5]));
  it('semester 2 = [6..11]', () => expect(getSemesterMonths(2)).toEqual([6, 7, 8, 9, 10, 11]));
});

describe('getSemesterLabel', () => {
  it('2026 S1', () => expect(getSemesterLabel(2026, 1)).toBe('Janvier – Juin 2026'));
  it('2026 S2', () => expect(getSemesterLabel(2026, 2)).toBe('Juillet – Décembre 2026'));
});

describe('dateToString', () => {
  it('formats correctly', () => expect(dateToString(2026, 0, 5)).toBe('2026-01-05'));
  it('formats December', () => expect(dateToString(2026, 11, 31)).toBe('2026-12-31'));
});

describe('generateMonthDays', () => {
  it('January 2026 has 31 days', () => {
    const days = generateMonthDays(2026, 0);
    expect(days).toHaveLength(31);
    expect(days[0].day).toBe(1);
    expect(days[30].day).toBe(31);
  });

  it('describes each day', () => {
    const [thursday, , saturday, sunday, monday] = generateMonthDays(2026, 0);
    expect(thursday).toEqual({
      day: 1, month: 0, year: 2026, dateStr: '2026-01-01', dayName: 'Jeudi', dayAbbr: 'Jeu',
      isMonday: false, isSaturday: false, isSunday: false, isoWeek: null
    });
    expect(saturday).toMatchObject({ dayName: 'Samedi', isSaturday: true, isSunday: false });
    expect(sunday).toMatchObject({ dayName: 'Dimanche', isSaturday: false, isSunday: true });
    expect(monday).toMatchObject({ dayName: 'Lundi', isMonday: true });
  });

  it('gives the ISO week on Mondays only', () => {
    const days = generateMonthDays(2026, 11);
    expect(days.filter(d => d.isoWeek).map(d => [d.day, d.isoWeek.week])).toEqual([[7, 50], [14, 51], [21, 52], [28, 53]]);
    expect(days.filter(d => d.isMonday && !d.isoWeek)).toEqual([]);
  });
});

describe('toParisDate', () => {
  it('converts UTC timestamp in CEST (summer time, UTC+2)', () => {
    expect(toParisDate('2026-10-16T22:00:00+00:00')).toBe('2026-10-17');
  });

  it('converts UTC timestamp in CET (winter time, UTC+1)', () => {
    expect(toParisDate('2026-11-01T23:00:00+00:00')).toBe('2026-11-02');
  });

  it('handles Christmas start (CET)', () => {
    expect(toParisDate('2026-12-18T23:00:00+00:00')).toBe('2026-12-19');
  });

  it('handles Christmas end (CET)', () => {
    expect(toParisDate('2027-01-03T23:00:00+00:00')).toBe('2027-01-04');
  });

  it('handles plain date string (no time component)', () => {
    expect(toParisDate('2026-05-15')).toBe('2026-05-15');
  });
});
