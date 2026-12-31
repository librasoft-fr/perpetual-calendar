import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchPublicHolidays, fetchSchoolHolidays, clearCaches } from '../../src/js/api.js';
import { findHolidayPeriod } from '../../src/js/zones.js';

beforeEach(() => {
  clearCaches();
  vi.restoreAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('fetchPublicHolidays', () => {
  it('returns holidays on 200 response', async () => {
    const mockData = {
      '2026-01-01': "Jour de l'an",
      '2026-05-01': 'Fête du Travail',
      '2026-07-14': 'Fête nationale',
      '2026-12-25': 'Jour de Noël'
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(mockData)
    }));

    const result = await fetchPublicHolidays(2026);
    expect(result.available).toBe(true);
    expect(result.holidays.get('2026-01-01')).toBe("Jour de l'an");
    expect(result.holidays.get('2026-12-25')).toBe('Jour de Noël');
  });

  it('handles 404 (year not covered)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 404
    }));

    const result = await fetchPublicHolidays(1900);
    expect(result.available).toBe(false);
    expect(result.holidays.size).toBe(0);
  });

  it('handles network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const result = await fetchPublicHolidays(2026);
    expect(result.available).toBe(false);
  });

  it('tries again after a network error', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) }));

    expect((await fetchPublicHolidays(2026)).available).toBe(false);
    expect((await fetchPublicHolidays(2026)).available).toBe(true);
  });

  it('handles non-404 HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500
    }));

    const result = await fetchPublicHolidays(2026);
    expect(result.available).toBe(false);
  });

  it('caches successful results', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ '2026-01-01': "Jour de l'an" })
    });
    vi.stubGlobal('fetch', mockFetch);

    await fetchPublicHolidays(2026);
    await fetchPublicHolidays(2026);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('caches 404 results', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404
    });
    vi.stubGlobal('fetch', mockFetch);

    await fetchPublicHolidays(1900);
    await fetchPublicHolidays(1900);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

describe('fetchSchoolHolidays', () => {
  it('returns deduplicated periods with real API field format', async () => {
    const mockRecords = [
      {
        description: 'Vacances de Noël',
        population: '-',
        start_date: '2026-12-18T23:00:00+00:00',
        end_date: '2027-01-03T23:00:00+00:00',
        zones: 'Zone A',
        location: 'Bordeaux',
        annee_scolaire: '2026-2027'
      },
      {
        description: 'Vacances de Noël',
        population: '-',
        start_date: '2026-12-18T23:00:00+00:00',
        end_date: '2027-01-03T23:00:00+00:00',
        zones: 'Zone A',
        location: 'Lyon',
        annee_scolaire: '2026-2027'
      }
    ];

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: mockRecords })
    }));

    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result.available).toBe(true);
    expect(result.periods).toHaveLength(1);
    expect(result.periods[0].description).toBe('Vacances de Noël');
    expect(result.periods[0].zone).toBe('A');
    expect(result.periods[0].locations).toEqual(['Bordeaux', 'Lyon']);
  });

  it('does not filter on population field', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: [] })
    });
    vi.stubGlobal('fetch', mockFetch);

    await fetchSchoolHolidays(2026, 2027, 'A');
    const calledUrl = mockFetch.mock.calls[0][0];
    expect(calledUrl).not.toContain('population');
  });

  it('sends zones with "Zone " prefix in query', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: [] })
    });
    vi.stubGlobal('fetch', mockFetch);

    await fetchSchoolHolidays(2026, 2027, 'A');
    const calledUrl = mockFetch.mock.calls[0][0];
    expect(calledUrl).toContain('Zone+A');
  });

  it('handles pagination', async () => {
    const page1 = Array(100).fill({
      description: 'Vacances',
      population: '-',
      start_date: '2026-02-01T23:00:00+00:00',
      end_date: '2026-02-15T23:00:00+00:00',
      zones: 'Zone A',
      location: 'Paris',
      annee_scolaire: '2025-2026'
    });
    const page2 = [{
      description: 'Vacances de Pâques',
      population: '-',
      start_date: '2026-04-01T22:00:00+00:00',
      end_date: '2026-04-15T22:00:00+00:00',
      zones: 'Zone A',
      location: 'Paris',
      annee_scolaire: '2025-2026'
    }];

    let callCount = 0;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => {
      callCount++;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: callCount === 1 ? page1 : page2 })
      });
    }));

    const result = await fetchSchoolHolidays(2025, 2026, 'A');
    expect(result.available).toBe(true);
    expect(callCount).toBe(2);
  });

  it('handles network error on first page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result.available).toBe(false);
  });

  it.each([
    ['no list of results', { records: [] }],
    ['records without dates', { results: [{ description: 'Vacances de Noël', zones: 'Zone A' }] }]
  ])('reports the data as unavailable when the format changes: %s', async (_, body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) }));

    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result).toEqual({ available: false, partial: false, periods: [] });
  });

  it('asks for each school year once, without zone filter for all zones', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ results: [] }) });
    vi.stubGlobal('fetch', mockFetch);

    await fetchSchoolHolidays(2025, 2026, 'all');
    expect(new URL(mockFetch.mock.calls[0][0]).searchParams.get('where'))
      .toBe('(annee_scolaire="2025-2026" OR annee_scolaire="2026-2027")');
  });

  it('keeps partial data when a later page fails', async () => {
    const page1 = Array(100).fill({
      description: 'Vacances de Noël',
      start_date: '2026-12-18T23:00:00+00:00',
      end_date: '2027-01-03T23:00:00+00:00',
      zones: 'Zone A',
      location: 'Paris',
      annee_scolaire: '2026-2027'
    });

    let callCount = 0;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ results: page1 })
        });
      }
      return Promise.reject(new Error('Network error'));
    }));

    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result.available).toBe(true);
    expect(result.partial).toBe(true);
    expect(result.periods.length).toBeGreaterThan(0);
    expect(result.periods[0].description).toBe('Vacances de Noël');
  });

  it('does not cache partial results', async () => {
    const page1 = Array(100).fill({
      description: 'Vacances de Noël',
      start_date: '2026-12-18T23:00:00+00:00',
      end_date: '2027-01-03T23:00:00+00:00',
      zones: 'Zone A',
      location: 'Paris',
      annee_scolaire: '2026-2027'
    });

    let callCount = 0;
    const mockFetch = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount <= 1) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ results: page1 })
        });
      }
      if (callCount === 2) {
        return Promise.reject(new Error('Network error'));
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: [page1[0]] })
      });
    });
    vi.stubGlobal('fetch', mockFetch);

    const result1 = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result1.partial).toBe(true);

    const result2 = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result2.partial).toBe(false);
    expect(mockFetch.mock.calls.length).toBeGreaterThan(2);
  });
});

describe('end-to-end: fetchSchoolHolidays converts UTC timestamps to Paris dates', () => {
  it('Toussaint timestamps are converted to correct Paris dates', async () => {
    const mockRecords = [{
      description: 'Vacances de la Toussaint',
      population: '-',
      start_date: '2026-10-16T22:00:00+00:00',
      end_date: '2026-11-01T23:00:00+00:00',
      zones: 'Zone A',
      location: 'Bordeaux',
      annee_scolaire: '2026-2027'
    }];

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ results: mockRecords })
    }));

    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    const toussaint = result.periods[0];
    expect(toussaint.startDate).toBe('2026-10-17');
    expect(toussaint.endDate).toBe('2026-11-02');

    expect(findHolidayPeriod('2026-10-16', result.periods)).toBeNull();
    expect(findHolidayPeriod('2026-10-17', result.periods)).not.toBeNull();
    expect(findHolidayPeriod('2026-11-01', result.periods)).not.toBeNull();
    expect(findHolidayPeriod('2026-11-02', result.periods)).toBeNull();
  });
});

describe('real API call', () => {
  let hasNetwork = true;

  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    clearCaches();
    try {
      const res = await fetch('https://calendrier.api.gouv.fr/jours-feries/metropole/2026.json', { signal: AbortSignal.timeout(5000) });
      hasNetwork = res.ok;
    } catch {
      hasNetwork = false;
    }
    clearCaches();
  });

  it('fetches school holidays from real API for 2026-2027 Zone A', async ({ skip }) => {
    if (!hasNetwork) skip();
    const result = await fetchSchoolHolidays(2026, 2027, 'A');
    expect(result.available).toBe(true);
    expect(result.periods.length).toBeGreaterThan(0);

    const toussaint = result.periods.find(p => p.description.includes('Toussaint'));
    expect(toussaint).toBeDefined();
    expect(toussaint.startDate).toBe('2026-10-17');
    expect(toussaint.endDate).toBe('2026-11-02');
    expect(toussaint.zone).toBe('A');
  }, 15000);

  it('fetches public holidays from real API for 2026', async ({ skip }) => {
    if (!hasNetwork) skip();
    const result = await fetchPublicHolidays(2026);
    expect(result.available).toBe(true);
    expect(result.holidays.get('2026-01-01')).toBe('1er janvier');
    expect(result.holidays.get('2026-12-25')).toBe('Jour de Noël');
  }, 15000);
});
