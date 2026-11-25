import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  categoryLabel,
  formatDistance,
  formatDuration,
  initials,
  relativeTime,
  statusLabel,
  statusTone,
} from '../../src/lib/format';

describe('admin formatting', () => {
  const now = new Date('2026-05-01T12:00:00.000Z').getTime();

  it('formats relative times', () => {
    assert.equal(relativeTime(new Date(now - 4_000).toISOString(), now), 'just now');
    assert.equal(relativeTime(new Date(now - 30_000).toISOString(), now), '30s ago');
    assert.equal(relativeTime(new Date(now - 5 * 60_000).toISOString(), now), '5m ago');
    assert.equal(relativeTime(new Date(now - 3 * 3_600_000).toISOString(), now), '3h ago');
    assert.equal(relativeTime(null, now), 'never');
  });

  it('formats distances', () => {
    assert.equal(formatDistance(null), '—');
    assert.equal(formatDistance(0.42), '420 m');
    assert.equal(formatDistance('2.5'), '2.5 km');
    assert.equal(formatDistance(Number.NaN), '—');
  });

  it('formats durations', () => {
    assert.equal(formatDuration(7), '7 min');
    assert.equal(formatDuration(60), '1 hr');
    assert.equal(formatDuration(95), '1 hr 35 min');
    assert.equal(formatDuration(null), '—');
  });

  it('labels driver and report statuses', () => {
    assert.equal(statusLabel('on_route'), 'On route');
    assert.equal(statusLabel('on_break'), 'On break');
    assert.equal(statusLabel('resolved'), 'Resolved');
    assert.equal(statusTone('on_route'), 'green');
    assert.equal(statusTone('completed'), 'green');
    assert.equal(statusTone('on_break'), 'amber');
    assert.equal(statusTone('active'), 'orange');
    assert.equal(statusTone('full'), 'red');
    assert.equal(statusTone('resolved'), 'green');
    assert.equal(statusTone('offline'), 'slate');
    assert.equal(statusTone('weird'), 'slate');
  });

  it('builds initials safely', () => {
    assert.equal(initials('Mario Dela Cruz'), 'MD');
    assert.equal(initials(' admin '), 'A');
    assert.equal(initials(''), '');
  });

  it('humanises categories', () => {
    assert.equal(categoryLabel('driver_behavior'), 'Driver Behavior');
    assert.equal(categoryLabel('app_issue'), 'App Issue');
  });
});
