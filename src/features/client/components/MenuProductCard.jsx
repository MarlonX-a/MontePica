import { Pressable, Text, View } from 'react-native';
import ProductImage from '@/features/client/components/ProductImage';

export default function MenuProductCard({ product, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver detalle de ${product.name}`}
      onPress={onPress}
      className="mb-3 min-h-[116px] flex-row items-center rounded-2xl border border-mp-line bg-white p-3 active:bg-mp-mist"
    >
      <ProductImage
        image={product.image}
        label={product.name}
        category={product.category}
        className="mr-3 h-[88px] w-[88px] rounded-xl"
      />
      <View className="min-h-[88px] flex-1 justify-between py-1">
        <View>
          <Text className="text-sm font-semibold text-mp-forest">
            {product.name}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-1 text-xs leading-4 text-mp-muted"
          >
            {product.description}
          </Text>
        </View>
        <View className="mt-2 flex-row items-center justify-between">
          <Text className="text-sm font-bold text-mp-green">
            {product.price}
          </Text>
          <Text className="rounded-full bg-mp-mist px-2 py-1 text-xs text-mp-forest">
            {product.category}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
