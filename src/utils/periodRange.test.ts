import { describe, expect, it } from 'vitest';
import { getPeriodRangeUTC } from './periodRange';

describe('getPeriodRangeUTC', () => {
  it('today range is [UTC day start, next day start)', () => {
    const nowMs = Date.UTC(2026, 3, 29, 12, 34, 56); // 2026-04-29
    const { startMs, endMs } = getPeriodRangeUTC('today', nowMs);
    expect(startMs).toBe(Date.UTC(2026, 3, 29, 0, 0, 0));
    expect(endMs).toBe(Date.UTC(2026, 3, 30, 0, 0, 0));
  });

  it('week range starts on Monday 00:00 UTC', () => {
    const nowMs = Date.UTC(2026, 3, 29, 12, 0, 0); // Wed 2026-04-29
    const { startMs, endMs } = getPeriodRangeUTC('week', nowMs);
    expect(startMs).toBe(Date.UTC(2026, 3, 27, 0, 0, 0)); // Mon 2026-04-27
    expect(endMs).toBe(Date.UTC(2026, 4, 4, 0, 0, 0)); // next Mon 2026-05-04
  });

  it('month range starts on first day 00:00 UTC', () => {
    const nowMs = Date.UTC(2026, 3, 15, 8, 0, 0); // 2026-04-15
    const { startMs, endMs } = getPeriodRangeUTC('month', nowMs);
    expect(startMs).toBe(Date.UTC(2026, 3, 1, 0, 0, 0)); // 2026-04-01
    expect(endMs).toBe(Date.UTC(2026, 4, 1, 0, 0, 0)); // 2026-05-01
  });
});

