import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgetToken, loadToken, saveToken, seatKey } from './seat.ts';

test('the host keeps the key for the visit if storage is disabled or stale', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const map = new Map<string, string>();
  let failRead = false;
  let failWrite = false;
  let ignoreRemoval = false;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(id: string) {
        if (failRead) throw Error();
        return map.get(id) ?? null;
      },
      setItem(id: string, value: string) {
        if (failWrite) throw Error();
        map.set(id, value);
      },
      removeItem(id: string) {
        if (!ignoreRemoval) map.delete(id);
      },
    },
  });
  try {
    assert.equal(saveToken('abcde', 'old'), true);
    failWrite = true;
    assert.equal(saveToken('ABCDE', 'new'), false);
    assert.equal(seatKey('abcde'), 'new');
    failRead = true;
    assert.equal(saveToken('F2345', 'host'), false);
    assert.equal(seatKey('f2345'), 'host');
    const guest = seatKey('G2345');
    assert.equal(seatKey('G2345'), guest);
    failRead = false;
    failWrite = false;
    saveToken('abcde', 'latest');
    forgetToken('ABCDE', 'old');
    assert.equal(loadToken('abcde'), 'latest');
    ignoreRemoval = true;
    assert.equal(forgetToken('ABCDE', 'latest'), false);
    assert.equal(loadToken('abcde'), 'latest');
    ignoreRemoval = false;
    assert.equal(forgetToken('ABCDE', 'latest'), true);
    assert.equal(loadToken('abcde'), null);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
