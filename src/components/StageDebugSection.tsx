import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getRearingProfile } from '@/data/rearing';
import { getSpeciesConfig } from '@/data/species';
import { useNestPalette } from '@/constants/nest';
import { setEggAgeDays, setRearingAgeDays, setRearingNeed } from '@/services/stageDebug';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { useRearingStore } from '@/store/useRearingStore';

export interface StageDebugSectionProps {
  onHide: () => void;
}

/** First day after the yolk reserve, because until then no animal eats. */
const hungryDay = (profile: { yolkReserveDays: number }) => Math.max(3, Math.ceil(profile.yolkReserveDays) + 1);

export function StageDebugSection({ onHide }: StageDebugSectionProps) {
  const palette = useNestPalette();
  const activePet = usePetStore((state) => state.activePet);
  const records = useRearingStore((state) => state.records);
  const hatchedArchive = useCollectionStore((state) => state.hatchedArchive);
  const [feedback, setFeedback] = useState<string | null>(null);

  const rearingList = Object.values(records).map((record) => {
    const archived = hatchedArchive.find((item) => item.id === record.specimenId);
    const species = getSpeciesConfig(record.speciesId);
    const profile = getRearingProfile(record.speciesId);
    return {
      record,
      name: archived?.nickname || species.commonName,
      speciesName: species.commonName,
      profile,
    };
  });

  const activeSpecies = activePet ? getSpeciesConfig(activePet.speciesId) : null;

  return (
    <View style={[styles.box, { borderColor: palette.border, backgroundColor: palette.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Debug: Entwicklungsstand</Text>
        <Pressable onPress={onHide} hitSlop={8}>
          <Text style={[styles.hide, { color: palette.action }]}>Ausblenden</Text>
        </Pressable>
      </View>

      {feedback ? <Text style={[styles.feedback, { color: palette.optimal }]}>{feedback}</Text> : null}

      {activePet && activeSpecies ? (
        <View style={styles.group}>
          <Text style={[styles.label, { color: palette.textMuted }]}>
            Ei: {activePet.nickname || activeSpecies.commonName}
          </Text>
          <View style={styles.row}>
            <Chip
              label="Tag 0"
              onPress={() => {
                setEggAgeDays(activePet.id, 0);
                setFeedback('Ei auf Tag 0 gesetzt.');
              }}
            />
            <Chip
              label={`Halbzeit (Tag ${Math.floor(activeSpecies.incubationDays / 2)})`}
              onPress={() => {
                const day = Math.floor(activeSpecies.incubationDays / 2);
                setEggAgeDays(activePet.id, day);
                setFeedback(`Ei auf Tag ${day} gesetzt.`);
              }}
            />
            <Chip
              label="Schlupfbereit"
              onPress={() => {
                setEggAgeDays(activePet.id, activeSpecies.incubationDays);
                setFeedback('Ei ist jetzt schlupfbereit.');
              }}
            />
          </View>
        </View>
      ) : null}

      {rearingList.map(({ record, name, profile }) => (
        <View key={record.specimenId} style={styles.group}>
          <Text style={[styles.label, { color: palette.textMuted }]}>
            Aufzucht: {name} (Tag {Math.floor(record.growthDays)})
          </Text>
          <View style={styles.row}>
            <Chip
              label={`Jungtier (Tag ${hungryDay(profile)})`}
              onPress={() => {
                setRearingAgeDays(record.specimenId, hungryDay(profile));
                setFeedback(`${name} auf Jungtier gesetzt.`);
              }}
            />
            <Chip
              label={`Heranwachsend (Tag ${profile.subadultFromDay})`}
              onPress={() => {
                setRearingAgeDays(record.specimenId, profile.subadultFromDay);
                setFeedback(`${name} auf Heranwachsend gesetzt.`);
              }}
            />
            <Chip
              label="Ausgewachsen"
              onPress={() => {
                setRearingAgeDays(record.specimenId, profile.rearingDays);
                setFeedback(`${name} auf Ausgewachsen gesetzt.`);
              }}
            />
            <Chip
              label="Hungrig"
              onPress={() => {
                setRearingNeed(record.specimenId, { satiety: 10 });
                setFeedback(`${name} ist jetzt hungrig.`);
              }}
            />
            <Chip
              label="Schmutzig"
              onPress={() => {
                setRearingNeed(record.specimenId, { cleanliness: 15 });
                setFeedback(`Bei ${name} ist es jetzt schmutzig.`);
              }}
            />
          </View>
        </View>
      ))}

      {!activePet && rearingList.length === 0 ? (
        <Text style={[styles.label, { color: palette.textMuted }]}>Kein Ei und kein Tier in Aufzucht.</Text>
      ) : null}
    </View>
  );
}

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = useNestPalette();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: palette.border, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Text style={[styles.chipText, { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginTop: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  hide: {
    fontSize: 13,
    fontWeight: '600',
  },
  feedback: {
    fontSize: 12,
    fontWeight: '600',
  },
  group: {
    gap: 6,
  },
  label: {
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
