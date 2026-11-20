import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampRecordedAt,
  isAccuracyAcceptable,
  isImplausibleJump,
  isOutOfOrder,
  shouldStoreHistory,
} from '../../src/lib/location-rules';

const now = new Date('2026-01-01T05:00:00.000Z');

describe('location rules', () => {
  it('keeps a timestamp within the skew window', () => {
    const recorded = new Date(now.getTime() - 30_000);
    assert.equal(clampRecordedAt(recorded, now).toISOString(), recorded.toISOString());
  });

  it('clamps a wildly future timestamp', () => {
    const recorded = new Date(now.getTime() + 10 * 60_000);
    assert.equal(clampRecordedAt(recorded, now).toISOString(), now.toISOString());
  });

  it('defaults a missing timestamp to now', () => {
    assert.equal(clampRecordedAt(undefined, now).toISOString(), now.toISOString());
  });

  it('flags old or equal timestamps as out of order', () => {
    assert.equal(
      isOutOfOrder(
        { lat: 14.6, lng: 121, recordedAt: new Date('2026-01-01T04:59:59.000Z') },
        now,
      ),
      true,
    );
    assert.equal(isOutOfOrder({ lat: 14.6, lng: 121, recordedAt: now }, now), true);
    assert.equal(
      isOutOfOrder({ lat: 14.6, lng: 121, recordedAt: new Date(now.getTime() + 1) }, now),
      false,
    );
  });

  it('accepts a normal 10-second movement', () => {
    const previous = { lat: 14.6, lng: 121.0, recordedAt: new Date(now.getTime() - 10_000) };
    const next = { lat: 14.6005, lng: 121.0, recordedAt: now };
    assert.equal(isImplausibleJump(previous, next), false);
  });

  it('rejects a teleport with little elapsed time', () => {
    const previous = { lat: 14.6, lng: 121.0, recordedAt: new Date(now.getTime() - 1_000) };
    const next = { lat: 14.7, lng: 121.1, recordedAt: now };
    assert.equal(isImplausibleJump(previous, next), true);
  });

  it('rejects implied speeds above 180 km/h', () => {
    const previous = { lat: 14.6, lng: 121.0, recordedAt: new Date(now.getTime() - 10_000) };
    const next = { lat: 14.65, lng: 121.0, recordedAt: now };
    assert.equal(isImplausibleJump(previous, next), true);
  });

  it('allows a large gap after a signal loss', () => {
    const previous = { lat: 14.6, lng: 121.0, recordedAt: new Date(now.getTime() - 20 * 60_000) };
    const next = { lat: 14.62, lng: 121.01, recordedAt: now };
    assert.equal(isImplausibleJump(previous, next), false);
  });

  it('throttles history by time or distance', () => {
    const previous = { lat: 14.6, lng: 121.0, recordedAt: new Date(now.getTime() - 2_000) };
    assert.equal(
      shouldStoreHistory(previous, { lat: 14.600001, lng: 121.0, recordedAt: now }, 5_000, 5),
      false,
    );
    assert.equal(
      shouldStoreHistory(previous, { lat: 14.6001, lng: 121.0, recordedAt: now }, 5_000, 5),
      true,
    );
    assert.equal(
      shouldStoreHistory(
        { ...previous, recordedAt: new Date(now.getTime() - 10_000) },
        { lat: 14.6, lng: 121.0, recordedAt: now },
      ),
      true,
    );
  });

  it('treats poor accuracy as unusable for ETA', () => {
    assert.equal(isAccuracyAcceptable(null), true);
    assert.equal(isAccuracyAcceptable(12), true);
    assert.equal(isAccuracyAcceptable(250), false);
  });
});
