import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonFor, festivalFor, resolveScene, readPreview } from './calendar.ts';

test('local season boundaries including leap years', () => {
  for (const year of [2027, 2028]) {
    for (const [month, season, previous] of [
      [2, 'spring', 'winter'],
      [5, 'summer', 'spring'],
      [8, 'autumn', 'summer'],
      [11, 'winter', 'autumn'],
    ] as const) {
      assert.equal(seasonFor(new Date(year, month, 0, 23, 59)), previous);
      assert.equal(seasonFor(new Date(year, month, 1)), season);
    }
  }
});
test('festival windows include both endpoints and stop at local midnight', () => {
  for (const [year, month, first, last, name] of [
    [2026, 11, 31, 33, 'new-year'],
    [2027, 3, 13, 15, 'songkran'],
    [2026, 10, 23, 24, 'loy-krathong'],
    [2027, 10, 12, 13, 'loy-krathong'],
    [2027, 9, 29, 31, 'halloween'],
    [2027, 11, 24, 25, 'christmas'],
    [2027, 6, 7, 7, 'tanabata'],
    [2027, 1, 14, 14, 'valentine'],
    [2026, 1, 17, 17, 'chinese-new-year'],
    [2027, 1, 6, 6, 'chinese-new-year'],
    [2028, 0, 26, 26, 'chinese-new-year'],
    [2030, 1, 3, 3, 'chinese-new-year'],
    [2029, 10, 19, 20, 'loy-krathong'],
    [2030, 10, 8, 9, 'loy-krathong'],
  ] as const) {
    for (let day = first - 1; day <= last + 1; day++)
      assert.equal(festivalFor(new Date(year, month, day)), day >= first && day <= last ? name : undefined);
  }
  assert.equal(festivalFor(new Date(2031, 10, 9)), undefined);
});
test('preview overrides are temporary, minimal hides festivals and fixed seasons return', () => {
  const date = new Date(2027, 3, 14);
  const prefs = { choice: 'winter', festivals: true, motion: true } as const;
  assert.equal(resolveScene(date, prefs).festival, 'songkran');
  assert.equal(resolveScene(date, { ...prefs, festivals: false }).festival, undefined);
  assert.equal(resolveScene(date, { ...prefs, choice: 'minimal' }).festival, undefined);
  assert.deepEqual(resolveScene(date, prefs, readPreview(new URLSearchParams('?season=summer'))), {
    season: 'summer',
    festival: undefined,
  });
  assert.equal(resolveScene(date, prefs, readPreview(new URLSearchParams('?festival=new-year'))).festival, 'new-year');
  assert.deepEqual(resolveScene(new Date(2027, 3, 16), prefs, readPreview(new URLSearchParams('?season=bad'))), {
    season: 'winter',
    festival: undefined,
  });
});

test('adjacent festivals and Thai priority use the local calendar', () => {
  assert.equal(festivalFor(new Date(2028, 9, 30, 23, 59)), 'halloween');
  assert.equal(festivalFor(new Date(2028, 9, 31)), 'loy-krathong');
  assert.equal(festivalFor(new Date(2028, 10, 1, 23, 59)), 'loy-krathong');
  assert.equal(festivalFor(new Date(2028, 10, 2)), undefined);
  assert.equal(festivalFor(new Date(2029, 1, 13)), 'chinese-new-year');
  assert.equal(festivalFor(new Date(2029, 1, 14)), 'valentine');
  assert.equal(festivalFor(new Date(2031, 1, 3)), undefined);
  const prefs = { choice: 'summer', festivals: true, motion: true } as const;
  assert.deepEqual(resolveScene(new Date(2027, 11, 25), prefs), { season: 'winter', festival: 'christmas' });
  assert.deepEqual(resolveScene(new Date(2027, 11, 26), prefs), { season: 'summer', festival: undefined });
  assert.deepEqual(
    resolveScene(new Date(2027, 11, 26), prefs, readPreview(new URLSearchParams('?festival=halloween'))),
    {
      season: 'autumn',
      festival: 'halloween',
    },
  );
});
