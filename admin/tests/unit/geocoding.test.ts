import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchUrl, parseNominatimResults } from '../../src/services/geocoding';

test('buildSearchUrl restricts results to the Philippines', () => {
  const url = buildSearchUrl('SM Santa Mesa');
  assert.match(url, /countrycodes=ph/);
  assert.match(url, /format=jsonv2/);
  assert.match(url, /limit=5/);
});

test('parseNominatimResults keeps valid Philippine results', () => {
  const raw = [
    {
      place_id: 123,
      display_name: 'SM City Santa Mesa, Manila, Philippines',
      lat: '14.6001',
      lon: '121.0123',
      name: 'SM City Santa Mesa',
    },
    { place_id: 1, display_name: 'Bad', lat: '999', lon: '121' },
  ];
  const results = parseNominatimResults(raw);
  assert.equal(results.length, 1);
  assert.equal(results[0]?.name, 'SM City Santa Mesa');
  assert.equal(results[0]?.lat, 14.6001);
});

test('parseNominatimResults rejects invalid coordinates', () => {
  const raw = [{ place_id: 1, display_name: 'X', lat: '91', lon: '121' }];
  assert.equal(parseNominatimResults(raw).length, 0);
});
