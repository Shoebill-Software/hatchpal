import { createContext, useContext } from 'react';

/**
 * While true, home paints over the frozen splash last frame with a transparent
 * canvas so cards/UI can rise in without a geometric cut.
 */
export const LaunchHandoffContext = createContext(false);

export function useLaunchHandoff(): boolean {
  return useContext(LaunchHandoffContext);
}
