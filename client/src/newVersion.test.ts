import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPageOfSite } from './newVersion.ts';

test('only the page of the site, in any version, is a reason to reload', () => {
  assert.ok(isPageOfSite('<!doctype html><script type="module" crossorigin src="/assets/index-NEW.js"></script>'));
  // a hotel's sign-in text or an error in place of the site is none
  assert.ok(!isPageOfSite('502 Bad Gateway'));
  assert.ok(!isPageOfSite('<!doctype html><script src="/login.js"></script>'));
});
