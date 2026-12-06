import palette from '@/shared/theme/palette.json';

// Large titles are off on purpose: inside NativeTabs (react-native-screens 4.30, iOS 26+)
// they only render in the first tab mounted; tabs opened later show an empty header.
export const stackScreenOptions = {
  animation: 'none',
  headerStyle: { backgroundColor: palette.cream },
  headerShadowVisible: false,
  headerTintColor: palette.green,
  headerTitleStyle: { color: palette.green, fontWeight: '800' },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: palette.cream },
};

export const nativeTabsColors = {
  tintColor: palette.green,
  indicatorColor: palette.mist,
  backgroundColor: palette.cream,
};
