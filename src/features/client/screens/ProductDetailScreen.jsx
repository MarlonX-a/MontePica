import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Minus, Plus, ShoppingBag } from 'lucide-react-native';
import ProductImage from '@/features/client/components/ProductImage';
import { getMenuServiceContext } from '@/features/client/data/menuServiceContext';
import SelectableChip from '@/features/client/components/SelectableChip';
import { useCart } from '@/features/client/context/CartContext';
import {
  getMenuProductById,
  isCatalogConnectionError,
} from '@/features/client/api/catalogApi';
import { getMenuCatalog } from '@/features/client/data/menuCatalogCache';
import palette from '@/shared/theme/palette.json';
import { formatMoney } from '@/shared/format/formatMoney';

const spiceOptions = ['Sin ají', 'Suave', 'Medio', 'Fuerte'];

function QuantityButton({ label, onPress, Icon, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-lg bg-mp-sand"
    >
      <Icon size={18} color={disabled ? palette.line : palette.forest} />
    </Pressable>
  );
}

export default function ProductDetailScreen() {
  const { id, ...routeParams } = useLocalSearchParams();
  const { service, table, visitId } = getMenuServiceContext(routeParams);
  const productId = Array.isArray(id) ? id[0] : id;
  const [product, setProduct] = useState(null);
  const [isCachedProduct, setIsCachedProduct] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [spice, setSpice] = useState('Suave');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [cartError, setCartError] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      setIsLoading(true);
      setLoadError('');

      try {
        const loadedProduct = await getMenuProductById(productId);
        if (isMounted) {
          setProduct(loadedProduct);
          setIsCachedProduct(false);
        }
      } catch (error) {
        if (isMounted && isCatalogConnectionError(error)) {
          try {
            const catalog = await getMenuCatalog();
            if (!isMounted) return;
            const cachedProduct = catalog?.products.find(
              (item) => item.id === productId,
            );
            if (cachedProduct) {
              setProduct(cachedProduct);
              setIsCachedProduct(true);
                  return;
            }
          } catch {
            // Show the same offline message when the local database is unavailable.
          }
          if (isMounted) {
            setLoadError(
              'No hay una copia guardada de este producto. Conéctate a internet y vuelve a abrir el menú.',
            );
          }
          return;
        }
        const apiMessage = error?.response?.data?.message;
        const message = Array.isArray(apiMessage)
          ? apiMessage.join(' ')
          : apiMessage;

        if (isMounted) {
          setLoadError(
            typeof message === 'string' && message.trim()
              ? message
              : 'No se pudo cargar el producto. Revisa la conexión e inténtalo de nuevo.',
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    if (productId) {
      void loadProduct();
    } else {
      setLoadError('No encontramos el identificador del producto.');
      setIsLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [productId, reloadKey]);

  if (isLoading) {
    return (
      <SafeAreaView edges={['left', 'right']} className="flex-1 items-center justify-center bg-mp-cream">
        <StatusBar style="dark" />
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-xs text-mp-muted">
          Cargando producto...
        </Text>
      </SafeAreaView>
    );
  }

  if (loadError || !product) {
    return (
      <SafeAreaView edges={['left', 'right']} className="flex-1 items-center justify-center bg-mp-cream px-8">
        <StatusBar style="dark" />
        <Text className="text-lg font-bold text-mp-forest">
          {loadError || 'No encontramos ese producto.'}
        </Text>
        {loadError ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reintentar carga del producto"
            onPress={() => setReloadKey((key) => key + 1)}
            className="mt-4 min-h-[44px] justify-center rounded-xl bg-mp-green px-5"
          >
            <Text className="font-semibold text-white">Reintentar</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
    );
  }

  const isCeviche = product.category === 'Ceviches';
  const total = formatMoney(product.priceCents * quantity);

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-mp-cream">
      <StatusBar style="dark" />
      <Stack.Screen options={{ title: product.name }} />
      <View className="flex-1">
        <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false}>
          <ProductImage
            image={product.image}
            label={product.name}
            category={product.category}
            className="h-[280px] w-full"
            iconSize={72}
          />

          <View className="px-5 pb-5 pt-5">
            <View className="flex-row items-start justify-between">
              <Text className="mr-3 flex-1 text-xl font-semibold text-mp-forest">
                {product.name}
              </Text>
              <Text className="pt-1 text-lg font-semibold text-mp-green">
                {product.price}
              </Text>
            </View>
            <Text className="mt-1 text-xs text-mp-forest">
              {product.category}
            </Text>
            <Text className="mt-3 text-xs leading-[19px] text-mp-muted">
              {product.description}
            </Text>

            {isCachedProduct ? (
              <View className="mt-4 rounded-xl border border-mp-line bg-mp-sand px-3 py-3">
                <Text className="text-xs font-semibold text-mp-forest">
                  Catálogo guardado
                </Text>
                <Text className="mt-1 text-xs leading-5 text-mp-forest">
                  El precio es referencial. Conéctate a internet para agregar este producto al pedido.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Reintentar conexión"
                  onPress={() => setReloadKey((key) => key + 1)}
                  className="mt-2 min-h-[44px] justify-center self-start rounded-lg bg-mp-line px-3"
                >
                  <Text className="text-xs font-semibold text-mp-forest">
                    Reintentar conexión
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {isCeviche && (
              <View className="mt-4">
                <Text className="mb-2 text-sm font-semibold text-mp-ink">
                  Elige tu picante
                </Text>
                <View className="flex-row">
                  {spiceOptions.map((option) => (
                    <SelectableChip
                      key={option}
                      label={option}
                      selected={spice === option}
                      onPress={() => setSpice(option)}
                      className="mr-2 min-h-[44px] justify-center rounded-full px-3"
                      selectedClassName="bg-mp-forest"
                      unselectedClassName="bg-mp-sand"
                      textClassName="text-xs"
                      selectedTextClassName="font-semibold text-white"
                      unselectedTextClassName="text-mp-muted"
                    />
                  ))}
                </View>
              </View>
            )}

            {isCeviche && (
              <View className="mt-4">
                <Text className="mb-2 text-sm font-semibold text-mp-ink">
                  Nota para cocina
                </Text>
                <TextInput
                  accessibilityLabel="Nota para cocina"
                  value={note}
                  onChangeText={setNote}
                  placeholder="Ej. sin cebolla, alergias..."
                  placeholderTextColor={palette.muted}
                  multiline
                  textAlignVertical="top"
                  className="min-h-[64px] rounded-xl border border-mp-line bg-white px-3 py-3 text-xs text-mp-ink"
                  maxLength={120}
                />
              </View>
            )}
          </View>
        </ScrollView>

        <View className="border-t border-mp-line bg-mp-cream px-5 py-3">
          {cartError ? (
            <Text
              accessibilityRole="alert"
              className="mb-2 text-xs leading-4 text-mp-green"
            >
              {cartError}
            </Text>
          ) : null}
          <View className="flex-row items-center">
            <View className="mr-3 flex-row items-center rounded-lg bg-mp-sand px-1.5 py-1.5">
              <QuantityButton
                label="Quitar una unidad"
                Icon={Minus}
                disabled={quantity <= 1}
                onPress={() => setQuantity((value) => Math.max(1, value - 1))}
              />
              <Text className="w-8 text-center text-sm font-semibold text-mp-ink">
                {quantity}
              </Text>
              <QuantityButton
                label="Agregar una unidad"
                Icon={Plus}
                onPress={() => setQuantity((value) => value + 1)}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Agregar ${quantity} al pedido por ${total}`}
              accessibilityState={{ disabled: isCachedProduct }}
              disabled={isCachedProduct}
              onPress={() => {
                const added = addToCart({
                  product,
                  quantity,
                  spice: isCeviche ? spice : undefined,
                  note: isCeviche ? note.trim() : '',
                  service,
                  table,
                  visitId,
                });
                if (!added) {
                  setCartError(
                    'Hay un pedido pendiente de confirmación. Reinténtalo desde Pedidos antes de modificar el carrito.',
                  );
                  return;
                }
                setCartError('');
                // Return to the menu so the client can keep adding items; the cart badge shows the count.
                if (router.canGoBack()) router.back();
                else router.replace({ pathname: '/menu', params: { service, table, visitId } });
              }}
              className={`h-12 flex-1 flex-row items-center justify-center rounded-xl ${isCachedProduct ? 'bg-mp-muted' : 'bg-mp-green'}`}
            >
              <ShoppingBag size={18} color={palette.white} style={{ marginRight: 8 }} />
              <Text className="font-bold text-white">
                {isCachedProduct ? 'Sin conexión' : `Agregar · ${total}`}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
