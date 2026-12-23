import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chineseNewYear } from './chineseNewYear.ts';

test('Chinese New Year lookup includes verified HKO dates and does not extrapolate', () => {
  // HKO text tables, including 2030 where older folk calendars may differ.
  for (const [year, mmdd] of [
    [2026, 217],
    [2030, 203],
    [2031, 123],
    [2050, 123],
    [2072, 219],
    [2100, 209],
  ] as const)
    assert.equal(chineseNewYear[year], mmdd);
  assert.equal(chineseNewYear[2025], undefined);
  assert.equal(chineseNewYear[2101], undefined);
  assert.equal(Object.keys(chineseNewYear).length, 75);
});
