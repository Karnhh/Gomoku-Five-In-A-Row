import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeInLink, readRoomCode } from './roomCode.ts';

test('takes the code from an invite link, alone or in a message', () => {
  for (const link of [
    'https://gomoku.example/room/K7P2Q',
    'https://gomoku.example/multi/K7P2Q',
    'gomoku.example/room/k7p2q?from=chat#top',
    'Come and play! https://gomoku.example/multi/K7P2Q Hurry',
  ]) {
    assert.equal(codeInLink(link), 'K7P2Q', link);
  }
});

test('does not guess a code from any other link', () => {
  for (const link of [
    'https://gomoku.example/',
    'https://gomoku.example/play?online=1',
    'https://gomoku.example/room/K7P2',
    'https://gomoku.example/room/K7P2QQ',
    'https://gomoku.example/room/K7P20',
    'K7P2Q',
  ]) {
    assert.equal(codeInLink(link), null, link);
  }
});

test('reads a code however it was typed', () => {
  for (const text of ['K7P2Q', 'k7p2q', ' K7P2Q ', 'K7-P2Q', 'Ｋ７Ｐ２Ｑ', 'รหัสห้อง: K7P2Q']) {
    assert.deepEqual(readRoomCode(text), { code: 'K7P2Q', problem: null }, text);
  }
});

test('says nothing while a code is being typed', () => {
  for (const text of ['', ' ', 'K', 'k7p2']) assert.deepEqual(readRoomCode(text), { code: null, problem: null }, text);
});

test('names what keeps a text from being a code', () => {
  for (const text of ['0', 'K7P20', 'k7pi', 'O']) {
    assert.deepEqual(readRoomCode(text), { code: null, problem: 'letters' }, text);
  }
  for (const text of ['https:/', 'https://gomoku.example/room/K7P20', 'K7P2QQ', 'my friend', 'ห้อง']) {
    assert.deepEqual(readRoomCode(text), { code: null, problem: 'length' }, text);
  }
});
