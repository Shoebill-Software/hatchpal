import { NativeTabs } from 'expo-router/unstable-native-tabs';

import { useLaunchHandoff } from '@/components/launch/LaunchHandoff';
import { LAUNCH_CANVAS } from '@/components/launch/LaunchIntro';
import { useNestPalette } from '@/constants/nest';
import { useTranslation } from '@/i18n';

export default function AppTabs() {
  const palette = useNestPalette();
  const launchHandoff = useLaunchHandoff();
  const { t } = useTranslation();

  return (
    <NativeTabs
      backgroundColor={launchHandoff ? LAUNCH_CANVAS : palette.background}
      disableTransparentOnScrollEdge
      indicatorColor={palette.surface}
      iconColor={{ default: palette.textMuted, selected: palette.action }}
      labelStyle={{
        default: { color: palette.textMuted },
        selected: { color: palette.text },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('nav.nest')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="journal">
        <NativeTabs.Trigger.Label>{t('nav.journal')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="sanctuary">
        <NativeTabs.Trigger.Label>{t('nav.sanctuary')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'leaf', selected: 'leaf.fill' }}
          md="park"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
