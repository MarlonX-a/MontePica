import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, EllipsisVertical, Star, Table, UtensilsCrossed } from 'lucide-react-native';
import { Badge } from '@/features/admin/components/AdminUI';
import palette from '@/shared/theme/palette.json';
import { roleTones, tones } from '@/shared/theme/tones';
import { formatMoney } from '@/shared/format/formatMoney';

function getProductStatus(product) {
  if (!product.active) return 'Inactivo';
  return product.visible ? 'Visible' : 'Oculto';
}

function getProductTone(product) {
  if (!product.active || !product.visible) return 'neutral';
  return 'success';
}

export function ProductCard({ product, onPress }) {
  const status = getProductStatus(product);
  const tone = getProductTone(product);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Editar ${product.name}`}
      onPress={onPress}
      className="min-h-11 mb-2 flex-row items-center rounded-2xl bg-white p-3 active:bg-mp-mist"
    >
      <View style={imageStyles.thumbnail}>
        {product.image || product.imageUrl ? (
          <Image
            source={product.image || { uri: product.imageUrl }}
            accessibilityLabel={product.name}
            style={imageStyles.photo}
            resizeMode="cover"
          />
        ) : (
          <UtensilsCrossed size={28} color={palette.muted} strokeWidth={1.75} />
        )}
      </View>
      <View className="flex-1" style={{ minWidth: 0 }}>
        <Text className="text-xs font-semibold text-mp-forest">
          {product.name}
        </Text>
        <Text className="mt-1 text-xs text-mp-muted">
          {product.category}
        </Text>
        <View className="mt-2 flex-row flex-wrap items-center gap-2">
          <Text className="text-xs font-bold text-mp-green">
            {formatMoney(product.priceCents)}
          </Text>
          <Badge tone={tone}>{status}</Badge>
        </View>
      </View>
      <View className="ml-2 h-8 w-8 items-center justify-center rounded-lg bg-mp-sand">
        <EllipsisVertical size={18} color={palette.muted} />
      </View>
    </Pressable>
  );
}

export function TableCard({ table, onEdit, onVisit }) {
  return (
    <View className="flex-1 rounded-2xl border border-mp-line bg-white p-3">
      <View className="mb-2 flex-row flex-wrap items-center justify-between gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg bg-mp-sand">
          <Table size={22} color={palette.muted} strokeWidth={1.75} />
        </View>
        <Badge tone={table.active ? 'success' : 'neutral'}>
          {table.statusLabel}
        </Badge>
      </View>
      <Text className="my-2 text-sm font-medium text-mp-forest">
        {table.code}
      </Text>
      <Badge tone={table.openVisitId ? 'warning' : 'info'}>
        {table.visitLabel}
      </Badge>
      {onEdit || onVisit ? (
        <View className="mt-3 flex-row gap-2">
          {onVisit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver visita de mesa ${table.code}`}
              onPress={onVisit}
              className="min-h-11 flex-1 items-center justify-center rounded-lg bg-mp-sand px-2"
            >
              <Text className="text-xs font-semibold text-mp-green">
                Visita
              </Text>
            </Pressable>
          ) : null}
          {onEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Editar mesa ${table.code}`}
              onPress={onEdit}
              className="min-h-11 flex-1 items-center justify-center rounded-lg bg-mp-sand px-2"
            >
              <Text className="text-xs font-semibold text-mp-green">
                Editar
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function UserCard({ user, onPress, onViewPoints }) {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  const roleTone = roleTones[user.role] ?? 'neutral';
  const avatarTone = tones[roleTone];
  return (
    <View className="mb-2 flex-row items-center rounded-2xl bg-white px-3 py-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${user.name}`}
        onPress={onPress}
        className="min-h-11 flex-1 flex-row items-center active:bg-mp-mist"
      >
      <View
        className="mr-3 h-10 w-10 items-center justify-center rounded-full"
        style={{
          backgroundColor: avatarTone.background,
          borderColor: avatarTone.border,
          borderWidth: avatarTone.border ? 1 : 0,
          opacity: user.active ? 1 : 0.5,
        }}
      >
        <Text className="text-xs font-bold text-mp-ink">{initials}</Text>
      </View>
      <View className="mr-2 flex-1" style={{ minWidth: 0 }}>
        <Text className="text-xs font-medium text-mp-forest">{user.name}</Text>
        <Text numberOfLines={1} className="mt-1 text-xs text-mp-muted">
          {user.email}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Badge tone={roleTone}>{user.role}</Badge>
        <Text
          className={`text-xs ${user.active ? 'font-semibold text-mp-flag' : 'text-mp-muted'}`}
        >
          {user.active ? 'Activo' : 'Suspendido'}
        </Text>
      </View>
        <ChevronRight size={20} color={palette.muted} />
      </Pressable>
      {onViewPoints && user.clientId ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ver puntos de ${user.name}`}
          onPress={onViewPoints}
          className="ml-2 h-11 w-11 items-center justify-center rounded-lg bg-mp-sand"
        >
          <Star size={20} color={palette.green} />
        </Pressable>
      ) : null}
    </View>
  );
}

// Dimensiones nativas explícitas: las fotos nunca usan su resolución original como tamaño de tarjeta.
const imageStyles = StyleSheet.create({
  thumbnail: {
    width: 64,
    height: 64,
    flexShrink: 0,
    marginRight: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: palette.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: 64, height: 64, borderRadius: 12 },
});
