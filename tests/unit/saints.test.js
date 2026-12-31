import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { loadSaints, getSaintName, clearSaintsCache } from '../../src/js/saints.js';

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

describe('saints.json data quality', () => {
  let data;

  beforeEach(() => {
    const raw = readFileSync(resolve('src/data/saints.json'), 'utf-8');
    data = JSON.parse(raw);
  });

  it('covers all 366 days (including Feb 29)', () => {
    let count = 0;
    const missing = [];
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= DAYS_IN_MONTH[m - 1]; d++) {
        const name = data[String(m)]?.[String(d)];
        if (name && name.trim()) {
          count++;
        } else {
          missing.push(`${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`);
        }
      }
    }
    expect(missing).toEqual([]);
    expect(count).toBe(366);
  });

  it('contains no corrupted encoding (mojibake patterns)', () => {
    const mojibakeRe = /à[^\sa-zA-ZéèêëàâäùûüôöîïçœæÉÈÊËÀÂÄÙÛÜÔÖÎÏÇŒÆ-]|Ã[^\s]|Â[^\s]/;
    const corrupted = [];
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= DAYS_IN_MONTH[m - 1]; d++) {
        const name = data[String(m)]?.[String(d)] || '';
        if (mojibakeRe.test(name)) {
          corrupted.push(`${d}/${m}: ${name}`);
        }
      }
    }
    expect(corrupted).toEqual([]);
  });

  it('all names are non-empty trimmed strings', () => {
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= DAYS_IN_MONTH[m - 1]; d++) {
        const name = data[String(m)]?.[String(d)];
        expect(name).toBeTruthy();
        expect(name).toBe(name.trim());
      }
    }
  });

  it('Feb 29 has a valid entry', () => {
    expect(data['2']['29']).toBeTruthy();
    expect(data['2']['29'].length).toBeGreaterThan(0);
  });
});

describe('saints module', () => {
  beforeEach(() => {
    clearSaintsCache();
    vi.restoreAllMocks();
  });

  it('loadSaints fetches and caches data', async () => {
    const mockData = { '1': { '1': "Jour de l'an" } };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData)
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await loadSaints();
    expect(result).toEqual(mockData);

    await loadSaints();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('getSaintName returns name for valid month/day', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ '1': { '1': "Jour de l'an", '2': 'St Basile' } })
    }));

    await loadSaints();
    expect(getSaintName(0, 1)).toBe("Jour de l'an");
    expect(getSaintName(0, 2)).toBe('St Basile');
  });

  it('getSaintName returns null for missing day', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ '1': { '1': 'Test' } })
    }));

    await loadSaints();
    expect(getSaintName(0, 32)).toBeNull();
  });

  it('getSaintName returns null before data is loaded', () => {
    expect(getSaintName(0, 1)).toBeNull();
  });

  it('handles fetch failure gracefully', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const result = await loadSaints();
    expect(result).toEqual({});
    expect(getSaintName(0, 1)).toBeNull();
  });
});
