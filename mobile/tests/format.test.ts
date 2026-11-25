import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDistance,
  formatEta,
  statusKey,
  statusTone,
  greetingKey,
} from '../src/lib/format';

test('formatDistance uses metres under one kilometre', () => {
  assert.equal(formatDistance(0.42), '420 m');
});

test('formatEta rounds to whole minutes', () => {
  assert.equal(formatEta(12.4), '12 min');
  assert.equal(formatEta(null), '—');
});

test('status helpers map known states', () => {
  assert.equal(statusKey('on_route'), 'status.onRoute');
  assert.equal(statusTone('on_route'), 'green');
  assert.equal(statusTone('completed'), 'green');
  assert.equal(statusTone('active'), 'orange');
  assert.equal(statusTone('on_break'), 'amber');
  assert.equal(statusTone('full'), 'red');
  assert.equal(statusTone('offline'), 'slate');
});

test('greetingKey returns one of the supported keys', () => {
  const key = greetingKey(new Date('2026-01-01T09:00:00'));
  assert.ok(['greeting.morning', 'greeting.afternoon', 'greeting.evening'].includes(key));
});
