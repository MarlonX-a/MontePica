import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Minus, Plus, Trash2, X } from "lucide-react-native";
import ProductPicker from "@/features/waiter/components/ProductPicker";
import {
  Button,
  ButtonRow,
  Card,
  Chip,
  Field,
  MessageBanner,
  ReasonForm,
  Section,
} from "@/features/waiter/components/WaiterUI";
import { QUICK_REASONS } from "@/features/waiter/data/reasons";
import useOrderComposer from "@/features/waiter/hooks/useOrderComposer";
import { leaveNotice } from "@/features/waiter/hooks/waiterNotice";
import { formatMoney } from "@/shared/format/formatMoney";
import palette from "@/shared/theme/palette.json";
import HeaderButton from "@/shared/ui/HeaderButton";

function IconButton({ Icon, label, onPress, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center rounded-full bg-mp-mist ${disabled ? "opacity-40" : ""}`}
    >
      <Icon size={20} color={palette.green} />
    </Pressable>
  );
}

function LineRow({ line, composer }) {
  return (
    <View className="flex-row items-center border-b border-mp-line py-2">
      <View className="mr-2 flex-1">
        <Text className="text-base font-semibold text-mp-forest">
          {line.name}
        </Text>
        <Text className="text-sm text-mp-muted">
          {formatMoney(line.unitPriceCents)} c/u
        </Text>
        {line.notes ? (
          <Text className="text-sm text-mp-red">Nota: {line.notes}</Text>
        ) : null}
      </View>
      <IconButton
        Icon={Minus}
        label={`Quitar una unidad de ${line.name}`}
        disabled={line.quantity <= 1}
        onPress={() => composer.changeQuantity(line.productId, -1)}
      />
      <Text
        accessibilityLabel={`${line.quantity} unidades`}
        className="w-10 text-center text-lg font-bold text-mp-forest"
      >
        {line.quantity}
      </Text>
      <IconButton
        Icon={Plus}
        label={`Agregar una unidad de ${line.name}`}
        onPress={() => composer.changeQuantity(line.productId, 1)}
      />
      <View className="ml-2">
        <IconButton
          Icon={Trash2}
          label={`Quitar ${line.name} del pedido`}
          onPress={() => composer.remove(line.productId)}
        />
      </View>
    </View>
  );
}

function ParticipantChoice({ composer }) {
  const participants = composer.data.table.approvedParticipants;
  if (participants.length === 1) {
    return (
      <Text className="mt-3 text-base text-mp-ink">
        Para {participants[0].alias}
      </Text>
    );
  }
  return (
    <Section title="¿Para quién es?">
      <View className="flex-row flex-wrap gap-2">
        {participants.map((participant) => (
          <Chip
            key={participant.id}
            label={participant.alias}
            selected={composer.participantId === participant.id}
            onPress={() => composer.setParticipantId(participant.id)}
          />
        ))}
      </View>
    </Section>
  );
}

function primaryLabel(composer) {
  const total = formatMoney(composer.totalCents);
  if (!composer.isEdit) return `Agregar a la mesa · ${total}`;
  return composer.primaryAction === "save"
    ? `Guardar cambios · ${total}`
    : "Sin cambios";
}

function Footer({ composer, onDone }) {
  // An emptied order is cancelled from the body instead of saved.
  if (composer.primaryAction === "cancel") return null;
  const disabled = composer.primaryAction === "none" || !composer.lines.length;
  return (
    <SafeAreaView
      edges={["bottom"]}
      className="border-t border-mp-line bg-mp-cream px-4 pt-3"
    >
      <View className="flex-row pb-2">
        <Button
          label={primaryLabel(composer)}
          busy={composer.actions.isBusy}
          disabled={disabled}
          onPress={async () => onDone(await composer.save())}
        />
      </View>
    </SafeAreaView>
  );
}

function ComposerBody({ composer, onDone }) {
  const { lines } = composer;
  return (
    <>
      {composer.isEdit ? null : <ParticipantChoice composer={composer} />}
      <Section
        title={composer.isEdit ? "Productos del pedido" : "Productos"}
        count={lines.length}
      >
        {lines.map((line) => (
          <LineRow key={line.productId} line={line} composer={composer} />
        ))}
        {!lines.length && !composer.isEdit ? (
          <Text className="text-base text-mp-muted">
            Elige productos de la lista.
          </Text>
        ) : null}
      </Section>
      {composer.primaryAction === "cancel" ? (
        <Card highlighted>
          <Text className="text-base text-mp-ink">
            Quitaste todos los productos. Si no quieren nada, cancela el pedido.
          </Text>
          <ReasonForm
            title="Cancelar este pedido"
            quickReasons={QUICK_REASONS.order}
            confirmLabel="Cancelar pedido"
            busy={composer.actions.isBusy}
            onCancel={composer.retryLoad}
            onConfirm={async (reason) => onDone(await composer.cancel(reason))}
          />
        </Card>
      ) : null}
      <Section title="Agregar productos">
        <ProductPicker
          products={composer.data.products}
          onAdd={composer.addProduct}
        />
      </Section>
      <Field
        label="Nota del pedido (opcional)"
        value={composer.notes}
        onChangeText={composer.setNotes}
        maxLength={500}
        multiline
        placeholder="Ej.: traer todo junto"
      />
    </>
  );
}

export default function OrderComposerScreen() {
  const { tableId, orderId } = useLocalSearchParams();
  const router = useRouter();
  const composer = useOrderComposer({ tableId, orderId });
  const onDone = (successText) => {
    if (!successText) return;
    leaveNotice(successText);
    router.back();
  };

  return (
    <SafeAreaView edges={["left", "right"]} className="flex-1 bg-mp-cream">
      <Stack.Screen
        options={{
          title: composer.isEdit ? "Editar pedido" : "Agregar a la mesa",
          headerLeft: () => (
            <HeaderButton
              Icon={X}
              label="Cerrar"
              onPress={() => router.back()}
            />
          ),
        }}
      />
      <MessageBanner
        message={composer.actions.message}
        onRetry={composer.actions.retry}
        busy={composer.actions.isBusy}
      />
      {composer.data ? (
        <>
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          >
            <ComposerBody composer={composer} onDone={onDone} />
          </ScrollView>
          <Footer composer={composer} onDone={onDone} />
        </>
      ) : (
        <View className="flex-1 items-center justify-center px-6">
          {composer.loadError ? (
            <>
              <Text
                accessibilityRole="alert"
                className="mb-2 text-center text-base text-mp-ink"
              >
                {composer.loadError}
              </Text>
              <ButtonRow>
                <Button
                  label="Reintentar"
                  tone="secondary"
                  onPress={composer.retryLoad}
                />
              </ButtonRow>
            </>
          ) : (
            <ActivityIndicator
              accessibilityLabel="Cargando productos"
              color={palette.green}
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
