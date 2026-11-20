import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bearingDegrees,
  destinationPoint,
  haversineKm,
  haversineMeters,
  isValidCoordinate,
  toRadians,
} from '../../src/lib/geo';

describe('geo', () => {
  const pup = { lat: 14.59775, lng: 121.01136 };
  const stopAndShop = { lat: 14.60108, lng: 121.02286 };

  it('converts degrees to radians', () => {
    assert.ok(Math.abs(toRadians(180) - Math.PI) < 1e-10);
  });

  it('computes a believable Haversine distance', () => {
    const meters = haversineMeters(pup, stopAndShop);
    assert.ok(meters > 1_100 && meters < 1_400, `unexpected distance ${meters}`);
    assert.ok(Math.abs(haversineKm(pup, stopAndShop) - meters / 1000) < 1e-6);
  });

  it('is symmetric', () => {
    assert.ok(
      Math.abs(haversineMeters(pup, stopAndShop) - haversineMeters(stopAndShop, pup)) < 1e-6,
    );
  });

  it('returns zero for the same point', () => {
    assert.equal(haversineMeters(pup, pup), 0);
  });

  it('computes bearing within a full circle', () => {
    const bearing = bearingDegrees(pup, stopAndShop);
    assert.ok(bearing >= 0 && bearing < 360, `unexpected bearing ${bearing}`);
  });

  it('computes a destination approximately at the requested distance', () => {
    const target = destinationPoint(pup, 500, 90);
    const meters = haversineMeters(pup, target);
    assert.ok(Math.abs(meters - 500) < 1, `unexpected distance ${meters}`);
  });

  it('validates coordinate ranges', () => {
    assert.equal(isValidCoordinate(14.6, 121.0), true);
    assert.equal(isValidCoordinate(91, 121), false);
    assert.equal(isValidCoordinate(14, 181), false);
    assert.equal(isValidCoordinate(Number.NaN, 121), false);
  });
});
