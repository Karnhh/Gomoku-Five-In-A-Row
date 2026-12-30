import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSafeApi } from './apiAddress.ts';

test('a build accepts an HTTPS address of the API, or one on this computer', () => {
  for (const address of ['https://api.example.com', 'https://api.example.com:8443', 'http://localhost:3000']) {
    assert.doesNotThrow(() => assertSafeApi(address), address);
  }
});

test('a build refuses an address that is not encrypted or that gives something away', () => {
  for (const address of [
    'http://api.example.com',
    'ftp://localhost',
    'https://name:secret@api.example.com',
    'https://api.example.com?key=1',
    'https://api.example.com#part',
    'no address',
  ]) {
    assert.throws(() => assertSafeApi(address), address);
  }
});

test('on Vercel an address on this computer is a mistake', () => {
  const before = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    assert.throws(() => assertSafeApi('http://localhost:3000'));
  } finally {
    if (before === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = before;
  }
});
