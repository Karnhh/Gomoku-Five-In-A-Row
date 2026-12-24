import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOtherVersion } from './newVersion.ts';

test('only a page with other scripts counts as a newer version', () => {
  const page = (script: string) => `<!doctype html><script type="module" crossorigin src="${script}"></script>`;
  assert.equal(isOtherVersion(page('/assets/index-NEW.js'), '/assets/index-OLD.js'), true);
  assert.equal(isOtherVersion(page('/assets/index-OLD.js'), '/assets/index-OLD.js'), false);
  // a hotel's sign-in text or an error in place of the site is no reason to reload
  assert.equal(isOtherVersion('502 Bad Gateway', '/assets/index-OLD.js'), false);
});
