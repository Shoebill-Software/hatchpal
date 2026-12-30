import { createContext, useContext, type ReactNode } from 'react';

export interface LaunchChromeValue {
  /**
   * iOS draws its own capsule in LaunchTabBar from the first tabs mount.
   * The native bar stays in the hierarchy for safe-area layout, but is
   * visually replaced so the home frame never waits on Liquid Glass.
   */
  tabsConcealed: boolean;
  reportTabsMounted: () => void;
}

const LaunchChromeContext = createContext<LaunchChromeValue>({
  tabsConcealed: false,
  reportTabsMounted: () => undefined,
});

export function LaunchChromeProvider({
  tabsConcealed,
  reportTabsMounted,
  children,
}: {
  tabsConcealed: boolean;
  reportTabsMounted: () => void;
  children: ReactNode;
}) {
  return (
    <LaunchChromeContext.Provider value={{ tabsConcealed, reportTabsMounted }}>
      {children}
    </LaunchChromeContext.Provider>
  );
}

export function useLaunchChrome(): LaunchChromeValue {
  return useContext(LaunchChromeContext);
}
