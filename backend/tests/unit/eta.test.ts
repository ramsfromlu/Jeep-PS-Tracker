import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRecentSpeedKmh,
  estimateEta,
  formatEtaMinutes,
  type SpeedPoint,
} from '../../src/lib/eta';

const at = (secondsAgo: number) => new Date(Date.now() - secondsAgo * 1000);

function movingPoints(speedKmh: number): SpeedPoint[] {
  // Build 5 points over 40 seconds, spaced at the requested speed.
  const metersPerSecond = (speedKmh * 1000) / 3600;
  return Array.from({ length: 5 }, (_, index) => ({
    lat: 14.6 + (metersPerSecond * index * 10) / 111_320,
    lng: 121.0,
    recordedAt: at(40 - index * 10),
  }));
}

describe('eta', () => {
  it('computes a moving average from recent points', () => {
    const result = computeRecentSpeedKmh(movingPoints(24));
    assert.equal(result.method, 'recent_average');
    assert.ok(result.speedKmh > 18 && result.speedKmh < 30, `unexpected ${result.speedKmh}`);
  });

  it('falls back to the reported speed when history is thin', () => {
    const result = computeRecentSpeedKmh(
      [{ lat: 14.6, lng: 121, recordedAt: new Date(), speed: 22 }],
      18,
    );
    assert.equal(result.method, 'reported_speed');
    assert.equal(result.speedKmh, 22);
  });

  it('falls back to the default speed', () => {
    const result = computeRecentSpeedKmh([], 18);
    assert.equal(result.method, 'default');
    assert.equal(result.speedKmh, 18);
  });

  it('clamps implausible reported speeds', () => {
    const result = computeRecentSpeedKmh(
      [{ lat: 14.6, lng: 121, recordedAt: new Date(), speed: 140 }],
      18,
    );
    assert.equal(result.speedKmh, 40);
  });

  it('estimates ETA with a dwell allowance', () => {
    const eta = estimateEta(2, 20);
    assert.equal(eta.distanceKm, 2);
    assert.equal(eta.etaMinutes, 7);
    assert.equal(eta.method, 'recent_average');
  });

  it('never returns a negative ETA', () => {
    const eta = estimateEta(-1, 20);
    assert.equal(eta.distanceKm, 0);
    assert.equal(eta.etaMinutes, 0);
  });

  it('formats minutes and hours', () => {
    assert.equal(formatEtaMinutes(0), 'Now');
    assert.equal(formatEtaMinutes(9), '9 min');
    assert.equal(formatEtaMinutes(60), '1 hr');
    assert.equal(formatEtaMinutes(75), '1 hr 15 min');
  });
});
