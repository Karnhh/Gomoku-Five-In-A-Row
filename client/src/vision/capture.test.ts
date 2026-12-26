import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NightExposure } from './capture.ts';

test('a full exposure keeps highlights and does not overflow any color channel', () => {
  const exposure = new NightExposure(2);
  const white = new Uint8ClampedArray([255, 255, 255, 255, 127, 96, 51, 255]);
  for (let i = 0; i < NightExposure.maxFrames; i++) exposure.add(white);
  const result = new Uint8ClampedArray(white.length);
  exposure.render(result);
  assert.deepEqual(result, white);
  assert.throws(() => exposure.add(white), RangeError);
});

test('dark samples are averaged, with gain capped at three and output opaque', () => {
  const exposure = new NightExposure(1);
  exposure.add(new Uint8ClampedArray([30, 20, 10, 0]));
  exposure.add(new Uint8ClampedArray([10, 20, 20, 0]));
  const result = new Uint8ClampedArray(4);
  exposure.render(result);
  assert.deepEqual([...result], [60, 60, 45, 255]);
});

test('an empty exposure or a size change cannot produce a partial photo', () => {
  const exposure = new NightExposure(1);
  assert.throws(() => exposure.render(new Uint8ClampedArray(4)), /No frames/);
  assert.throws(() => exposure.add(new Uint8ClampedArray(8)), RangeError);
  assert.equal(exposure.frames, 0);
});
