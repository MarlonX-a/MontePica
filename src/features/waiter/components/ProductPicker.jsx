import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { Chip, Field } from '@/features/waiter/components/WaiterUI';
import {
  hiddenMenuProducts,
  searchProducts,
} from '@/features/waiter/data/productPicker';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const MAX_RESULTS = 30;

function ProductRow({ product, onAdd }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Agregar ${product.name}, ${formatMoney(product.priceCents)}`}
      onPress={() => onAdd(product)}
      className="min-h-12 flex-row items-center border-b border-mp-line py-2"
    >
      <View className="flex-1">
        <Text className="text-base text-mp-forest">{product.name}</Text>
        {product.visibleInMenu === false ? (
          <Text className="text-sm text-mp-muted">No sale en el menú</Text>
        ) : null}
      </View>
      <Text className="mr-3 text-base text-mp-ink">
        {formatMoney(product.priceCents)}
      </Text>
      <View className="h-11 w-11 items-center justify-center rounded-full bg-mp-mist">
        <Plus size={20} color={palette.green} />
      </View>
    </Pressable>
  );
}

// Any active product can be sold from the table; extras hidden from the menu get one-tap chips.
export default function ProductPicker({ products, onAdd }) {
  const [query, setQuery] = useState('');
  const quick = useMemo(() => hiddenMenuProducts(products), [products]);
  const results = useMemo(
    () => searchProducts(products, query),
    [products, query],
  );
  return (
    <View>
      {quick.length ? (
        <View className="mt-2 flex-row flex-wrap gap-2">
          {quick.map((product) => (
            <Chip
              key={product.id}
              label={`+ ${product.name}`}
              onPress={() => onAdd(product)}
            />
          ))}
        </View>
      ) : null}
      <Field
        label="Buscar producto"
        value={query}
        onChangeText={setQuery}
        placeholder="Ceviche, jugo, agua…"
        autoCorrect={false}
        returnKeyType="search"
      />
      <View className="mt-2">
        {results.slice(0, MAX_RESULTS).map((product) => (
          <ProductRow key={product.id} product={product} onAdd={onAdd} />
        ))}
        {!results.length ? (
          <Text className="py-3 text-base text-mp-muted">
            No hay productos con ese nombre.
          </Text>
        ) : null}
      </View>
    </View>
  );
}
