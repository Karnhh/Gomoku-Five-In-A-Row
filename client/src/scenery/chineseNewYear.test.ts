import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chineseNewYear } from './chineseNewYear.ts';

test('Chinese New Year lookup includes verified HKO dates and does not extrapolate', () => {
  // HKO text tables, including 2030 where older folk calendars may differ.
  for (const [year, month, day] of [
    [2026, 2, 17],
    [2030, 2, 3],
    [2031, 1, 23],
    [2050, 1, 23],
    [2072, 2, 19],
    [2100, 2, 9],
  ] as const) {
    assert.deepEqual(chineseNewYear(year), [month, day]);
  }
  assert.equal(chineseNewYear(2025), undefined);
  assert.equal(chineseNewYear(2101), undefined);
  for (let year = 2026; year <= 2100; year++) assert.ok(chineseNewYear(year), String(year));
});
