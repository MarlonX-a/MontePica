import { Pressable, Text, View } from 'react-native';
import { ShoppingBag } from 'lucide-react-native';
import { useCart } from '@/features/client/context/CartContext';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';

export default function CartButton({ onPress, inHeader = false, service }) {
  const { cartItems } = useCart();
  const items = service ? cartItems.filter((item) => item.service === service) : cartItems;
  const count = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Carrito de compras, ${countLabel(count, 'producto', 'productos')}`}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center rounded-full ${inHeader ? '' : 'border border-mp-line bg-white'}`}
    >
      <ShoppingBag size={20} color={palette.forest} />
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 min-h-5 min-w-5 items-center justify-center rounded-full bg-mp-green px-1">
          <Text className="text-xs font-bold text-white">{count > 99 ? '99+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
