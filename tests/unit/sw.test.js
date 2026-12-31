import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';

describe('service worker', () => {
  it('caches every module, or the application would not open offline', () => {
    const cached = readFileSync('src/sw.js', 'utf-8').match(/'\/js\/[^']+'/g).map(path => path.slice(5, -1));
    expect(cached).toEqual(readdirSync('src/js').sort());
  });
});
