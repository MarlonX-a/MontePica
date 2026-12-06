import { Image, View } from 'react-native';
import { CupSoda, Utensils } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';

export default function ProductImage({ image, label, category, className, iconSize = 32 }) {
  const PlaceholderIcon = /bebida/i.test(category ?? '') ? CupSoda : Utensils;
  return (
    <View
      className={`items-center justify-center overflow-hidden bg-mp-mist ${className}`}
    >
      {image ? (
        <Image
          source={image}
          accessibilityLabel={label}
          resizeMode="cover"
          style={{ position: 'absolute', width: '100%', height: '100%' }}
        />
      ) : (
        <PlaceholderIcon size={iconSize} color={palette.muted} />
      )}
    </View>
  );
}
