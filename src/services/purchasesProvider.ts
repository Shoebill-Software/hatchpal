export type PurchasesProvider = 'native' | 'mock' | 'unavailable';

/**
 * Accepts public SDK keys only. A secret `sk_` key must never ship inside the app,
 * and RevenueCat's Test Store key is for development builds.
 */
export function usablePublicKey(key: string, storePrefix: 'appl_' | 'goog_', isDev: boolean): string | null {
  const trimmed = key.trim();
  if (trimmed.startsWith(storePrefix) || (isDev && trimmed.startsWith('test_'))) {
    return trimmed;
  }
  return null;
}

/**
 * Only development builds may simulate purchases. A shipped build without a working
 * store connection refuses to sell, so nothing paid can unlock for free.
 */
export function choosePurchasesProvider(input: {
  apiKey: string | null;
  nativePresent: boolean;
  isDev: boolean;
}): PurchasesProvider {
  if (input.apiKey && input.nativePresent) {
    return 'native';
  }
  return input.isDev ? 'mock' : 'unavailable';
}
