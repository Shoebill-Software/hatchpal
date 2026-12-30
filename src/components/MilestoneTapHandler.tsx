import * as Notifications from 'expo-notifications';
import { usePathname, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useSettings } from '@/components/SettingsMenu';
import { usePetStore } from '@/store/usePetStore';

/** Opens the nest on the cradle whose milestone alert was tapped, also when the tap launched the app. */
export function MilestoneTapHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const inTabs = useSegments()[0] === '(tabs)';
  const { close: closeSettings } = useSettings();
  const hasHydrated = usePetStore((state) => state.hasHydrated);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response || !hasHydrated) return;
    // Clear first, so the same tap is never replayed.
    Notifications.clearLastNotificationResponse();
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const petId = response.notification.request.content.data?.petId;
    if (typeof petId !== 'string') return;

    const { pets, setActivePet } = usePetStore.getState();
    if (pets[petId]) setActivePet(petId);
    closeSettings();
    if (pathname === '/') return;
    // The tab navigator cannot pop, and the stack above it should not gain a second nest.
    if (inTabs) router.navigate('/');
    else router.dismissTo('/');
  }, [closeSettings, hasHydrated, inTabs, pathname, response, router]);

  return null;
}
