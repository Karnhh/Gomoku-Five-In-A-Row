import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wayIntoView } from './focusInView.ts';

test('a control scrolls just far enough to be seen between the menu and the bottom of the screen', () => {
  const way = (top: number, bottom: number) => wayIntoView({ top, bottom }, 100, 600);
  assert.equal(way(100, 144), 0);
  assert.equal(way(556, 600), 0);
  assert.equal(way(60, 104), -40); // behind the menu
  assert.equal(way(-300, -256), -400); // above the screen
  assert.equal(way(580, 624), 24); // cut off below
  assert.equal(way(900, 944), 344); // below the screen
});

test('of a control taller than the screen the top is shown', () => {
  const way = (top: number, bottom: number) => wayIntoView({ top, bottom }, 100, 600);
  assert.equal(way(300, 1000), 200);
  assert.equal(way(100, 800), 0);
  assert.equal(way(-50, 650), -150);
});
