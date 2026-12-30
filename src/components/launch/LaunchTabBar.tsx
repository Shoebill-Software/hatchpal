import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { usePathname, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { hexToRgba, useNestPalette } from '@/constants/nest';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/i18n';
import { triggerSelection } from '@/services/hapticFeedback';

/** Measured from the iOS 26 system capsule on iPhone 16 Pro (402×874 pt). */
const REF_WIDTH = 402;
const CAPSULE_INSET = 59;
const CAPSULE_HEIGHT = 62;
const CAPSULE_RADIUS = CAPSULE_HEIGHT / 2;
const CAPSULE_BOTTOM = 21;

type TabKey = 'index' | 'journal' | 'sanctuary';

const TABS: {
  key: TabKey;
  href: '/' | '/journal' | '/sanctuary';
  labelKey: 'nav.nest' | 'nav.journal' | 'nav.sanctuary';
  icon: { default: 'house' | 'book' | 'leaf'; selected: 'house.fill' | 'book.fill' | 'leaf.fill' };
}[] = [
  {
    key: 'index',
    href: '/',
    labelKey: 'nav.nest',
    icon: { default: 'house', selected: 'house.fill' },
  },
  {
    key: 'journal',
    href: '/journal',
    labelKey: 'nav.journal',
    icon: { default: 'book', selected: 'book.fill' },
  },
  {
    key: 'sanctuary',
    href: '/sanctuary',
    labelKey: 'nav.sanctuary',
    icon: { default: 'leaf', selected: 'leaf.fill' },
  },
];

function selectedTab(pathname: string): TabKey {
  if (pathname.includes('journal')) {
    return 'journal';
  }
  if (pathname.includes('sanctuary')) {
    return 'sanctuary';
  }
  return 'index';
}

function canUseGlass(): boolean {
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

/**
 * Custom iOS tab capsule. Painted from the first tabs mount so the home
 * frame never waits on the system Liquid Glass platter.
 */
export function LaunchTabBar() {
  const palette = useNestPalette();
  const scheme = useColorScheme();
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const active = selectedTab(pathname);
  const inset = Math.round((CAPSULE_INSET / REF_WIDTH) * width);
  const bottom = Math.max(CAPSULE_BOTTOM, insets.bottom - 13);
  const dark = scheme === 'dark';
  const glass = canUseGlass();
  const fill = dark ? hexToRgba(palette.surface, 0.42) : 'rgba(255, 252, 244, 0.34)';
  const rim = dark ? 'rgba(255, 246, 222, 0.28)' : 'rgba(255, 255, 255, 0.72)';
  const selectionFill = dark ? hexToRgba(palette.surface, 0.7) : 'rgba(255, 252, 244, 0.78)';

  return (
    <View pointerEvents="box-none" style={[styles.dock, { paddingHorizontal: inset, paddingBottom: bottom }]}>
      <View style={styles.shadow}>
        <View style={[styles.capsule, { borderColor: rim }]}>
          <BlurView
            intensity={dark ? 55 : 72}
            tint={dark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
            style={styles.clipFill}
          />
          {glass ? (
            <GlassView
              glassEffectStyle="regular"
              colorScheme={scheme}
              tintColor={dark ? hexToRgba(palette.surface, 0.35) : 'rgba(255, 252, 244, 0.28)'}
              style={styles.clipFill}
            />
          ) : null}
          <View pointerEvents="none" style={[styles.clipFill, { backgroundColor: fill }]} />
          <Svg pointerEvents="none" style={styles.clipFill}>
            <Defs>
              <LinearGradient id="tabCapsuleShine" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.22 : 0.55} />
                <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={dark ? 0.06 : 0.12} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#tabCapsuleShine)" />
          </Svg>
          {TABS.map((tab) => {
            const selected = tab.key === active;
            const color = selected ? palette.action : palette.textMuted;
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={t(tab.labelKey)}
                onPress={() => {
                  if (selected) {
                    return;
                  }
                  void triggerSelection();
                  router.navigate(tab.href);
                }}
                style={styles.tab}>
                {selected ? (
                  <View pointerEvents="none" style={[styles.selection, { backgroundColor: selectionFill }]} />
                ) : null}
                <SymbolView
                  name={selected ? tab.icon.selected : tab.icon.default}
                  size={23}
                  tintColor={color}
                  weight="semibold"
                />
                <Text style={[styles.label, { color: selected ? palette.action : palette.textMuted }]}>
                  {t(tab.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  shadow: {
    borderRadius: CAPSULE_RADIUS,
    borderCurve: 'circular',
    shadowColor: '#203E36',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  capsule: {
    height: CAPSULE_HEIGHT,
    borderRadius: CAPSULE_RADIUS,
    borderCurve: 'circular',
    borderWidth: StyleSheet.hairlineWidth * 2,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  clipFill: {
    ...StyleSheet.absoluteFill,
    borderRadius: CAPSULE_RADIUS,
    borderCurve: 'circular',
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  selection: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    right: 5,
    borderRadius: 26,
    borderCurve: 'circular',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
  },
});
