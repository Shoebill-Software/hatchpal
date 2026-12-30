import { NativeTabs, type NativeTabsHostNativeProps } from 'expo-router/unstable-native-tabs';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { LaunchTabBar } from '@/components/launch/LaunchTabBar';
import { useLaunchChrome } from '@/components/launch/launchChrome';
import { useNestPalette } from '@/constants/nest';
import { useTranslation } from '@/i18n';

export default function AppTabs() {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const { tabsConcealed, reportTabsMounted } = useLaunchChrome();
  const customCapsule = Platform.OS === 'ios';

  useEffect(() => {
    reportTabsMounted();
  }, [reportTabsMounted]);

  // TabsHost types omit View style, but the native host forwards it at runtime.
  const hostProps = {
    style: {
      flex: 1,
      width: '100%',
      height: '100%',
      opacity: tabsConcealed ? 0 : 1,
    },
  } as NativeTabsHostNativeProps;

  return (
    <View style={styles.host}>
      <NativeTabs
        backgroundColor={palette.background}
        disableTransparentOnScrollEdge
        indicatorColor={palette.surface}
        iconColor={{ default: palette.textMuted, selected: palette.action }}
        labelStyle={{
          default: { color: palette.textMuted },
          selected: { color: palette.text },
        }}
        unstable_nativeProps={hostProps}>
        <NativeTabs.Trigger
          name="index"
          disableTransparentOnScrollEdge
          contentStyle={{ backgroundColor: palette.background }}>
          <NativeTabs.Trigger.Label>{t('nav.nest')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: 'house', selected: 'house.fill' }}
            md="home"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger
          name="journal"
          disableTransparentOnScrollEdge
          contentStyle={{ backgroundColor: palette.background }}>
          <NativeTabs.Trigger.Label>{t('nav.journal')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger
          name="sanctuary"
          disableTransparentOnScrollEdge
          contentStyle={{ backgroundColor: palette.background }}>
          <NativeTabs.Trigger.Label>{t('nav.sanctuary')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: 'leaf', selected: 'leaf.fill' }}
            md="park"
          />
        </NativeTabs.Trigger>
      </NativeTabs>
      {customCapsule ? <LaunchTabBar /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
