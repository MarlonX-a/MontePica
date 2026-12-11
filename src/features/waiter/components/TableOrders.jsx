import { Text, View } from "react-native";
import OrderTicket from "@/features/waiter/components/OrderTicket";
import {
  Button,
  ButtonRow,
  ReasonForm,
  Section,
} from "@/features/waiter/components/WaiterUI";
import { QUICK_REASONS } from "@/features/waiter/data/reasons";
import {
  acceptCancellation,
  advanceOrder,
  cancelOrder,
  declineCancellation,
} from "@/features/waiter/hooks/tableOperations";

// Edit and cancel exist only while the order is received; they stay secondary to the next step.
function ReceivedOrderTools({ order, actions, setForm, onEdit }) {
  if (!order.canEdit) return null;
  return (
    <ButtonRow>
      <Button
        label="Editar"
        tone="secondary"
        disabled={actions.isBusy}
        onPress={() => onEdit(order)}
      />
      <Button
        label="Cancelar"
        tone="secondary"
        disabled={actions.isBusy}
        onPress={() => setForm({ id: order.id, kind: "cancel-order" })}
      />
    </ButtonRow>
  );
}

function CancellationRequest({ order, actions, form, setForm }) {
  const busy = actions.busyId === order.id;
  const isRejecting =
    form?.id === order.id && form.kind === "reject-cancellation";
  return (
    <View className="mt-3 rounded-xl bg-mp-rose p-3">
      <Text className="text-base font-semibold text-mp-red">
        El cliente pidió cancelar
      </Text>
      <Text className="text-base text-mp-forest">
        {order.cancellation.reason}
      </Text>
      {isRejecting ? (
        <ReasonForm
          title="Rechazar la cancelación"
          quickReasons={QUICK_REASONS.cancellation}
          confirmLabel="Rechazar"
          busy={busy}
          onCancel={() => setForm(null)}
          onConfirm={async (reason) => {
            if (
              await actions.run(order.id, () =>
                declineCancellation(order, reason),
              )
            )
              setForm(null);
          }}
        />
      ) : (
        <ButtonRow>
          <Button
            label="Rechazar"
            tone="secondary"
            disabled={actions.isBusy}
            onPress={() =>
              setForm({ id: order.id, kind: "reject-cancellation" })
            }
          />
          <Button
            label="Aprobar cancelación"
            busy={busy}
            disabled={actions.isBusy}
            onPress={() =>
              actions.run(order.id, () => acceptCancellation(order))
            }
          />
        </ButtonRow>
      )}
    </View>
  );
}

function OrderCard({ order, actions, form, setForm, onEdit }) {
  const busy = actions.busyId === order.id;
  if (form?.id === order.id && form.kind === "cancel-order") {
    return (
      <OrderTicket order={order}>
        <ReasonForm
          title="Cancelar este pedido"
          quickReasons={QUICK_REASONS.order}
          confirmLabel="Cancelar pedido"
          busy={busy}
          onCancel={() => setForm(null)}
          onConfirm={async (reason) => {
            if (await actions.run(order.id, () => cancelOrder(order, reason)))
              setForm(null);
          }}
        />
      </OrderTicket>
    );
  }
  if (order.cancellation) {
    return (
      <OrderTicket order={order}>
        <CancellationRequest
          order={order}
          actions={actions}
          form={form}
          setForm={setForm}
        />
      </OrderTicket>
    );
  }
  return (
    <OrderTicket order={order}>
      {order.next ? (
        <ButtonRow>
          <Button
            label={order.next.label}
            busy={busy}
            disabled={actions.isBusy}
            onPress={() => actions.run(order.id, () => advanceOrder(order))}
          />
        </ButtonRow>
      ) : null}
      <ReceivedOrderTools
        order={order}
        actions={actions}
        setForm={setForm}
        onEdit={onEdit}
      />
    </OrderTicket>
  );
}

export default function TableOrders({ title, orders, ...cardProps }) {
  if (!orders.length) return null;
  return (
    <Section title={title} count={orders.length}>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} {...cardProps} />
      ))}
    </Section>
  );
}
