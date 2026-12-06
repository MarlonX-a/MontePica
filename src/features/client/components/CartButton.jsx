import { Pressable, Text, View } from 'react-native';
import { useCart } from '@/features/client/context/CartContext';

export default function CartButton({ onPress, service }) {
  const { cartItems } = useCart();
  const items = service ? cartItems.filter((item) => item.service === service) : cartItems;
  const count = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Carrito de compras, ${count} productos`}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-white"
    >
      <View className="h-4 w-4 items-center">
        <View className="absolute -top-1 h-2 w-2 rounded-t-full border border-[#8b8178]" />
        <View className="mt-1 h-3 w-4 rounded-b border border-[#8b8178]" />
      </View>
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 min-h-5 min-w-5 items-center justify-center rounded-full bg-[#b7472a] px-1">
          <Text className="text-[10px] font-bold text-white">{count > 99 ? '99+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
