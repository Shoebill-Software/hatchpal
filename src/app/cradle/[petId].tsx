import { Redirect, useLocalSearchParams } from 'expo-router';
import { useLayoutEffect } from 'react';

import { usePetStore } from '@/store/usePetStore';

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].length > 0) {
    return value[0];
  }
  return null;
}

/** Opens the nest on the cradle named by `hatchpal://cradle/<petId>`. */
export default function CradleLinkScreen() {
  const params = useLocalSearchParams<{ petId?: string | string[] }>();
  const hasHydrated = usePetStore((state) => state.hasHydrated);
  const petId = firstParam(params.petId);
  const needsFocus = usePetStore((state) => Boolean(petId && state.pets[petId] && state.activePetId !== petId));

  useLayoutEffect(() => {
    if (hasHydrated && petId && needsFocus) {
      usePetStore.getState().setActivePet(petId);
    }
  }, [hasHydrated, needsFocus, petId]);

  if (!hasHydrated || needsFocus) {
    return null;
  }

  return <Redirect href="/(tabs)" />;
}
