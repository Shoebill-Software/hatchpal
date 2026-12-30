import * as Linking from 'expo-linking';
import { usePathname, useRouter, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import { pathFromAppLink } from '@/domain/appLink';

/**
 * Opens the link that arrived while the language screen stood in for the navigator.
 * Mount it beside the Stack, and only after that screen was shown.
 */
export function HeldLaunchLink() {
  const router = useRouter();
  const pathname = usePathname();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const path = pathFromAppLink(Linking.getLinkingURL());
    Linking.clearInitialURL();
    if (path && path.split(/[?#]/)[0] !== pathname) {
      router.push(path as Href);
    }
  }, [pathname, router]);

  return null;
}
