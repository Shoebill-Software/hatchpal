import { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { useNestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/i18n';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

/** This cradle's journal is available only until the keeper clears the nest. */
export function ClosedNest({ nickname, onClear }: { nickname: string; onClear: () => void }) {
  const router = useRouter();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const { height, width } = useWindowDimensions();
  const artWidth = Math.min(width - 48, height < 720 ? 208 : 280);

  return (
    <View style={styles.content}>
      <QuietCradle width={artWidth} />
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
        {t('nest.unviableTitle')}
      </Text>
      <Text style={[styles.body, { color: palette.text }]}>{t('nest.unviableBody')}</Text>
      <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: palette.textMuted }]}>
        {confirming ? t('settings.resetStep1Body', { name: nickname }) : t('nest.unviableDetail')}
      </Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setConfirming(false);
            router.navigate('/journal');
          }}
          style={({ pressed }) => [styles.journal, { backgroundColor: palette.action, opacity: pressed ? 0.8 : 1 }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
            <Path
              d="M12 6 Q8 2 2 4 V19 Q8 17 12 21 Q16 17 22 19 V4 Q16 2 12 6 V21"
              stroke={palette.actionText}
              strokeWidth={1.9}
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
          <Text style={[styles.label, { color: palette.actionText }]}>{t('nav.journal')}</Text>
        </Pressable>
        {confirming ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirming(false)}
            style={({ pressed }) => [styles.secondary, { opacity: pressed ? 0.65 : 1 }]}>
            <Text style={[styles.label, { color: palette.text }]}>{t('settings.resetBack')}</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('settings.resetStep1Body', { name: nickname })}
          onPress={() => {
            if (!confirming) {
              setConfirming(true);
              return;
            }
            void triggerImpact(ImpactFeedbackStyle.Medium);
            onClear();
          }}
          style={({ pressed }) => [styles.secondary, { opacity: pressed ? 0.65 : 1 }]}>
          <Text style={[styles.secondaryLabel, { color: confirming ? palette.warning : palette.textMuted }]}>
            {t(confirming ? 'settings.resetConfirm' : 'nest.clearAndRestart')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A feather tucked into an empty woven nest under a crescent moon. */
function QuietCradle({ width }: { width: number }) {
  const dark = useColorScheme() === 'dark';
  const glow = `dusk${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const gold = dark ? '#FFDC98' : '#B77929';
  return (
    <Svg width={width} height={width * 0.68} viewBox="0 0 300 204" accessibilityElementsHidden>
      <Defs>
        <RadialGradient id={glow} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#84B9AE" stopOpacity={0.36} />
          <Stop offset="100%" stopColor="#84B9AE" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={150} cy={104} rx={148} ry={104} fill={`url(#${glow})`} />
      <Path d="M124 26 A25 25 0 1 0 149 64 A29 29 0 0 1 124 26Z" fill={gold} />
      <Path
        d="M189 23 Q190 34 198 35 Q190 36 189 47 Q188 36 180 35 Q188 34 189 23 M68 66 L71 73 L77 76 L71 79 L68 86 L65 79 L59 76 L65 73Z"
        fill={gold}
      />
      <Circle cx={226} cy={71} r={3} fill={gold} />
      <Circle cx={156} cy={19} r={2} fill={gold} />
      <Circle cx={83} cy={44} r={2} fill={gold} />
      <Ellipse cx={150} cy={182} rx={101} ry={11} fill="#142C2B" opacity={0.15} />
      {['translate(0 0)', 'translate(300 0) scale(-1 1)'].map((side) => (
        <G transform={side} key={side}>
          <Path d="M100 160 Q48 128 58 91 Q95 101 100 160Z" fill="#669889" />
          <Path d="M96 163 Q39 162 23 125 Q63 117 96 163Z" fill="#89AC86" />
          <Path d="M93 154 L66 107 M80 154 L39 132" stroke="#D1DFAE" strokeWidth={2} strokeLinecap="round" />
          <Path d="M110 170 Q55 183 34 157 Q74 143 110 170Z" fill="#467669" />
          <Circle cx={54} cy={150} r={5} fill="#EAB37C" />
          <Circle cx={61} cy={140} r={3} fill="#FFDC98" />
        </G>
      ))}
      <Ellipse cx={150} cy={143} rx={86} ry={19} fill="#65402E" stroke="#BD8654" strokeWidth={5} />
      <Path
        d="M118 153 C116 111 136 82 192 61 Q202 79 184 100 L194 94 Q191 114 162 127 L173 126 Q152 151 118 153Z"
        fill="#FFEFCA"
        stroke="#CFA570"
        strokeWidth={1.4}
      />
      <Path d="M121 151 Q167 129 192 63 Q147 110 121 151Z" fill="#DFB884" opacity={0.65} />
      <Path d="M109 164 Q150 127 180 79" stroke="#B7804E" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M61 141 Q142 173 239 141 Q230 188 150 187 Q73 185 61 141Z" fill="#94623F" />
      <Path d="M63 143 Q145 177 235 144 M86 169 Q147 192 216 161" stroke="#E1AA6B" strokeWidth={6} strokeLinecap="round" fill="none" />
      <Path d="M75 155 Q162 183 228 152 M121 181 Q176 176 217 157" stroke="#B87D49" strokeWidth={4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 12,
  },
  title: {
    fontFamily: Fonts?.rounded,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '500', textAlign: 'center' },
  detail: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  actions: { marginTop: 10, width: '100%', maxWidth: 334, gap: 4 },
  journal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 18,
  },
  label: { flexShrink: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondary: { minHeight: 48, justifyContent: 'center', paddingVertical: 8 },
  secondaryLabel: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
