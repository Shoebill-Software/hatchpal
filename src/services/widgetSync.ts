import { publishWidgetSnapshot, widgetSyncReason, type WidgetSpecimen } from '@/services/widgetBridge';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useRearingStore } from '@/store/useRearingStore';

/** Sends the current nest and the animals in care to the home screen. Never interrupts care. */
export function syncWidget(): void {
  const pets = usePetStore.getState();
  const collection = useCollectionStore.getState();
  const rearing = useRearingStore.getState();
  // A half-loaded app would show an empty nest although an animal is waiting.
  if (!pets.hasHydrated || !collection.hasHydrated || !rearing.hasHydrated) return;
  try {
    const specimens = collection.hatchedArchive.flatMap(({ id, nickname }): WidgetSpecimen[] => {
      const record = rearing.records[id];
      return record ? [{ record, nickname }] : [];
    });
    publishWidgetSnapshot(
      {
        activePet: pets.activePet,
        cradleOrder: pets.cradleOrder,
        activePetIndex: pets.activePetIndex,
        specimens,
        appearance: usePreferencesStore.getState().appearance,
        readFieldNotes: usePreferencesStore.getState().readFieldNotes,
      },
      Date.now(),
      { reload: true }
    );
  } catch {
    // The next change tries again.
  }
}

usePetStore.subscribe((state, previous) => {
  if (widgetSyncReason(previous, state)) syncWidget();
});
useRearingStore.subscribe((state, previous) => {
  if (state.records !== previous.records || state.hasHydrated !== previous.hasHydrated) syncWidget();
});
useCollectionStore.subscribe((state, previous) => {
  if (state.hatchedArchive !== previous.hatchedArchive || state.hasHydrated !== previous.hasHydrated) syncWidget();
});
usePreferencesStore.subscribe((state, previous) => {
  if (
    state.locale !== previous.locale ||
    state.appearance !== previous.appearance ||
    state.readFieldNotes !== previous.readFieldNotes
  ) {
    syncWidget();
  }
});
syncWidget();
