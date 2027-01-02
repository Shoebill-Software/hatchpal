import { getRearingProfile } from '@/data/rearing';
import { fieldNoteCounts } from '@/i18n/field-notes';
import { localizedSpecies } from '@/i18n/species-text';
import {
  projectedClimateLossEpoch,
  readClimate,
  type HumidityStatus,
  type NestTemper,
  type TemperatureStatus,
  type VitalityMood,
} from '@/domain/climateEngine';
import { eggLifeDay, isFieldNoteUnread, resolveFieldBook } from '@/domain/fieldNotes';
import { activeWish, careLogOf, eggDay, prefersDryNest, WISH_WINDOW_MS } from '@/domain/nestCare';
import { DAY_MS, weatherAt, type NestWeather } from '@/domain/nestWeather';
import { calculateIncubationProgress, resolveEffectiveEpoch, resolvePetSnapshot } from '@/domain/timeEngine';
import { resolveHygieneTier } from '@/domain/rearing/careRules';
import { stageLabelKey } from '@/domain/rearing/phases';
import { resolveRearingSnapshot } from '@/domain/rearing/rearingEngine';
import { rearingStatus } from '@/domain/rearing/status';
import type { RearingRecord, RearingStage } from '@/domain/rearing/types';
import type { PetInstance, SpeciesConfig, SpeciesId, WishKind } from '@/domain/types';
import { formatTemperature, getElapsedSpan, translate, type TranslationKey } from '@/i18n';

export const APP_GROUP_ID = 'group.com.shoebillsoftware.hatchpal';
export const WIDGET_PAYLOAD_KEY = 'hatchpal.widget.payload';
export const WIDGET_KIND = 'HatchPalWidget';

/**
 * Flat keys from the first home-screen release. Still written beside the
 * timeline so an older widget extension can decode the current frame.
 * `temperatureStatus` and `humidityStatus` stay `optimal` | `warning`.
 */
export const LEGACY_WIDGET_KEYS = [
  'petId',
  'speciesId',
  'nickname',
  'incubationDayDisplay',
  'progressPct',
  'temperatureCelsius',
  'temperatureStatus',
  'humidityPct',
  'humidityStatus',
  'isReadyToHatch',
  'lastUpdatedEpoch',
] as const;

export type LegacyWidgetBand = 'optimal' | 'warning';

export type LegacyWidgetSnapshot = {
  incubationDayDisplay: string;
  progressPct: number;
  temperatureCelsius: number;
  temperatureStatus: LegacyWidgetBand;
  humidityPct: number;
  humidityStatus: LegacyWidgetBand;
  isReadyToHatch: boolean;
  lastUpdatedEpoch: number;
};

/** How far ahead the home screen can render without opening the app. */
export const WIDGET_HORIZON_MS = 18 * 60 * 60 * 1000;
/** Climate is sampled on this cadence, plus day and wish boundaries. */
export const WIDGET_STEP_MS = 30 * 60 * 1000;
const MAX_FRAMES = 48;

export type WidgetPhase = 'empty' | 'incubating' | 'ready' | 'hatched' | 'unviable' | 'growing';

/** What the last line is about. Decides its symbol and colour. */
export type WidgetFooterKind = 'wish' | 'care' | 'note' | 'calm';

/** An animal in the sanctuary together with its care record. */
export type WidgetSpecimen = {
  record: RearingRecord;
  nickname: string;
};

export type WidgetAppearance = 'system' | 'light' | 'dark';

export type WidgetFrame = {
  atEpoch: number;
  phase: Exclude<WidgetPhase, 'empty'>;
  headline: string;
  detail: string;
  footer: string | null;
  footerKind: WidgetFooterKind | null;
  /** Name of the image in the widget's asset catalog. */
  picture: string;
  progressPct: number;
  temperatureText: string;
  warmthLabel: string;
  warmthOptimal: boolean;
  humidityText: string;
  humidityLabel: string;
  humidityOptimal: boolean;
  inSweetSpot: boolean;
  onStrike: boolean;
  pipped: boolean;
  accessibilityLabel: string;
};

export type WidgetPayload = {
  phase: WidgetPhase;
  petId: string;
  speciesId: string;
  nickname: string;
  commonName: string;
  clutchLabel: string | null;
  hearts: number;
  /** The choice made in the settings, so the widget matches the app. */
  appearance: WidgetAppearance;
  warmthTitle: string;
  humidityTitle: string;
  emptyTitle: string;
  emptyBody: string;
  unviableTitle: string;
  unviableBody: string;
  hatchedDetail: string;
  frames: WidgetFrame[];
} & Partial<LegacyWidgetSnapshot>;

export type WidgetSyncReason =
  | 'hydrate'
  | 'adopt'
  | 'focus'
  | 'warm'
  | 'mist'
  | 'hatch'
  | 'clear'
  | 'rename'
  | 'care'
  | 'loss'
  | 'clutch';

export type WidgetPetStamp = {
  id: string;
  isHatched: boolean;
  lastWarmedEpoch: number;
  lastMistedEpoch: number;
  nickname?: string;
  status?: string;
  care?: { hearts?: number } | null;
};

export type WidgetWatchState = {
  hasHydrated: boolean;
  activePet: WidgetPetStamp | null;
  cradleOrder?: readonly string[];
  activePetIndex?: number;
};

export type WidgetClutch = {
  index: number;
  count: number;
};

export type WidgetDefaultsClient = {
  set(key: string, value: string): void;
  remove(key: string): void;
  reloadAllTimelines(): void;
};

type ExtensionStorageModule = {
  new (appGroup: string): {
    set(key: string, value?: string): void;
    remove(key: string): void;
  };
  reloadWidget(name?: string): void;
};

const WARMTH_KEY: Record<TemperatureStatus, TranslationKey> = {
  optimal: 'climate.optimal',
  too_cold: 'climate.tooCold',
  too_warm: 'climate.tooWarm',
};

const HUMIDITY_KEY: Record<HumidityStatus, TranslationKey> = {
  optimal: 'climate.optimal',
  dry: 'climate.dry',
  humid: 'climate.humid',
};

const TEMPER_KEY: Record<Exclude<NestTemper, 'content' | 'chilly' | 'parched'>, TranslationKey> = {
  fussy: 'widget.temper.fussy',
  on_strike: 'widget.temper.strike',
};

const WISH_KEY: Record<WishKind, TranslationKey> = {
  perfect_brood: 'widget.wish.perfect_brood',
  perfect_mist: 'widget.wish.perfect_mist',
  lullaby: 'widget.wish.lullaby',
  peek: 'widget.wish.peek',
  sweet_spot: 'widget.wish.sweet_spot',
  turn: 'widget.wish.turn',
  answer_call: 'widget.wish.answer_call',
};

const WEATHER_KEY: Record<NestWeather, TranslationKey> = {
  mild: 'weather.mild',
  cold_snap: 'weather.cold_snap',
  balmy: 'weather.balmy',
  dry_spell: 'weather.dry_spell',
  muggy: 'weather.muggy',
};

const MOOD_KEY: Record<VitalityMood, TranslationKey> = {
  thriving: 'climate.thriving',
  steady: 'climate.steady',
  sluggish: 'climate.sluggish',
  chilled: 'climate.chilled',
};

const WEATHER_EFFECT_KEY: Record<NestWeather, TranslationKey> = {
  mild: 'weather.effect.mild',
  cold_snap: 'weather.effect.cold_snap',
  balmy: 'weather.effect.balmy',
  dry_spell: 'weather.effect.dry_spell',
  muggy: 'weather.effect.muggy',
};

let cachedClient: WidgetDefaultsClient | null = null;

export function formatIncubationDay(ageDays: number, incubationDays: number): string {
  const total = Math.max(1, Math.round(Number.isFinite(incubationDays) ? incubationDays : 1));
  const elapsed = Number.isFinite(ageDays) ? Math.floor(ageDays) : 0;
  const day = Math.min(total, Math.max(0, elapsed));
  return translate('metric.dayOf', { day, total });
}

export function clutchContext(state: {
  cradleOrder?: readonly string[];
  activePetIndex?: number;
}): WidgetClutch | null {
  const count = state.cradleOrder?.length ?? 0;
  if (count <= 1) {
    return null;
  }
  const raw = state.activePetIndex ?? 0;
  const index = Number.isFinite(raw) ? Math.min(count - 1, Math.max(0, Math.floor(raw))) : 0;
  return { index, count };
}

/**
 * Epochs the widget can render on its own. Climate decay, the next wish, and
 * the next incubation day are all closed-form, so the home screen stays honest
 * after HatchPal leaves the foreground.
 */
export function widgetFrameEpochs(laidAtEpoch: number, nowEpoch: number): number[] {
  const now = Math.round(nowEpoch);
  if (!Number.isFinite(now)) {
    return [];
  }
  const end = now + WIDGET_HORIZON_MS;
  const marks = new Set<number>([now]);
  for (let cursor = now + WIDGET_STEP_MS; cursor <= end; cursor += WIDGET_STEP_MS) {
    marks.add(Math.round(cursor));
  }
  if (Number.isFinite(laidAtEpoch)) {
    addBoundaries(marks, laidAtEpoch, now, end, DAY_MS);
    addBoundaries(marks, laidAtEpoch, now, end, WISH_WINDOW_MS);
  }
  return [...marks]
    .filter((epoch) => epoch >= now && epoch <= end)
    .sort((left, right) => left - right)
    .slice(0, MAX_FRAMES);
}

export function emptyWidgetPayload(): WidgetPayload {
  return {
    phase: 'empty',
    petId: '',
    speciesId: '',
    nickname: '',
    commonName: '',
    clutchLabel: null,
    hearts: 0,
    appearance: 'system',
    warmthTitle: translate('widget.warmth'),
    humidityTitle: translate('widget.humidity'),
    emptyTitle: translate('nest.emptyTitle'),
    emptyBody: translate('widget.emptyBody'),
    unviableTitle: translate('nest.unviableTitle'),
    unviableBody: translate('nest.unviableBody'),
    hatchedDetail: translate('nest.placeHatched'),
    frames: [],
  };
}

export function buildWidgetPayload(
  pet: PetInstance,
  nowEpoch: number,
  clutch?: WidgetClutch | null,
  /** An animal being raised at the same time. It is mentioned when the egg needs nothing. */
  specimen?: WidgetSpecimen | null,
  readFieldNotes: Readonly<Record<string, string>> = {}
): WidgetPayload | null {
  if (!pet.id) {
    return null;
  }
  const species = localizedSpecies(pet.speciesId);
  const now = Number.isFinite(nowEpoch) ? Math.round(nowEpoch) : Date.now();
  const nickname = displayName(pet.nickname, species.commonName);
  const hearts = heartCount(pet);
  const clutchLabel =
    clutch && clutch.count > 1
      ? translate('widget.clutch', { index: clutch.index + 1, count: clutch.count })
      : null;
  const shared = {
    petId: pet.id,
    speciesId: pet.speciesId,
    nickname,
    commonName: species.commonName,
    clutchLabel,
    hearts,
    appearance: 'system' as const,
    warmthTitle: translate('widget.warmth'),
    humidityTitle: translate('widget.humidity'),
    emptyTitle: translate('nest.emptyTitle'),
    emptyBody: translate('widget.emptyBody'),
    unviableTitle: translate('nest.unviableTitle'),
    unviableBody: translate('nest.unviableBody'),
    hatchedDetail: translate('nest.placeHatched'),
  };
  const careLineAt = (epoch: number) => {
    const need = specimen ? specimenState(specimen, epoch)?.need : null;
    return specimen && need ? `${specimen.nickname}: ${need}` : null;
  };

  const snapshot = resolvePetSnapshot(pet, species, now);
  if (snapshot.isHatched || snapshot.isUnviable || snapshot.isClockTampered) {
    const frame = makeFrame(pet, species, now, shared, null, readFieldNotes);
    return attachLegacy({ phase: frame.phase, ...shared, frames: [frame] });
  }

  const frames: WidgetFrame[] = [];
  let previousKey = '';
  for (const epoch of widgetFrameEpochs(pet.laidAtEpoch, now)) {
    const frame = makeFrame(pet, species, epoch, shared, careLineAt(epoch), readFieldNotes);
    const key = pictureKey(frame);
    if (key !== previousKey) {
      frames.push(frame);
      previousKey = key;
    }
    if (frame.phase === 'unviable') {
      break;
    }
  }
  const safeFrames = frames.length > 0 ? frames : [makeFrame(pet, species, now, shared, careLineAt(now), readFieldNotes)];
  return attachLegacy({
    phase: safeFrames[0]?.phase ?? 'incubating',
    ...shared,
    frames: safeFrames,
  });
}

export function widgetSyncReason(
  previous: WidgetWatchState,
  next: WidgetWatchState
): WidgetSyncReason | null {
  if (!next.hasHydrated) {
    return null;
  }
  if (!previous.hasHydrated) {
    return 'hydrate';
  }

  const before = previous.activePet;
  const after = next.activePet;
  if (before?.id !== after?.id) {
    if (!after) {
      return 'clear';
    }
    if (!before) {
      return 'adopt';
    }
    return 'focus';
  }
  if (!before || !after) {
    return null;
  }
  if (!before.isHatched && after.isHatched) {
    return 'hatch';
  }
  if (statusOf(before) !== statusOf(after)) {
    return 'loss';
  }
  if (before.lastWarmedEpoch !== after.lastWarmedEpoch) {
    return 'warm';
  }
  if (before.lastMistedEpoch !== after.lastMistedEpoch) {
    return 'mist';
  }
  if ((before.nickname ?? '') !== (after.nickname ?? '')) {
    return 'rename';
  }
  if (heartsOf(before) !== heartsOf(after)) {
    return 'care';
  }
  if (clutchSignature(previous) !== clutchSignature(next)) {
    return 'clutch';
  }
  return null;
}

function loadIosWidgetClient(): WidgetDefaultsClient | null {
  if (process.env.JEST_WORKER_ID) {
    return null;
  }
  try {
    const reactNative = require('react-native') as { Platform?: { OS?: string } };
    if (reactNative.Platform?.OS !== 'ios') {
      return null;
    }
    const imported = require('@bacons/apple-targets') as { ExtensionStorage: ExtensionStorageModule };
    const storage = new imported.ExtensionStorage(APP_GROUP_ID);
    return {
      set(key, value) {
        storage.set(key, value);
      },
      remove(key) {
        storage.remove(key);
      },
      reloadAllTimelines() {
        imported.ExtensionStorage.reloadWidget();
      },
    };
  } catch {
    return null;
  }
}

function resolveClient(override?: WidgetDefaultsClient): WidgetDefaultsClient | null {
  if (override) {
    return override;
  }
  if (cachedClient) {
    return cachedClient;
  }
  const client = loadIosWidgetClient();
  if (client) {
    cachedClient = client;
  }
  return client;
}

export function reloadWidgetTimelines(client?: WidgetDefaultsClient): void {
  const resolved = resolveClient(client);
  if (!resolved) {
    return;
  }
  try {
    resolved.reloadAllTimelines();
  } catch {
    // A widget refresh must never interrupt nest care.
  }
}

export function publishWidgetSnapshot(
  state: {
    activePet: PetInstance | null;
    cradleOrder?: readonly string[];
    activePetIndex?: number;
    specimens?: readonly WidgetSpecimen[];
    appearance?: WidgetAppearance;
    readFieldNotes?: Readonly<Record<string, string>>;
  },
  nowEpoch: number,
  options?: { reload?: boolean; client?: WidgetDefaultsClient }
): WidgetPayload {
  return publishWidgetForPet(state.activePet, nowEpoch, {
    ...options,
    clutch: clutchContext(state),
    specimen: specimenInFocus(state.specimens ?? [], nowEpoch),
    appearance: state.appearance,
    readFieldNotes: state.readFieldNotes,
  });
}

export function publishWidgetForPet(
  pet: PetInstance | null,
  nowEpoch: number,
  options?: {
    reload?: boolean;
    client?: WidgetDefaultsClient;
    clutch?: WidgetClutch | null;
    specimen?: WidgetSpecimen | null;
    appearance?: WidgetAppearance;
    readFieldNotes?: Readonly<Record<string, string>>;
  }
): WidgetPayload {
  const client = resolveClient(options?.client);
  const specimen = options?.specimen ?? null;
  const readFieldNotes = options?.readFieldNotes ?? {};
  const content = pet
    ? buildWidgetPayload(pet, nowEpoch, options?.clutch, specimen, readFieldNotes)
    : specimen
      ? buildRearingWidgetPayload(specimen, nowEpoch, readFieldNotes)
      : null;
  const payload: WidgetPayload = { ...(content ?? emptyWidgetPayload()), appearance: options?.appearance ?? 'system' };
  if (!client) {
    return payload;
  }

  try {
    client.set(WIDGET_PAYLOAD_KEY, JSON.stringify(payload));
  } catch {
    return payload;
  }

  if (options?.reload !== false) {
    reloadWidgetTimelines(client);
  }
  return payload;
}

type FrameShared = {
  nickname: string;
  commonName: string;
  clutchLabel: string | null;
  hearts: number;
  unviableTitle: string;
  unviableBody: string;
  hatchedDetail: string;
};

function makeFrame(
  pet: PetInstance,
  species: SpeciesConfig,
  epoch: number,
  shared: FrameShared,
  careLine: string | null,
  readFieldNotes: Readonly<Record<string, string>> = {}
): WidgetFrame {
  const clock = resolveEffectiveEpoch(epoch, pet.lastVerifiedEpoch);
  const snapshot = resolvePetSnapshot(pet, species, epoch);
  const climate = readClimate(pet, species, clock.effectiveEpoch);
  const phase: WidgetFrame['phase'] = snapshot.isUnviable
    ? 'unviable'
    : snapshot.isHatched
      ? 'hatched'
      : snapshot.isReadyToHatch
        ? 'ready'
        : 'incubating';
  const weather = weatherAt(pet, epoch);
  const weatherLabel = translate(WEATHER_KEY[weather]);
  const weatherDetail = `${weatherLabel} · ${translate(WEATHER_EFFECT_KEY[weather])}`;
  const wish = phase === 'incubating' || phase === 'ready' ? activeWish(pet, species, epoch) : null;
  const headline =
    phase === 'unviable'
      ? translate('sanctuary.nestCold')
      : phase === 'hatched'
        ? translate('widget.hatched')
        : phase === 'ready'
          ? translate('widget.ready')
          : formatIncubationDay(snapshot.ageDays, species.incubationDays);
  let detail =
    phase === 'unviable' ? shared.unviableBody : phase === 'hatched' ? shared.hatchedDetail : weatherDetail;
  if (snapshot.isClockTampered && phase !== 'unviable' && phase !== 'hatched') {
    detail = translate('widget.clockPaused');
  }
  const prefersDry = prefersDryNest(species);
  const footerLine = frameFooter({
    phase,
    temperLine: temperPhrase(climate.temper, climate.temperatureStatus, climate.humidityStatus, prefersDry),
    wishLine: wish ? wishPhrase(wish.kind, wish.endsAt, epoch) : null,
    careLine,
    hasNewNote: hasNewNote(
      pet.speciesId,
      species.incubationDays,
      eggLifeDay(eggDay(pet, clock.effectiveEpoch), species.incubationDays),
      readFieldNotes[pet.id]
    ),
    hearts: shared.hearts,
    clutchLabel: shared.clutchLabel,
    prefersDry,
  });
  const footer = footerLine?.text ?? null;
  const lossEpoch = phase === 'unviable' ? projectedClimateLossEpoch(pet, species, clock.effectiveEpoch) : null;
  const progressPct =
    lossEpoch != null
      ? clampUnit(calculateIncubationProgress(pet.laidAtEpoch, lossEpoch, species.incubationDays))
      : clampUnit(snapshot.incubationProgress);
  const temperatureText = widgetTemperature(climate.temperatureCelsius);
  const humidityText = formatHumidity(climate.humidityPct);
  const warmthLabel = translate(WARMTH_KEY[climate.temperatureStatus]);
  const humidityLabel = translate(HUMIDITY_KEY[climate.humidityStatus]);
  const mood = climate.temper === 'content' ? translate(MOOD_KEY[climate.mood]) : null;

  return {
    atEpoch: Math.round(epoch),
    phase,
    headline,
    detail,
    footer,
    footerKind: footerLine?.kind ?? null,
    picture:
      phase === 'hatched'
        ? `animal-${pet.speciesId}-juvenile`
        : `nest-${pet.speciesId}${snapshot.isPipped && phase !== 'unviable' ? '-pipped' : ''}`,
    progressPct,
    temperatureText,
    warmthLabel,
    warmthOptimal: climate.temperatureStatus === 'optimal',
    humidityText,
    humidityLabel,
    humidityOptimal: climate.humidityStatus === 'optimal',
    inSweetSpot: climate.inSweetSpot,
    onStrike: climate.temper === 'on_strike',
    pipped: snapshot.isPipped,
    accessibilityLabel: accessibilityLabel({
      nickname: shared.nickname,
      commonName: shared.commonName,
      phase,
      headline,
      detail,
      footer,
      temperatureText,
      warmthLabel,
      humidityText,
      humidityLabel,
      mood,
      clutchLabel: shared.clutchLabel,
      unviableTitle: shared.unviableTitle,
      unviableBody: shared.unviableBody,
      prefersDry,
    }),
  };
}

function attachLegacy(payload: WidgetPayload): WidgetPayload {
  const frame = payload.frames[0];
  if (!frame || payload.phase === 'empty') {
    return payload;
  }
  return { ...payload, ...legacySnapshot(frame) };
}

function legacySnapshot(frame: WidgetFrame): LegacyWidgetSnapshot {
  return {
    incubationDayDisplay: frame.headline,
    progressPct: frame.progressPct,
    temperatureCelsius: parseReading(frame.temperatureText),
    temperatureStatus: frame.warmthOptimal ? 'optimal' : 'warning',
    humidityPct: parseReading(frame.humidityText),
    humidityStatus: frame.humidityOptimal ? 'optimal' : 'warning',
    isReadyToHatch: frame.phase === 'ready',
    lastUpdatedEpoch: frame.atEpoch,
  };
}

function temperPhrase(
  temper: NestTemper,
  temperature: TemperatureStatus,
  humidity: HumidityStatus,
  prefersDry: boolean
): string | null {
  if (temper === 'content') {
    return null;
  }
  if (temper === 'chilly') {
    if (prefersDry) {
      return translate('widget.temper.heatSlipping');
    }
    return translate(temperature === 'too_warm' ? 'widget.temper.flushed' : 'widget.temper.chilly');
  }
  if (temper === 'parched') {
    return translate(humidity === 'humid' ? 'widget.temper.soggy' : 'widget.temper.parched');
  }
  return translate(TEMPER_KEY[temper]);
}

function wishPhrase(kind: WishKind, endsAt: number, epoch: number): string {
  const label = translate(WISH_KEY[kind]);
  const span = getElapsedSpan(epoch, endsAt);
  if (span.unit === 'now') {
    return `${label} · ${translate('wish.timeNow')}`;
  }
  if (span.unit === 'minute') {
    return `${label} · ${translate('wish.minutesCompact', { count: span.count })}`;
  }
  if (span.unit === 'hour') {
    return `${label} · ${translate('wish.hoursCompact', { count: span.count })}`;
  }
  return `${label} · ${translate('wish.daysCompact', { count: span.count })}`;
}

type FooterLine = { text: string; kind: WidgetFooterKind };

/** One line only: what the egg wants, then an animal that needs care, then something to read. */
function frameFooter(input: {
  phase: WidgetFrame['phase'];
  temperLine: string | null;
  wishLine: string | null;
  careLine: string | null;
  hasNewNote: boolean;
  hearts: number;
  clutchLabel: string | null;
  prefersDry: boolean;
}): FooterLine | null {
  if (input.phase === 'unviable') {
    return null;
  }
  const hearts = input.hearts > 0 ? translate('widget.heartsLine', { count: input.hearts }) : null;
  if (input.phase === 'hatched') {
    return hearts ? { text: hearts, kind: 'calm' } : null;
  }
  const urgent = [input.temperLine, input.wishLine].filter((line): line is string => Boolean(line));
  if (urgent.length > 0) {
    return { text: urgent.join(' · '), kind: input.temperLine ? 'care' : 'wish' };
  }
  if (input.careLine) {
    return { text: input.careLine, kind: 'care' };
  }
  if (input.hasNewNote) {
    return { text: translate('fieldNotes.linkNew'), kind: 'note' };
  }
  const calm = [hearts, input.clutchLabel].filter((line): line is string => Boolean(line));
  if (calm.length === 0 && input.prefersDry) {
    calm.push(translate('care.prefersDry'));
  }
  return calm.length > 0 ? { text: calm.join(' · '), kind: 'calm' } : null;
}

function hasNewNote(
  speciesId: SpeciesId,
  incubationDays: number,
  lifeDay: number,
  readKey: string | undefined
): boolean {
  const profile = getRearingProfile(speciesId);
  if (!profile) return false;
  const span = { incubationDays, subadultFromDay: profile.subadultFromDay, rearingDays: profile.rearingDays };
  const fresh = resolveFieldBook(span, lifeDay, fieldNoteCounts(speciesId)).fresh;
  return isFieldNoteUnread(fresh, readKey);
}

function specimenState({ record }: WidgetSpecimen, epoch: number) {
  const profile = getRearingProfile(record.speciesId);
  if (!profile) return null;
  const snapshot = resolveRearingSnapshot(record, profile, epoch);
  const hygiene = resolveHygieneTier(snapshot.growthDays, profile).kind;
  const need = snapshot.isComplete || snapshot.isClockTampered
    ? null
    : snapshot.isHungry
      ? translate('rearing.care.feed')
      : snapshot.isDirty
        ? translate(`rearing.care.${hygiene}`)
        : null;
  return { snapshot, hygiene, need };
}

/** The animal that needs something now, or else the youngest one still growing. Grown animals have no duties. */
export function specimenInFocus(specimens: readonly WidgetSpecimen[], nowEpoch: number): WidgetSpecimen | null {
  const growing = specimens
    .map((specimen) => ({ specimen, state: specimenState(specimen, nowEpoch) }))
    .filter(({ state }) => state !== null && !state.snapshot.isComplete)
    .sort((left, right) => right.specimen.record.hatchEpoch - left.specimen.record.hatchEpoch);
  return (growing.find(({ state }) => state?.need) ?? growing[0])?.specimen ?? null;
}

/** Shown while no egg is in the nest. */
export function buildRearingWidgetPayload(
  specimen: WidgetSpecimen,
  nowEpoch: number,
  readFieldNotes: Readonly<Record<string, string>> = {}
): WidgetPayload | null {
  const { record } = specimen;
  const species = localizedSpecies(record.speciesId);
  const now = Math.round(nowEpoch);
  const nickname = displayName(specimen.nickname, species.commonName);
  const frames: WidgetFrame[] = [];
  for (const epoch of widgetFrameEpochs(record.hatchEpoch, now)) {
    const state = specimenState(specimen, epoch);
    if (!state) return null;
    const { snapshot, hygiene, need } = state;
    const stage = translate(stageLabelKey(snapshot.stage, snapshot.completionKind));
    const headline = `${stage} · ${translate('metric.ageDay', { day: Math.floor(snapshot.ageDays) })}`;
    const detail = snapshot.isClockTampered
      ? translate('widget.clockPaused')
      : translate(`rearing.status.${rearingStatus(snapshot, hygiene)}`, { name: nickname });
    const isNew = hasNewNote(
      record.speciesId,
      species.incubationDays,
      species.incubationDays + snapshot.growthDays,
      readFieldNotes[record.specimenId]
    );
    const footer: FooterLine | null = need
      ? { text: need, kind: 'care' }
      : isNew
        ? { text: translate('fieldNotes.linkNew'), kind: 'note' }
        : null;
    const frame: WidgetFrame = {
      atEpoch: Math.round(epoch),
      phase: 'growing',
      headline,
      detail,
      footer: footer?.text ?? null,
      footerKind: footer?.kind ?? null,
      picture: animalPicture(record, snapshot.stage),
      progressPct: clampUnit(snapshot.progress),
      temperatureText: '',
      warmthLabel: '',
      warmthOptimal: true,
      humidityText: '',
      humidityLabel: '',
      humidityOptimal: true,
      inSweetSpot: true,
      onStrike: false,
      pipped: false,
      accessibilityLabel: [nickname, species.commonName, headline, detail, footer?.text]
        .filter(Boolean)
        .join('. ')
        .replace(/\.\./g, '.'),
    };
    const last = frames[frames.length - 1];
    if (!last || pictureKey(last) !== pictureKey(frame)) frames.push(frame);
  }
  return {
    ...emptyWidgetPayload(),
    phase: 'growing',
    petId: record.specimenId,
    speciesId: record.speciesId,
    nickname,
    commonName: species.commonName,
    frames,
  };
}

/** File names from scripts/widget/render-art.cjs. The widget falls back to the plain name without a sex. */
function animalPicture(record: RearingRecord, stage: RearingStage): string {
  const name = `animal-${record.speciesId}-${stage}`;
  return record.sex === 'male' ? `${name}-male` : name;
}

function accessibilityLabel(input: {
  nickname: string;
  commonName: string;
  phase: WidgetFrame['phase'];
  headline: string;
  detail: string;
  footer: string | null;
  temperatureText: string;
  warmthLabel: string;
  humidityText: string;
  humidityLabel: string;
  mood: string | null;
  clutchLabel: string | null;
  unviableTitle: string;
  unviableBody: string;
  prefersDry: boolean;
}): string {
  if (input.phase === 'unviable') {
    return `${input.nickname}. ${input.unviableTitle}. ${input.unviableBody}`;
  }
  if (input.phase === 'hatched') {
    return [input.nickname, input.commonName, input.detail, input.footer].filter(Boolean).join('. ');
  }
  return [
    input.nickname,
    input.commonName,
    input.headline,
    input.detail,
    `${translate('widget.warmth')} ${input.temperatureText}, ${input.warmthLabel}`,
    `${translate('widget.humidity')} ${input.humidityText}, ${input.humidityLabel}`,
    input.prefersDry ? translate('care.prefersDry') : null,
    input.clutchLabel,
    input.footer,
    input.mood,
  ]
    .filter((part): part is string => Boolean(part && part.length > 0))
    .join('. ');
}

function pictureKey(frame: WidgetFrame): string {
  return [
    frame.phase,
    frame.headline,
    frame.detail,
    frame.footer ?? '',
    frame.picture,
    frame.temperatureText,
    frame.warmthLabel,
    frame.humidityText,
    frame.humidityLabel,
    frame.onStrike ? '1' : '0',
    frame.pipped ? '1' : '0',
  ].join('|');
}

function displayName(nickname: string, fallback: string): string {
  const trimmed = nickname.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function heartCount(pet: PetInstance): number {
  const hearts = careLogOf(pet).hearts;
  if (!Number.isFinite(hearts) || hearts <= 0) {
    return 0;
  }
  return Math.min(999, Math.floor(hearts));
}

function parseReading(text: string): number {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) ? value : 0;
}

function widgetTemperature(celsius: number): string {
  return `${formatTemperature(Number.isFinite(celsius) ? Math.round(celsius * 10) / 10 : 0)}°`;
}

function formatHumidity(pct: number): string {
  if (!Number.isFinite(pct)) {
    return '0%';
  }
  return `${Math.round(pct)}%`;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

function addBoundaries(marks: Set<number>, origin: number, now: number, end: number, period: number): void {
  if (!Number.isFinite(origin) || !Number.isFinite(period) || period <= 0) {
    return;
  }
  const elapsed = now - origin;
  let next = origin + (Math.floor(elapsed / period) + 1) * period;
  if (next <= now) {
    next += period;
  }
  while (next <= end && marks.size < MAX_FRAMES + 8) {
    marks.add(Math.round(next));
    next += period;
  }
}

function statusOf(pet: WidgetPetStamp): string {
  return pet.status === 'unviable' ? 'unviable' : 'incubating';
}

function heartsOf(pet: WidgetPetStamp): number {
  const hearts = pet.care?.hearts;
  if (typeof hearts !== 'number' || !Number.isFinite(hearts) || hearts <= 0) {
    return 0;
  }
  return Math.floor(hearts);
}

function clutchSignature(state: WidgetWatchState): string {
  const count = state.cradleOrder?.length ?? 0;
  const index = state.activePetIndex ?? 0;
  return `${index}/${count}`;
}
