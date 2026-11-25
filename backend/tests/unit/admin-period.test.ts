import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { periodRange } from '../../src/modules/admin/admin.period';

function manilaInstant(iso: string): Date {
  return new Date(new Date(`${iso}Z`).getTime() - 8 * 60 * 60 * 1000);
}

describe('admin dashboard period ranges', () => {
  const now = manilaInstant('2026-11-25T14:30:00.000');

  it('starts today at Manila midnight', () => {
    const { from, to } = periodRange('today', now);
    assert.equal(from.toISOString(), manilaInstant('2026-11-25T00:00:00.000').toISOString());
    assert.equal(to, now);
  });

  it('starts the week on Monday', () => {
    // 2026-11-25 is a Wednesday.
    const { from } = periodRange('week', now);
    assert.equal(from.toISOString(), manilaInstant('2026-11-23T00:00:00.000').toISOString());
  });

  it('starts the month on the 1st and the year on January 1st', () => {
    assert.equal(
      periodRange('month', now).from.toISOString(),
      manilaInstant('2026-11-01T00:00:00.000').toISOString(),
    );
    assert.equal(
      periodRange('year', now).from.toISOString(),
      manilaInstant('2026-01-01T00:00:00.000').toISOString(),
    );
  });

  it('does not roll back a Sunday into the previous week', () => {
    const sunday = manilaInstant('2026-11-29T23:59:00.000');
    const { from } = periodRange('week', sunday);
    assert.equal(from.toISOString(), manilaInstant('2026-11-23T00:00:00.000').toISOString());
  });
});
