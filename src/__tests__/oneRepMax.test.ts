import { epley } from '../utils/oneRepMax';

describe('epley', () => {
  it('returns weight for 1 rep', () => {
    expect(epley(100, 1)).toBe(100);
  });

  it('calculates estimated 1RM for multiple reps', () => {
    expect(epley(100, 10)).toBeCloseTo(133.33, 1);
  });
});
