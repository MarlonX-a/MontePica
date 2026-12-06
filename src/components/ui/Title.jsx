import { Text } from 'react-native';

export default function Title({ titulo }) {
  return (
    <Text accessibilityRole="header" className="text-4xl font-bold text-left text-mp-forest">
      {titulo}
    </Text>
  );
}
