import { labAvailable } from '../labAccess';

describe('labAvailable', () => {
  it('is available in development builds', () => {
    expect(labAvailable(true, undefined, false)).toBe(true);
  });

  it('is hidden from production builds without the lab flag', () => {
    expect(labAvailable(false, undefined, false)).toBe(false);
    expect(labAvailable(false, '', false)).toBe(false);
    expect(labAvailable(false, '0', false)).toBe(false);
    expect(labAvailable(false, 'true', false)).toBe(false);
  });

  it('is available in release builds bundled with EXPO_PUBLIC_M0_LAB=1 (M4 device acceptance)', () => {
    expect(labAvailable(false, '1', false)).toBe(true);
  });

  it('is available whenever the simulator automation is compiled in', () => {
    expect(labAvailable(false, undefined, true)).toBe(true);
  });
});
