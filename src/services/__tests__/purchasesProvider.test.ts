import { choosePurchasesProvider, usablePublicKey } from '@/services/purchasesProvider';

describe('purchases provider', () => {
  it('never simulates a purchase in a shipped build', () => {
    expect(choosePurchasesProvider({ apiKey: null, nativePresent: true, isDev: false })).toBe('unavailable');
    expect(choosePurchasesProvider({ apiKey: 'appl_x', nativePresent: false, isDev: false })).toBe('unavailable');
    expect(choosePurchasesProvider({ apiKey: 'appl_x', nativePresent: true, isDev: false })).toBe('native');
    expect(choosePurchasesProvider({ apiKey: null, nativePresent: true, isDev: true })).toBe('mock');
  });

  it('accepts public keys and refuses secret or test keys in a shipped build', () => {
    expect(usablePublicKey(' appl_abc ', 'appl_', false)).toBe('appl_abc');
    expect(usablePublicKey('goog_abc', 'appl_', false)).toBeNull();
    expect(usablePublicKey('sk_abc', 'appl_', true)).toBeNull();
    expect(usablePublicKey('test_abc', 'appl_', false)).toBeNull();
    expect(usablePublicKey('test_abc', 'appl_', true)).toBe('test_abc');
    expect(usablePublicKey('', 'appl_', false)).toBeNull();
  });
});
