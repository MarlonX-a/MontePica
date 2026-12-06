import { View, Text } from 'react-native';

export default function Title({ titulo, subtitulo }) {
  return (
    <View>
      {titulo ? (
        <Text className="text-4xl font-bold text-left text-mp-forest">
          {titulo}
        </Text>
      ) : null}
      {subtitulo ? (
        <Text className="text-lg text-left text-mp-ink">
          {subtitulo}
        </Text>
      ) : null}
    </View>
  );
}
