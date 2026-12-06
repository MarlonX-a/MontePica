import { Text, View } from 'react-native';
import palette from '@/shared/theme/palette.json';

export function FlagStrip() {
  return (
    <View
      accessibilityLabel="Colores de Manabí: verde, blanco y rojo"
      style={{ height: 6, flexDirection: 'row' }}
    >
      <View style={{ flex: 1, backgroundColor: palette.flag }} />
      <View style={{ flex: 1, backgroundColor: palette.white }} />
      <View style={{ flex: 1, backgroundColor: palette.red }} />
    </View>
  );
}

export function BrandMark() {
  return (
    <Text
      accessibilityLabel="MontePica"
      className="text-3xl font-black tracking-tighter text-mp-green"
    >
      MontePica<Text className="text-mp-red">.</Text>
    </Text>
  );
}
