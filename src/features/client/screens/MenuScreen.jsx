import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { Search, WifiOff } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getMenuCategories,
  getMenuProducts,
  isCatalogConnectionError,
} from '@/features/client/api/catalogApi';
import { getMenuCatalog, saveMenuCatalog } from '@/features/client/data/menuCatalogCache';
import { getMenuServiceContext } from '@/features/client/data/menuServiceContext';
import MenuProductCard from '@/features/client/components/MenuProductCard';
import CartButton from '@/features/client/components/CartButton';
import SelectableChip from '@/features/client/components/SelectableChip';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';
import { formatDateTime } from '@/shared/format/formatDateTime';

export default function MenuScreen() {
  const { service, table, visitId, isDineIn, label: serviceLabel } = getMenuServiceContext(useLocalSearchParams());
  const [products, setProducts] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cachedAt, setCachedAt] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const categories = [
    'Todos',
    ...availableCategories.map((category) => category.name),
  ];

  useEffect(() => {
    let isMounted = true;

    async function loadCatalog() {
      setIsLoading(true);
      setLoadError('');

      try {
        const [loadedProducts, loadedCategories] = await Promise.all([
          getMenuProducts(),
          getMenuCategories(),
        ]);

        if (isMounted) {
          setProducts(loadedProducts);
          setAvailableCategories(loadedCategories);
          setCachedAt(null);
        }
        try {
          await saveMenuCatalog({
            products: loadedProducts,
            categories: loadedCategories,
            updatedAt: new Date().toISOString(),
          });
        } catch {
          // A local storage failure must not hide a successful server response.
        }
      } catch (error) {
        const apiMessage = error?.response?.data?.message;
        const message = Array.isArray(apiMessage)
          ? apiMessage.join(' ')
          : apiMessage;

        if (isMounted && isCatalogConnectionError(error)) {
          try {
            const cachedCatalog = await getMenuCatalog();
            if (cachedCatalog) {
              setProducts(cachedCatalog.products);
              setAvailableCategories(cachedCatalog.categories);
              setCachedAt(cachedCatalog.updatedAt);
              setLoadError('');
            } else {
              setLoadError('Conéctate a internet y abre el menú para guardar el catálogo en este dispositivo.');
            }
          } catch {
            setLoadError('Conéctate a internet y abre el menú para guardar el catálogo en este dispositivo.');
          }
        } else if (isMounted) {
          setLoadError(
            typeof message === 'string' && message.trim()
              ? message
              : 'No se pudo cargar el menú. Revisa la conexión e inténtalo de nuevo.',
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void loadCatalog();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'Todos' || product.category === selectedCategory;
      const matchesSearch =
        !normalizedSearch ||
        `${product.name} ${product.description}`
          .toLocaleLowerCase()
          .includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const productCountLabel = isLoading
    ? 'Cargando menú...'
    : countLabel(visibleProducts.length, 'producto', 'productos');
  let catalogContent;

  if (isLoading) {
    catalogContent = (
      <View className="items-center rounded-2xl border border-mp-line bg-white px-5 py-10">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-xs text-mp-muted">
          Cargando productos...
        </Text>
      </View>
    );
  } else if (loadError) {
    catalogContent = (
      <View className="items-center rounded-2xl border border-mp-line bg-white px-5 py-8">
        <Text className="text-center text-sm text-mp-muted">{loadError}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reintentar carga del menú"
          onPress={() => setReloadKey((key) => key + 1)}
          className="mt-4 min-h-[44px] justify-center rounded-xl bg-mp-green px-5"
        >
          <Text className="text-xs font-semibold text-white">Reintentar</Text>
        </Pressable>
      </View>
    );
  } else if (visibleProducts.length > 0) {
    catalogContent = visibleProducts.map((product) => (
      <MenuProductCard
        key={product.id}
        product={product}
        onPress={() =>
          router.push({
            pathname: '/product/[id]',
            params: { id: product.id, service, table, visitId },
          })
        }
      />
    ));
  } else {
    catalogContent = (
      <View className="items-center rounded-2xl border border-mp-line bg-white px-5 py-10">
        <Text className="text-sm font-semibold text-mp-ink">
          No encontramos productos
        </Text>
        <Text className="mt-1 text-center text-xs text-mp-muted">
          Prueba con otro nombre o categoría.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-mp-cream">
      <StatusBar style="dark" />
      <Stack.Screen
        options={{
          headerRight: () => (
            <CartButton
              service={service}
              inHeader
              onPress={() =>
                router.push({
                  pathname: '/orders',
                  params: { service, table, visitId },
                })
              }
            />
          ),
        }}
      />
      <View className="flex-1">
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 16,
          }}
        >
          <Text className="mb-1 text-xs text-mp-muted">{serviceLabel}</Text>
          {isDineIn ? (
            <Text className="mb-3 text-xs text-mp-forest">
              Reconocer la mesa no confirma tu ingreso al servicio.
            </Text>
          ) : null}

          <View className="mb-4 h-12 flex-row items-center rounded-xl border border-mp-line bg-white px-3">
            <Search size={18} color={palette.muted} style={{ marginRight: 8 }} />
            <TextInput
              accessibilityLabel="Buscar productos del menú"
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar ceviches y bebidas"
              placeholderTextColor={palette.muted}
              className="flex-1 text-sm text-mp-forest"
              returnKeyType="search"
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4 flex-grow-0"
            contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
          >
            {categories.map((category) => (
              <SelectableChip
                key={category}
                label={category}
                selected={selectedCategory === category}
                onPress={() => setSelectedCategory(category)}
                className="mr-2 min-h-[44px] justify-center rounded-full px-4"
                selectedClassName="bg-mp-forest"
                unselectedClassName="border border-mp-line bg-white"
                textClassName="text-sm"
                selectedTextClassName="font-semibold text-white"
                unselectedTextClassName="text-mp-muted"
              />
            ))}
          </ScrollView>

          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <Text className="text-xs text-mp-muted">{productCountLabel}</Text>
              {cachedAt ? <Text className="mt-1 text-xs text-mp-forest">
                Menú guardado · actualizado {formatDateTime(cachedAt)}
              </Text> : null}
            </View>
            {cachedAt ? (
              <View className="items-end">
                <View className="mb-1 flex-row items-center">
                  <WifiOff size={12} color={palette.forest} />
                  <Text className="ml-1 text-xs font-semibold text-mp-forest">
                    Sin conexión
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Reintentar conexión"
                  accessibilityState={{ disabled: isLoading }}
                  disabled={isLoading}
                  onPress={() => {
                    setCachedAt(null);
                    setReloadKey((key) => key + 1);
                  }}
                  className="min-h-[44px] justify-center rounded-lg bg-mp-sand px-3"
                >
                  <Text className="text-xs font-semibold text-mp-forest">
                    Reintentar
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {catalogContent}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
