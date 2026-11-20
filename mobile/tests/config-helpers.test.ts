import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveApiBase,
  socketUrlFromApi,
  stripApiSuffix,
  trimTrailingSlash,
} from '../src/lib/config-helpers';

test('resolveApiBase uses explicit config and normalises the suffix', () => {
  assert.equal(resolveApiBase('https://example.com/api', null, 'ios'), 'https://example.com/api/api/v1');
  assert.equal(resolveApiBase('https://example.com/api/v1/', null, 'ios'), 'https://example.com/api/v1');
});

test('resolveApiBase falls back to the Android emulator host', () => {
  assert.equal(resolveApiBase(null, 'localhost:8081', 'android'), 'http://10.0.2.2:4000/api/v1');
});

test('socketUrlFromApi strips the API suffix', () => {
  assert.equal(socketUrlFromApi('http://localhost:4000/api/v1'), 'http://localhost:4000');
  assert.equal(trimTrailingSlash('http://localhost:4000/'), 'http://localhost:4000');
  assert.equal(stripApiSuffix('http://localhost:4000/api'), 'http://localhost:4000');
});
