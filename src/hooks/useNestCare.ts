import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { CareNotice, CareNoticeTone } from '@/components/ClimateControls';
import { readClimate } from '@/domain/climateEngine';
import {
  LULLABY_SPAN_MS,
  LULLABY_TAPS,
  MIST_SETTLE_MS,
  careLogOf,
  prefersDryNest,
} from '@/domain/nestCare';
import type { CareEvent, CareResult, PetInstance, SpeciesConfig } from '@/domain/types';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import {
  WISH_GRANTED_CUE,
  broodLanded,
  careReleaseFeel,
  mistLanded,
  moistureReleaseCues,
  nestAcceptsCare,
  spritzLanded,
  warmthReleaseCues,
  type PlayableCue,
} from '@/services/careFeedback';
import {
  ImpactFeedbackStyle,
  triggerCareRelease,
  triggerImpact,
  triggerNotification,
  triggerSelection,
  NotificationFeedbackType,
} from '@/services/hapticFeedback';
import { spritzEffect } from '@/services/soundCues';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const NOTICE_MS = 3400;
const WISH_CHIME_DELAY_MS = 380;

export type NestCareApi = {
  notice: CareNotice | null;
  soaking: boolean;
  brooding: boolean;
  /** Shell taps toward the current lullaby, 0 to `LULLABY_TAPS`. */
  lullabyTaps: number;
  warmPulse: number;
  mistPulse: number;
  cheerPulse: number;
  heartPulse: number;
  onBroodStart: () => void;
  onBroodEnd: (startCelsius: number, endCelsius: number) => void;
  onBroodTooShort: () => void;
  onSpritz: () => void;
  onEggTap: () => void;
};

function clearTimer(timer: { current: ReturnType<typeof setTimeout> | null }) {
  if (timer.current != null) {
    clearTimeout(timer.current);
    timer.current = null;
  }
}

export function useNestCare({
  pet,
  species,
  performCare,
  enabled = true,
  songResponseMs = 700,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  performCare: (event: CareEvent) => CareResult | null;
  /** False once the nest is hatched or the embryo is unviable, including before the status flag is saved. */
  enabled?: boolean;
  /** How long the completed three-note pose stays visible. */
  songResponseMs?: number;
}): NestCareApi {
  const { t } = useTranslation();
  const { play, loop, stop } = useSoundEffects();
  const signalTutorial = usePreferencesStore((state) => state.signalTutorial);
  const soundEnabled = usePreferencesStore((state) => state.soundEnabled);
  const [notice, setNotice] = useState<CareNotice | null>(null);
  const [soaking, setSoaking] = useState(false);
  const [brooding, setBrooding] = useState(false);
  const [lullabyTaps, setLullabyTaps] = useState(0);
  const [warmPulse, setWarmPulse] = useState(0);
  const [mistPulse, setMistPulse] = useState(0);
  const [cheerPulse, setCheerPulse] = useState(0);
  const [heartPulse, setHeartPulse] = useState(0);

  const petRef = useRef(pet);
  petRef.current = pet;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const broodingRef = useRef(false);
  const noticeId = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chimeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mistStart = useRef<number | null>(null);
  const spritzCount = useRef(0);
  const taps = useRef<number[]>([]);

  const careOpen = useCallback(() => {
    return enabledRef.current && nestAcceptsCare(petRef.current);
  }, []);

  const playCue = useCallback(
    (cue: PlayableCue) => {
      play(cue.id, cue.volume != null ? { volume: cue.volume } : undefined);
    },
    [play]
  );

  const playCues = useCallback(
    (cues: readonly PlayableCue[]) => {
      for (const cue of cues) {
        playCue(cue);
      }
    },
    [playCue]
  );

  const silenceCare = useCallback(() => {
    clearTimer(noticeTimer);
    clearTimer(settleTimer);
    clearTimer(tapTimer);
    clearTimer(chimeTimer);
    stop('ember_loop', 120);
    mistStart.current = null;
    taps.current = [];
    spritzCount.current = 0;
    broodingRef.current = false;
  }, [stop]);

  const releaseHeldCare = useCallback(() => {
    silenceCare();
    setSoaking(false);
    setBrooding(false);
    setLullabyTaps(0);
    setNotice(null);
  }, [silenceCare]);

  useLayoutEffect(() => {
    return () => {
      silenceCare();
    };
  }, [pet.id, silenceCare]);

  const [carePetId, setCarePetId] = useState(pet.id);
  if (carePetId !== pet.id) {
    setCarePetId(pet.id);
    setSoaking(false);
    setBrooding(false);
    setLullabyTaps(0);
    setNotice(null);
    setWarmPulse(0);
    setMistPulse(0);
    setCheerPulse(0);
    setHeartPulse(0);
  }

  const hatched = pet.isHatched;
  const status = pet.status;
  useEffect(() => {
    if (enabled && nestAcceptsCare({ isHatched: hatched, status })) {
      return;
    }
    releaseHeldCare();
  }, [enabled, hatched, releaseHeldCare, status]);

  useEffect(() => {
    if (!soundEnabled || !brooding || !enabled || !nestAcceptsCare({ isHatched: hatched, status })) {
      return;
    }
    loop('ember_loop');
  }, [brooding, enabled, hatched, loop, soundEnabled, status]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        stop('ember_loop', 80);
        return;
      }
      if (broodingRef.current && enabledRef.current && usePreferencesStore.getState().soundEnabled) {
        loop('ember_loop');
      }
    });
    return () => subscription.remove();
  }, [loop, stop]);

  const announce = useCallback((text: string, tone: CareNoticeTone) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, text, tone });
    clearTimer(noticeTimer);
    noticeTimer.current = setTimeout(() => {
      noticeTimer.current = null;
      setNotice(null);
    }, NOTICE_MS);
  }, []);

  const celebrateWish = useCallback(
    (result: CareResult, heartsBefore: number): boolean => {
      if (!result.granted) {
        return false;
      }
      setHeartPulse((pulse) => pulse + 1);
      setCheerPulse((pulse) => pulse + 1);
      void triggerNotification(NotificationFeedbackType.Success);
      clearTimer(chimeTimer);
      chimeTimer.current = setTimeout(() => {
        chimeTimer.current = null;
        if (!enabledRef.current || !nestAcceptsCare(petRef.current)) {
          return;
        }
        playCue(WISH_GRANTED_CUE);
      }, WISH_CHIME_DELAY_MS);
      announce(t('care.wishGranted', { hearts: heartsBefore + 1 }), 'great');
      return true;
    },
    [announce, playCue, t]
  );

  const onBroodStart = useCallback(() => {
    if (!careOpen()) {
      return;
    }
    broodingRef.current = true;
    setBrooding(true);
    loop('ember_loop');
  }, [careOpen, loop]);

  const onBroodTooShort = useCallback(() => {
    broodingRef.current = false;
    setBrooding(false);
    stop('ember_loop', 120);
    if (!careOpen()) {
      return;
    }
    announce(t('care.brood.hint'), 'info');
  }, [announce, careOpen, stop, t]);

  const onBroodEnd = useCallback(
    (startCelsius: number, endCelsius: number) => {
      broodingRef.current = false;
      setBrooding(false);
      stop('ember_loop', 260);
      if (!careOpen()) {
        return;
      }
      const heartsBefore = careLogOf(petRef.current).hearts;
      const result = performCare({ kind: 'brood', startCelsius, celsius: endCelsius });
      if (!broodLanded(result)) {
        return;
      }
      playCues(warmthReleaseCues(result.brood));
      setWarmPulse((pulse) => pulse + 1);
      const perfect = result.brood === 'perfect';
      if (perfect) {
        setCheerPulse((pulse) => pulse + 1);
      }
      signalTutorial('brood', result.brood);
      if (celebrateWish(result, heartsBefore)) {
        return;
      }
      void triggerCareRelease(careReleaseFeel(result.brood));
      const temp = species.temperatureTargetCelsius.toFixed(1);
      const tone: CareNoticeTone = perfect ? 'great' : result.brood === 'cozy' ? 'good' : 'warn';
      announce(t(`care.brood.${result.brood}`, { temp }), tone);
    },
    [announce, careOpen, celebrateWish, performCare, playCues, signalTutorial, species.temperatureTargetCelsius, stop, t]
  );

  const settleMist = useCallback(() => {
    settleTimer.current = null;
    const startPct = mistStart.current;
    mistStart.current = null;
    setSoaking(false);
    if (startPct == null || !careOpen()) {
      return;
    }
    const heartsBefore = careLogOf(petRef.current).hearts;
    const result = performCare({ kind: 'mist_settled', startPct });
    if (!mistLanded(result)) {
      return;
    }
    playCues(moistureReleaseCues(result.mist));
    const perfect = result.mist === 'perfect';
    if (perfect) {
      setCheerPulse((pulse) => pulse + 1);
    }
    signalTutorial('mist', result.mist);
    if (celebrateWish(result, heartsBefore)) {
      return;
    }
    void triggerCareRelease(careReleaseFeel(result.mist));
    const humidity = String(Math.round(species.humidityTargetPct));
    const tone: CareNoticeTone = perfect ? 'great' : result.mist === 'dewy' ? 'good' : 'warn';
    announce(t(`care.mist.${result.mist}`, { humidity }), tone);
  }, [announce, careOpen, celebrateWish, performCare, playCues, signalTutorial, species.humidityTargetPct, t]);

  const onSpritz = useCallback(() => {
    if (!careOpen() || prefersDryNest(species)) {
      return;
    }
    if (mistStart.current == null) {
      mistStart.current = readClimate(petRef.current, species, Date.now()).humidityPct;
    }
    const result = performCare({ kind: 'spritz' });
    if (!spritzLanded(result)) {
      mistStart.current = null;
      clearTimer(settleTimer);
      setSoaking(false);
      return;
    }
    play(spritzEffect(spritzCount.current));
    spritzCount.current += 1;
    void triggerImpact(ImpactFeedbackStyle.Light);
    setMistPulse((pulse) => pulse + 1);
    setSoaking(true);
    clearTimer(settleTimer);
    settleTimer.current = setTimeout(settleMist, MIST_SETTLE_MS);
  }, [careOpen, performCare, play, settleMist, species]);

  const onEggTap = useCallback(() => {
    if (!careOpen()) {
      return;
    }
    signalTutorial('egg_taps');
    const now = Date.now();
    taps.current = [...taps.current.filter((at) => now - at <= LULLABY_SPAN_MS), now];
    clearTimer(tapTimer);
    if (taps.current.length < LULLABY_TAPS) {
      setLullabyTaps(taps.current.length);
      tapTimer.current = setTimeout(() => {
        tapTimer.current = null;
        taps.current = [];
        setLullabyTaps(0);
      }, LULLABY_SPAN_MS);
      return;
    }
    taps.current = [];
    setLullabyTaps(LULLABY_TAPS);
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      setLullabyTaps(0);
    }, songResponseMs);
    const heartsBefore = careLogOf(petRef.current).hearts;
    const result = performCare({ kind: 'lullaby' });
    if (!result) {
      return;
    }
    if (celebrateWish(result, heartsBefore)) {
      return;
    }
    if (result.credited) {
      void triggerSelection();
      setCheerPulse((pulse) => pulse + 1);
      announce(t('care.lullaby'), 'good');
    }
  }, [announce, careOpen, celebrateWish, performCare, signalTutorial, songResponseMs, t]);

  return {
    notice,
    soaking,
    brooding,
    lullabyTaps,
    warmPulse,
    mistPulse,
    cheerPulse,
    heartPulse,
    onBroodStart,
    onBroodEnd,
    onBroodTooShort,
    onSpritz,
    onEggTap,
  };
}
