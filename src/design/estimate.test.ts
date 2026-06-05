import { describe, expect, it } from 'vitest';
import { estimateMinutes } from '@/design/estimate';

describe('estimateMinutes', () => {
  it('~1-minute baseline + 1 minute per 6 items, minimum 2 minutes', () => {
    expect(estimateMinutes(9)).toBe(3); // round(1 + 1.5) = 3
    expect(estimateMinutes(90)).toBe(16); // round(1 + 15) = 16
    expect(estimateMinutes(5)).toBe(2); // round(1.83) = 2
    expect(estimateMinutes(1)).toBe(2); // max(2, round(1.17)=1) = 2
  });
});
