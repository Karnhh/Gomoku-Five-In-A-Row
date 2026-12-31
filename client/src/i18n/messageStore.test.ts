import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessageStore } from './messageStore.ts';

test('one lookup per requested bundle, sharing downloads between preload and render', async () => {
  let loads = 0;
  const store = new MessageStore({
    'th/main': async () => {
      loads++;
      return { default: { '/src/locales/th/common.json': { play: 'เล่น' } } };
    },
    'th/pages': async () => assert.fail('loaded a second bundle'),
    'en-US/main': async () => assert.fail('loaded a different language'),
  });
  const first = store.load('th', 'main');
  assert.equal(store.load('th', 'main'), first);
  assert.equal(store.get('th', 'main'), undefined);
  assert.deepEqual(await first, { 'common.play': 'เล่น' });
  assert.equal(await store.load('th', 'main'), store.get('th', 'main'));
  assert.equal(loads, 1);
});

test('retry a failed bundle without dropping the main texts', async () => {
  let attempts = 0;
  const store = new MessageStore({
    'de/main': async () => ({ default: { 'common.json': { play: 'Spielen' } } }),
    'de/pages': async () => {
      if (++attempts === 1) throw new Error('offline');
      return { default: { 'manual.json': { play: 'Spielen' } } };
    },
  });
  const main = await store.load('de', 'main');
  await assert.rejects(store.load('de', 'pages'), /offline/);
  assert.equal(store.get('de', 'main'), main);
  assert.equal(store.get('de', 'pages'), undefined);
  assert.deepEqual(await store.load('de', 'pages'), { 'manual.play': 'Spielen' });
  await assert.rejects(store.load('ja', 'main'), /Missing language bundle/);
});

test('a partial RTL draft isolates only missing English texts, without changing the original', async () => {
  const store = new MessageStore(
    {
      'en-US/main': async () => ({ default: { 'common.json': { play: 'Play', online: 'Online' } } }),
      'fa/main': async () => ({ default: { 'common.json': { play: 'بازی' } } }),
    },
    (lang) => lang === 'fa',
  );
  const draft = await store.load('fa', 'main');
  assert.equal(draft['common.play'], 'بازی');
  assert.equal(draft['common.online'], '\u2066Online\u2069');
  assert.equal(store.get('en-US', 'main')?.['common.online'], 'Online');
});
