import { HatchingCeremony } from '@/components/HatchingCeremony';
import { useHatchCeremonyStore } from '@/store/useHatchCeremonyStore';

/**
 * Sits above all screens. A system modal cannot do this: iOS waits for it to close before it opens
 * the next screen, and the empty nest would show in between.
 */
export function HatchingCeremonyHost() {
  const current = useHatchCeremonyStore((state) => state.current);
  const leave = useHatchCeremonyStore((state) => state.leave);
  const finish = useHatchCeremonyStore((state) => state.finish);
  if (!current) return null;
  return (
    <HatchingCeremony
      key={current.petId}
      nickname={current.nickname}
      speciesId={current.speciesId}
      hatchEpoch={current.hatchEpoch}
      onLeave={leave}
      onComplete={current.complete}
      onGone={finish}
    />
  );
}
