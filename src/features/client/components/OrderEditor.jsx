import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Minus, Plus, Search } from 'lucide-react-native';
import { getOrderEditorProducts } from '@/features/client/api/catalogApi';
import ActionButton from '@/features/client/components/ActionButton';
import { formatMoney } from '@/shared/format/formatMoney';
import palette from '@/shared/theme/palette.json';

const MAX_QUANTITY = 999;
const MAX_LINES = 100;

function Stepper({ line, onChange, disabled }) {
  const name = line.productName || 'producto';
  const step = (amount) =>
    onChange(Math.min(MAX_QUANTITY, line.quantity + amount));
  return (
    <View className="flex-row items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Quitar uno de ${name}`}
        disabled={disabled}
        onPress={() => step(-1)}
        className="h-11 w-11 items-center justify-center rounded-xl bg-mp-sand"
      >
        <Minus size={18} color={palette.forest} />
      </Pressable>
      <Text
        accessibilityLabel={`${line.quantity} unidades`}
        className="w-10 text-center text-base font-bold text-mp-forest"
      >
        {line.quantity}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Agregar uno de ${name}`}
        disabled={disabled || line.quantity >= MAX_QUANTITY}
        onPress={() => step(1)}
        className="h-11 w-11 items-center justify-center rounded-xl bg-mp-sand"
      >
        <Plus size={18} color={palette.forest} />
      </Pressable>
    </View>
  );
}

// Changes quantities, removes or adds products of a received order; a quantity of 0 removes the line.
export default function OrderEditor({ order, locked, onSave, onClose }) {
  const [lines, setLines] = useState(() =>
    order.items.map(
      ({ productId, productName, quantity, notes, unitPriceCents }) => ({
        productId,
        productName,
        quantity,
        notes: notes ?? '',
        unitPriceCents,
      }),
    ),
  );
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const request = new AbortController();
    getOrderEditorProducts(request.signal)
      .then((result) => {
        if (!request.signal.aborted) setProducts(result);
      })
      .catch(() => {
        // Without the catalog the client can still change quantities and remove products.
      });
    return () => request.abort();
  }, []);

  const setQuantity = (productId, quantity) =>
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.productId !== productId)
        : current.map((line) =>
            line.productId === productId ? { ...line, quantity } : line,
          ),
    );
  const addProduct = (product) => {
    setLines((current) =>
      current.length >= MAX_LINES ||
      current.some((line) => line.productId === product.id)
        ? current
        : [
            ...current,
            {
              productId: product.id,
              productName: product.name,
              quantity: 1,
              notes: '',
              unitPriceCents: product.priceCents,
            },
          ],
    );
    setSearch('');
  };

  const query = search.trim().toLocaleLowerCase('es');
  const matches = query
    ? products
        .filter(
          (product) => !lines.some((line) => line.productId === product.id),
        )
        .filter((product) =>
          product.name.toLocaleLowerCase('es').includes(query),
        )
        .slice(0, 6)
    : [];

  return (
    <View className="rounded-2xl border border-mp-line bg-white p-4">
      <Text className="text-lg font-bold text-mp-forest">Cambiar pedido</Text>
      {lines.map((line) => (
        <View
          key={line.productId}
          className="flex-row items-center border-b border-mp-line py-3"
        >
          <View className="mr-2 flex-1">
            <Text className="text-base text-mp-forest">
              {line.productName || 'Producto'}
            </Text>
            {Number.isFinite(Number(line.unitPriceCents)) ? (
              <Text className="text-sm text-mp-muted">
                {formatMoney(Number(line.unitPriceCents), order.currency)} c/u
              </Text>
            ) : null}
          </View>
          <Stepper
            line={line}
            disabled={locked}
            onChange={(quantity) => setQuantity(line.productId, quantity)}
          />
        </View>
      ))}
      {!lines.length ? (
        <Text className="mt-3 text-sm text-mp-muted">
          Quitaste todos los productos. Agrega uno o usa “Cancelar pedido”.
        </Text>
      ) : null}
      <View className="mt-3 h-12 flex-row items-center rounded-xl border border-mp-line bg-mp-cream px-3">
        <Search size={18} color={palette.muted} />
        <TextInput
          accessibilityLabel="Buscar un producto para agregar"
          placeholder="Agregar un producto"
          placeholderTextColor={palette.muted}
          editable={!locked}
          value={search}
          onChangeText={setSearch}
          className="ml-2 flex-1 text-base text-mp-forest"
        />
      </View>
      {matches.map((product) => (
        <Pressable
          key={product.id}
          accessibilityRole="button"
          accessibilityLabel={`Agregar ${product.name}`}
          disabled={locked}
          onPress={() => addProduct(product)}
          className="min-h-11 flex-row items-center justify-between border-b border-mp-line"
        >
          <Text className="text-base text-mp-forest">{product.name}</Text>
          <Plus size={18} color={palette.green} />
        </Pressable>
      ))}
      <ActionButton
        label="Guardar cambios"
        className="mt-4"
        disabled={locked || !lines.length}
        onPress={() =>
          onSave({
            notes: order.notes ?? '',
            items: lines.map(({ productId, quantity, notes }) => ({
              productId,
              quantity,
              notes: notes.trim(),
            })),
          })
        }
      />
      <ActionButton
        label="Descartar cambios"
        variant="quiet"
        className="mt-1"
        disabled={locked}
        onPress={onClose}
      />
    </View>
  );
}
