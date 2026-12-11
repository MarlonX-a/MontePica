import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import AdminShell from '@/features/admin/components/AdminShell';
import { ProductCard } from '@/features/admin/components/AdminCards';
import {
  Button,
  Chips,
  Editor,
  Empty,
  Search,
  ToggleFilter,
} from '@/features/admin/components/AdminUI';
import {
  createAdminCategory,
  createAdminProduct,
  getAdminApiError,
  getAdminCategories,
  getAdminProducts,
  updateAdminCategory,
  updateAdminProduct,
} from '@/features/admin/api/catalogAdminApi';
import {
  getAdminProductPayload,
  mapAdminCategory,
  mapAdminProduct,
} from '@/features/admin/data/adminCatalogMapper';
import { ChevronRight } from 'lucide-react-native';
import palette from '@/shared/theme/palette.json';
import { countLabel } from '@/shared/text/countLabel';

function getEditorTitle(editor) {
  if (editor.type === 'category') {
    return editor.item ? 'Editar categoría' : 'Nueva categoría';
  }
  return editor.item ? 'Editar producto' : 'Nuevo producto';
}

function getEditorInitialValues(editor, categories) {
  if (editor.type === 'category') {
    return {
      name: editor.item?.name || '',
      status: editor.item?.active === false ? 'Inactiva' : 'Activa',
    };
  }

  return {
    sku: '',
    name: '',
    description: '',
    price: '',
    ...editor.item,
    categoryId: editor.item?.categoryId || categories[0]?.id || '',
    visibleInMenu: editor.item?.visible !== false,
    status: editor.item?.active === false ? 'Inactivo' : 'Activo',
  };
}

async function saveCategory({ editor, values, categories }) {
  const name = values.name.trim();
  const isDuplicate = categories.some(
    (item) =>
      item.id !== editor.item?.id &&
      item.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
  );
  if (name.toLocaleLowerCase() === 'todos' || isDuplicate) {
    return 'Usa un nombre de categoría diferente.';
  }

  const category = editor.item
    ? await updateAdminCategory(editor.item.id, {
        name,
        active: values.status === 'Activa',
      })
    : await createAdminCategory({
        name,
        active: values.status === 'Activa',
        sortOrder: categories.length,
      });
  return mapAdminCategory(category);
}

async function saveProduct({ editor, values, categories }) {
  const selectedCategory = categories.find(
    (item) => item.id === values.categoryId,
  );
  if (!selectedCategory) return 'Selecciona una categoría válida.';
  if (!editor.item && !selectedCategory.active) {
    return 'Elige una categoría activa para el producto.';
  }
  if (!editor.item && !values.sku.trim()) {
    return 'Ingresa el SKU del producto.';
  }

  const payload = getAdminProductPayload(values, categories, editor.item);
  const product = editor.item
    ? await updateAdminProduct(editor.item.id, payload)
    : await createAdminProduct(payload);
  return mapAdminProduct(product);
}

export default function ProductsScreen() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('Productos');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('Todos');
  const [visibleOnly, setVisibleOnly] = useState(false);
  const [editor, setEditor] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [apiProducts, apiCategories] = await Promise.all([
        getAdminProducts(),
        getAdminCategories(),
      ]);
      setProducts(apiProducts.map(mapAdminProduct));
      setCategories(apiCategories.map(mapAdminCategory));
    } catch (error) {
      setLoadError(getAdminApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const shown = products.filter(
    (product) =>
      product.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) &&
      (categoryId === 'Todos' || product.categoryId === categoryId) &&
      (!visibleOnly || product.visible),
  );
  const filters = [
    { value: 'Todos', label: `Todos ${products.length}` },
    ...categories.map((item) => ({
      value: item.id,
      label: `${item.name} ${products.filter((product) => product.categoryId === item.id).length}`,
    })),
  ];

  async function save(values) {
    try {
      if (editor.type === 'category') {
        const mappedCategory = await saveCategory({
          editor,
          values,
          categories,
        });
        if (typeof mappedCategory === 'string') return mappedCategory;
        setCategories((current) =>
          editor.item
            ? current.map((item) =>
                item.id === mappedCategory.id ? mappedCategory : item,
              )
            : [...current, mappedCategory],
        );
        setProducts((current) =>
          current.map((product) =>
            product.categoryId === mappedCategory.id
              ? { ...product, category: mappedCategory.name }
              : product,
          ),
        );
        if (categoryId === editor.item?.id) setCategoryId(mappedCategory.id);
      } else {
        const mappedProduct = await saveProduct({ editor, values, categories });
        if (typeof mappedProduct === 'string') return mappedProduct;
        setProducts((current) =>
          editor.item
            ? current.map((item) =>
                item.id === mappedProduct.id ? mappedProduct : item,
              )
            : [...current, mappedProduct],
        );
      }

      setEditor(null);
      return undefined;
    } catch (error) {
      return getAdminApiError(error);
    }
  }

  const categoryOptions = categories.map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const fields =
    editor?.type === 'category'
      ? [
          { key: 'name', label: 'Nombre de la categoría', required: true },
          {
            key: 'status',
            label: 'Estado',
            options: ['Activa', 'Inactiva'],
          },
        ]
      : [
          ...(!editor?.item
            ? [{ key: 'sku', label: 'SKU', required: true }]
            : []),
          { key: 'name', label: 'Nombre del producto', required: true },
          { key: 'description', label: 'Descripción' },
          {
            key: 'categoryId',
            label: 'Categoría',
            options: categoryOptions,
            required: true,
          },
          { key: 'price', label: 'Precio ($)', numeric: true, required: true },
          {
            key: 'visibleInMenu',
            label: 'Visible en el menú del cliente',
            toggle: true,
            hint: 'Si lo ocultas, solo el mesero podrá agregarlo a una mesa.',
          },
          {
            key: 'status',
            label: 'Estado',
            options: ['Activo', 'Inactivo'],
          },
        ];

  let catalogContent;
  if (loading) {
    catalogContent = (
      <View className="items-center rounded-2xl bg-white px-5 py-10">
        <ActivityIndicator color={palette.green} />
        <Text className="mt-3 text-xs text-mp-muted">
          Cargando catálogo…
        </Text>
      </View>
    );
  } else if (loadError) {
    catalogContent = (
      <View className="rounded-2xl bg-white p-5">
        <Text accessibilityRole="alert" className="mb-3 text-sm text-mp-green">
          {loadError}
        </Text>
        <Button onPress={loadCatalog}>Reintentar</Button>
      </View>
    );
  } else if (tab === 'Productos') {
    catalogContent = (
      <>
        <Search
          value={search}
          onChange={setSearch}
          placeholder="Buscar producto"
        />
        <Chips items={filters} value={categoryId} onChange={setCategoryId} />
        <ToggleFilter
          checked={visibleOnly}
          label="Solo productos visibles en el menú"
          onPress={() => setVisibleOnly((current) => !current)}
        />
        {shown.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onPress={() => setEditor({ type: 'product', item: product })}
          />
        ))}
        {!shown.length && <Empty>Prueba con otro nombre o categoría.</Empty>}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Gestionar categorías"
          onPress={() => setTab('Categorías')}
          className="min-h-11 mt-2 flex-row items-center justify-between rounded-xl bg-mp-mist px-3 py-3"
        >
          <View>
            <Text className="text-xs font-medium text-mp-flag">
              {countLabel(categories.length, 'categoría', 'categorías')}
            </Text>
            <Text className="mt-1 text-xs text-mp-flag">
              Organiza los productos de tu carta
            </Text>
          </View>
          <View className="flex-row items-center">
            <Text className="text-xs text-mp-flag">Gestionar</Text>
            <ChevronRight size={16} color={palette.flag} />
          </View>
        </Pressable>
      </>
    );
  } else {
    catalogContent = (
      <>
        <Text className="mb-3 text-xs text-mp-muted">
          Organiza tu carta por tipo de producto.
        </Text>
        {categories.map((item) => (
          <View
            key={item.id}
            className="mb-3 flex-row items-center rounded-2xl bg-white p-4"
          >
            <View className="flex-1">
              <Text className="text-sm font-semibold text-mp-forest">
                {item.name}
              </Text>
              <Text className="mt-1 text-xs text-mp-muted">
                {item.active ? 'Activa · ' : 'Inactiva · '}
                {countLabel(
                  products.filter((product) => product.categoryId === item.id).length,
                  'producto',
                  'productos',
                )}
              </Text>
            </View>
            <Button
              secondary
              onPress={() => setEditor({ type: 'category', item })}
            >
              Editar
            </Button>
          </View>
        ))}
        {!categories.length && <Empty>Agrega la primera categoría.</Empty>}
      </>
    );
  }

  return (
    <AdminShell
      title="Productos"
      subtitle={`${countLabel(products.length, 'producto', 'productos')} · ${countLabel(categories.length, 'categoría', 'categorías')}`}
      addLabel={tab === 'Productos' ? 'Agregar producto' : 'Agregar categoría'}
      onAdd={() =>
        setEditor({ type: tab === 'Productos' ? 'product' : 'category' })
      }
    >
      <View className="mb-4 flex-row rounded-xl bg-mp-sand p-1">
        {['Productos', 'Categorías'].map((item) => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityLabel={item}
            accessibilityState={{ selected: tab === item }}
            onPress={() => setTab(item)}
            className={`min-h-11 flex-1 items-center justify-center rounded-lg ${tab === item ? 'bg-white' : ''}`}
          >
            <Text
              className={`text-xs ${tab === item ? 'font-medium text-mp-green' : 'text-mp-muted'}`}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {catalogContent}

      {editor && (
        <Editor
          key={`${editor.type}-${editor.item?.id || 'new'}`}
          title={getEditorTitle(editor)}
          initial={getEditorInitialValues(editor, categories)}
          fields={fields}
          onSave={save}
          onClose={() => setEditor(null)}
          saveHint="Este cambio se guarda en el catálogo."
        />
      )}
    </AdminShell>
  );
}
